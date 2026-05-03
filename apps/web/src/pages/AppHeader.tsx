import { memo } from "react";
import { ConnectionBadge } from "../components/ui/ConnectionBadge";
import { LanguageSwitcher } from "../components/ui/LanguageSwitcher";
import { useI18n } from "../i18n";

const AppHeaderComponent = () => {
  const { messages } = useI18n();

  return (
    <section className="mb-4 flex flex-col justify-between gap-4 border-b-4 border-[#111111] pb-4 lg:flex-row lg:items-end">
      <div className="flex flex-col">
        <h1 className="mb-1 font-['Syne'] text-4xl leading-none font-black tracking-tighter text-[#111111] uppercase sm:text-5xl md:text-6xl">
          {messages.app.title}
        </h1>
        <p className="mt-1 max-w-3xl font-['Space_Grotesk'] text-[11px] leading-relaxed font-bold tracking-widest text-[#111111] uppercase sm:text-xs md:text-sm">
          {messages.app.subtitle}
          <span className="hidden px-2 md:inline">—</span>
          <span className="mt-1 block text-[#6B665C] md:mt-0 md:inline">
            {messages.app.description}
          </span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 lg:justify-end">
        <LanguageSwitcher />
        <ConnectionBadge />
      </div>
    </section>
  );
};

export const AppHeader = memo(AppHeaderComponent);
