import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page introuvable" };

export default function Introuvable() {
  return (
    <main className="cadre flex min-h-[70svh] flex-col items-start justify-center py-20">
      <h1 className="text-5xl">Cette page n’existe pas</h1>
      <p className="mt-4 text-lg text-cendre">La liqueur a peut-être quitté le catalogue.</p>
      <Link href="/catalogue" className="bouton bouton-or mt-8">Voir le catalogue</Link>
    </main>
  );
}
