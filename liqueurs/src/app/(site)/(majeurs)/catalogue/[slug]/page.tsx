import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { CarteProduit } from "@/components/CarteProduit";
import { Galerie } from "@/components/Galerie";
import { getParametres, getProduit, getProduits } from "@/lib/donnees";
import { urlPhoto } from "@/lib/photos";
import { urlSite } from "@/lib/site";
import { formaterNombre, formaterPrix, lienWhatsApp, paragraphes } from "@/lib/texte";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProduits()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduit((await params).slug);
  if (!p) return { title: "Liqueur introuvable" };
  return {
    title: p.nom,
    description: `${p.accroche} ${p.description}`.trim().slice(0, 160),
    alternates: { canonical: `/catalogue/${p.slug}` },
    ...(p.photos[0] && { openGraph: { title: p.nom, description: p.accroche, images: [urlPhoto(p.photos[0])] } }),
  };
}

export default async function PageProduit({ params }: Props) {
  const { slug } = await params;
  const [p, parametres, tous] = await Promise.all([getProduit(slug), getParametres(), getProduits()]);
  if (!p) notFound();

  const voisins = tous.filter((x) => x.categorie_id === p.categorie_id && x.id !== p.id).slice(0, 4);
  const whatsapp = lienWhatsApp(parametres.whatsapp, `Bonjour, je souhaite des informations sur la liqueur « ${p.nom} ».`);
  const fiche = [
    ["Arômes", p.aromes],
    ["Composition", p.ingredients],
    ["Origine", p.origine],
    ["Degré d’alcool", p.degre !== null && `${formaterNombre(p.degre)} % vol.`],
    ["Contenance", p.volume_cl !== null && `${formaterNombre(p.volume_cl)} cl`],
  ].filter(([, valeur]) => valeur);

  // Pas de balise « Offer » : le prix est indicatif et rien n'est vendu en ligne.
  const donneesStructurees = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nom,
    description: p.description,
    category: p.categorie.nom,
    url: `${urlSite}/catalogue/${p.slug}`,
    ...(p.photos.length && { image: p.photos.map((x) => new URL(urlPhoto(x), urlSite).href) }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donneesStructurees).replace(/</g, "\\u003c") }} />
      <div className="cadre pb-20 pt-6 lg:pt-10">
        <Link href="/catalogue" className="inline-flex min-h-11 items-center gap-2 text-cendre transition-colors hover:text-or">
          <ArrowLeft size={18} aria-hidden /> Retour au catalogue
        </Link>
        <article className="mt-4 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <Galerie photos={p.photos} nom={p.nom} />
          <div className="lg:py-6">
            <p><Link href={`/catalogue?categorie=${p.categorie.slug}`} className="lien py-1 text-cendre">{p.categorie.nom}</Link></p>
            <h1 className="mt-3 text-5xl leading-[1.05] lg:text-6xl">{p.nom}</h1>
            {p.accroche && <p className="mt-4 text-xl text-ivoire/85">{p.accroche}</p>}
            <p className="mt-8 font-titre text-3xl text-or">{formaterPrix(p.prix, parametres.devise)}</p>
            {p.prix !== null && <p className="mt-1 text-sm text-cendre">Prix indicatif, à confirmer lors de votre demande.</p>}
            <div className="mt-8 max-w-prose space-y-4 text-lg leading-relaxed">
              {paragraphes(p.description).map((texte) => <p key={texte}>{texte}</p>)}
            </div>
            {fiche.length > 0 && (
              <section aria-label="Fiche descriptive" className="mt-10">
                <h2 className="text-2xl">Fiche descriptive</h2>
                <dl className="mt-4 border-t border-ivoire/15">
                  {fiche.map(([titre, valeur]) => (
                    <div key={String(titre)} className="grid gap-1 border-b border-ivoire/15 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
                      <dt className="text-cendre">{titre}</dt>
                      <dd>{valeur}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            <div className="mt-10 flex flex-wrap gap-3">
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="bouton bouton-or">
                  <MessageCircle size={18} aria-hidden /> Demander sur WhatsApp
                </a>
              )}
              <Link href={`/contact?produit=${p.slug}`} className={`bouton ${whatsapp ? "bouton-contour" : "bouton-or"}`}>
                Poser une question
              </Link>
            </div>
          </div>
        </article>
      </div>
      {voisins.length > 0 && (
        <section aria-labelledby="titre-voisins" className="cadre border-t border-ivoire/10 py-16 lg:py-20">
          <h2 id="titre-voisins" className="text-3xl lg:text-4xl">Dans la même famille</h2>
          <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {voisins.map((v) => <li key={v.id}><CarteProduit produit={v} devise={parametres.devise} /></li>)}
          </ul>
        </section>
      )}
    </>
  );
}
