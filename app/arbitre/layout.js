import { requireReferee } from "@/lib/auth";
import SpaceLayout from "@/components/space-layout";

export default async function RefereeLayout({ children }) {
  const user = await requireReferee();
  return <SpaceLayout user={user}>{children}</SpaceLayout>;
}
