import type { MarketSymbol, TickerSnapshot } from "@bunpulse/shared";

export type FlushTickerSnapshot = (snapshot: TickerSnapshot) => Promise<void> | void;

/**
 * 最新相場を一定間隔で流すクラス
 * symbolごとに最後の値だけを保持する
 */
export class TickerThrottler {
  #latestSnapshots = new Map<MarketSymbol, TickerSnapshot>();
  #timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly intervalMs: number,
    private readonly flushSnapshot: FlushTickerSnapshot,
  ) {}

  // 最新相場を保存する
  update(snapshot: TickerSnapshot) {
    this.#latestSnapshots.set(snapshot.symbol, snapshot);
  }

  // 定期送信を開始する
  start() {
    if (this.#timer) return;
    this.#timer = setInterval(() => {
      void this.flush();
    }, this.intervalMs);
  }

  // 定期送信を停止する
  stop() {
    if (!this.#timer) return;
    clearInterval(this.#timer);
    this.#timer = null;
  }

  // 保持中の最新値を送信する
  async flush() {
    const snapshots = Array.from(this.#latestSnapshots.values());
    this.#latestSnapshots.clear();

    for (const snapshot of snapshots) {
      await this.flushSnapshot(snapshot);
    }
  }
}
