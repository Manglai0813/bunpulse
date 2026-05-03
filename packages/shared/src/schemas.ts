import { z } from "zod";

export const marketSymbolSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{3,20}$/);

export const tickerSnapshotSchema = z.object({
  symbol: marketSymbolSchema,
  price: z.string().regex(/^\d+(\.\d+)?$/),
  changePercent: z.string().regex(/^-?\d+(\.\d+)?$/),
  timestamp: z.number().int().positive(),
});

export const clientCommandSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("subscribe"),
    symbol: marketSymbolSchema,
  }),
  z.object({
    action: z.literal("unsubscribe"),
    symbol: marketSymbolSchema,
  }),
  z.object({
    action: z.literal("ping"),
    timestamp: z.number().int().positive(),
  }),
]);

export const wsErrorCodeSchema = z.enum([
  "INVALID_JSON",
  "INVALID_MESSAGE",
  "SYMBOL_NOT_ALLOWED",
  "SUBSCRIPTION_LIMIT_EXCEEDED",
  "INTERNAL_ERROR",
]);

export const apiErrorCodeSchema = z.enum([
  "INTERNAL_ERROR",
  "BOOTSTRAP_LOAD_FAILED",
  "CONFIG_INVALID",
  "REDIS_UNAVAILABLE",
]);

export const serverEventSchema = z.discriminatedUnion("event", [
  z.object({
    event: z.literal("ticker_update"),
    data: tickerSnapshotSchema,
  }),
  z.object({
    event: z.literal("subscribed"),
    symbol: marketSymbolSchema,
  }),
  z.object({
    event: z.literal("unsubscribed"),
    symbol: marketSymbolSchema,
  }),
  z.object({
    event: z.literal("pong"),
    timestamp: z.number().int().positive(),
  }),
  z.object({
    event: z.literal("source_status"),
    source: z.literal("binance"),
    status: z.enum(["up", "down"]),
    timestamp: z.number().int().positive(),
  }),
  z.object({
    event: z.literal("error"),
    code: wsErrorCodeSchema,
    message: z.string().min(1),
  }),
]);

export const marketSymbolItemSchema = z.object({
  symbol: marketSymbolSchema,
  displayName: z.string().min(1).max(80),
});

export const buildApiSuccessResponseSchema = <TData extends z.ZodTypeAny>(dataSchema: TData) =>
  z.object({
    success: z.literal(true),
    data: dataSchema,
  });

export const apiErrorResponseSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: apiErrorCodeSchema,
    message: z.string().min(1),
  }),
});

export const bootstrapResponseDataSchema = z.object({
  symbols: z.array(marketSymbolItemSchema),
  snapshots: z.array(tickerSnapshotSchema),
});

export const healthResponseDataSchema = z.object({
  ok: z.literal(true),
  service: z.string().min(1),
});

export const systemStatusResponseDataSchema = z.object({
  wsClientCount: z.number().int().nonnegative(),
  activeSymbolsCount: z.number().int().nonnegative(),
  allowedSymbolsCount: z.number().int().nonnegative(),
  databaseEnabled: z.boolean(),
  redisEnabled: z.boolean(),
  redisSubscriberEnabled: z.boolean(),
  sourceStatus: z
    .object({
      event: z.literal("source_status"),
      source: z.literal("binance"),
      status: z.enum(["up", "down"]),
      timestamp: z.number().int().positive(),
    })
    .nullable(),
  bootstrapConfigError: apiErrorCodeSchema.nullable(),
  bootstrapRequireRedis: z.boolean(),
});

export const bootstrapSuccessResponseSchema = buildApiSuccessResponseSchema(
  bootstrapResponseDataSchema,
);

export const bootstrapResponseSchema = z.discriminatedUnion("success", [
  bootstrapSuccessResponseSchema,
  apiErrorResponseSchema,
]);

export const healthSuccessResponseSchema = buildApiSuccessResponseSchema(healthResponseDataSchema);

export const healthResponseSchema = z.discriminatedUnion("success", [
  healthSuccessResponseSchema,
  apiErrorResponseSchema,
]);

export const systemStatusSuccessResponseSchema = buildApiSuccessResponseSchema(
  systemStatusResponseDataSchema,
);

export const systemStatusResponseSchema = z.discriminatedUnion("success", [
  systemStatusSuccessResponseSchema,
  apiErrorResponseSchema,
]);
