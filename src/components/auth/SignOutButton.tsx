import { signOutAction } from "@/app/actions";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="text-sm font-medium text-gray-600 underline"
      >
        Sign out
      </button>
    </form>
  );
}
