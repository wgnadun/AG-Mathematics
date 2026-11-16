const ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extracts the 11-character video id from a YouTube link (watch, youtu.be, embed, live, shorts).
 * Returns null for anything that is not clearly a YouTube video URL. Unlisted links work the same way.
 */
export function parseYoutubeId(input: string): string | null {
  let u: URL;
  try { u = new URL(input.trim()); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^(www|m)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.split("/")[1] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const [, kind, vid] = u.pathname.split("/");
      if (["embed", "live", "shorts", "v"].includes(kind)) id = vid ?? null;
    }
  }
  return id && ID.test(id) ? id : null;
}
