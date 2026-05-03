import type { ReactNode } from "react";

type AppShellProps = {
  children: ReactNode;
};

export const AppShell = ({ children }: AppShellProps) => (
  <main className="flex min-h-screen justify-center overflow-x-hidden bg-[#FFF8E8] p-3 text-[#111111] font-['DM_Sans'] sm:p-4 md:p-8">
    <div className="flex w-full max-w-[1280px] flex-col border-4 border-[#111111] bg-[#FFF8E8] p-4 shadow-[7px_7px_0_0_#111111] sm:border-[6px] sm:p-6 sm:shadow-[10px_10px_0_0_#111111] md:border-[8px] md:p-8 md:shadow-[12px_12px_0_0_#111111]">
      {children}
    </div>
  </main>
);
