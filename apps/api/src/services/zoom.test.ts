import { describe, expect, it } from "vitest";
import { isZoomUrl } from "./zoom";

describe("isZoomUrl", () => {
  it("accepts zoom meeting links", () => {
    expect(isZoomUrl("https://zoom.us/j/123456789?pwd=abc")).toBe(true);
    expect(isZoomUrl("https://us02web.zoom.us/j/123456789")).toBe(true);
  });
  it("rejects other hosts, look-alikes and non-https", () => {
    expect(isZoomUrl("https://evil.com/j/1")).toBe(false);
    expect(isZoomUrl("https://zoom.us.evil.com/j/1")).toBe(false);
    expect(isZoomUrl("https://notzoom.us/j/1")).toBe(false);
    expect(isZoomUrl("http://zoom.us/j/1")).toBe(false);
    expect(isZoomUrl("javascript:alert(1)")).toBe(false);
    expect(isZoomUrl("not a url")).toBe(false);
  });
});
