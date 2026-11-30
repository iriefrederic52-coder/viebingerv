import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { homeFor } from "@/lib/nav";

export default async function SpaceHomePage() {
  const user = await requireUser();
  redirect(homeFor(user));
}
