import type { Metadata } from "next";
import { ownerRead } from "@/lib/db/repo/admin";
import { SettingsPanel } from "./settings-panel";
import { WhatsAppSection } from "./whatsapp-section";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const s = (await ownerRead()).settings;
  return (
    <div>
      <h1 className="display text-4xl sm:text-5xl">Settings</h1>
      <div className="mt-6 space-y-5">
        <WhatsAppSection />
        <SettingsPanel accepting={s.acceptingOrders} announcement={s.announcement} />
      </div>
    </div>
  );
}
