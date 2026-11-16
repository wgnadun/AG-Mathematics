import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES, MAX_SLIP_BYTES, sniff, validateImage, validateSlip } from "./uploads";

const file = (bytes: number[], name = "x", size?: number) => {
  const data = new Uint8Array(size ?? bytes.length);
  data.set(bytes);
  return new File([data], name);
};

describe("slip validation", () => {
  it("accepts JPEG, PNG, WebP and PDF by signature", () => {
    expect(sniff(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))?.mime).toBe("image/jpeg");
    expect(sniff(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.mime).toBe("image/png");
    expect(sniff(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))?.mime).toBe("image/webp");
    expect(sniff(Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d]))?.mime).toBe("application/pdf");
  });
  it("rejects a renamed executable/text file even if named .jpg", async () => {
    const r = await validateSlip(file([0x4d, 0x5a, 0x90, 0x00], "evil.jpg"));
    expect(r).toEqual({ ok: false, error: "bad_type" });
  });
  it("rejects empty and oversized files", async () => {
    expect(await validateSlip(new File([], "e.png"))).toEqual({ ok: false, error: "empty" });
    expect(await validateSlip(file([0xff, 0xd8, 0xff], "big.jpg", MAX_SLIP_BYTES + 1))).toEqual({ ok: false, error: "too_large" });
  });
});

describe("image validation (public covers)", () => {
  it("accepts a PNG but rejects a PDF and oversize files", async () => {
    expect((await validateImage(file([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "a.png"))).ok).toBe(true);
    expect(await validateImage(file([0x25, 0x50, 0x44, 0x46, 0x2d], "a.pdf"))).toEqual({ ok: false, error: "bad_type" });
    expect(await validateImage(file([0xff, 0xd8, 0xff], "b.jpg", MAX_IMAGE_BYTES + 1))).toEqual({ ok: false, error: "too_large" });
  });
});
