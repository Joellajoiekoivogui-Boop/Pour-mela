"use client";

export default function Erreur({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="cadre flex min-h-[70svh] flex-col items-start justify-center py-20">
      <h1 className="text-5xl">La page n’a pas pu s’afficher</h1>
      <p className="mt-4 text-lg opacity-80">Vérifiez votre connexion, puis réessayez.</p>
      <button type="button" onClick={reset} className="bouton bouton-or mt-8">Réessayer</button>
    </main>
  );
}
