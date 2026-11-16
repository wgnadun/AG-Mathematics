import { describe, expect, it } from "vitest";
import { parseYoutubeId } from "./youtube";

describe("parseYoutubeId", () => {
  it.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ?si=abc",
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=10s",
    "https://www.youtube.com/embed/dQw4w9WgXcQ",
    "https://www.youtube.com/live/dQw4w9WgXcQ",
    "https://www.youtube.com/shorts/dQw4w9WgXcQ",
  ])("accepts %s", (u) => expect(parseYoutubeId(u)).toBe("dQw4w9WgXcQ"));

  it.each([
    "", "not a url", "https://vimeo.com/12345678901", "https://evil.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com/watch?v=short", "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ",
    "javascript:alert(1)", "https://www.youtube.com/playlist?list=PL123",
  ])("rejects %s", (u) => expect(parseYoutubeId(u)).toBeNull());
});
