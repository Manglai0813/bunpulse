export {};

type DevProcess = {
  name: string;
  process: ReturnType<typeof Bun.spawn>;
};

const mode = process.argv[2] ?? "default";
const includeLocalTicker = mode === "local";
const includeBinanceTicker = mode === "binance";

const commands = [
  {
    name: "api",
    cmd: ["bun", "--env-file=../../.env", "--cwd", "apps/api", "dev"],
  },
  {
    name: "web",
    cmd: ["bun", "--env-file=../../.env", "--cwd", "apps/web", "dev"],
  },
  ...(includeLocalTicker
    ? [
        {
          name: "local_ticker",
          cmd: ["bun", "--env-file=../../.env", "--cwd", "apps/api", "dev:local-ticker"],
        },
      ]
    : []),
  ...(includeBinanceTicker
    ? [
        {
          name: "binance_ticker",
          cmd: ["bun", "--env-file=../../.env", "--cwd", "apps/api", "dev:binance-ticker"],
        },
      ]
    : []),
] satisfies Array<{ name: string; cmd: string[] }>;

const processes: DevProcess[] = commands.map((command) => ({
  name: command.name,
  process: Bun.spawn(command.cmd, {
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  }),
}));

let shuttingDown = false;

// すべての子プロセスを停止する
const shutdown = (reason: string) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[dev] shutdown reason=${reason}`);

  for (const item of processes) {
    item.process.kill();
  }
};

for (const item of processes) {
  item.process.exited.then((exitCode: number) => {
    if (shuttingDown) return;
    if (exitCode === 0) return;
    console.error(`[dev] ${item.name} exited code=${exitCode}`);
    shutdown(`${item.name}_failed`);
    process.exit(exitCode);
  });
}

process.on("SIGINT", () => {
  shutdown("SIGINT");
  process.exit(0);
});

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
  process.exit(0);
});

await Promise.all(processes.map((item) => item.process.exited));
