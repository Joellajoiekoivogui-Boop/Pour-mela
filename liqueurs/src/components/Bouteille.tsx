/** Silhouette affichée quand un produit n'a pas encore de photo. */
export function Bouteille({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 120" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M24 6h12v10H24zM25.500 16h9v20c0 7 11 9 11 22v52a4 4 0 0 1-4 4h-23a4 4 0 0 1-4-4V58c0-13 11-15 11-22z" />
      <path d="M14.500 68h31v26h-31z" />
    </svg>
  );
}
