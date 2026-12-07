import { catalogSource } from "@/lib/catalog";
import Link from "next/link";
import type { ReactNode } from "react";

export default function StaffShell({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)]">
      <aside className="self-start rounded-lg border border-border bg-surface p-5">
        <p className="text-sm font-semibold text-primary">Staff workspace</p>
        <p className="mt-2 break-words text-sm text-muted">Signed in as {name}</p>
        <nav aria-label="Staff navigation" className="mt-5 grid text-sm">
          <Link href="/admin" className="flex min-h-11 items-center underline">Dashboard</Link>
          {catalogSource() === "database" && <Link href="/admin/packages" className="flex min-h-11 items-center underline">Existing packages</Link>}
          <Link href="/admin/blogs" className="flex min-h-11 items-center underline">Blogs</Link>
          <Link href="/admin/offerings" className="flex min-h-11 items-center underline">Add services &amp; packages</Link>
          <Link href="/admin/reviews" className="flex min-h-11 items-center underline">Reviews</Link>
          <Link href="/admin/credentials" className="flex min-h-11 items-center underline">Our credentials</Link>
          {(name === "Superadmin" || catalogSource() === "database") && <Link href="/admin/audit" className="flex min-h-11 items-center underline">Audit history</Link>}
          <form action="/admin/logout" method="post">
            <button type="submit" className="flex min-h-11 items-center underline">
              Sign out
            </button>
            <button type="submit" name="scope" value="all" className="flex min-h-11 items-center underline">
              Sign out everywhere
            </button>
          </form>
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
