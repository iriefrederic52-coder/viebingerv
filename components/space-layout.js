import DashboardShell from "@/components/dashboard-shell";
import { navigationFor, mobileTabsFor } from "@/lib/nav";
import { unreadCount } from "@/lib/notifications";

export default async function SpaceLayout({ user, children }) {
  const unread = await unreadCount(user.id);
  return (
    <DashboardShell
      user={user}
      nav={navigationFor(user)}
      mobileTabs={mobileTabsFor(user, unread)}
      unread={unread}
    >
      {children}
    </DashboardShell>
  );
}
