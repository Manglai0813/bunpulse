import type { Locale } from "./locale";
import { enMessages } from "./messages/en";
import { jaMessagesShape } from "./messages/ja";

type DeepStringRecord<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : DeepStringRecord<T[K]>;
};

export type Messages = DeepStringRecord<typeof jaMessagesShape>;

export const jaMessages: Messages = jaMessagesShape;
export { enMessages };

export const messagesByLocale: Record<Locale, Messages> = {
  ja: jaMessages,
  en: enMessages,
};
