import type { Locale } from "./locale";
import type { Messages } from "./messages";

export const toIntlLocale = (locale: Locale) => (locale === "ja" ? "ja-JP" : "en-US");

export const formatPrice = (price: string, locale: Locale) =>
  Number(price).toLocaleString(toIntlLocale(locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });

export const formatTime = (timestamp: number, locale: Locale) =>
  new Intl.DateTimeFormat(toIntlLocale(locale), {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(timestamp));

export const formatSubscriptionCount = (current: number, total: number) =>
  `${current}/${total} symbols`;

export const formatClientStatus = (clients: number, active: number) =>
  `${clients} clients ${active} active`;

export const formatChartPointCount = (count: number, messages: Messages) =>
  `${count} points ${messages.chart.intervalSuffix}`;

export const formatSymbolTemplate = (template: string, symbol: string) =>
  template.replace("{symbol}", symbol);
