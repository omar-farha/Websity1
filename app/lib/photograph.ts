import "server-only";
import { existsSync } from "node:fs";
import sharp from "sharp";
import type { Browser, Page } from "puppeteer-core";

const LAPTOP = { width: 1440, height: 900, deviceScaleFactor: 10 / 9 };
const PHONE = { width: 390, height: 844, deviceScaleFactor: 1.7, isMobile: true, hasTouch: true };
const PHONE_AGENT = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
/** How long an intro may run before the picture is taken anyway. */
const PATIENCE = 17_000;
/** When to stop adding pictures and send what there is. The function is cut off at 60 seconds. */
const ENOUGH = 36_000;
const ARGS = [
  // the page must keep moving although nobody is looking at it
  "--disable-background-timer-throttling",
  "--disable-backgrounding-occluded-windows",
  "--disable-renderer-backgrounding",
  // a page must not reach into the network the server sits in
  `--host-resolver-rules=${["localhost", "*.local", "*.internal", "127.*", "10.*", "192.168.*", "169.254.*"].map((host) => `MAP ${host} ~NOTFOUND`).join(",")}`,
];

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function openBrowser(): Promise<Browser> {
  const { default: puppeteer } = await import("puppeteer-core");
  if (process.platform !== "linux") {
    const installed = [
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ].find(existsSync);
    return puppeteer.launch({ executablePath: installed, headless: true, args: ARGS });
  }
  const { default: chromium } = await import("@sparticuz/chromium");
  return puppeteer.launch({ args: [...chromium.args, ...ARGS], executablePath: await chromium.executablePath(), headless: "shell" });
}

/** A thumbnail's worth of greys, enough to tell two pictures apart. */
const gist = (picture: Uint8Array) => sharp(picture).resize(32, 32, { fit: "fill" }).greyscale().raw().toBuffer();
const apart = (a: Buffer, b: Buffer) => a.reduce((sum, grey, i) => sum + Math.abs(grey - b[i]), 0) / a.length;

/** Runs in the page: whether an intro covers the window, or an offer pops up in the middle of it. */
function covered() {
  for (let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2); el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (getComputedStyle(el).position !== "fixed") continue;
    const box = el.getBoundingClientRect();
    if (box.width * box.height > innerWidth * innerHeight * 0.08) return true;
  }
  return false;
}

/** Runs in the page: presses an intro's own way in, or closes the offer in front. */
function letIn() {
  const way = /^(skip|skip intro|enter|enter site|enter website|start|continue|close|dismiss|no thanks|×|✕|x|تخطي|تخطى|دخول|ادخل|ابدأ|استمر|إغلاق|اغلاق)$/i;
  const seen = (el: Element) => el.getClientRects().length > 0;
  const buttons = (within: ParentNode) => [...within.querySelectorAll<HTMLElement>("button, a, [role=button]")].filter(seen);
  const named = (el: HTMLElement) => way.test((el.innerText || el.getAttribute("aria-label") || "").trim());
  let front: Element | null = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  while (front && getComputedStyle(front).position !== "fixed") front = front.parentElement;
  const here = front ? buttons(front) : [];
  // a close button is often only a cross, in the top corner
  const cross = () => here.find((el) => !el.innerText.trim() && el.querySelector("svg, img") && el.getBoundingClientRect().width < 60);
  const door = here.find(named) ?? cross() ?? buttons(document).find(named);
  door?.click();
  return Boolean(door);
}

/** Waits for the intro to end: nothing covers the page and it has stopped changing. */
async function settle(page: Page, early: (picture: Uint8Array) => void) {
  const began = Date.now();
  let last: Buffer | undefined;
  let still = 0;
  let kept = false;
  let tried = false;
  while (Date.now() - began < PATIENCE) {
    await sleep(500);
    const now = await gist(await page.screenshot({ type: "jpeg", quality: 30 }));
    still = last && apart(now, last) < 2 ? still + 1 : 0;
    last = now;
    const waited = Date.now() - began;
    if (!kept && waited > 2200) {
      kept = true;
      early(await page.screenshot({ type: "jpeg", quality: 94 }));
    }
    if (still < 3 || waited < 4000) continue;
    if (!(await page.evaluate(covered))) return;
    // it has stopped moving and is still in the way, so it waits for the visitor
    if (waited < 6000 || tried) continue;
    tried = true;
    still = 0;
    await page.keyboard.press("Escape");
    await sleep(600);
    if (await page.evaluate(covered)) await page.evaluate(letIn);
  }
}

/** Pictures of a website, each a WebP data address. The first is the one to use;
 * the rest are other moments and places to pick from. */
export async function photograph(url: string, phone: boolean): Promise<string[]> {
  const until = Date.now() + ENOUGH;
  const browser = await openBrowser();
  try {
    const page = await browser.newPage();
    await page.setViewport(phone ? PHONE : LAPTOP);
    if (phone) await page.setUserAgent({ userAgent: PHONE_AGENT });
    page.on("dialog", (dialog) => void dialog.dismiss().catch(() => {}));
    const answer = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 });
    if (answer && answer.status() >= 400) throw new SiteError(answer.status());
    await page.waitForFunction(() => document.readyState === "complete", { timeout: 8_000 }).catch(() => {});

    const shots: Uint8Array[] = [];
    let early: Uint8Array | undefined;
    await settle(page, (picture) => (early = picture));
    shots.push(await page.screenshot({ type: "jpeg", quality: 94 }));

    if (Date.now() < until) {
      // the same opening a little later: sliders and videos have moved on
      await sleep(2000);
      shots.push(await page.screenshot({ type: "jpeg", quality: 94 }));
    }
    if (early) shots.push(early);
    // and further down the page
    for (const part of phone ? [0.3] : [0.25, 0.5, 0.75]) {
      if (Date.now() > until) break;
      await page.evaluate(async (part) => {
        const from = scrollY;
        const to = (document.documentElement.scrollHeight - innerHeight) * part;
        for (let step = 1; step <= 12; step++) {
          scrollTo({ top: from + ((to - from) * step) / 12, behavior: "instant" });
          await new Promise((done) => setTimeout(done, 45));
        }
      }, part);
      await sleep(1100);
      shots.push(await page.screenshot({ type: "jpeg", quality: 94 }));
    }

    const kept: { look: Buffer; picture: string }[] = [];
    for (const shot of shots) {
      const look = await gist(shot);
      if (kept.some((other) => apart(other.look, look) < 5)) continue;
      const small = await sharp(shot).webp({ quality: 82 }).toBuffer();
      kept.push({ look, picture: `data:image/webp;base64,${small.toString("base64")}` });
    }
    return kept.map(({ picture }) => picture);
  } finally {
    await browser.close().catch(() => {});
  }
}

/** The website opened but answered with an error page. */
export class SiteError extends Error {
  constructor(readonly status: number) {
    super(`The website answered ${status}`);
  }
}
