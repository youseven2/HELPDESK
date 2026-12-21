import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { UsersClient } from "@/components/UsersClient";

export default async function UsuariosPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "ADMIN") {
    redirect("/panel");
  }

  return (
    <AppShell user={session}>
      <UsersClient currentUserId={session.userId} />
    </AppShell>
  );
}
