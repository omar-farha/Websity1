"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { PixelIds } from "@/app/lib/settings";
import type { PixelWindow } from "@/app/lib/track";

const META = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq.disablePushState=true;`;
const TIKTOK = `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)}}(window,document,"ttq");`;

function runInline(code: string) {
  const script = document.createElement("script");
  script.text = code;
  document.head.appendChild(script);
}

/** Loads only the pixels that have IDs, once the page is idle, and reports a
 * page view on every route. Done by hand because next/script reports an inline
 * script as ready before it has run, so the IDs would never be registered. */
export default function Pixels({ ids }: { ids: PixelIds }) {
  const pathname = usePathname();
  const loaded = useRef(false);
  const path = useRef(pathname);

  useEffect(() => {
    if (!ids.meta.length && !ids.tiktok.length) return;
    const start = () => {
      if (loaded.current) return;
      loaded.current = true;
      const w = window as PixelWindow;
      if (ids.meta.length) {
        runInline(META);
        ids.meta.forEach((id) => w.fbq?.("init", id));
        w.fbq?.("track", "PageView");
      }
      if (ids.tiktok.length) {
        runInline(TIKTOK);
        ids.tiktok.forEach((id) => w.ttq?.load(id));
        w.ttq?.page();
      }
    };
    let timer = 0;
    const whenIdle = () => {
      timer = window.setTimeout(start, 1200);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
    return () => {
      window.removeEventListener("load", whenIdle);
      window.clearTimeout(timer);
    };
  }, [ids]);

  useEffect(() => {
    if (path.current === pathname) return;
    path.current = pathname;
    if (!loaded.current) return;
    const w = window as PixelWindow;
    w.fbq?.("track", "PageView");
    w.ttq?.page();
  }, [pathname]);

  return null;
}
