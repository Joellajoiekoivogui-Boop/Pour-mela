// Génère supabase/seed.sql à partir de src/data/demo.ts : npm run seed
import { writeFileSync } from "node:fs";
import { categoriesDemo, parametresDemo, produitsDemo } from "../src/data/demo.ts";

const sql = (v: unknown): string => {
  if (v === null) return "null";
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return `array[${v.map(sql).join(", ")}]::text[]`;
  return `'${String(v).replaceAll("'", "''")}'`;
};
const inserer = (table: string, lignes: object[]) =>
  `insert into public.${table} (${Object.keys(lignes[0]).join(", ")}) values\n` +
  lignes.map((l) => `  (${Object.values(l).map(sql).join(", ")})`).join(",\n") +
  "\non conflict do nothing;\n";

writeFileSync(
  new URL("../supabase/seed.sql", import.meta.url),
  "-- Généré par « npm run seed ». Contenu de démonstration : produits et prix fictifs.\n" +
    "-- À exécuter après la migration, sur une base neuve (remplace les paramètres du site).\n\n" +
    inserer("categories", categoriesDemo) + "\n" +
    inserer("produits", produitsDemo) + "\n" +
    "update public.parametres set\n" +
    Object.entries(parametresDemo).map(([k, v]) => `  ${k} = ${sql(v)}`).join(",\n") +
    "\nwhere id;\n",
);
