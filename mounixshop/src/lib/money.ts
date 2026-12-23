
export function formatMoney(cents: number, currency = "USD", locale = "ar"): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-DZ" : "en-US", {
    style: "currency", currency, minimumFractionDigits: 2,
  }).format(cents / 100);
}
