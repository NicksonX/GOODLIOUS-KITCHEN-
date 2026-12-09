import type { Metadata } from "next";
import { ownerRead } from "@/lib/db/repo/admin";
import { MenuManager } from "./menu-manager";

export const metadata: Metadata = { title: "Menu" };

export default async function AdminMenuPage() {
  return (
    <div>
      <h1 className="display text-4xl sm:text-5xl">Menu</h1>
      <p className="mt-1 text-muted">Switch dishes off when they run out and change prices. Customers see changes straight away.</p>
      <div className="mt-6">
        <MenuManager overrides={(await ownerRead()).settings.menu} />
      </div>
    </div>
  );
}
