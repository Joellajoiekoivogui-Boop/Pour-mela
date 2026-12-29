"use client";

import { enregistrerParametres } from "@/app/admin/actions";
import { Case, Champ, Retour, ZoneTexte } from "@/components/Champ";
import type { Parametres } from "@/lib/types";
import { useFormulaire } from "@/lib/useFormulaire";

function Groupe({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-6 border-t border-noir/15 pt-6">
      <legend className="float-left mb-6 w-full font-titre text-2xl">{titre}</legend>
      {children}
    </fieldset>
  );
}

export function FormulaireParametres({ parametres: p }: { parametres: Parametres }) {
  const { etat, enCours, onSubmit } = useFormulaire(enregistrerParametres);
  const c = (nom: keyof Parametres) => ({ nom, defaultValue: String(p[nom]), etat });
  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 grid max-w-3xl gap-12">
      <Groupe titre="Identité">
        <Champ {...c("nom")} label="Nom de la maison" required maxLength={60} />
        <Champ {...c("slogan")} label="Titre de l’accueil" maxLength={200} />
        <div className="grid gap-6 sm:grid-cols-2">
          <Champ {...c("devise")} label="Devise" required maxLength={3} aide="Code à trois lettres : GNF, XOF, EUR…" />
          <Champ {...c("age_minimum")} label="Âge minimum" required inputMode="numeric" aide="18 au minimum. À adapter à la loi de votre pays." />
        </div>
        <Case nom="demonstration" label="Afficher le bandeau « Catalogue de démonstration »" aide="À décocher quand vos vrais produits sont en ligne." defaut={p.demonstration} />
      </Groupe>
      <Groupe titre="Coordonnées">
        <div className="grid gap-6 sm:grid-cols-2">
          <Champ {...c("telephone")} label="Téléphone" type="tel" maxLength={40} />
          <Champ {...c("whatsapp")} label="WhatsApp" type="tel" maxLength={40} aide="Avec l’indicatif du pays." />
        </div>
        <Champ {...c("email")} label="E-mail" type="email" maxLength={200} />
        <ZoneTexte {...c("adresse")} label="Adresse" rows={2} maxLength={300} />
        <ZoneTexte {...c("horaires")} label="Horaires" rows={2} maxLength={300} />
      </Groupe>
      <Groupe titre="Page « La maison »">
        <ZoneTexte {...c("presentation")} label="Présentation" rows={7} maxLength={3000} aide="Laissez une ligne vide entre deux paragraphes." />
        <ZoneTexte {...c("vision")} label="Vision" maxLength={3000} />
        <ZoneTexte {...c("engagements")} label="Engagements" rows={9} maxLength={3000} aide="Un engagement par paragraphe, sous la forme « Titre : explication »." />
      </Groupe>
      <Groupe titre="Mentions légales">
        <Champ {...c("raison_sociale")} label="Raison sociale" maxLength={300} />
        <Champ {...c("immatriculation")} label="Immatriculation" maxLength={300} aide="RCCM, NIF ou équivalent." />
        <Champ {...c("responsable")} label="Responsable de la publication" maxLength={200} />
        <Champ {...c("licence")} label="Autorisation ou licence de vente d’alcool" maxLength={300} />
        <ZoneTexte {...c("hebergeur")} label="Hébergeur du site" rows={2} maxLength={500} aide="Nom et adresse." />
      </Groupe>
      <div className="grid gap-5">
        <Retour etat={etat} />
        <div><button className="bouton bouton-noir" disabled={enCours}>{enCours ? "Enregistrement en cours" : "Enregistrer les paramètres"}</button></div>
      </div>
    </form>
  );
}
