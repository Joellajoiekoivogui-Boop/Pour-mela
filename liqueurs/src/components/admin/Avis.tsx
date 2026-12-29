/** Confirmation affichée après une redirection (?fait=…). */
export function Avis({ fait, textes }: { fait: string | undefined; textes: Record<string, string> }) {
  const tous: Record<string, string> = { echec: "L’opération a échoué. Rechargez la page, puis réessayez.", ...textes };
  if (!fait || !Object.hasOwn(tous, fait)) return null;
  const erreur = fait === "echec" || fait === "utilisee";
  return (
    <p role={erreur ? "alert" : "status"} className={`mb-8 border-l-2 py-1 pl-4 ${erreur ? "border-[#9c2f24]" : "border-or-sombre"}`}>{tous[fait]}</p>
  );
}
