import { describe, expect, it } from "vitest";
import {
  DEFAULT_DELIVERY_CHARGES,
  DELIVERY_CITIES,
  OTHER_CITY_OPTION,
  chargeForCity,
  isValidCityOption,
  normaliseDeliveryCharges,
  zoneForCity,
  zoneLabel,
} from "@/config/delivery";

describe("delivery charges — single source of truth", () => {
  it("ships the brand's rates: Karachi 500, outside Karachi 700", () => {
    expect(DEFAULT_DELIVERY_CHARGES).toEqual({ karachi: 500, outsideKarachi: 700 });
  });

  it("maps every spelling of Karachi to the Karachi zone", () => {
    for (const city of ["Karachi", "karachi", "KARACHI", "  Karachi  "]) {
      expect(zoneForCity(city)).toBe("karachi");
      expect(chargeForCity(city)).toBe(500);
    }
  });

  it("maps every other city (and the catch-all option) outside Karachi", () => {
    const cities = ["Lahore", "Islamabad", "Quetta", "Hyderabad", OTHER_CITY_OPTION, "Atlantis"];
    for (const city of cities) {
      expect(zoneForCity(city)).toBe("outside_karachi");
      expect(chargeForCity(city)).toBe(700);
    }
  });

  it("computes final order totals as subtotal + delivery", () => {
    const subtotal = 19500;
    expect(subtotal + chargeForCity("Karachi")).toBe(20000);
    expect(subtotal + chargeForCity("Lahore")).toBe(20200);
  });

  it("uses the configured rates when the owner changes them", () => {
    const custom = { karachi: 400, outsideKarachi: 650 };
    expect(chargeForCity("Karachi", custom)).toBe(400);
    expect(chargeForCity("Lahore", custom)).toBe(650);
  });

  it("accepts every city offered in the checkout dropdown", () => {
    expect(DELIVERY_CITIES.length).toBeGreaterThan(10);
    for (const city of DELIVERY_CITIES) {
      expect(isValidCityOption(city)).toBe(true);
    }
    expect(isValidCityOption("Atlantis")).toBe(false);
    expect(isValidCityOption("")).toBe(false);
  });

  it("repairs missing or invalid stored configuration", () => {
    expect(normaliseDeliveryCharges(null)).toEqual(DEFAULT_DELIVERY_CHARGES);
    expect(normaliseDeliveryCharges(undefined)).toEqual(DEFAULT_DELIVERY_CHARGES);
    expect(normaliseDeliveryCharges({ karachi: -5, outsideKarachi: 1.5 })).toEqual(
      DEFAULT_DELIVERY_CHARGES,
    );
    expect(normaliseDeliveryCharges({ karachi: 100, outsideKarachi: 200 })).toEqual({
      karachi: 100,
      outsideKarachi: 200,
    });
  });

  it("labels zones for the UI", () => {
    expect(zoneLabel("karachi")).toBe("Karachi");
    expect(zoneLabel("outside_karachi")).toBe("Outside Karachi");
  });
});
