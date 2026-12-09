import type { Metadata } from "next";
import { FoodImage } from "@/components/ui";
import { photoList } from "@/config/photos";

export const metadata: Metadata = { title: "Photo credits" };

export default function CreditsPage() {
  return (
    <div className="wrap max-w-5xl py-10">
      <h1 className="display text-5xl">Photo credits</h1>
      <p className="mt-3 max-w-2xl text-muted">These are stock photos, used under the Pexels and Unsplash licences. Replace them with photos of your own food before launch.</p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {photoList.map((p) => (
          <li key={p.id} className="card flex items-center gap-3 p-3">
            <FoodImage id={p.id} sizes="56px" className="h-14 w-14 shrink-0 rounded-xl" />
            <div className="min-w-0 text-sm">
              <p className="truncate font-bold">{p.alt}</p>
              <p className="truncate text-muted">
                {p.photographer ? `${p.photographer} · ` : ""}
                <a href={p.source} target="_blank" rel="noreferrer" className="underline">
                  {p.provider}
                </a>{" "}
                · {p.license}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
