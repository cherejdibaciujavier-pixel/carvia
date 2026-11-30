export function CockpitSkeleton() {
  return (
    <div className="space-y-8" aria-label="Loading your cockpit" aria-busy="true">
      <section className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#111318] p-6 md:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-[1.05fr_1fr]">
          <div className="space-y-5">
            <div className="h-3 w-24 animate-pulse rounded-full bg-white/[0.06]" />
            <div className="space-y-3">
              <div className="h-11 w-48 animate-pulse rounded-lg bg-white/[0.07]" />
              <div className="h-11 w-64 animate-pulse rounded-lg bg-white/[0.05]" />
            </div>
            <div className="h-3 w-72 max-w-full animate-pulse rounded-full bg-white/[0.04]" />
            <div className="flex gap-2.5 pt-1">
              <div className="h-9 w-28 animate-pulse rounded-full bg-white/[0.07]" />
              <div className="h-9 w-28 animate-pulse rounded-full bg-white/[0.05]" />
              <div className="h-9 w-9 animate-pulse rounded-full bg-white/[0.04]" />
            </div>
            <div className="flex gap-8 border-t border-white/[0.06] pt-5">
              <div className="space-y-2">
                <div className="h-2.5 w-16 animate-pulse rounded-full bg-white/[0.04]" />
                <div className="h-3.5 w-28 animate-pulse rounded-full bg-white/[0.06]" />
              </div>
              <div className="space-y-2">
                <div className="h-2.5 w-20 animate-pulse rounded-full bg-white/[0.04]" />
                <div className="h-3.5 w-24 animate-pulse rounded-full bg-white/[0.06]" />
              </div>
            </div>
          </div>
          <div className="h-[230px] animate-pulse rounded-xl border border-white/[0.05] bg-[#0B0D11] sm:h-[270px]" />
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#111318]">
        <div className="grid grid-cols-2 divide-y divide-white/[0.06] md:grid-cols-4 md:divide-x md:divide-y-0">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="px-6 py-6">
              <div className="h-3 w-20 animate-pulse rounded-full bg-white/[0.04]" />
              <div className="mt-4 h-8 w-32 max-w-full animate-pulse rounded-lg bg-white/[0.07]" />
              <div className="mt-3 h-3 w-24 animate-pulse rounded-full bg-white/[0.04]" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
