export type Quality = { name: "high" | "low"; maxPixels: number };

const HIGH: Quality = { name: "high", maxPixels: 3_100_000 };
const LOW: Quality = { name: "low", maxPixels: 1_420_000 };

type NavigatorHints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** Null means "don't run 3D here": the page then shows its still images. */
export function pickQuality(): Quality | null {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return null;
  if ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2) return null;
  const gpu = gpuName();
  if (gpu === null) return null;
  const strong = /nvidia|geforce|rtx|radeon (rx|pro)|apple (m\d|gpu)|arc\(tm\)/i.test(gpu);
  const phone = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 900;
  return phone || !strong || (nav.hardwareConcurrency ?? 8) <= 4 ? LOW : HIGH;
}

/** Null when the browser can't draw WebGL, or only very slowly in software. */
function gpuName(): string | null {
  const gl = document.createElement("canvas").getContext("webgl2", {
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return name;
}
