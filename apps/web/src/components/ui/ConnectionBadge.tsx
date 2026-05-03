import { type Messages, useI18n } from "../../i18n";
import { useMarketDataStore } from "../../store/useMarketDataStore";
import type { WsStatus } from "../../store/useMarketDataStore";

type ConnectionBadgeViewModel = {
  label: string;
  toneClassName: string;
};

const badgeToneClassNameByStatus: Record<WsStatus, string> = {
  connecting: "bg-[#FFD23F] text-[#111111]",
  open: "bg-[#88D498] text-[#111111]",
  reconnecting: "bg-[#FFA552] text-[#111111]",
  error: "bg-[#FF6B6B] text-[#111111]",
  closed: "bg-[#6B665C] text-white",
};

export const buildConnectionBadgeViewModel = (
  wsStatus: WsStatus,
  messages: Messages,
): ConnectionBadgeViewModel => {
  switch (wsStatus) {
    case "connecting":
      return {
        label: messages.connection.connecting,
        toneClassName: badgeToneClassNameByStatus.connecting,
      };
    case "open":
      return {
        label: messages.connection.open,
        toneClassName: badgeToneClassNameByStatus.open,
      };
    case "reconnecting":
      return {
        label: messages.connection.reconnecting,
        toneClassName: badgeToneClassNameByStatus.reconnecting,
      };
    case "error":
      return {
        label: messages.connection.error,
        toneClassName: badgeToneClassNameByStatus.error,
      };
    default:
      return {
        label: messages.connection.closed,
        toneClassName: badgeToneClassNameByStatus.closed,
      };
  }
};

export const ConnectionBadge = () => {
  const { messages } = useI18n();
  const wsStatus = useMarketDataStore((state) => state.wsStatus);
  const viewModel = buildConnectionBadgeViewModel(wsStatus, messages);

  return (
    <span
      className={`inline-flex min-h-10 items-center gap-2 border-2 border-[#111111] px-3 py-2 font-mono text-xs font-black uppercase shadow-[3px_3px_0_0_#111111] md:text-sm ${viewModel.toneClassName}`}
    >
      <span
        className="h-2.5 w-2.5 rounded-full border border-[#111111] bg-white"
        aria-hidden="true"
      />
      <span className="border-r-2 border-[#111111] pr-2">{messages.connection.prefix}</span>
      <span>{viewModel.label}</span>
    </span>
  );
};
