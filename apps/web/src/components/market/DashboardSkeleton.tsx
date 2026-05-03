const skeletonBlockClassName =
  "animate-pulse border-2 border-[#111111] bg-white shadow-[3px_3px_0_0_#111111]";
const priceSkeletonKeys = ["price-btc", "price-eth", "price-bnb", "price-sol", "price-xrp"];
const runtimeSkeletonKeys = [
  "runtime-symbol",
  "runtime-subscription",
  "runtime-stream",
  "runtime-source",
  "runtime-infra",
  "runtime-ws",
];

const SkeletonLine = ({ className }: { className: string }) => (
  <span className={`block animate-pulse bg-[#111111]/15 ${className}`} />
);

const PriceCardSkeleton = () => (
  <article
    className={`${skeletonBlockClassName} flex min-h-36 flex-col justify-between p-3 sm:min-h-40 sm:p-4`}
  >
    <SkeletonLine className="h-4 w-20" />
    <SkeletonLine className="h-8 w-32" />
    <div className="flex items-end justify-between">
      <SkeletonLine className="h-3 w-16" />
      <SkeletonLine className="h-5 w-14" />
    </div>
  </article>
);

/**
 * 初期読込中のダッシュボード骨格を表示する
 */
export const DashboardSkeleton = () => (
  <>
    <section className="-mx-4 mb-6 overflow-x-hidden px-4 pb-4 md:mx-0 md:px-0">
      <div className="flex w-max items-center gap-3">
        {["BINANCE", "REDIS", "API", "WS", "FRONTEND"].map((label, index) => (
          <div className="inline-flex shrink-0 items-center gap-3" key={label}>
            <article className={`${skeletonBlockClassName} flex items-center gap-3 px-4 py-2`}>
              <SkeletonLine className="h-3 w-16" />
              <SkeletonLine className="h-4 w-10" />
            </article>
            {index < 4 ? <span className="text-xl font-black text-[#111111]">→</span> : null}
          </div>
        ))}
      </div>
    </section>

    <section className="mb-6 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
      {priceSkeletonKeys.map((key) => (
        <PriceCardSkeleton key={key} />
      ))}
    </section>

    <section className="grid min-h-[360px] flex-1 grid-cols-1 gap-5 md:min-h-[400px] lg:grid-cols-4 lg:gap-6">
      <div
        className={`${skeletonBlockClassName} min-h-[360px] p-3 sm:p-4 md:min-h-[400px] lg:col-span-3`}
      >
        <div className="mb-4 flex items-center justify-between border-b-2 border-dashed border-[#111111] pb-3">
          <SkeletonLine className="h-7 w-48" />
          <SkeletonLine className="h-4 w-4 rounded-full" />
        </div>
        <div className="flex min-h-72 items-center justify-center border-2 border-[#111111] bg-[#FFF8E8]/30 md:min-h-80">
          <SkeletonLine className="h-8 w-56 rotate-2" />
        </div>
      </div>

      <aside className={`${skeletonBlockClassName} flex flex-col justify-between p-4`}>
        <div className="space-y-4">
          <SkeletonLine className="h-6 w-40" />
          {runtimeSkeletonKeys.map((key) => (
            <div className="space-y-2" key={key}>
              <SkeletonLine className="h-3 w-20" />
              <SkeletonLine className="h-5 w-28" />
            </div>
          ))}
        </div>
        <SkeletonLine className="mt-8 h-14 w-full" />
      </aside>
    </section>
  </>
);
