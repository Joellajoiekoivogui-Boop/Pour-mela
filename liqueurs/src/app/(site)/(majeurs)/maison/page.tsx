import type { Metadata } from "next";
import { Coordonnees } from "@/components/Coordonnees";
import { getParametres } from "@/lib/donnees";
import { paragraphes } from "@/lib/texte";

export async function generateMetadata(): Promise<Metadata> {
  const { nom } = await getParametres();
  return { title: "La maison", description: `Présentation, vision, engagements et coordonnées : ${nom}.`, alternates: { canonical: "/maison" } };
}

export default async function PageMaison() {
  const p = await getParametres();
  // Chaque engagement s'écrit « Titre : explication », séparé du suivant par une ligne vide.
  const engagements = paragraphes(p.engagements).map((texte) => {
    const [, titre, suite] = texte.match(/^([^:\n]{2,80}?)\s*:\s*([\s\S]+)$/) ?? [];
    return { titre, texte: suite ?? texte };
  });
  return (
    <>
      <section className="cadre grid gap-8 py-14 lg:grid-cols-[1fr_1.4fr] lg:gap-20 lg:py-24">
        <h1 className="text-5xl leading-[1.05] lg:text-6xl">{p.nom}</h1>
        <div className="max-w-2xl space-y-5 text-xl leading-relaxed">
          {paragraphes(p.presentation).map((texte) => <p key={texte}>{texte}</p>)}
        </div>
      </section>
      {p.vision && (
        <section aria-labelledby="titre-vision" className="bg-ivoire text-noir">
          <div className="cadre py-20 lg:py-28">
            <h2 id="titre-vision" className="text-2xl text-or-sombre">Notre vision</h2>
            <div className="mt-6 max-w-4xl space-y-4 font-titre text-3xl leading-snug lg:text-[2.6rem]">
              {paragraphes(p.vision).map((texte) => <p key={texte}>{texte}</p>)}
            </div>
          </div>
        </section>
      )}
      {engagements.length > 0 && (
        <section aria-labelledby="titre-engagements" className="cadre grid gap-8 py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-20 lg:py-28">
          <h2 id="titre-engagements" className="text-4xl lg:text-5xl">Nos engagements</h2>
          <ul className="border-t border-ivoire/15">
            {engagements.map((e) => (
              <li key={e.texte} className="border-b border-ivoire/15 py-7">
                {e.titre && <h3 className="text-2xl text-or">{e.titre}</h3>}
                <p className="mt-2 max-w-prose text-lg text-ivoire/85">{e.texte}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="titre-contact" className="border-t border-ivoire/10">
        <div className="cadre grid gap-8 py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <h2 id="titre-contact" className="text-4xl lg:text-5xl">Nous joindre</h2>
          <Coordonnees parametres={p} />
        </div>
      </section>
    </>
  );
}
