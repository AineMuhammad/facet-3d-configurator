import { ChevronIcon } from "@/components/ui/icons";
import { formatDelta, formatMoney, type PriceBreakdown } from "@/lib/config/price";

export function PriceSummary({ price, compact = false }: { price: PriceBreakdown; compact?: boolean }) {
  return (
    <div>
      {!compact && (
        <details className="group mb-2 text-sm">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-[0.8125rem] font-medium text-muted transition hover:text-foreground [&::-webkit-details-marker]:hidden">
            Price breakdown
            <ChevronIcon width={14} height={14} className="rotate-90 transition group-open:-rotate-90" />
          </summary>
          <dl className="mt-3 space-y-1.5 rounded-xl bg-surface-muted/70 p-3 text-[0.8125rem]">
            <div className="flex justify-between gap-4">
              <dt>Base price</dt>
              <dd className="tabular-nums">{formatMoney(price.base, price.currency)}</dd>
            </div>
            {price.lines.map((line) => (
              <div key={line.optionId} className="flex justify-between gap-4 text-muted">
                <dt className="truncate">
                  {line.label}: {line.value}
                </dt>
                <dd className="shrink-0 tabular-nums">{formatDelta(line.amount, price.currency)}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      <p className="flex items-baseline justify-between gap-4">
        <span className="text-sm text-muted">Total</span>
        <span
          className={`${compact ? "text-xl" : "text-[1.75rem]"} font-semibold tracking-tight tabular-nums`}
          aria-live="polite"
          data-testid="price-total"
        >
          {formatMoney(price.total, price.currency)}
        </span>
      </p>
    </div>
  );
}
