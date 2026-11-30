import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import MobileTabBar from "@/components/mobile-tab-bar";
import { publicMobileTabs } from "@/lib/nav";

export default function SiteLayout({ children }) {
  return (
    <>
      <SiteHeader />
      <main id="contenu">{children}</main>
      <SiteFooter />
      <MobileTabBar items={publicMobileTabs()} label="Navigation rapide du site" />
    </>
  );
}
