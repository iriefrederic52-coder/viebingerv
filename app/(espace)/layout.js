import { requireUser } from "@/lib/auth";
import SpaceLayout from "@/components/space-layout";

export default async function SharedSpaceLayout({ children }) {
  const user = await requireUser();
  return <SpaceLayout user={user}>{children}</SpaceLayout>;
}
