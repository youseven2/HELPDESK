import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { TicketsListClient } from "@/components/TicketsListClient";

export default async function TicketsPage() {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TECNICO")) {
    redirect("/login");
  }

  return (
    <AppShell user={session}>
      <TicketsListClient session={session} />
    </AppShell>
  );
}
