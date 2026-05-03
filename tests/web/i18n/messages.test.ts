import { describe, expect, test } from "bun:test";
import { enMessages, jaMessages, messagesByLocale } from "../../../apps/web/src/i18n";

const collectKeys = (value: unknown, prefix = ""): string[] => {
  if (!value || typeof value !== "object") return [prefix];

  return Object.entries(value).flatMap(([key, nestedValue]) =>
    collectKeys(nestedValue, prefix ? `${prefix}.${key}` : key),
  );
};

describe("i18n messages", () => {
  test("jaとenは同じキー構造を持つ", () => {
    expect(collectKeys(enMessages).sort()).toEqual(collectKeys(jaMessages).sort());
  });

  test("localeごとにmessagesを取得できる", () => {
    expect(messagesByLocale.ja.connection.open).toBe("接続済み");
    expect(messagesByLocale.en.connection.open).toBe("Connected");
    expect(messagesByLocale.ja.emptyState.wsReconnectTitle).toBe("WebSocket再接続中");
    expect(messagesByLocale.en.emptyState.wsReconnectTitle).toBe("WebSocket reconnecting");
  });
});
