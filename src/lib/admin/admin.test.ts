import { describe, expect, it } from "vitest";
import { detectImageType } from "@/lib/admin/images";
import { isHttpUrl, isUuid, normalizeWhatsapp, num, str } from "@/lib/admin/validate";

const bytes = (...n: number[]) => new Uint8Array([...n, ...new Array(16).fill(0)]);

describe("detectImageType", () => {
  it("recognises JPEG, PNG and WebP by content", () => {
    expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0))?.ext).toBe("jpg");
    expect(detectImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.ext).toBe("png");
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0, 0, 0, 0]);
    expect(detectImageType(webp)?.ext).toBe("webp");
  });
  it("rejects scripts and other files", () => {
    expect(detectImageType(new TextEncoder().encode("<script>alert(1)</script>   "))).toBeNull();
    expect(detectImageType(new TextEncoder().encode("GIF89a............"))).toBeNull();
  });
});

describe("validate", () => {
  it("trims and limits strings", () => {
    expect(str("  hi  ")).toBe("hi");
    expect(str("abcdef", 3)).toBe("abc");
    expect(str(42)).toBe("");
  });
  it("parses numbers", () => {
    expect(num("₹1,200")).toBe(1200);
    expect(num("x", 5)).toBe(5);
  });
  it("checks uuids and urls", () => {
    expect(isUuid("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    expect(isUuid("nope")).toBe(false);
    expect(isHttpUrl("https://a.test")).toBe(true);
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
  });
  it("normalises Indian WhatsApp numbers", () => {
    expect(normalizeWhatsapp("98765 43210")).toBe("919876543210");
    expect(normalizeWhatsapp("+91 98765-43210")).toBe("919876543210");
    expect(normalizeWhatsapp("12345")).toBe("");
    expect(normalizeWhatsapp("5876543210")).toBe("");
  });
});
