import { z } from "zod";

const optionalEnvStringSchema = z.preprocess((value) => {
  if (typeof value !== "string") return undefined;

  const trimmedValue = value.trim();
  return trimmedValue.length > 0 ? trimmedValue : undefined;
}, z.string().optional());

const apiConfigSchema = z.object({
  API_PORT: z.preprocess((value) => {
    if (value === undefined) return 3000;
    if (typeof value === "string" && value.trim() === "") return 3000;
    return value;
  }, z.coerce.number().int().positive()),
  DATABASE_URL: optionalEnvStringSchema,
  REDIS_URL: optionalEnvStringSchema,
  WEB_ORIGIN: z.preprocess((value) => {
    if (value === undefined) return "http://localhost:5173";
    if (typeof value === "string" && value.trim() === "") return "http://localhost:5173";
    return value;
  }, z.string().url()),
  BOOTSTRAP_REQUIRE_REDIS: z.preprocess(
    (value) => {
      if (value === undefined) return "false";
      if (typeof value === "string" && value.trim() === "") return "false";
      return value;
    },
    z.enum(["true", "false"]).transform((value) => value === "true"),
  ),
});

export type ApiConfig = {
  port: number;
  databaseUrl: string | null;
  redisUrl: string | null;
  webOrigin: string;
  bootstrapRequireRedis: boolean;
};

// 環境変数を検証して実行用設定へ変換する
export const loadApiConfig = (env: Record<string, string | undefined>): ApiConfig => {
  const parsedConfig = apiConfigSchema.safeParse(env);

  if (!parsedConfig.success) {
    const firstIssue = parsedConfig.error.issues[0];
    const issuePath = firstIssue?.path.join(".") || "config";
    const issueMessage = firstIssue?.message || "Invalid API config";

    throw new Error(`Invalid API config ${issuePath} ${issueMessage}`);
  }

  return {
    port: parsedConfig.data.API_PORT,
    databaseUrl: parsedConfig.data.DATABASE_URL ?? null,
    redisUrl: parsedConfig.data.REDIS_URL ?? null,
    webOrigin: parsedConfig.data.WEB_ORIGIN,
    bootstrapRequireRedis: parsedConfig.data.BOOTSTRAP_REQUIRE_REDIS,
  };
};
