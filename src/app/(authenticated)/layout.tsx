import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/supabase/auth";
import { SignOutButton } from "@/components/auth/SignOutButton";

// The proxy (src/proxy.ts) already redirects signed-out visitors away from
// these routes, but Server Actions and Route Handlers aren't covered by
// the proxy matcher in every edge case, so every authenticated layout and
// action re-checks the session itself (see docs/guides/data-security in
// the Next.js docs: "Always verify authentication... rather than relying
// on Proxy alone").
export default async function AuthenticatedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/");
  }

  return (
    <div className="mx-auto min-h-screen max-w-md px-4 pb-24">
      <header className="flex items-center justify-between py-4">
        <nav className="flex gap-4 text-sm font-medium">
          <Link href="/wishlist">Wishlist</Link>
          <Link href="/archive">Archive</Link>
          <Link href="/settings">Settings</Link>
        </nav>
        <SignOutButton />
      </header>
      <main>{children}</main>
    </div>
  );
}
