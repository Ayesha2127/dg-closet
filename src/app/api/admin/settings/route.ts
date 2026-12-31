import { NextResponse } from "next/server";
import { safeRevalidateTag } from "@/lib/server/revalidate";
import { requirePermission } from "@/lib/server/session";
import { rateLimit, readAdmin, verifyActivationKey } from "@/lib/server/admin";
import { writeStoreConfig } from "@/lib/server/store-config";
import { appendAudit } from "@/lib/server/audit";
import { normaliseDeliveryCharges, type DeliveryCharges } from "@/config/delivery";
import type { BankDetails, StoreConfig } from "@/config/store";

export const runtime = "nodejs";

function clean(value: unknown, max = 120): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function chargeAmount(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 200000) return null;
  return n;
}

function validate(body: {
  deliveryCharges?: Partial<DeliveryCharges>;
  contactEmail?: unknown;
  bank?: Partial<BankDetails>;
}):
  | { error: string }
  | { cfg: StoreConfig } {
  const raw = body.deliveryCharges ?? {};
  const karachi = chargeAmount(raw.karachi);
  const outsideKarachi = chargeAmount(raw.outsideKarachi);
  if (karachi === null || outsideKarachi === null) {
    return {
      error:
        "Delivery charges must be whole numbers between 0 and 200000 PKR (Karachi and outside Karachi).",
    };
  }
  const deliveryCharges = normaliseDeliveryCharges({ karachi, outsideKarachi });

  const contactEmail = clean(body.contactEmail, 200).toLowerCase();
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    return { error: "Contact email is not valid." };
  }

  const bank = body.bank ?? {};
  const cfg: StoreConfig = {
    currency: "PKR",
    deliveryCharges,
    contactEmail: contactEmail || null,
    bank: {
      bankName: clean(bank.bankName),
      accountTitle: clean(bank.accountTitle),
      accountNumber: clean(bank.accountNumber),
      iban: clean(bank.iban, 40).toUpperCase(),
    },
  };
  return { cfg };
}

/**
 * Save store settings (bank details, city-based delivery charges, contact
 * email). Requires settings.manage + re-entering the activation key.
 */
export async function POST(request: Request) {
  const auth = await requirePermission("settings.manage");
  if (auth instanceof NextResponse) return auth;

  if (await rateLimit(`settings:${auth.user.id}`, 10, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes." },
      { status: 429 },
    );
  }

  let body: {
    confirmKey?: string;
    deliveryCharges?: Partial<DeliveryCharges>;
    contactEmail?: unknown;
    bank?: Partial<BankDetails>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const adminStore = await readAdmin();
  if (!verifyActivationKey(adminStore, body.confirmKey ?? "")) {
    return NextResponse.json(
      { error: "Re-authorisation failed: the activation key is incorrect." },
      { status: 403 },
    );
  }

  const result = validate(body);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await writeStoreConfig(result.cfg);
  await appendAudit({
    actor: auth.user,
    action: "settings.store_updated",
    target: null,
    meta: {
      deliveryCharges: result.cfg.deliveryCharges,
      hasBankDetails: Boolean(result.cfg.bank.accountNumber),
      hasContactEmail: Boolean(result.cfg.contactEmail),
    },
  });
  safeRevalidateTag("store-config");

  return NextResponse.json({ ok: true });
}
