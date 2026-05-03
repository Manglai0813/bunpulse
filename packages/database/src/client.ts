import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type DatabaseClient = ReturnType<typeof createDatabase>;

// PostgreSQL接続URLを検証する
const requireDatabaseUrl = (databaseUrl = process.env.DATABASE_URL) => {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  return databaseUrl;
};

export const createDatabaseRuntime = (databaseUrl = process.env.DATABASE_URL) => {
  const resolvedDatabaseUrl = requireDatabaseUrl(databaseUrl);
  const queryClient = postgres(resolvedDatabaseUrl, {
    max: 5,
  });

  return {
    db: drizzle(queryClient, { schema }),
    close: () => queryClient.end(),
  };
};

export const createDatabase = (databaseUrl = process.env.DATABASE_URL) => {
  const resolvedDatabaseUrl = requireDatabaseUrl(databaseUrl);
  const queryClient = postgres(resolvedDatabaseUrl, {
    max: 5,
  });

  return drizzle(queryClient, { schema });
};
