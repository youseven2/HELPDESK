import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { ProfileClient } from "@/components/ProfileClient";

export default async function PerfilPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  return (
    <AppShell user={session}>
      <ProfileClient session={session} />
    </AppShell>
  );
}
