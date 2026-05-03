import { Elysia } from "elysia";
import type { BootstrapRuntime } from "./bootstrapRuntime";
import type { ApiConfig } from "./config";
import { handleBootstrapRequest } from "./http/bootstrapRoute";
import { handleHealthRequest, handleReadinessRequest } from "./http/healthRoute";
import { handleSystemStatusRequest } from "./http/systemStatusRoute";
import { createWsHandlers } from "./ws/wsHandlers";
import type { createWsRuntime } from "./ws/wsRuntime";

export type ApiAppDependencies = {
  config: ApiConfig;
  runtime: BootstrapRuntime;
  wsRuntime: ReturnType<typeof createWsRuntime>;
};

// APIアプリケーションを構築する
export const createApiApp = ({ config, runtime, wsRuntime }: ApiAppDependencies) => {
  const wsHandlers = createWsHandlers(wsRuntime.connectionManager);

  return new Elysia()
    .onAfterHandle(({ set }) => {
      set.headers["Access-Control-Allow-Origin"] = config.webOrigin;
      set.headers["Access-Control-Allow-Methods"] = "GET,OPTIONS";
      set.headers["Access-Control-Allow-Headers"] = "Content-Type";
    })
    .options("/api/v1/market/bootstrap", () => new Response(null, { status: 204 }))
    .get("/health", () => handleHealthRequest({ runtime }))
    .get("/ready", () => handleReadinessRequest({ runtime }))
    .get("/api/v1/market/bootstrap", () => handleBootstrapRequest(config, runtime))
    .get("/api/v1/system/status", async () =>
      handleSystemStatusRequest({
        config,
        runtime,
        connectionManager: wsRuntime.connectionManager,
      }),
    )
    .ws("/ws", wsHandlers);
};
