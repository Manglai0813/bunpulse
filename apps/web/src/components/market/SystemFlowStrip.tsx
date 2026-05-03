import type { SystemStatusSuccessResponse } from "@bunpulse/shared";
import type { Messages } from "../../i18n";
import { useI18n } from "../../i18n/useI18n";
import { type WsStatus, useMarketDataStore } from "../../store/useMarketDataStore";

type SystemStatusData = SystemStatusSuccessResponse["data"];
type FlowState = "up" | "wait" | "live" | "warning";

type FlowNode = {
  label: string;
  statusText: string;
  state: FlowState;
};

const flowNodeToneClassNameByState: Record<FlowState, string> = {
  up: "bg-white",
  wait: "bg-white",
  live: "bg-white",
  warning: "bg-[#FFA552]",
};

const flowBadgeToneClassNameByState: Record<FlowState, string> = {
  up: "bg-[#88D498]",
  wait: "bg-[#FFD23F]",
  live: "bg-[#88D498]",
  warning: "bg-[#FFA552]",
};

const buildFlowNodeClassName = (node: FlowNode) => {
  if (node.label === "BINANCE") return "bg-[#74B9FF]";
  if (node.label === "WS" && node.state === "live") return "bg-[#B8A9FA]";
  if (node.label === "FRONTEND" && node.state === "live") return "bg-[#FFD23F]";
  return flowNodeToneClassNameByState[node.state];
};

const buildFlowBadgeClassName = (node: FlowNode) => {
  if (node.label === "BINANCE" || (node.state === "live" && node.label !== "REDIS")) {
    return "bg-white/50";
  }
  return flowBadgeToneClassNameByState[node.state];
};

export const buildSystemFlowNodes = (
  systemStatus: SystemStatusData | null,
  wsStatus: WsStatus,
  messages: Messages,
): FlowNode[] => {
  const isBinanceUp = systemStatus?.sourceStatus?.status === "up";
  const isRedisUp = systemStatus?.redisEnabled === true;
  const isApiUp = Boolean(systemStatus);
  const activeSymbolsCount = systemStatus?.activeSymbolsCount ?? 0;
  const isFrontendLive = wsStatus === "open" && activeSymbolsCount > 0;

  return [
    {
      label: messages.systemFlow.binance,
      statusText: isBinanceUp ? messages.systemFlow.up : messages.systemFlow.wait,
      state: isBinanceUp ? "up" : "wait",
    },
    {
      label: messages.systemFlow.redis,
      statusText: isRedisUp ? messages.systemFlow.ok : messages.systemFlow.checking,
      state: isRedisUp ? "up" : "warning",
    },
    {
      label: messages.systemFlow.apiGateway,
      statusText: isApiUp ? messages.systemFlow.running : messages.systemFlow.checking,
      state: isApiUp ? "up" : "wait",
    },
    {
      label: messages.systemFlow.ws,
      statusText:
        activeSymbolsCount > 0
          ? `${activeSymbolsCount} ${messages.systemFlow.active}`
          : messages.systemFlow.waiting,
      state: activeSymbolsCount > 0 ? "live" : "wait",
    },
    {
      label: messages.systemFlow.frontend,
      statusText: isFrontendLive ? messages.systemFlow.live : messages.systemFlow.sync,
      state: isFrontendLive ? "live" : "wait",
    },
  ];
};

type SystemFlowStripProps = {
  systemStatus: SystemStatusData | null;
};

const FlowNodeTile = ({ node }: { node: FlowNode }) => (
  <article
    className={`flex-none border-2 border-[#111111] px-3 py-2 shadow-[3px_3px_0_0_#111111] sm:px-4 ${buildFlowNodeClassName(node)} flex items-center gap-2 sm:gap-3`}
  >
    <span className="font-mono text-[11px] font-bold text-[#111111] sm:text-xs">{node.label}</span>
    <span
      className={`border border-[#111111] px-1 text-xs font-bold ${buildFlowBadgeClassName(node)}`}
    >
      {node.statusText}
    </span>
  </article>
);

export const SystemFlowStrip = ({ systemStatus }: SystemFlowStripProps) => {
  const { messages } = useI18n();
  const wsStatus = useMarketDataStore((state) => state.wsStatus);
  const nodes = buildSystemFlowNodes(systemStatus, wsStatus, messages);

  return (
    <section
      className="relative -mx-4 mb-6 overflow-x-auto px-4 pb-4 [scrollbar-width:thin] md:mx-0 md:px-0"
      aria-label={messages.systemFlow.ariaLabel}
    >
      <p className="sr-only">{messages.systemFlow.scrollHint}</p>
      <div
        className="pointer-events-none absolute top-0 right-0 bottom-4 z-10 w-10 bg-gradient-to-l from-[#FFF8E8] to-transparent md:hidden"
        aria-hidden="true"
      />
      <div className="flex w-max items-center gap-3">
        {nodes.map((node, index) => (
          <div className="inline-flex shrink-0 items-center gap-3" key={node.label}>
            <FlowNodeTile node={node} />
            {index < nodes.length - 1 ? (
              <span className="flex items-center text-xl font-black text-[#111111]">→</span>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
};
