import type { Metadata } from "next";
import TrackView from "@/components/track/TrackView";

export const metadata: Metadata = {
  title: "Track my order",
  description: "Securely look up the status of your DG Closet order.",
  alternates: { canonical: "/track" },
};

export default function TrackOrderPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-14 sm:px-8">
      <p className="eyebrow">Order tracking</p>
      <h1 className="mt-3 font-serif text-4xl text-ink sm:text-5xl">Track my order</h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
        Enter your order number and the email address you used at checkout to
        view your order status securely.
      </p>
      <div className="mt-10">
        <TrackView />
      </div>
    </div>
  );
}
