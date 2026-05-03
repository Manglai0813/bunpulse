import type { MarketSymbolItem, SystemStatusSuccessResponse } from "@bunpulse/shared";
import { ChartPanel } from "../components/market/ChartPanel";
import { PriceCard } from "../components/market/PriceCard";
import { StatusOverview } from "../components/market/StatusOverview";
import { SystemFlowStrip } from "../components/market/SystemFlowStrip";

type MarketDashboardProps = {
  symbols: MarketSymbolItem[];
  systemStatus: SystemStatusSuccessResponse["data"] | null;
};

export const MarketDashboard = ({ symbols, systemStatus }: MarketDashboardProps) => (
  <>
    <SystemFlowStrip systemStatus={systemStatus} />

    <section className="mb-6 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
      {symbols.map((item) => (
        <PriceCard key={item.symbol} symbol={item.symbol} displayName={item.displayName} />
      ))}
    </section>

    <section className="grid min-h-[360px] flex-1 grid-cols-1 gap-5 md:min-h-[400px] lg:grid-cols-4 lg:gap-6">
      <div className="flex min-w-0 lg:col-span-3">
        <ChartPanel />
      </div>
      <aside className="flex flex-col gap-4">
        <StatusOverview systemStatus={systemStatus} />
      </aside>
    </section>
  </>
);
