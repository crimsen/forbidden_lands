import { describe, expect, it } from "vitest";
import { readImageAsDataUrl, toBase64 } from "./image";

describe("toBase64", () => {
  it("encodes bytes", () => {
    expect(toBase64(new Uint8Array([65, 66, 67]))).toBe("QUJD");
  });

  it("handles more than one chunk", () => {
    const bytes = new Uint8Array(0x8000 + 1).fill(65);
    expect(toBase64(bytes)).toBe(btoa("A".repeat(0x8000 + 1)));
  });
});

describe("readImageAsDataUrl", () => {
  it("builds a data url from a file", async () => {
    const file = new File([new Uint8Array([65, 66, 67])], "a.png", {
      type: "image/png"
    });

    expect(await readImageAsDataUrl(file)).toBe("data:image/png;base64,QUJD");
  });
});
