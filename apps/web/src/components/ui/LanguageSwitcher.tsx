import { supportedLocales } from "../../i18n";
import { useI18n } from "../../i18n/useI18n";

export const LanguageSwitcher = () => {
  const { locale, messages, setLocale } = useI18n();

  return (
    <div
      className="inline-flex border-2 border-[#111111] bg-white shadow-[3px_3px_0_0_#111111]"
      aria-label={messages.language.label}
    >
      {supportedLocales.map((item) => (
        <button
          type="button"
          key={item}
          className={`min-h-10 border-r-2 border-[#111111] px-3 py-2 font-mono text-xs font-black uppercase last:border-r-0 md:text-sm ${
            item === locale ? "bg-[#FFD23F] text-[#111111]" : "bg-white text-[#6B665C]"
          }`}
          onClick={() => setLocale(item)}
        >
          {messages.language[item]}
        </button>
      ))}
    </div>
  );
};
