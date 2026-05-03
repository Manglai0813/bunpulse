import { useI18n } from "../../i18n";
import {
  chipBaseClassName,
  microChipClassName,
  panelFrameClassName,
  primaryActionButtonClassName,
} from "../../styles/classNames";

type EmptyStateTone = "info" | "warning" | "danger";

type EmptyStateItem = {
  label: string;
  value: string;
};

type EmptyStatePanelProps = {
  title: string;
  description: string;
  tone?: EmptyStateTone;
  statusItems?: EmptyStateItem[];
  actionLabel?: string;
  onAction?: () => void;
};

const toneClassNameByTone: Record<EmptyStateTone, string> = {
  info: "bg-[#74B9FF]",
  warning: "bg-[#FFD23F]",
  danger: "bg-[#FF6B6B]",
};

/**
 * データ未取得や接続待機の既定状態を表示する
 */
export const EmptyStatePanel = ({
  title,
  description,
  tone = "info",
  statusItems = [],
  actionLabel,
  onAction,
}: EmptyStatePanelProps) => {
  const { messages } = useI18n();

  return (
    <section className={`my-6 p-6 text-[#111111] ${panelFrameClassName}`}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <p className={`${chipBaseClassName} ${toneClassNameByTone[tone]}`}>
          {messages.emptyState.label}
        </p>
        {statusItems.map((item) => (
          <span
            key={`${item.label}-${item.value}`}
            className={`bg-[#FFF8E8] ${microChipClassName}`}
          >
            {item.label} {item.value}
          </span>
        ))}
      </div>
      <h2 className="font-['Space_Grotesk'] text-3xl font-black tracking-tight">{title}</h2>
      <p className="mt-3 max-w-2xl font-bold text-[#6B665C]">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          className={`mt-6 px-5 py-3 ${primaryActionButtonClassName}`}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      ) : null}
    </section>
  );
};
