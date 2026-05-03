import { describe, expect, test } from "bun:test";
import type { BootstrapRuntime } from "../../../apps/api/src/bootstrapRuntime";
import {
  handleHealthRequest,
  handleReadinessRequest,
} from "../../../apps/api/src/http/healthRoute";
import { buildApiErrorResponse, buildApiSuccessResponse } from "../../../packages/shared/src";

const createRuntime = (overrides: Partial<BootstrapRuntime> = {}): BootstrapRuntime => ({
  db: null,
  closeDatabase: null,
  redis: null,
  redisSubscriber: null,
  bootstrapConfigError: null,
  allowedSymbols: new Set(["BTCUSDT"]),
  emptyBootstrapResponse: buildApiSuccessResponse({
    symbols: [],
    snapshots: [],
  }),
  ...overrides,
});

describe("health routes", () => {
  test("healthは依存状態を返す", () => {
    const response = handleHealthRequest({
      runtime: createRuntime({
        redis: {
          status: "ready",
        } as BootstrapRuntime["redis"],
      }),
    });

    expect(response).toEqual({
      success: true,
      data: {
        ok: true,
        service: "bunpulse-api",
        databaseEnabled: false,
        redisEnabled: true,
        redisStatus: "ready",
        redisSubscriberEnabled: false,
        redisSubscriberStatus: null,
        bootstrapConfigError: null,
      },
    });
  });

  test("readinessは設定エラーがあればok falseを返す", () => {
    const response = handleReadinessRequest({
      runtime: createRuntime({
        bootstrapConfigError: buildApiErrorResponse("CONFIG_INVALID", "REDIS_URL is invalid"),
      }),
    });

    expect(response.data.ok).toBe(false);
    expect(response.data.bootstrapConfigError).toBe("CONFIG_INVALID");
  });
});
