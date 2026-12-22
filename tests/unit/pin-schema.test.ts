import { describe, expect, it } from "vitest";
import { createPinSchema, isWeakPin, pinSchema } from "@/features/pin/schema";

describe("isWeakPin", () => {
  it.each(["0000", "1111", "5555", "9999", "1234"])("menolak %s", (pin) => {
    expect(isWeakPin(pin)).toBe(true);
  });

  it.each(["2580", "1235", "4321", "1122", "0001"])("menerima %s", (pin) => {
    expect(isWeakPin(pin)).toBe(false);
  });
});

describe("pinSchema", () => {
  it.each(["", "123", "12345", "12a4", " 1234", "１２３４"])("menolak %j", (pin) => {
    expect(pinSchema.safeParse(pin).success).toBe(false);
  });

  it("menerima tepat 4 angka", () => {
    expect(pinSchema.safeParse("0852").success).toBe(true);
  });
});

describe("createPinSchema", () => {
  it("menerima PIN kuat yang diulang sama", () => {
    expect(createPinSchema.safeParse({ pin: "2580", confirm: "2580" }).success).toBe(true);
  });

  it("menolak ulangan yang berbeda", () => {
    expect(createPinSchema.safeParse({ pin: "2580", confirm: "2581" }).success).toBe(false);
  });

  it("menolak PIN lemah walau diulang sama", () => {
    expect(createPinSchema.safeParse({ pin: "1234", confirm: "1234" }).success).toBe(false);
  });
});
