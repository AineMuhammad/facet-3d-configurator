import Link from "next/link";
import { Logo } from "@/components/Logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 h-14 border-b border-border/70 bg-background/75 backdrop-blur-xl backdrop-saturate-150">
      <nav className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6" aria-label="Main">
        <Link href="/" aria-label="Facet home">
          <Logo />
        </Link>
        <div className="flex items-center gap-1 text-sm">
          <Link href="/#products" className="btn btn-ghost hidden px-3 text-muted hover:text-foreground sm:inline-flex">
            Products
          </Link>
          <Link href="/#embed" className="btn btn-ghost hidden px-3 text-muted hover:text-foreground md:inline-flex">
            Embed
          </Link>
          <Link href="/examples/shop" className="btn btn-ghost px-3 text-muted hover:text-foreground">
            Store demo
          </Link>
          <Link href="/admin" className="btn btn-dark btn-sm ml-1 px-4">
            Admin
          </Link>
        </div>
      </nav>
    </header>
  );
}
