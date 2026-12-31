import { getSessionUser } from "@/lib/server/session";
import AdminShell from "@/components/admin/AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getSessionUser();
  if (!auth) return <>{children}</>;
  return <AdminShell user={auth.user}>{children}</AdminShell>;
}
