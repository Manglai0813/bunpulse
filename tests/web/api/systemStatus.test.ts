import { describe, expect, test } from "bun:test";
import { parseSystemStatusResponse } from "../../../apps/web/src/api/systemStatus";

describe("parseSystemStatusResponse", () => {
  test("有効なsystem status応答を受け入れる", () => {
    const response = parseSystemStatusResponse({
      success: true,
      data: {
        wsClientCount: 1,
        activeSymbolsCount: 2,
        allowedSymbolsCount: 2,
        databaseEnabled: true,
        redisEnabled: true,
        redisSubscriberEnabled: true,
        sourceStatus: {
          event: "source_status",
          source: "binance",
          status: "up",
          timestamp: 1713433821000,
        },
        bootstrapConfigError: null,
        bootstrapRequireRedis: false,
      },
    });

    expect(response.data.sourceStatus?.status).toBe("up");
  });

  test("不正なsystem status応答を拒否する", () => {
    expect(() =>
      parseSystemStatusResponse({
        success: true,
        data: {
          wsClientCount: -1,
          activeSymbolsCount: 0,
          allowedSymbolsCount: 2,
          databaseEnabled: true,
          redisEnabled: true,
          redisSubscriberEnabled: true,
          sourceStatus: null,
          bootstrapConfigError: null,
          bootstrapRequireRedis: false,
        },
      }),
    ).toThrow("Invalid system status response");
  });

  test("api error応答を例外へ変換する", () => {
    expect(() =>
      parseSystemStatusResponse({
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Failed to load system status",
        },
      }),
    ).toThrow("Failed to load system status");
  });
});
