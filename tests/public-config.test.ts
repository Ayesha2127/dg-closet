import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { GET as generalConfig } from "@/app/api/store-config/route";
import { GET as paymentInstructions } from "@/app/api/payment-instructions/route";

function writeStoreConfig() {
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "store-config.json"),
    JSON.stringify({
      currency: "PKR",
      deliveryCharges: { karachi: 500, outsideKarachi: 700 },
      contactEmail: "dgclosetofficial@gmail.com",
      bank: {
        bankName: "Test Bank",
        accountTitle: "Test Account",
        accountNumber: "123456789",
        iban: "TESTIBAN",
      },
    }),
  );
}

describe("public and checkout configuration separation", () => {
  beforeEach(writeStoreConfig);

  it("keeps bank instructions out of general public configuration", async () => {
    const res = await generalConfig();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.currency).toBe("PKR");
    expect(body.deliveryCharges).toEqual({ karachi: 500, outsideKarachi: 700 });
    expect(body.contactEmail).toBe("dgclosetofficial@gmail.com");
    expect(body.paymentMethods).toEqual([]);
    expect(JSON.stringify(body)).not.toContain("123456789");
    expect(JSON.stringify(body)).not.toContain("TESTIBAN");
  });

  it("provides the approved bank instructions to the legitimate checkout flow", async () => {
    const res = await paymentInstructions();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.isPlaceholder).toBe(false);
    expect(body.paymentMethods[0].id).toBe("bank");
    expect(JSON.stringify(body)).toContain("123456789");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });
});
