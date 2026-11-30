import { requireCandidate } from "@/lib/auth";
import SpaceLayout from "@/components/space-layout";

export default async function CandidateLayout({ children }) {
  const user = await requireCandidate();
  return <SpaceLayout user={user}>{children}</SpaceLayout>;
}
