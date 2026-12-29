export function PageLegale({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <main id="contenu" className="cadre pb-24 pt-12 lg:pt-20">
      <h1 className="text-5xl lg:text-6xl">{titre}</h1>
      <div className="mt-10 max-w-prose space-y-4 text-lg leading-relaxed [&_h2]:pt-6 [&_h2]:text-3xl">{children}</div>
    </main>
  );
}
