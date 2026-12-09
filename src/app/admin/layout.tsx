import type { Metadata } from "next";
import type { ReactNode } from "react";
import { adminCounts } from "@/lib/db/repo/admin";
import { requireOwner } from "@/lib/session";
import { AdminSidebar, AdminTopbar } from "./admin-nav";

export const metadata: Metadata = { title: { default: "Kitchen dashboard", template: "%s · Kitchen dashboard" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireOwner();
  const counts = await adminCounts();
  return (
    <div className="flex min-h-dvh bg-cream-100/60">
      <AdminSidebar counts={counts} name={user.name} />
      <div className="min-w-0 flex-1">
        <AdminTopbar counts={counts} name={user.name} />
        {/* Bottom padding keeps content clear of the phone tab bar. */}
        <div className="mx-auto max-w-[90rem] px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] [&_.grid>*]:min-w-0 pt-5 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </div>
    </div>
  );
}
