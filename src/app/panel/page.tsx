import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { DashboardClient } from "@/components/DashboardClient";

export default async function PanelPage() {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TECNICO")) {
    redirect("/login");
  }

  return (
    <AppShell user={session}>
      <DashboardClient />
    </AppShell>
  );
}
