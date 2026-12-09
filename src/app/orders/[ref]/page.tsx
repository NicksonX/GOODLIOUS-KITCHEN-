import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { ButtonLink, EmptyState } from "@/components/ui";
import { normalizeReference } from "@/lib/reference";
import { getUser } from "@/lib/session";
import { findOrderFor } from "@/lib/db/repo/orders";
import { OrderTracker } from "./order-tracker";

export const metadata: Metadata = { title: "Track your order", robots: { index: false } };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ placed?: string; paid?: string }> }) {
  const [{ ref: raw }, { placed, paid }] = await Promise.all([params, searchParams]);
  const ref = normalizeReference(raw);
  const user = await getUser();
  const order = ref ? await findOrderFor(ref, user) : null;
  if (!order) {
    return (
      <div className="wrap py-16">
        <EmptyState
          icon={<SearchX className="h-7 w-7" />}
          title="We can't show that order here"
          body="It may have been placed on another device. Look it up with the reference and the phone number you used."
          action={<ButtonLink href="/track">Find my order</ButtonLink>}
        />
      </div>
    );
  }
  return <OrderTracker order={order} justPlaced={placed === "1"} justPaid={paid === "1"} isOwner={user?.role === "owner"} />;
}
