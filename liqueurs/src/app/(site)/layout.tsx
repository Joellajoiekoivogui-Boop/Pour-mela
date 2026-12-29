import { EnTete } from "@/components/EnTete";
import { PiedDePage } from "@/components/PiedDePage";
import { getParametres } from "@/lib/donnees";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const parametres = await getParametres();
  return (
    <>
      <a href="#contenu" className="masque-mineurs sr-only z-40 bg-or px-4 py-3 text-noir focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Aller au contenu
      </a>
      {parametres.demonstration && (
        <p className="masque-mineurs bg-ivoire px-4 py-2 text-center text-sm text-noir">
          Catalogue de démonstration : produits et prix fictifs.
        </p>
      )}
      <EnTete nom={parametres.nom} />
      {children}
      <PiedDePage parametres={parametres} />
    </>
  );
}
