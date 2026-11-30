import { requireAdmin } from "@/lib/auth";
import SpaceLayout from "@/components/space-layout";

export default async function AdminLayout({ children }) {
  const user = await requireAdmin();
  return <SpaceLayout user={user}>{children}</SpaceLayout>;
}
