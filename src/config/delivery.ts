/**
 * Delivery zones & charges — SINGLE SOURCE OF TRUTH.
 *
 * Every surface (checkout summary, cart, order creation, admin settings,
 * policy pages) must read rates from here / from the runtime store config
 * derived from these defaults. Never hardcode a charge inside a component.
 *
 * Rates supplied by the brand: Karachi PKR 500, outside Karachi PKR 700.
 * They stay editable in Admin → Settings and are persisted per install.
 */

export type DeliveryCharges = {
  /** PKR charged when the delivery city is Karachi. */
  karachi: number;
  /** PKR charged for every other city in Pakistan. */
  outsideKarachi: number;
};

export const DEFAULT_DELIVERY_CHARGES: DeliveryCharges = {
  karachi: 500,
  outsideKarachi: 700,
};

export type DeliveryZone = "karachi" | "outside_karachi";

/** Trailing catch-all option in the checkout city dropdown. */
export const OTHER_CITY_OPTION = "Other city (outside Karachi)";

/** Cities offered in the checkout dropdown (Karachi listed first). */
export const DELIVERY_CITIES: string[] = [
  "Karachi",
  "Hyderabad",
  "Sukkur",
  "Larkana",
  "Islamabad",
  "Rawalpindi",
  "Lahore",
  "Faisalabad",
  "Multan",
  "Bahawalpur",
  "Sialkot",
  "Gujranwala",
  "Sargodha",
  "Peshawar",
  "Abbottabad",
  "Kohat",
  "Quetta",
  "Gwadar",
  "Sahiwal",
  "Sheikhupura",
  "Jhang",
  "Dera Ghazi Khan",
  "Mardan",
  "Swat",
  OTHER_CITY_OPTION,
];

export function normaliseCity(city: string): string {
  return city.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Karachi (any casing/spacing) → karachi zone; everything else → outside. */
export function zoneForCity(city: string): DeliveryZone {
  const norm = normaliseCity(city);
  return norm.startsWith("karachi") ? "karachi" : "outside_karachi";
}

export function zoneLabel(zone: DeliveryZone): string {
  return zone === "karachi" ? "Karachi" : "Outside Karachi";
}

/** True when the value is one of the selectable checkout city options. */
export function isValidCityOption(city: string): boolean {
  const norm = normaliseCity(city);
  return DELIVERY_CITIES.some((c) => normaliseCity(c) === norm);
}

/** The charge a customer pays for a given city — never taken from the client. */
export function chargeForCity(
  city: string,
  charges: DeliveryCharges = DEFAULT_DELIVERY_CHARGES,
): number {
  return zoneForCity(city) === "karachi" ? charges.karachi : charges.outsideKarachi;
}

/** Defensive merge for persisted config — falls back to brand defaults. */
export function normaliseDeliveryCharges(raw: unknown): DeliveryCharges {
  const fallback = { ...DEFAULT_DELIVERY_CHARGES };
  if (!raw || typeof raw !== "object") return fallback;
  const src = raw as Partial<DeliveryCharges>;
  const pick = (value: unknown, dflt: number) =>
    typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 200000
      ? value
      : dflt;
  return {
    karachi: pick(src.karachi, fallback.karachi),
    outsideKarachi: pick(src.outsideKarachi, fallback.outsideKarachi),
  };
}
