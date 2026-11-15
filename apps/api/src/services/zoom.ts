/** Only accept real Zoom meeting links (https, zoom.us / zoom.com hosts). */
export function isZoomUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && /(^|\.)zoom\.(us|com)$/i.test(u.hostname);
  } catch {
    return false;
  }
}
