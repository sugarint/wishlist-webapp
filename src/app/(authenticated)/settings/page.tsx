import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/db/profiles";
import { setEmailAlertsAction } from "./actions";

export default async function SettingsPage() {
  const user = await requireUser();
  const db = await createClient();
  const profile = await getProfile(db, user.id);

  return (
    <div className="flex flex-col gap-6 py-4">
      <h1 className="text-lg font-semibold">Settings</h1>

      <form action={setEmailAlertsAction} className="flex items-center gap-2">
        <input
          type="checkbox"
          id="emailAlerts"
          name="emailAlerts"
          defaultChecked={profile?.email_alerts ?? false}
          className="h-4 w-4"
        />
        <label htmlFor="emailAlerts" className="text-sm">
          Email me a daily summary when a price drops
        </label>
        <button
          type="submit"
          className="ml-2 rounded-md bg-gray-900 px-3 py-1 text-sm font-medium text-white"
        >
          Save
        </button>
      </form>
    </div>
  );
}
