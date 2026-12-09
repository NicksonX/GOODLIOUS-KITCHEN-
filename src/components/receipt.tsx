import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";
import { PrintButton } from "./print-button";

/**
 * Printable receipt, shaped like the ones the delivery apps send: brand, a
 * stamp, the facts, the lines, the totals. "Download PDF" uses the browser's
 * Save as PDF, so there's nothing to install.
 */

export type ReceiptRow = { qty?: number; name: string; detail?: string; amount: string };

export function ReceiptPage({
  backHref,
  backLabel,
  kind,
  stamp,
  facts,
  billTo,
  rows,
  totals,
  note,
  footer,
}: {
  backHref: string;
  backLabel: string;
  kind: string;
  stamp: { label: string; tone: "paid" | "due" | "void" | "info" };
  facts: Array<[string, string]>;
  billTo: Array<string | undefined>;
  rows: ReceiptRow[];
  totals: Array<[string, string, boolean?]>;
  note?: React.ReactNode;
  footer?: string;
}) {
  return (
    <div className="wrap max-w-2xl py-6 print:max-w-none print:p-0 sm:py-10">
      <div className="mb-5 flex items-center justify-between gap-3 print:hidden">
        <Link href={backHref} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold shadow-card transition hover:bg-cream-100">
          <ArrowLeft className="h-4 w-4" /> {backLabel}
        </Link>
        <PrintButton />
      </div>

      <article data-receipt className="relative overflow-hidden rounded-[1.75rem] bg-white shadow-lift print:rounded-none print:shadow-none">
        <header className="flex items-start justify-between gap-4 bg-green px-6 py-6 text-cream sm:px-8 print:bg-white print:text-ink">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/goodlicious-icon.svg" alt="" className="h-11 w-11 rounded-full bg-white p-0.5" />
            <div>
              <p className="text-xl font-extrabold tracking-tight">{site.name}</p>
              <p className="text-xs opacity-75">{site.kitchen.address}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold opacity-75">{kind}</p>
            <p className="display text-3xl leading-none">Receipt</p>
          </div>
        </header>

        <div className="px-6 py-6 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            <span
              className={cn(
                "-rotate-6 rounded-xl border-[3px] px-3 py-1 text-lg font-black tracking-wide",
                stamp.tone === "paid" && "border-green text-green",
                stamp.tone === "due" && "border-red text-red",
                stamp.tone === "void" && "border-muted text-muted",
                stamp.tone === "info" && "border-gold text-ink",
              )}
            >
              {stamp.label}
            </span>
          </div>

          <div className="mt-6 rounded-2xl bg-cream px-4 py-3 text-sm print:border print:border-line print:bg-white">
            <p className="text-xs font-bold text-muted">Billed to</p>
            {billTo.filter(Boolean).map((l, i) => (
              <p key={i} className={i === 0 ? "font-extrabold" : "text-muted"}>
                {l}
              </p>
            ))}
          </div>

          <table className="mt-6 w-full text-sm">
            <thead>
              <tr className="border-b-2 border-ink text-left text-xs text-muted">
                <th className="pb-2 font-bold">Item</th>
                <th className="pb-2 text-right font-bold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-line align-top">
                  <td className="py-3 pr-3">
                    <span className="font-bold">
                      {r.qty != null && <span className="mr-1.5 inline-block rounded-md bg-cream-100 px-1.5 text-xs font-extrabold">{r.qty}×</span>}
                      {r.name}
                    </span>
                    {r.detail && <span className="mt-0.5 block text-xs text-muted">{r.detail}</span>}
                  </td>
                  <td className="whitespace-nowrap py-3 text-right font-bold">{r.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="ml-auto mt-4 max-w-xs space-y-1.5 text-sm">
            {totals.map(([k, v, strong]) => (
              <div key={k} className={cn("flex justify-between gap-6", strong && "mt-2 border-t-2 border-ink pt-2 text-lg")}>
                <dt className={strong ? "font-extrabold" : "text-muted"}>{k}</dt>
                <dd className="font-extrabold">{v}</dd>
              </div>
            ))}
          </dl>

          {note && <div className="mt-6 rounded-2xl bg-gold-soft px-4 py-3 text-sm print:border print:border-line print:bg-white">{note}</div>}

          <footer className="mt-8 border-t border-dashed border-line pt-5 text-center text-xs leading-relaxed text-muted">
            <p className="text-sm font-extrabold text-ink">{footer ?? `Thank you for choosing ${site.name}!`}</p>
            <p className="mt-1">
              {site.phone} · {site.email}
            </p>
            <p>{site.hours}</p>
          </footer>
        </div>
        {/* torn-paper edge */}
        <div aria-hidden className="h-3 w-full bg-[radial-gradient(circle_at_8px_12px,var(--color-cream)_6px,transparent_6.5px)] bg-[length:16px_12px] print:hidden" />
      </article>
    </div>
  );
}
