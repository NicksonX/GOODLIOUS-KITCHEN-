import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import { AddressManager } from "./address-manager";

export const metadata: Metadata = { title: "Addresses" };

export default async function AddressesPage() {
  const user = await requireUser("/account/addresses");
  return (
    <div>
      <h1 className="display text-4xl">Saved addresses</h1>
      <p className="mt-2 text-muted">Pick one at checkout in a tap. New delivery addresses are saved here automatically.</p>
      <div className="mt-6">
        <AddressManager addresses={user.addresses} />
      </div>
    </div>
  );
}
