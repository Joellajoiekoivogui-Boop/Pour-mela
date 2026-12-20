# 💌 Déclaration d’amour — une petite histoire interactive

> **Aussi dans ce dépôt : [👑 Le royaume de Bhama](reine/)**, une expérience
> cinématographique en Next.js, React Three Fiber et Motion, pour Bhama
> Jeanne Kolié. Elle vit dans le dossier `reine/`, indépendante de ce site ;
> voir [`reine/README.md`](reine/README.md) pour la personnaliser et la mettre
> en ligne.
>
> **Et aussi : [🌍 CONTEVERSE](conteverse/)**, la plateforme éducative africaine
> pour enfants du Hackathon Lire Demain 2026 (Next.js, Supabase, Leaflet). Elle
> vit dans le dossier `conteverse/` ; voir [`conteverse/README.md`](conteverse/README.md).
>
> **Et aussi : [🌌 Joël · 10.10](joel/)**, un site anniversaire cinématique
> pour Joël Koivogui (10 octobre), en Next.js, Three.js et Motion. Il vit dans
> le dossier `joel/` ; voir [`joel/README.md`](joel/README.md).

La déclaration d’amour de **Joël la joie** pour **Foulematou Keita** 💌

Une lettre en quinze parties sous un ciel de mots d’amour, pensée d’abord
pour le téléphone. Site **100 % statique** (HTML, CSS, JavaScript), sans
installation ni dépendance.

## Le parcours

1. **L’entrée** : « Quelqu’un pense très fort à toi… », un cœur qui bat.
   Le toucher ouvre le site et lance la musique.
2. **Son nom en poussière d’étoiles** : des centaines de points de lumière
   se rassemblent pour écrire « Foulematou Keita », puis s’envolent pendant
   que le nom apparaît en lettres d’or et qu’une pluie de cœurs tombe.
3. **Le ciel de mots**, en fond de tout le site : des centaines de mots
   d’amour flottent en profondeur (son nom, « Je t’aime », « Ma plus belle
   rencontre », « je t’aime » en plusieurs langues…). Ils glissent avec le
   défilement et s’écartent sous le doigt. Chaque toucher fait éclore un
   petit cœur de noms.
4. **Le cœur de noms** : son nom répété sur des dizaines de rangées qui
   glissent, découpées en forme de cœur qui bat.
5. **La lettre en quinze parties** : une page par partie (numéro romain,
   titre, texte qui apparaît mot par mot). Une constellation de quinze
   points, à droite, montre où l’on en est et permet de sauter d’une partie
   à l’autre.
6. **La signature** de Joël la joie s’écrit, puis une pluie de cœurs et de
   noms tombe.
7. **Le final** « Touche le ciel » : chaque toucher lance un feu d’artifice
   de « Je t’aime Foulematou Keita ». *Revivre depuis le début* rejoue
   l’ouverture.

## Personnaliser

Tout est dans **`config.js`** : son nom, le sous-titre, les phrases qui
flottent (`{nom}` y est remplacé par son nom), les quinze parties de la
lettre, la signature, le final et la musique. Garde les guillemets et les
virgules en fin de ligne.

**La musique** : sans fichier, une boîte à musique est jouée en direct (le
Canon de Pachelbel, domaine public). Pour une chanson, dépose un `.mp3`
dans `medias/` et écris son nom dans `musique.fichier`.

## Mettre en ligne (gratuit)

Ce dépôt se suffit à lui-même.

- **Vercel** : *Add New → Project*, importe ce dépôt et clique sur *Deploy*,
  sans rien régler. Le fichier `vercel.json` s’occupe du reste : il copie le
  site dans `public/` (script `preparer-vercel.js`), rend absolue l’adresse
  de l’image d’aperçu pour que WhatsApp l’affiche, met les polices en cache
  et demande aux moteurs de recherche de ne pas indexer la page. Chaque
  modification poussée sur `main` est ensuite mise en ligne automatiquement.
- N’importe quel hébergement de fichiers statiques convient (remplace alors
  dans `index.html` la valeur `apercu.jpg` de la balise `og:image` par
  l’adresse complète de l’image).

Pour essayer sur ton ordinateur, sers le dossier (`python3 -m http.server`)
puis ouvre <http://localhost:8000>.

## Pensé pour les téléphones

- **Fluide** : chaque mot est dessiné une seule fois dans une petite image,
  puis recopié sur deux `<canvas>`. Le nombre de mots à l’écran s’adapte
  tout seul à la vitesse de l’appareil, et l’animation s’arrête quand
  l’onglet est caché.
- **Accessible** : la lettre est du vrai texte (lecteurs d’écran), les
  boutons se pilotent au clavier, et le réglage « réduire les animations »
  allège tout.

## Structure

```
./
  index.html           la page
  config.js            ✏️ tous les textes et la musique
  css/amour.css        le design
  css/polices.css      les polices
  js/coeur.js          petits outils (nom, chiffres romains, courbe du cœur)
  js/ciel.js           le ciel de mots, les éclats, la poussière d’étoiles (canvas)
  js/musique.js        boîte à musique (Web Audio) ou ta chanson, petits sons
  js/site.js           le déroulé : entrée, nom, cœur, quinze parties, final
  tests/               tests (node --test tests/*.test.js)
  fonts/               Cormorant Garamond et Great Vibes (licence SIL OFL)
  medias/              ta musique (facultatif)
  apercu.jpg           image affichée quand le lien est partagé
  icone.png            icône sur l’écran d’accueil du téléphone
  vercel.json          réglages Vercel (construction, cache, non-indexation)
  preparer-vercel.js   construction sur Vercel : copie dans public/, image d’aperçu
```

## Vie privée

La page n’envoie rien : ni statistiques, ni cookies, ni service externe.
La balise `noindex` demande aux moteurs de recherche de ne pas référencer la
page. Toute personne qui a le lien peut lire la lettre.
