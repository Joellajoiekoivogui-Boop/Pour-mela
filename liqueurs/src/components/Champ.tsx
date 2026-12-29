import type { ComponentProps } from "react";
import type { Resultat } from "@/lib/types";

type Commun = {
  /** À fournir quand plusieurs formulaires ont le même champ dans la page. */
  prefixe?: string;
  nom: string; label: string; aide?: string; etat?: Resultat;
};

function attributs(id: string, nom: string, aide: string | undefined, erreur: string | undefined) {
  return {
    id,
    name: nom,
    "aria-invalid": erreur ? true : undefined,
    "aria-describedby": [aide && `${id}-aide`, erreur && `${id}-erreur`].filter(Boolean).join(" ") || undefined,
  } as const;
}

function Enveloppe({ id, label, aide, erreur, requis, children }: { id: string; label: string; aide?: string; erreur?: string; requis?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}{requis && <span className="opacity-70"> (obligatoire)</span>}
      </label>
      {children}
      {aide && <p id={`${id}-aide`} className="mt-1.5 text-sm opacity-75">{aide}</p>}
      {erreur && <p id={`${id}-erreur`} className="mt-1.5 text-sm font-medium text-[#f0a59b] [.bg-ivoire_&]:text-[#9c2f24]">{erreur}</p>}
    </div>
  );
}

export function Champ({ prefixe = "", nom, label, aide, etat, ...props }: Commun & Omit<ComponentProps<"input">, "name" | "id">) {
  const erreur = etat?.erreurs?.[nom];
  const id = `${prefixe}champ-${nom}`;
  return (
    <Enveloppe {...{ id, label, aide, erreur }} requis={props.required}>
      <input {...props} {...attributs(id, nom, aide, erreur)} className="champ" />
    </Enveloppe>
  );
}

export function ZoneTexte({ prefixe = "", nom, label, aide, etat, ...props }: Commun & Omit<ComponentProps<"textarea">, "name" | "id">) {
  const erreur = etat?.erreurs?.[nom];
  const id = `${prefixe}champ-${nom}`;
  return (
    <Enveloppe {...{ id, label, aide, erreur }} requis={props.required}>
      <textarea rows={5} {...props} {...attributs(id, nom, aide, erreur)} className="champ leading-relaxed" />
    </Enveloppe>
  );
}

export function Choix({ prefixe = "", nom, label, aide, etat, ...props }: Commun & Omit<ComponentProps<"select">, "name" | "id">) {
  const erreur = etat?.erreurs?.[nom];
  const id = `${prefixe}champ-${nom}`;
  return (
    <Enveloppe {...{ id, label, aide, erreur }} requis={props.required}>
      <select {...props} {...attributs(id, nom, aide, erreur)} className="champ" />
    </Enveloppe>
  );
}

export function Case({ nom, label, aide, defaut }: { nom: string; label: string; aide?: string; defaut: boolean }) {
  return (
    <label className="flex min-h-11 items-start gap-3 py-2">
      <input type="checkbox" name={nom} defaultChecked={defaut} className="mt-0.5 size-5 shrink-0 accent-or-sombre" />
      <span><span className="font-medium">{label}</span>{aide && <span className="block text-sm opacity-75">{aide}</span>}</span>
    </label>
  );
}

export function Retour({ etat }: { etat: Resultat }) {
  if (!etat) return null;
  return (
    <p role={etat.ok ? "status" : "alert"} className={`border-l-2 py-1 pl-4 ${etat.ok ? "border-or" : "border-[#c2473a]"}`}>
      {etat.message}
    </p>
  );
}
