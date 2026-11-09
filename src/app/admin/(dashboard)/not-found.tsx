import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Product not found</h1>
      <p className="mt-2 text-muted">It may have been deleted.</p>
      <Link href="/admin" className="btn btn-primary mt-6">
        Back to products
      </Link>
    </div>
  );
}
