import { describe, expect, test } from "bun:test";
import { defaultLocale, parseLocale } from "../../../apps/web/src/i18n";

describe("i18n locale", () => {
  test("対応localeをそのまま返す", () => {
    expect(parseLocale("ja")).toBe("ja");
    expect(parseLocale("en")).toBe("en");
  });

  test("未対応localeは既定localeへ戻す", () => {
    expect(parseLocale("fr")).toBe(defaultLocale);
    expect(parseLocale(null)).toBe(defaultLocale);
  });
});
