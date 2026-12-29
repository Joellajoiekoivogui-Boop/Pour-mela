import { PorteAge } from "@/components/PorteAge";
import { getParametres } from "@/lib/donnees";

/** Tout ce qui présente les produits passe par la vérification d'âge. Les pages légales restent accessibles à tous. */
export default async function MajeursLayout({ children }: { children: React.ReactNode }) {
  const { age_minimum, nom } = await getParametres();
  return (
    <>
      <PorteAge ageMinimum={age_minimum} nom={nom} />
      <main id="contenu" className="masque-mineurs">{children}</main>
    </>
  );
}
