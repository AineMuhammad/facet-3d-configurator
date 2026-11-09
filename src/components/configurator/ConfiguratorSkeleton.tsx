export function ConfiguratorSkeleton({ embed = false }: { embed?: boolean }) {
  return (
    <div
      className={embed ? "grid h-dvh sm:grid-cols-[1fr_22rem]" : "grid lg:h-[calc(100dvh-3.5rem)] lg:grid-cols-[1fr_28rem]"}
      aria-busy="true"
      aria-label="Loading configurator"
    >
      <div className="stage grid h-[58vh] place-items-center lg:h-full">
        <span className="spinner" />
      </div>
      <div className="space-y-5 bg-surface p-5 sm:p-7">
        <div className="h-7 w-2/3 animate-pulse rounded-ui bg-surface-muted" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-ui bg-surface-muted" />
        ))}
      </div>
    </div>
  );
}
