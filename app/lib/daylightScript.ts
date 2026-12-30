export const DAYLIGHT_KEY = "websity-night";

/** Runs before the page paints, so a night visitor never sees a bright flash. */
export const DAYLIGHT_SCRIPT = `try{if(localStorage.getItem("${DAYLIGHT_KEY}")==="1")document.documentElement.dataset.night=""}catch(e){}`;
