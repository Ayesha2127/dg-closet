/**
 * Store configuration defaults — PLACEHOLDERS pending client input.
 *
 * Real bank details and contact email are entered by the owner in
 * Admin → Settings (persisted through the storage layer) or supplied by the
 * client. City-based delivery charges come from `@/config/delivery` (single
 * source of truth) and stay editable in Admin → Settings. Nothing here may
 * be presented as real business data.
 */

import {
  DEFAULT_DELIVERY_CHARGES,
  normaliseDeliveryCharges,
  type DeliveryCharges,
} from "@/config/delivery";

export type { DeliveryCharges };

export type BankDetails = {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
};

export type PaymentMethodView = {
  id: string;
  label: string;
  details: string[];
};

export type StoreConfig = {
  currency: string;
  /** City-based delivery charges in PKR (Karachi / outside Karachi). */
  deliveryCharges: DeliveryCharges;
  /** Official contact email. null = pending client configuration. */
  contactEmail: string | null;
  bank: BankDetails;
};

export type PublicStoreConfig = {
  currency: string;
  deliveryCharges: DeliveryCharges;
  contactEmail: string | null;
  /** True until real bank details are configured. */
  isPlaceholder: boolean;
  paymentMethods: PaymentMethodView[];
};

export type CheckoutPaymentConfig = Pick<PublicStoreConfig, "isPlaceholder" | "paymentMethods">;

const PENDING = "— pending client configuration";

export function paymentMethodsFor(bank: BankDetails): PaymentMethodView[] {
  const details = [
    bank.bankName ? `Bank: ${bank.bankName}` : `Bank name ${PENDING}`,
    bank.accountTitle
      ? `Account title: ${bank.accountTitle}`
      : `Account title ${PENDING}`,
    bank.accountNumber
      ? `Account number: ${bank.accountNumber}`
      : `Account number ${PENDING}`,
    bank.iban ? `IBAN: ${bank.iban}` : null,
  ].filter((line): line is string => Boolean(line));

  return [{ id: "bank", label: "Bank transfer", details }];
}

export function toPublicConfig(
  cfg: StoreConfig,
  options: { includePaymentMethods?: boolean } = {},
): PublicStoreConfig {
  const includePaymentMethods = options.includePaymentMethods ?? true;
  return {
    currency: cfg.currency,
    deliveryCharges: normaliseDeliveryCharges(cfg.deliveryCharges),
    contactEmail: cfg.contactEmail,
    isPlaceholder:
      !cfg.bank.bankName ||
      !cfg.bank.accountTitle ||
      !cfg.bank.accountNumber,
    paymentMethods: includePaymentMethods ? paymentMethodsFor(cfg.bank) : [],
  };
}

export function toCheckoutPaymentConfig(cfg: StoreConfig): CheckoutPaymentConfig {
  return {
    isPlaceholder:
      !cfg.bank.bankName ||
      !cfg.bank.accountTitle ||
      !cfg.bank.accountNumber,
    paymentMethods: paymentMethodsFor(cfg.bank),
  };
}

export const defaultStoreConfig: StoreConfig = {
  currency: "PKR",
  deliveryCharges: { ...DEFAULT_DELIVERY_CHARGES },
  /** Official business contact email — supplied by DG Closet. */
  contactEmail: "dgclosetofficial@gmail.com",
  bank: {
    bankName: "",
    accountTitle: "",
    accountNumber: "",
    iban: "",
  },
};

export const defaultPublicConfig: PublicStoreConfig =
  toPublicConfig(defaultStoreConfig);
