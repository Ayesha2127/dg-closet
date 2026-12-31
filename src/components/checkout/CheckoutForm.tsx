"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/data/products";
import { useCart } from "@/lib/cart";
import { usePaymentInstructions, useStoreConfig } from "@/lib/use-store-config";
import {
  DELIVERY_CITIES,
  chargeForCity,
  zoneForCity,
  zoneLabel,
} from "@/config/delivery";

type Errors = Partial<Record<
  | "fullName"
  | "email"
  | "phone"
  | "address"
  | "city"
  | "paymentMethod"
  | "proof",
  string
>>;

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function CheckoutForm({
  covers,
}: {
  /** slug → current coverImage from the live catalog (fixes stale carts). */
  covers?: Record<string, string>;
}) {
  const router = useRouter();
  const { items, subtotal, clear } = useCart();
  const cfg = useStoreConfig();
  const paymentConfig = usePaymentInstructions();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    instructions: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // City-based delivery — recomputed automatically whenever the city changes.
  const deliveryZone = form.city ? zoneForCity(form.city) : null;
  const deliveryCharge = form.city ? chargeForCity(form.city, cfg.deliveryCharges) : null;
  const total = subtotal + (deliveryCharge ?? 0);

  // Single payment method (bank transfer) — preselect it once loaded.
  useEffect(() => {
    if (!paymentMethod && paymentConfig.paymentMethods.length === 1) {
      setPaymentMethod(paymentConfig.paymentMethods[0].id);
    }
  }, [paymentConfig.paymentMethods, paymentMethod]);

  const idempotencyKey = useMemo(() => {
    if (typeof window === "undefined") return "";
    const existing = sessionStorage.getItem("dg-idem-key");
    if (existing) return existing;
    const key = crypto.randomUUID();
    sessionStorage.setItem("dg-idem-key", key);
    return key;
  }, []);

  const setField = (name: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const onPickFile = (file: File | null | undefined) => {
    if (!file) return;
    if (!PROOF_TYPES.includes(file.type)) {
      setProofError("Payment proof must be a JPG, PNG, or WEBP image.");
      setProof(null);
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      setProofError("Payment proof must be 5 MB or smaller.");
      setProof(null);
      return;
    }
    setProofError(null);
    setErrors((e) => ({ ...e, proof: undefined }));
    setProof(file);
  };

  const validate = (): boolean => {
    const next: Errors = {};
    if (form.fullName.trim().length < 2)
      next.fullName = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = "Please enter a valid email address.";
    if (!/^[+\d][\d\s-]{6,19}$/.test(form.phone.trim()))
      next.phone = "Please enter a valid phone number.";
    if (form.address.trim().length < 10)
      next.address = "Please enter your complete delivery address.";
    if (form.city.trim().length < 2)
      next.city = "Please select your delivery city.";
    if (!paymentMethod) next.paymentMethod = "Please select a payment method.";
    if (!proof) next.proof = "Please upload your payment screenshot.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);
    if (items.length === 0) return;
    if (!validate()) {
      setSubmitError("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append("paymentMethod", paymentMethod);
      fd.append("idempotencyKey", idempotencyKey);
      fd.append(
        "items",
        JSON.stringify(
          items.map((i) => ({
            slug: i.slug,
            size: i.size,
            color: i.color,
            variantId: i.variantId,
            qty: i.qty,
            customRequest: i.customRequest || undefined,
          })),
        ),
      );
      if (proof) fd.append("proof", proof);

      const res = await fetch("/api/orders", { method: "POST", body: fd });
      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      sessionStorage.setItem(
        "dg-last-order",
        JSON.stringify({
          orderNumber: data.orderNumber,
          createdAt: data.createdAt,
          status: data.status,
          items: data.items,
          subtotal: data.subtotal,
          deliveryCharge: data.deliveryCharge,
          total: data.total,
          paymentMethod: data.paymentMethod,
          customerName: form.fullName,
          customerEmail: form.email,
        }),
      );
      sessionStorage.removeItem("dg-idem-key");
      clear();
      router.push("/order/confirmed");
    } catch {
      setSubmitError(
        "Network error — your order was not submitted. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-sm border border-dashed border-mauve/60 bg-rose/40 px-6 py-16 text-center">
        <p className="font-serif text-2xl text-ink">Your cart is empty</p>
        <p className="mt-2 text-sm text-ink-soft">
          Add a piece before heading to checkout.
        </p>
        <Link href="/collections" className="btn-primary mt-7">
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
      <div className="space-y-10">
        <section aria-labelledby="checkout-delivery">
          <h2 id="checkout-delivery" className="font-serif text-2xl text-ink">
            Delivery details
          </h2>
          <span className="mt-2 block h-px w-8 bg-mauve" />

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="fullName" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Full name <span className="text-mauve-deep">*</span>
              </label>
              <input
                  id="fullName"
                  className="input-field"
                  autoComplete="name"
                  maxLength={100}
                  required
                  value={form.fullName}
                aria-required="true"
                aria-invalid={!!errors.fullName}
                aria-describedby={errors.fullName ? "err-fullName" : undefined}
                onChange={(e) => setField("fullName", e.target.value)}
              />
              {errors.fullName && (
                <p id="err-fullName" className="mt-1.5 text-sm text-[#a4433f]">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Email <span className="text-mauve-deep">*</span>
              </label>
              <input
                  id="email"
                  type="email"
                  className="input-field"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={form.email}
                aria-required="true"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "err-email" : undefined}
                onChange={(e) => setField("email", e.target.value)}
              />
              {errors.email && (
                <p id="err-email" className="mt-1.5 text-sm text-[#a4433f]">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Phone <span className="text-mauve-deep">*</span>
              </label>
              <input
                  id="phone"
                  type="tel"
                  className="input-field"
                  autoComplete="tel"
                  maxLength={20}
                  required
                  placeholder="+92 300 0000000"
                value={form.phone}
                aria-required="true"
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "err-phone" : undefined}
                onChange={(e) => setField("phone", e.target.value)}
              />
              {errors.phone && (
                <p id="err-phone" className="mt-1.5 text-sm text-[#a4433f]">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="address" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Complete address <span className="text-mauve-deep">*</span>
              </label>
              <input
                  id="address"
                  className="input-field"
                  autoComplete="street-address"
                  maxLength={500}
                  required
                  value={form.address}
                aria-required="true"
                aria-invalid={!!errors.address}
                aria-describedby={errors.address ? "err-address" : undefined}
                onChange={(e) => setField("address", e.target.value)}
              />
              {errors.address && (
                <p id="err-address" className="mt-1.5 text-sm text-[#a4433f]">
                  {errors.address}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="city" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                City <span className="text-mauve-deep">*</span>
              </label>
              <select
                id="city"
                className="input-field"
                autoComplete="address-level2"
                required
                value={form.city}
                aria-required="true"
                aria-invalid={!!errors.city}
                aria-describedby={
                  errors.city
                    ? "err-city"
                    : form.city
                      ? undefined
                      : "city-hint"
                }
                onChange={(e) => setField("city", e.target.value)}
              >
                <option value="">Select your city</option>
                {DELIVERY_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {!form.city && (
                <p id="city-hint" className="mt-1.5 text-xs text-taupe">
                  Karachi {formatPrice(cfg.deliveryCharges.karachi)} · outside
                  Karachi {formatPrice(cfg.deliveryCharges.outsideKarachi)}
                </p>
              )}
              {errors.city && (
                <p id="err-city" className="mt-1.5 text-sm text-[#a4433f]">
                  {errors.city}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="instructions" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.18em] text-ink">
                Delivery instructions <span className="font-normal text-taupe">(optional)</span>
              </label>
              <input
                  id="instructions"
                  className="input-field"
                  maxLength={1000}
                  value={form.instructions}
                onChange={(e) => setField("instructions", e.target.value)}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="checkout-payment">
          <h2 id="checkout-payment" className="font-serif text-2xl text-ink">
            Payment <span className="text-mauve-deep">· online only</span>
          </h2>
          <span className="mt-2 block h-px w-8 bg-mauve" />

          <div className="mt-5 rounded-sm border border-mauve/60 bg-rose/50 p-4 text-sm leading-relaxed text-ink">
            <strong className="font-semibold">Online payment only.</strong>{" "}
            Cash on Delivery is not available. Transfer using the method below,
            then upload your payment screenshot for verification by the DG
            Closet team.
          </div>

          {paymentConfig.isPlaceholder && (
            <p className="mt-4 rounded-sm border border-dashed border-chocolate/40 bg-ivory-deep/60 p-4 text-xs leading-relaxed text-ink-soft">
              Placeholder configuration — the account details below will be
              replaced with DG Closet&apos;s real payment information before
              launch. No real credentials are shown.
            </p>
          )}

          <fieldset
            className="mt-5"
            aria-describedby={
              errors.paymentMethod ? "err-paymentMethod" : undefined
            }
          >
            <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Choose a payment method <span className="text-mauve-deep">*</span>
            </legend>
            <div className="mt-3 space-y-3">
              {paymentConfig.paymentMethods.map((method) => (
                <div
                  key={method.id}
                  className={`border p-4 transition-colors ${
                    paymentMethod === method.id
                      ? "border-mauve-deep bg-rose/40"
                      : "border-ink/15 bg-white"
                  }`}
                >
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      checked={paymentMethod === method.id}
                      onChange={() => {
                        setPaymentMethod(method.id);
                        setErrors((e) => ({ ...e, paymentMethod: undefined }));
                      }}
                      className="h-4 w-4 accent-[#8b5f77]"
                    />
                    <span className="text-sm font-medium uppercase tracking-[0.15em] text-ink">
                      {method.label}
                    </span>
                  </label>
                  {paymentMethod === method.id && (
                    <ul className="mt-3 space-y-1.5 border-t border-ink/10 pt-3">
                      {method.details.map((line) => (
                        <li key={line} className="font-mono text-xs text-ink-soft">
                          {line}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
            {errors.paymentMethod && (
              <p id="err-paymentMethod" className="mt-2 text-sm text-[#a4433f]">
                {errors.paymentMethod}
              </p>
            )}
          </fieldset>

          <div className="mt-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink">
              Payment screenshot <span className="text-mauve-deep">*</span>
            </p>

            {proof ? (
              <div className="mt-3 flex items-center gap-4 rounded-sm border border-mauve-deep/50 bg-white p-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-sm bg-ivory-deep">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={URL.createObjectURL(proof)}
                    alt="Payment proof preview"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink">{proof.name}</p>
                  <p className="text-xs text-taupe">
                    {(proof.size / 1024).toFixed(0)} KB · ready to upload
                  </p>
                </div>
                <div className="flex shrink-0 gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs uppercase tracking-[0.15em] text-ink-soft transition-colors hover:text-mauve-deep"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProof(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="text-xs uppercase tracking-[0.15em] text-ink-soft transition-colors hover:text-[#a4433f]"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-describedby={
                  proofError || errors.proof ? "err-proof" : undefined
                }
                className="mt-3 block w-full rounded-full border border-dashed border-mauve bg-rose/30 px-4 py-8 text-center text-sm text-ink-soft transition-colors hover:border-mauve-deep hover:bg-rose/60"
              >
                Click to upload your payment screenshot
                <span className="mt-1 block text-xs text-taupe">
                  JPG, PNG, or WEBP · max 5 MB
                </span>
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              className="sr-only"
              aria-required="true"
              aria-label="Payment proof screenshot"
              onChange={(e) => onPickFile(e.target.files?.[0])}
            />

            {(proofError || errors.proof) && (
              <p id="err-proof" className="mt-2 text-sm text-[#a4433f]">
                {proofError ?? errors.proof}
              </p>
            )}
            {proof && (
              <p className="mt-2 text-xs text-mauve-deep">
                Proof attached. You can replace it before submitting.
              </p>
            )}
          </div>
        </section>
      </div>

      <aside className="h-fit rounded-sm border-2 border-mauve-deep bg-ivory-deep/60 p-6 lg:sticky lg:top-28">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-ink">
          Order summary
        </p>
        <span className="mt-2 block h-px w-8 bg-mauve" />

        <ul className="mt-5 space-y-4">
          {items.map((item) => (
            <li key={item.key} className="flex gap-3">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-sm bg-white">
                {covers?.[item.slug] || item.coverImage ? (
                  <Image
                    src={covers?.[item.slug] || item.coverImage}
                    alt={item.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center font-serif text-sm text-taupe">
                    {item.name.charAt(0)}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif text-base text-ink">{item.name}</p>
                <p className="text-xs text-taupe">
                  {item.size} · {item.color || "—"} · ×{item.qty}
                </p>
                {item.customRequest && (
                  <p className="mt-0.5 text-xs leading-relaxed text-mauve-deep">
                    Custom colour: {item.customRequest}
                  </p>
                )}
              </div>
              <p className="shrink-0 text-sm text-ink-soft">
                {formatPrice(item.price === null ? null : item.price * item.qty)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-5 space-y-3 border-t border-ink/10 pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Subtotal</dt>
            <dd>{formatPrice(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">
              Delivery
              {deliveryZone && (
                <span className="block text-xs text-taupe">{zoneLabel(deliveryZone)}</span>
              )}
            </dt>
            <dd className="text-right text-taupe">
              {deliveryCharge !== null ? (
                formatPrice(deliveryCharge)
              ) : (
                <span className="text-xs">Select your city</span>
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-ink/10 pt-3">
            <dt className="font-medium text-ink">Total</dt>
            <dd className="font-medium text-ink">
              {deliveryCharge !== null
                ? formatPrice(total)
                : `${formatPrice(subtotal)} + delivery`}
            </dd>
          </div>
        </dl>

        {deliveryCharge === null && (
          <p className="mt-3 text-xs leading-relaxed text-taupe">
            Delivery: Karachi {formatPrice(cfg.deliveryCharges.karachi)} ·
            Outside Karachi {formatPrice(cfg.deliveryCharges.outsideKarachi)} —
            added automatically once you select your city.
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary mt-6 w-full disabled:opacity-50"
        >
          {submitting ? (
            <span className="inline-flex items-center justify-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="animate-spin" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.3" />
                <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              Placing order…
            </span>
          ) : (
            "Place order"
          )}
        </button>

        {submitError && (
          <p aria-live="assertive" className="mt-3 text-sm text-[#a4433f]">
            {submitError}
          </p>
        )}

        <p className="mt-4 text-xs leading-relaxed text-taupe">
          Your order is created as <em>payment pending verification</em>. It is
          confirmed after the DG Closet team reviews your payment screenshot.
        </p>
      </aside>
    </form>
  );
}
