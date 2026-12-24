import { describe, expect, it, vi } from "vitest";
import { birthDateSchema, editSchema, fieldsSchema } from "../shared/src/catalog.js";
import { catalogQuerySchema, orderSchema } from "../shared/src/contracts.js";

describe("catalogue validation", () => {
  it.each(["2025-02-29", "2024-04-31", "2024-2-01", "0000-01-01", "9999-12-31"])(
    "rejects invalid birth date %s",
    (date) => expect(birthDateSchema.safeParse(date).success).toBe(false),
  );

  it("uses today's calendar date in Finland", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2024-02-28T22:30:00Z"));
      expect(birthDateSchema.parse("2024-02-29")).toBe("2024-02-29");
      expect(birthDateSchema.safeParse("2024-03-01").success).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("rejects unknown fixed values and fields", () => {
    const fields = { name: "Test", sex: "female", colour: "blue", status: "available", birthDate: "2020-01-01" };
    expect(fieldsSchema.safeParse(fields).success).toBe(true);
    expect(fieldsSchema.safeParse({ ...fields, colour: "unknown" }).success).toBe(false);
    expect(fieldsSchema.safeParse({ ...fields, status: "sold" }).success).toBe(false);
    expect(fieldsSchema.safeParse({ ...fields, published: true }).success).toBe(false);
    expect(catalogQuerySchema.safeParse({ status: "sold" }).success).toBe(false);
  });

  it("accepts status-only edits, rejects empty edits and duplicate photos", () => {
    expect(editSchema.parse({ status: "moved" })).toEqual({ status: "moved" });
    expect(editSchema.safeParse({}).success).toBe(false);
    const id = "872e7a14-f2ba-4498-9471-20d6e5f4fcc9";
    expect(orderSchema.safeParse({ photoIds: [id, id.toUpperCase()] }).success).toBe(false);
  });
});
