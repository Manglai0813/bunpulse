import { describe, expect, test } from "bun:test";
import { buildConnectionBadgeViewModel } from "../../../apps/web/src/components/ui/ConnectionBadge";
import { enMessages, jaMessages } from "../../../apps/web/src/i18n";

describe("ConnectionBadge", () => {
  test("open状態を接続済み表示へ変換する", () => {
    expect(buildConnectionBadgeViewModel("open", jaMessages)).toEqual({
      label: "接続済み",
      toneClassName: "bg-[#88D498] text-[#111111]",
    });
  });

  test("error状態を接続異常表示へ変換する", () => {
    expect(buildConnectionBadgeViewModel("error", jaMessages)).toEqual({
      label: "接続異常",
      toneClassName: "bg-[#FF6B6B] text-[#111111]",
    });
  });

  test("en状態を英語表示へ変換する", () => {
    expect(buildConnectionBadgeViewModel("open", enMessages).label).toBe("Connected");
  });
});
