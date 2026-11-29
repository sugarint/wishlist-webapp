import { notFound } from "next/navigation";
import { PlaygroundClient } from "./PlaygroundClient";

// Dev-only — never ships live. No auth, no real data: safe to leave
// completely unauthenticated since it only ever shows mock items.
export default function PlaygroundPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <PlaygroundClient />;
}
