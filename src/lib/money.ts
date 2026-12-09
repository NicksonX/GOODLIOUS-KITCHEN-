// All money is stored and calculated as integer kobo (₦1 = 100 kobo).

const whole = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0, maximumFractionDigits: 0 });

export function formatNaira(kobo: number): string {
  return whole.format(Math.round(kobo) / 100);
}

/** Parse a naira amount typed by a person ("15,000") into kobo. */
export function nairaToKobo(input: string): number | null {
  const clean = input.replace(/[\s,₦]/g, "");
  if (clean === "" || !/^\d{1,12}(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}
