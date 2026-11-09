import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/admin/actions";
import { Logo } from "@/components/Logo";
import { getAdmin } from "@/lib/auth/session";

async function UserMenu() {
  const admin = await getAdmin();
  if (!admin) return null;
  return (
    <form action={logout} className="flex items-center gap-3 text-sm">
      <span className="hidden items-center gap-2 text-muted sm:flex">
        <span className="grid size-7 place-items-center rounded-full bg-accent-soft text-xs font-semibold uppercase text-accent" aria-hidden>
          {admin.email[0]}
        </span>
        <span data-testid="admin-email">{admin.email}</span>
      </span>
      <button type="submit" className="btn btn-secondary btn-sm">
        Sign out
      </button>
    </form>
  );
}

export function AdminHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <nav className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4" aria-label="Admin">
        <div className="flex items-center gap-4">
          <Link href="/admin" aria-label="Facet admin home">
            <Logo suffix="Admin" />
          </Link>
          <span className="hidden h-5 w-px bg-border sm:block" aria-hidden />
          <Link href="/" className="hidden text-sm text-muted transition hover:text-foreground sm:inline">
            View store
          </Link>
        </div>
        <Suspense fallback={<span className="h-8 w-24 animate-pulse rounded-full bg-surface-muted" />}>
          <UserMenu />
        </Suspense>
      </nav>
    </header>
  );
}
