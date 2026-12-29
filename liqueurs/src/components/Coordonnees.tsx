import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Parametres } from "@/lib/types";
import { lienTelephone, lienWhatsApp } from "@/lib/texte";

export function Coordonnees({ parametres: p }: { parametres: Parametres }) {
  const lignes = [
    { Icone: Phone, titre: "Téléphone", valeur: p.telephone, href: lienTelephone(p.telephone), requis: true },
    { Icone: MessageCircle, titre: "WhatsApp", valeur: p.whatsapp, href: lienWhatsApp(p.whatsapp), requis: true },
    { Icone: MapPin, titre: "Adresse", valeur: p.adresse, href: null, requis: true },
    { Icone: Mail, titre: "E-mail", valeur: p.email, href: p.email && `mailto:${p.email}`, requis: false },
    { Icone: Clock, titre: "Horaires", valeur: p.horaires, href: null, requis: false },
  ].filter((l) => l.valeur || l.requis);
  return (
    <dl className="border-t border-ivoire/15">
      {lignes.map(({ Icone, titre, valeur, href }) => (
        <div key={titre} className="relative border-b border-ivoire/15 py-5 pl-9">
            <dt className="text-sm text-cendre">
              <Icone size={20} aria-hidden className="absolute left-0 top-6 text-or" />
              {titre}
            </dt>
            <dd className="mt-1 whitespace-pre-line text-lg wrap-anywhere">
              {!valeur ? <span className="text-cendre">Bientôt communiqué</span>
                : href ? <a className="lien" href={href} {...(titre === "WhatsApp" && { target: "_blank", rel: "noopener noreferrer" })}>{valeur}</a>
                : valeur}
            </dd>
        </div>
      ))}
    </dl>
  );
}
