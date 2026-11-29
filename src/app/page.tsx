import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/auth";
import { LandingIntro } from "@/components/landing/LandingIntro";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/wishlist");
  }

  return <LandingIntro />;
}
