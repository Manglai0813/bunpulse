import { createDatabaseRuntime } from "./client";
import { seedMarketSymbols } from "./marketSymbolsRepository";

const runtime = createDatabaseRuntime();

try {
  await seedMarketSymbols(runtime.db);

  console.log("BunPulse seed completed");
} finally {
  await runtime.close();
}
