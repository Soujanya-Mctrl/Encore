import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { getAuthenticatedUser } from "@/server/request-context";

export default async function ProfilePage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  return (
    <main>
      <div className="listening-welcome">
        <h1>{user.displayName || "Your profile"}</h1>
      </div>
      <div className="listening-profile">
        <Link href={user.roles.includes("artist") ? "/studio/dashboard" : "/onboarding?journey=artist"}>Artist Studio</Link>
        <Link href="/rights">Rights workspace</Link>
        <SignOutButton />
      </div>
    </main>
  );
}
