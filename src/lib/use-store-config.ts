"use client";

import { useEffect, useState } from "react";
import {
  defaultPublicConfig,
  type CheckoutPaymentConfig,
  type PublicStoreConfig,
} from "@/config/store";

/** Loads runtime store settings (city-based delivery charges, bank details) on mount. */
export function useStoreConfig(): PublicStoreConfig {
  const [cfg, setCfg] = useState<PublicStoreConfig>(defaultPublicConfig);

  useEffect(() => {
    let alive = true;
    fetch("/api/store-config")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublicStoreConfig | null) => {
        if (alive && data && Array.isArray(data.paymentMethods)) setCfg(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return cfg;
}

export function usePaymentInstructions(): CheckoutPaymentConfig {
  const [cfg, setCfg] = useState<CheckoutPaymentConfig>({
    isPlaceholder: true,
    paymentMethods: [],
  });

  useEffect(() => {
    let alive = true;
    fetch("/api/payment-instructions")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CheckoutPaymentConfig | null) => {
        if (alive && data && Array.isArray(data.paymentMethods)) setCfg(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return cfg;
}
