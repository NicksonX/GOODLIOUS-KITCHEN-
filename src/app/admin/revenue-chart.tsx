"use client";

import { useState } from "react";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";

type Day = { date: string; label: string; kobo: number; orders: number };

const BAR = "#178a56"; // validated: lightness, chroma and contrast pass on white

function niceMax(v: number) {
  if (v <= 0) return 100_00;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil(v / p / 2) * 2 * p;
}

/** Daily revenue, single series: no legend (the title names it), hover tooltip per column, table view. */
export function RevenueChart({ days }: { days: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = niceMax(Math.max(...days.map((d) => d.kobo)));
  const ticks = [0, 0.5, 1].map((f) => Math.round(max * f));
  const last = days.length - 1;

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-extrabold">Revenue, last 14 days</h2>
          <p className="text-sm text-muted">Delivered and active orders, excluding cancelled</p>
        </div>
        <button type="button" onClick={() => setTable((t) => !t)} className="rounded-full bg-cream-100 px-3 py-1.5 text-xs font-bold hover:bg-cream-200" aria-pressed={table}>
          {table ? "Chart" : "Table"}
        </button>
      </div>

      {table ? (
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-2 font-bold">Day</th>
              <th className="py-2 text-right font-bold">Orders</th>
              <th className="py-2 text-right font-bold">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {days.map((d) => (
              <tr key={d.date}>
                <td className="py-2">{d.label}</td>
                <td className="py-2 text-right tabular-nums">{d.orders}</td>
                <td className="py-2 text-right font-bold tabular-nums">{formatNaira(d.kobo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="mt-6 flex gap-3">
          <div className="relative w-12 shrink-0 text-right text-[0.7rem] text-muted" aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `calc(${(t / max) * 100}% - 0px)` }}>
                {t === 0 ? "₦0" : `₦${Math.round(t / 100_000)}k`}
              </span>
            ))}
          </div>
          <div className="relative h-56 flex-1" role="img" aria-label={`Daily revenue for the last 14 days. Today ${formatNaira(days[last].kobo)}.`}>
            {ticks.map((t) => (
              <div key={t} className={cn("absolute inset-x-0 border-t", t === 0 ? "border-ink/25" : "border-dashed border-line")} style={{ bottom: `${(t / max) * 100}%` }} />
            ))}
            <div className="absolute inset-0 flex items-end">
              {days.map((d, i) => {
                const h = (d.kobo / max) * 100;
                return (
                  <div key={d.date} className="relative flex h-full flex-1 items-end justify-center" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${d.label}: ${formatNaira(d.kobo)}, ${d.orders} orders`}>
                    <div className="w-[min(24px,70%)] rounded-t-[4px] transition-opacity" style={{ height: `${Math.max(h, d.kobo ? 1 : 0)}%`, background: BAR, opacity: hover === null || hover === i ? 1 : 0.45 }} />
                    {i === last && hover === null && d.kobo > 0 && (
                      <span className="absolute right-0 whitespace-nowrap text-[0.7rem] font-extrabold text-ink" style={{ bottom: `calc(${h}% + 4px)` }}>
                        {formatNaira(d.kobo)}
                      </span>
                    )}
                    {hover === i && (
                      <div className={cn("pointer-events-none absolute z-10 whitespace-nowrap rounded-xl bg-ink px-3 py-2 text-xs text-cream shadow-lift", i > days.length - 4 ? "right-0" : i < 3 ? "left-0" : "left-1/2 -translate-x-1/2")} style={{ bottom: `calc(${h}% + 8px)` }}>
                        <p className="font-bold">{d.label}</p>
                        <p>
                          {formatNaira(d.kobo)} · {d.orders} orders
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {!table && (
        <div className="ml-[3.75rem] mt-2 flex text-[0.7rem] text-muted" aria-hidden>
          {days.map((d, i) => (
            <span key={d.date} className={cn("min-w-0 flex-1 whitespace-nowrap text-center", i === last && "text-right", ((i % 2 === 1 && i !== last) || i === last - 1) && "max-sm:invisible")}>
              {i === last ? "Today" : d.label.split(" ")[0].replace(/[,.]/g, "")}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
