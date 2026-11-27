import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/auth";
import { SignInForm } from "@/components/auth/SignInForm";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/wishlist");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-8 px-6">
      <div>
        <h1 className="text-2xl font-semibold">Wishlist</h1>
        <p className="mt-1 text-sm text-gray-600">
          Paste a product link. We&apos;ll find the best price and watch it
          for drops.
        </p>
      </div>
      <SignInForm />
    </main>
  );
}
