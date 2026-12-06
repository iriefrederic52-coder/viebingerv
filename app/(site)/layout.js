import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import MobileTabBar from "@/components/mobile-tab-bar";
import { publicMobileTabs } from "@/lib/nav";

// Les pages publiques lisent la base (actualités, événements, galerie, résultats).
// On les rend dynamiques pour que le build ne dépende jamais de la base de
// données : sans cela, un build Vercel échoue si les variables Supabase ne sont
// pas disponibles ou si la base est momentanément inaccessible.
export const dynamic = "force-dynamic";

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
