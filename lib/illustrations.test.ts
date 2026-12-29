import { describe, expect, it } from "vitest";
import { resolveIllustrationName } from "./illustrations";

describe("resolveIllustrationName", () => {
  it("keeps semantic keys used by new records", () => {
    expect(resolveIllustrationName("food")).toBe("food");
    expect(resolveIllustrationName("cash")).toBe("cash");
    expect(resolveIllustrationName("group")).toBe("group");
  });

  it("maps legacy emoji icons from existing records", () => {
    expect(resolveIllustrationName("🍔")).toBe("food");
    expect(resolveIllustrationName("🛒")).toBe("groceries");
    expect(resolveIllustrationName("💵")).toBe("cash");
    expect(resolveIllustrationName("🧾")).toBe("bills");
  });

  it("ignores the emoji variation selector", () => {
    expect(resolveIllustrationName("🛍️")).toBe("shopping");
    expect(resolveIllustrationName("✈️")).toBe("travel");
    expect(resolveIllustrationName("❤️")).toBe("charity");
  });

  it("falls back to the generic icon for unknown or missing values", () => {
    expect(resolveIllustrationName("🦄")).toBe("other");
    expect(resolveIllustrationName("")).toBe("other");
    expect(resolveIllustrationName(null)).toBe("other");
    expect(resolveIllustrationName(undefined)).toBe("other");
  });
});
