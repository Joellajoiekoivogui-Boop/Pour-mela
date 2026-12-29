import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CarteProduit } from "@/components/CarteProduit";
import { PhotoProduit } from "@/components/PhotoProduit";
import { getCategories, getParametres, getProduits } from "@/lib/donnees";
import { paragraphes } from "@/lib/texte";
import scene from "@/images/hero.webp";

export default async function Accueil() {
  const [parametres, categories, produits] = await Promise.all([getParametres(), getCategories(), getProduits()]);
  const rayons = categories
    .map((c) => ({ ...c, produits: produits.filter((p) => p.categorie_id === c.id) }))
    .filter((c) => c.produits.length);
  const choisis = produits.filter((p) => p.mis_en_avant);
  const selection = (choisis.length ? choisis : produits).slice(0, 4);

  return (
    <>
      <section className="relative flex min-h-[calc(100svh-6.5rem)] flex-col justify-end overflow-hidden lg:justify-center">
        <Image
          src={scene} alt="" preload sizes="100vw" quality={75}
          className="absolute inset-x-0 top-0 h-[68%] w-full object-cover object-[72%_50%] lg:h-full lg:object-[60%_50%]"
        />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-noir from-45% to-transparent lg:hidden" />
        <div className="cadre relative pb-12 pt-[52svh] lg:py-24">
          <h1 className="entree max-w-[13ch] text-[clamp(2.5rem,4vw,3.75rem)] leading-[1.06]">
            {parametres.slogan || parametres.nom}
          </h1>
          <p className="entree mt-6 max-w-md text-lg text-ivoire/85 [animation-delay:120ms]">
            {produits.length > 0
              ? `${produits.length} ${produits.length > 1 ? "références présentées" : "référence présentée"} avec leur composition, leurs arômes et leur prix indicatif.`
              : "Le catalogue ouvre bientôt."}
          </p>
          <Link href="/catalogue" className="entree bouton bouton-or mt-9 [animation-delay:220ms]">
            Consulter le catalogue <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </section>

      {rayons.length > 0 && (
        <section aria-labelledby="titre-categories" className="cadre py-20 lg:py-28">
          <h2 id="titre-categories" className="text-4xl lg:text-5xl">Choisir par famille</h2>
          <ul className="volets mt-10 flex flex-col gap-px lg:mt-14 lg:h-[34rem] lg:flex-row lg:gap-3">
            {rayons.map((c) => (
              <li key={c.id} className="group relative flex min-h-36 items-center overflow-hidden bg-fusain lg:items-end">
                <div className="absolute inset-y-0 right-0 w-2/5 lg:w-full">
                  <PhotoProduit chemin={c.produits[0].photos[0]} alt="" sizes="(min-width: 64rem) 30rem, 40vw" />
                  <div aria-hidden className="absolute inset-0 bg-linear-to-r from-fusain to-transparent to-50% lg:bg-linear-to-t lg:from-noir lg:from-15% lg:to-65%" />
                </div>
                <div className="relative w-3/5 p-5 lg:w-full lg:min-w-52 lg:p-6">
                  <h3 className="text-2xl">
                    <Link href={`/catalogue?categorie=${c.slug}`} className="after:absolute after:inset-0">{c.nom}</Link>
                  </h3>
                  <p className="mt-2 text-sm text-ivoire/80">{c.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {selection.length > 0 && (
        <section aria-labelledby="titre-selection" className="cadre pb-20 lg:pb-28">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <h2 id="titre-selection" className="text-4xl lg:text-5xl">{choisis.length ? "Notre sélection" : "Derniers ajouts"}</h2>
            <Link href="/catalogue" className="lien py-2">Tout le catalogue</Link>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-3 lg:mt-14 lg:grid-cols-4 lg:gap-5">
            {selection.map((p) => (
              <li key={p.id} className="devoile"><CarteProduit produit={p} devise={parametres.devise} /></li>
            ))}
          </ul>
        </section>
      )}

      {parametres.presentation && (
        <section aria-labelledby="titre-maison" className="bg-ivoire text-noir">
          <div className="cadre grid gap-8 py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-20 lg:py-28">
            <h2 id="titre-maison" className="text-4xl lg:text-5xl">{parametres.nom}</h2>
            <div>
              <p className="max-w-2xl text-xl leading-relaxed">{paragraphes(parametres.presentation)[0]}</p>
              <Link href="/maison" className="lien mt-8 inline-block py-2 font-medium">Découvrir la maison</Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
