/** "toma.com" is a link too. Null for anything that isn't a public web address. */
export function webAddress(text: string): URL | null {
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    return /^https?:$/.test(url.protocol) && /\.[a-z][a-z0-9-]*$/i.test(url.hostname) && !url.username ? url : null;
  } catch {
    return null;
  }
}
