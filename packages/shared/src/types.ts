import type { z } from "zod";
import type {
  apiErrorCodeSchema,
  apiErrorResponseSchema,
  bootstrapResponseSchema,
  bootstrapSuccessResponseSchema,
  clientCommandSchema,
  healthResponseSchema,
  healthSuccessResponseSchema,
  marketSymbolItemSchema,
  marketSymbolSchema,
  serverEventSchema,
  systemStatusResponseSchema,
  systemStatusSuccessResponseSchema,
  tickerSnapshotSchema,
  wsErrorCodeSchema,
} from "./schemas";

export type MarketSymbol = z.infer<typeof marketSymbolSchema>;

export type TickerSnapshot = z.infer<typeof tickerSnapshotSchema>;

export type ClientCommand = z.infer<typeof clientCommandSchema>;

export type ServerEvent = z.infer<typeof serverEventSchema>;

export type WsErrorCode = z.infer<typeof wsErrorCodeSchema>;

export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;

export type MarketSymbolItem = z.infer<typeof marketSymbolItemSchema>;

export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;

export type BootstrapSuccessResponse = z.infer<typeof bootstrapSuccessResponseSchema>;

export type BootstrapResponse = z.infer<typeof bootstrapResponseSchema>;

export type HealthSuccessResponse = z.infer<typeof healthSuccessResponseSchema>;

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export type SystemStatusSuccessResponse = z.infer<typeof systemStatusSuccessResponseSchema>;

export type SystemStatusResponse = z.infer<typeof systemStatusResponseSchema>;
