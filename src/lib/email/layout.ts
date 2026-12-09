import { site } from "@/config/site";
import { env } from "@/lib/env";

/**
 * Email building blocks. Plain tables and inline styles, because that's what
 * Gmail, Outlook and phone mail apps all render the same way.
 */

export const C = {
  cream: "#FFF8EE",
  cream100: "#FCEFD9",
  red: "#D42A1E",
  green: "#0F3D2E",
  greenSoft: "#DFECE3",
  gold: "#F2B53A",
  ink: "#1C1712",
  muted: "#6C5F53",
  line: "#ECDCC0",
};

const FONT = "'Plus Jakarta Sans','Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function siteUrl(path = ""): string {
  const base = (process.env.SITE_URL || env.siteUrl).replace(/\/$/, "");
  return `${base}${path}`;
}

export function esc(s: string | number | null | undefined): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function button(label: string, href: string, tone: "red" | "green" | "light" = "red"): string {
  const bg = tone === "red" ? C.red : tone === "green" ? C.green : C.cream100;
  const fg = tone === "light" ? C.ink : "#FFFFFF";
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 4px"><tr><td style="border-radius:999px;background:${bg}">
<a href="${esc(href)}" style="display:inline-block;padding:15px 30px;font-family:${FONT};font-size:16px;font-weight:800;color:${fg};text-decoration:none;border-radius:999px">${esc(label)}</a>
</td></tr></table>`;
}

export function p(html: string, style = ""): string {
  return `<p style="margin:0 0 14px;font-family:${FONT};font-size:16px;line-height:1.6;color:${C.ink};${style}">${html}</p>`;
}

export function small(html: string): string {
  return `<p style="margin:0 0 8px;font-family:${FONT};font-size:13px;line-height:1.55;color:${C.muted}">${html}</p>`;
}

export function heading(text: string): string {
  return `<h2 style="margin:28px 0 12px;font-family:${FONT};font-size:13px;font-weight:800;letter-spacing:.02em;color:${C.muted}">${esc(text)}</h2>`;
}

/** Label/value rows: order number, date, address… */
export function facts(rows: Array<[string, string | null | undefined]>): string {
  const r = rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) => `<tr>
<td style="padding:10px 0;border-bottom:1px solid ${C.line};font-family:${FONT};font-size:14px;color:${C.muted};vertical-align:top;width:38%">${esc(k)}</td>
<td style="padding:10px 0;border-bottom:1px solid ${C.line};font-family:${FONT};font-size:14px;font-weight:700;color:${C.ink};text-align:right">${v}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${r}</table>`;
}

export type ReceiptLine = { qty: number; name: string; detail?: string; amount: string };

/** The itemised receipt: lines, then totals, the last one bold. */
export function receipt(lines: ReceiptLine[], totals: Array<[string, string, boolean?]>): string {
  const items = lines
    .map(
      (l) => `<tr>
<td style="padding:12px 0;border-bottom:1px solid ${C.line};font-family:${FONT};font-size:15px;color:${C.ink};vertical-align:top;width:34px"><span style="display:inline-block;min-width:22px;padding:2px 6px;border-radius:6px;background:${C.cream100};font-weight:800;font-size:13px;text-align:center">${l.qty}×</span></td>
<td style="padding:12px 8px;border-bottom:1px solid ${C.line};font-family:${FONT};font-size:15px;color:${C.ink};vertical-align:top"><strong>${esc(l.name)}</strong>${l.detail ? `<br><span style="font-size:13px;color:${C.muted}">${esc(l.detail)}</span>` : ""}</td>
<td style="padding:12px 0;border-bottom:1px solid ${C.line};font-family:${FONT};font-size:15px;font-weight:700;color:${C.ink};text-align:right;vertical-align:top;white-space:nowrap">${esc(l.amount)}</td></tr>`,
    )
    .join("");
  const sums = totals
    .map(
      ([k, v, strong]) => `<tr>
<td colspan="2" style="padding:${strong ? "14px" : "6px"} 0 ${strong ? "0" : "6px"};font-family:${FONT};font-size:${strong ? "18px" : "14px"};font-weight:${strong ? 800 : 500};color:${strong ? C.ink : C.muted};${strong ? `border-top:2px solid ${C.ink};` : ""}">${esc(k)}</td>
<td style="padding:${strong ? "14px" : "6px"} 0 ${strong ? "0" : "6px"};font-family:${FONT};font-size:${strong ? "18px" : "14px"};font-weight:800;color:${C.ink};text-align:right;white-space:nowrap;${strong ? `border-top:2px solid ${C.ink};` : ""}">${esc(v)}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${items}<tr><td colspan="3" style="height:8px"></td></tr>${sums}</table>`;
}

/** Order progress like the delivery apps: four dots, done ones filled. */
export function progress(steps: string[], current: number, stopped = false): string {
  const cells = steps
    .map((s, i) => {
      const done = i <= current && !stopped;
      const dot = done ? C.red : C.line;
      return `<td align="center" style="width:${100 / steps.length}%;vertical-align:top;padding:0 2px">
<div style="height:6px;border-radius:6px;background:${dot}"></div>
<div style="margin-top:8px;font-family:${FONT};font-size:12px;font-weight:${i === current ? 800 : 600};color:${done ? C.ink : C.muted}">${esc(s)}</div></td>`;
    })
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 6px"><tr>${cells}</tr></table>`;
}

/** Soft box for a note or instruction. */
export function callout(html: string, tone: "gold" | "green" | "red" = "gold"): string {
  const bg = tone === "gold" ? "#FFF0CC" : tone === "green" ? C.greenSoft : "#FDE3DC";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0"><tr><td style="padding:16px 18px;border-radius:14px;background:${bg};font-family:${FONT};font-size:14px;line-height:1.55;color:${C.ink}">${html}</td></tr></table>`;
}

/**
 * The frame every email shares: logo bar, a coloured hero with the headline,
 * the white card, help line and footer.
 */
export function layout(o: { preheader: string; eyebrow?: string; title: string; intro?: string; hero?: "green" | "red" | "cream"; body: string; why: string }): string {
  const heroBg = o.hero === "red" ? C.red : o.hero === "cream" ? C.cream100 : C.green;
  const heroFg = o.hero === "cream" ? C.ink : "#FFFFFF";
  const heroSub = o.hero === "cream" ? C.muted : "rgba(255,255,255,.82)";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(o.title)}</title></head>
<body style="margin:0;padding:0;background:${C.cream}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.cream}"><tr><td align="center" style="padding:24px 12px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
<tr><td style="padding:0 6px 18px">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
  <td style="vertical-align:middle"><img src="${siteUrl("/brand/icon-192.png")}" width="40" height="40" alt="" style="display:block;border-radius:999px"></td>
  <td style="vertical-align:middle;padding-left:10px;font-family:${FONT};font-size:22px;font-weight:800;color:${C.red};letter-spacing:-.02em">${esc(site.name)}</td>
  </tr></table>
</td></tr>
<tr><td style="border-radius:24px;overflow:hidden;background:#FFFFFF">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
  <tr><td style="background:${heroBg};padding:34px 32px 30px;border-radius:24px 24px 0 0">
    ${o.eyebrow ? `<div style="font-family:${FONT};font-size:13px;font-weight:800;color:${o.hero === "cream" ? C.red : C.gold};margin-bottom:10px">${esc(o.eyebrow)}</div>` : ""}
    <h1 style="margin:0;font-family:Georgia,'Fraunces',serif;font-size:32px;line-height:1.15;font-weight:700;color:${heroFg}">${esc(o.title)}</h1>
    ${o.intro ? `<p style="margin:12px 0 0;font-family:${FONT};font-size:16px;line-height:1.55;color:${heroSub}">${o.intro}</p>` : ""}
  </td></tr>
  <tr><td style="padding:28px 32px 32px">${o.body}</td></tr>
  </table>
</td></tr>
<tr><td style="padding:22px 8px 0">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:18px 20px;border-radius:18px;background:#FFFFFF;font-family:${FONT};font-size:14px;line-height:1.55;color:${C.ink}">
  <strong>Need help?</strong> Reply to this email, call <a href="${esc(site.phoneHref)}" style="color:${C.red};font-weight:700;text-decoration:none">${esc(site.phone)}</a> or visit our <a href="${siteUrl("/support")}" style="color:${C.red};font-weight:700;text-decoration:none">Help Centre</a>.
  </td></tr></table>
</td></tr>
<tr><td style="padding:22px 14px 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${C.muted};text-align:center">
  ${esc(site.name)} · ${esc(site.kitchen.address)}<br>${esc(site.hours)}<br>
  <a href="${siteUrl("/menu")}" style="color:${C.muted}">Order food</a> &nbsp;·&nbsp; <a href="${siteUrl("/catering")}" style="color:${C.muted}">Event catering</a> &nbsp;·&nbsp; <a href="${siteUrl("/account")}" style="color:${C.muted}">My account</a><br><br>
  ${esc(o.why)}
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}
