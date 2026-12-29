import type { Categorie, Parametres, Produit } from "../lib/types.ts";

/**
 * Catalogue de démonstration : produits, compositions et prix FICTIFS.
 * Affiché tant que Supabase n’est pas configuré ; sert aussi à générer supabase/seed.sql.
 */
export const parametresDemo: Parametres = {
  nom: "Le Cabinet des Liqueurs",
  slogan: "Des liqueurs de fruits, de plantes et de longue garde.",
  devise: "GNF",
  age_minimum: 18,
  demonstration: true,
  telephone: "",
  whatsapp: "",
  email: "",
  adresse: "",
  horaires: "",
  presentation:
    "Le Cabinet des Liqueurs rassemble dans un même catalogue des liqueurs de fruits, de plantes, de café et de cacao, des crèmes et des réserves vieillies.\n\nChaque référence a sa fiche : ce que contient la bouteille, ce que l’on y sent, son degré d’alcool, sa contenance et un prix indicatif. De quoi choisir en connaissance de cause, avant d’échanger avec nous.",
  vision:
    "Une liqueur se choisit mieux quand on sait ce qu’elle contient. Nous voulons que chaque bouteille du catalogue soit présentée avec la même précision, qu’elle soit simple ou rare.",
  engagements:
    "Des fiches précises : Composition, degré d’alcool, contenance et arômes figurent sur chaque fiche dès qu’ils nous sont connus.\n\nDes prix annoncés comme tels : Les prix affichés sont indicatifs. Le prix définitif vous est confirmé lors de nos échanges.\n\nUn catalogue réservé aux adultes : L’accès est soumis à une vérification d’âge, et nous refusons toute demande émanant d’un mineur.",
  raison_sociale: "",
  immatriculation: "",
  responsable: "",
  hebergeur: "",
  licence: "",
};

const idCategorie = (n: number) => `c0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const idProduit = (n: number) => `d0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const categoriesDemo: Categorie[] = [
  { nom: "Fruits et agrumes", slug: "fruits-et-agrumes", description: "Écorces, pulpes et jus macérés." },
  { nom: "Plantes et épices", slug: "plantes-et-epices", description: "Fleurs, racines et graines infusées." },
  { nom: "Café et cacao", slug: "cafe-et-cacao", description: "Fèves torréfiées, amertume et rondeur." },
  { nom: "Crèmes", slug: "cremes", description: "Des textures denses, à servir fraîches." },
  { nom: "Réserves vieillies", slug: "reserves-vieillies", description: "Le bois, le temps et les épices." },
].map((c, i) => ({ ...c, id: idCategorie(i + 1), ordre: i + 1 }));

type Entree = [
  slug: string, nom: string, categorie: number, prix: number, degre: number, volume: number, avant: boolean,
  accroche: string, description: string, ingredients: string, aromes: string,
];

const entrees: Entree[] = [
  ["orange-amere", "Orange Amère", 1, 420000, 38, 70, true,
    "Écorces d’orange amère, finale sèche.",
    "Une liqueur d’agrumes tendue, où l’amertume de l’écorce équilibre le sucre. Elle se déguste sur glace ou entre dans la composition de cocktails classiques.",
    "Alcool neutre, écorces d’orange amère et d’orange douce, sucre, eau.", "Zeste d’orange, fleur d’oranger, poivre blanc."],
  ["mangue-citron-vert", "Mangue & Citron vert", 1, 310000, 20, 70, false,
    "La pulpe mûre, relevée d’un trait d’acidité.",
    "La mangue apporte la rondeur, le citron vert la fraîcheur. Une liqueur souple, à servir bien froide en petite quantité.",
    "Alcool neutre, pulpe de mangue, jus et zestes de citron vert, sucre, eau.", "Mangue mûre, citron vert, miel clair."],
  ["hibiscus", "Hibiscus", 2, 290000, 22, 50, true,
    "Le rouge profond des calices infusés.",
    "Des calices d’hibiscus séchés donnent à cette liqueur sa couleur et son acidité franche. Elle s’accorde avec l’eau pétillante et les desserts aux fruits rouges.",
    "Alcool neutre, calices d’hibiscus, sucre, eau.", "Fruits rouges, grenade, note florale."],
  ["gingembre", "Gingembre", 2, 280000, 28, 50, true,
    "Une chaleur nette, sans lourdeur.",
    "Le gingembre frais est macéré puis filtré pour ne garder que le piquant et le parfum de la racine. À essayer allongée d’eau gazeuse et de citron.",
    "Alcool neutre, gingembre frais, zeste de citron, sucre, eau.", "Gingembre frais, citron, miel."],
  ["verveine-miel", "Verveine & Miel", 2, 390000, 35, 70, false,
    "Herbes fraîches et douceur du miel.",
    "La verveine domine au nez, le miel arrondit la bouche. Une liqueur de fin de repas, à servir à température ambiante ou légèrement fraîche.",
    "Alcool neutre, feuilles de verveine, miel, eau.", "Verveine, citronnelle, miel de fleurs."],
  ["anis-etoile", "Anis étoilé", 2, 260000, 30, 50, false,
    "Cristalline, elle se trouble avec l’eau.",
    "Transparente dans la bouteille, elle devient laiteuse au contact de l’eau fraîche. La badiane lui donne une saveur ronde et persistante.",
    "Alcool neutre, badiane, graines de fenouil, sucre, eau.", "Anis, réglisse, fenouil."],
  ["cafe-torrefie", "Café torréfié", 3, 340000, 25, 50, true,
    "Infusion de grains à torréfaction poussée.",
    "Un café intense, peu sucré, à la texture légèrement sirupeuse. Elle se sert sur glace ou nappe une glace à la vanille.",
    "Alcool neutre, café torréfié, sucre de canne, eau.", "Café grillé, caramel brun, noisette."],
  ["cacao-noir", "Cacao noir", 3, 330000, 24, 70, false,
    "L’amertume du cacao avant le sucre.",
    "Les éclats de fèves de cacao infusent lentement pour livrer une liqueur sombre, proche d’un chocolat noir. Elle accompagne les desserts aux agrumes.",
    "Alcool neutre, éclats de fèves de cacao, sucre, vanille, eau.", "Cacao amer, vanille, fruits secs."],
  ["creme-de-coco", "Crème de coco", 4, 270000, 17, 70, false,
    "Blanche, dense et peu alcoolisée.",
    "Une crème de noix de coco à la texture veloutée. Bien agiter avant de servir très frais, et conserver au réfrigérateur après ouverture.",
    "Alcool neutre, crème de noix de coco, sucre, eau.", "Noix de coco fraîche, amande douce."],
  ["creme-de-vanille", "Crème de vanille", 4, 360000, 17, 50, false,
    "Gousses fendues, crème onctueuse.",
    "La vanille est infusée dans la crème avant l’assemblage. À servir fraîche, seule ou sur un café. Contient du lait.",
    "Crème de lait, alcool neutre, gousses de vanille, sucre.", "Vanille, lait chaud, biscuit."],
  ["chene-caramel", "Chêne & Caramel", 5, 680000, 35, 70, false,
    "Un passage en fût qui laisse sa trace.",
    "Une base d’eau-de-vie élevée sous bois, adoucie d’un caramel peu cuit. La bouche est ample, la finale boisée.",
    "Eau-de-vie élevée en fût de chêne, caramel, sucre, eau.", "Caramel, bois toasté, vanille."],
  ["dix-epices", "Dix Épices", 5, 720000, 40, 70, true,
    "Un assemblage d’écorces, de graines et de racines.",
    "Cannelle, girofle, cardamome et sept autres épices macèrent séparément avant d’être assemblées. Une liqueur de caractère, à servir en petite quantité.",
    "Eau-de-vie, cannelle, girofle, cardamome, muscade, gingembre, poivre, coriandre, badiane, écorce d’orange, vanille, sucre.",
    "Cannelle, écorce d’orange, tabac blond."],
];

export const produitsDemo: Produit[] = entrees.map(
  ([slug, nom, categorie, prix, degre, volume_cl, mis_en_avant, accroche, description, ingredients, aromes], i) => ({
    id: idProduit(i + 1),
    categorie_id: idCategorie(categorie),
    slug, nom, prix, degre, volume_cl, mis_en_avant, accroche, description, ingredients, aromes,
    origine: "",
    photos: [`/demo/${slug}.webp`],
    visible: true,
    cree_le: new Date(Date.UTC(2026, 11, 1 + i)).toISOString(),
  }),
);
