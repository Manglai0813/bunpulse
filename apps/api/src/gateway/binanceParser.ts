import { tickerSnapshotSchema } from "@bunpulse/shared";
import { z } from "zod";

const binanceTickerSchema = z.object({
  s: z.string(),
  c: z.string(),
  P: z.string().optional(),
  o: z.string().optional(),
  E: z.number(),
});

const binanceCombinedStreamSchema = z.object({
  stream: z.string(),
  data: z.unknown(),
});

const toFixedPercent = (value: number) => value.toFixed(2);

const calculateChangePercent = (openPrice: string | undefined, closePrice: string) => {
  if (!openPrice) return null;

  const open = Number(openPrice);
  const close = Number(closePrice);
  if (!Number.isFinite(open) || !Number.isFinite(close) || open <= 0) return null;

  return toFixedPercent(((close - open) / open) * 100);
};

export const parseBinanceTicker = (rawJson: string) => {
  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(rawJson) as unknown;
  } catch {
    return null;
  }

  const parsedCombinedStream = binanceCombinedStreamSchema.safeParse(parsedJson);
  const tickerPayload = parsedCombinedStream.success ? parsedCombinedStream.data.data : parsedJson;
  const parsedTicker = binanceTickerSchema.safeParse(tickerPayload);
  if (!parsedTicker.success) return null;

  const changePercent =
    parsedTicker.data.P ?? calculateChangePercent(parsedTicker.data.o, parsedTicker.data.c);
  if (!changePercent) return null;

  const snapshot = {
    symbol: parsedTicker.data.s.toUpperCase(),
    price: parsedTicker.data.c,
    changePercent,
    timestamp: parsedTicker.data.E,
  };

  const parsedSnapshot = tickerSnapshotSchema.safeParse(snapshot);
  if (!parsedSnapshot.success) return null;

  return parsedSnapshot.data;
};
