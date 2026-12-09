import type { Metadata } from "next";
import { MenuView } from "./menu-view";

export const metadata: Metadata = {
  title: "Menu",
  description: "Jollof, fried rice, egusi, suya, small chops and drinks from Goodlicious Kitchen, delivered across Port Harcourt.",
};

export default function MenuPage() {
  return <MenuView />;
}
