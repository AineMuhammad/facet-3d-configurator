import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

async function Form({ searchParams }: PageProps<"/admin/login">) {
  const { callbackUrl } = await searchParams;
  return <LoginForm callbackUrl={typeof callbackUrl === "string" ? callbackUrl : "/admin"} />;
}

export default function LoginPage(props: PageProps<"/admin/login">) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-12">
      <div aria-hidden className="bg-grid absolute inset-0 [mask-image:radial-gradient(60%_50%_at_50%_40%,black,transparent)]" />
      <div aria-hidden className="absolute left-1/2 top-1/3 h-72 w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/20 blur-3xl" />
      <div className="relative w-full max-w-sm">
        <Link href="/" className="mb-8 flex justify-center" aria-label="Facet home">
          <Logo suffix="Admin" />
        </Link>
        <div className="card p-6 shadow-pop sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mb-6 mt-1 text-sm text-muted">Sign in to manage products and options.</p>
        <Suspense fallback={<div className="h-56 animate-pulse rounded-ui bg-surface-muted" />}>
          <Form {...props} />
        </Suspense>
        </div>
      </div>
    </main>
  );
}
