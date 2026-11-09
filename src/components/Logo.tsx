import { LogoMark } from "@/components/ui/icons";

export function Logo({ suffix }: { suffix?: string }) {
  return (
    <span className="flex items-center gap-2.5 font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-[0.6rem] bg-gradient-to-br from-accent to-[color-mix(in_oklab,var(--accent)_55%,#ff5fa2)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_2px_8px_-2px_var(--accent)]">
        <LogoMark width={17} height={17} />
      </span>
      <span>
        Facet
        {suffix && <span className="ml-1.5 font-normal text-muted">{suffix}</span>}
      </span>
    </span>
  );
}
