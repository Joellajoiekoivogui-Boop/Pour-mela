-- Généré par « npm run seed ». Contenu de démonstration : produits et prix fictifs.
-- À exécuter après la migration, sur une base neuve (remplace les paramètres du site).

insert into public.categories (nom, slug, description, id, ordre) values
  ('Fruits et agrumes', 'fruits-et-agrumes', 'Écorces, pulpes et jus macérés.', 'c0000000-0000-4000-8000-000000000001', 1),
  ('Plantes et épices', 'plantes-et-epices', 'Fleurs, racines et graines infusées.', 'c0000000-0000-4000-8000-000000000002', 2),
  ('Café et cacao', 'cafe-et-cacao', 'Fèves torréfiées, amertume et rondeur.', 'c0000000-0000-4000-8000-000000000003', 3),
  ('Crèmes', 'cremes', 'Des textures denses, à servir fraîches.', 'c0000000-0000-4000-8000-000000000004', 4),
  ('Réserves vieillies', 'reserves-vieillies', 'Le bois, le temps et les épices.', 'c0000000-0000-4000-8000-000000000005', 5)
on conflict do nothing;

insert into public.produits (id, categorie_id, slug, nom, prix, degre, volume_cl, mis_en_avant, accroche, description, ingredients, aromes, origine, photos, visible, cree_le) values
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'orange-amere', 'Orange Amère', 420000, 38, 70, true, 'Écorces d’orange amère, finale sèche.', 'Une liqueur d’agrumes tendue, où l’amertume de l’écorce équilibre le sucre. Elle se déguste sur glace ou entre dans la composition de cocktails classiques.', 'Alcool neutre, écorces d’orange amère et d’orange douce, sucre, eau.', 'Zeste d’orange, fleur d’oranger, poivre blanc.', '', array['/demo/orange-amere.webp']::text[], true, '2026-12-01T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'mangue-citron-vert', 'Mangue & Citron vert', 310000, 20, 70, false, 'La pulpe mûre, relevée d’un trait d’acidité.', 'La mangue apporte la rondeur, le citron vert la fraîcheur. Une liqueur souple, à servir bien froide en petite quantité.', 'Alcool neutre, pulpe de mangue, jus et zestes de citron vert, sucre, eau.', 'Mangue mûre, citron vert, miel clair.', '', array['/demo/mangue-citron-vert.webp']::text[], true, '2026-12-02T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002', 'hibiscus', 'Hibiscus', 290000, 22, 50, true, 'Le rouge profond des calices infusés.', 'Des calices d’hibiscus séchés donnent à cette liqueur sa couleur et son acidité franche. Elle s’accorde avec l’eau pétillante et les desserts aux fruits rouges.', 'Alcool neutre, calices d’hibiscus, sucre, eau.', 'Fruits rouges, grenade, note florale.', '', array['/demo/hibiscus.webp']::text[], true, '2026-12-03T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000002', 'gingembre', 'Gingembre', 280000, 28, 50, true, 'Une chaleur nette, sans lourdeur.', 'Le gingembre frais est macéré puis filtré pour ne garder que le piquant et le parfum de la racine. À essayer allongée d’eau gazeuse et de citron.', 'Alcool neutre, gingembre frais, zeste de citron, sucre, eau.', 'Gingembre frais, citron, miel.', '', array['/demo/gingembre.webp']::text[], true, '2026-12-04T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000002', 'verveine-miel', 'Verveine & Miel', 390000, 35, 70, false, 'Herbes fraîches et douceur du miel.', 'La verveine domine au nez, le miel arrondit la bouche. Une liqueur de fin de repas, à servir à température ambiante ou légèrement fraîche.', 'Alcool neutre, feuilles de verveine, miel, eau.', 'Verveine, citronnelle, miel de fleurs.', '', array['/demo/verveine-miel.webp']::text[], true, '2026-12-05T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000002', 'anis-etoile', 'Anis étoilé', 260000, 30, 50, false, 'Cristalline, elle se trouble avec l’eau.', 'Transparente dans la bouteille, elle devient laiteuse au contact de l’eau fraîche. La badiane lui donne une saveur ronde et persistante.', 'Alcool neutre, badiane, graines de fenouil, sucre, eau.', 'Anis, réglisse, fenouil.', '', array['/demo/anis-etoile.webp']::text[], true, '2026-12-06T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000003', 'cafe-torrefie', 'Café torréfié', 340000, 25, 50, true, 'Infusion de grains à torréfaction poussée.', 'Un café intense, peu sucré, à la texture légèrement sirupeuse. Elle se sert sur glace ou nappe une glace à la vanille.', 'Alcool neutre, café torréfié, sucre de canne, eau.', 'Café grillé, caramel brun, noisette.', '', array['/demo/cafe-torrefie.webp']::text[], true, '2026-12-07T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000008', 'c0000000-0000-4000-8000-000000000003', 'cacao-noir', 'Cacao noir', 330000, 24, 70, false, 'L’amertume du cacao avant le sucre.', 'Les éclats de fèves de cacao infusent lentement pour livrer une liqueur sombre, proche d’un chocolat noir. Elle accompagne les desserts aux agrumes.', 'Alcool neutre, éclats de fèves de cacao, sucre, vanille, eau.', 'Cacao amer, vanille, fruits secs.', '', array['/demo/cacao-noir.webp']::text[], true, '2026-12-08T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000009', 'c0000000-0000-4000-8000-000000000004', 'creme-de-coco', 'Crème de coco', 270000, 17, 70, false, 'Blanche, dense et peu alcoolisée.', 'Une crème de noix de coco à la texture veloutée. Bien agiter avant de servir très frais, et conserver au réfrigérateur après ouverture.', 'Alcool neutre, crème de noix de coco, sucre, eau.', 'Noix de coco fraîche, amande douce.', '', array['/demo/creme-de-coco.webp']::text[], true, '2026-12-09T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000010', 'c0000000-0000-4000-8000-000000000004', 'creme-de-vanille', 'Crème de vanille', 360000, 17, 50, false, 'Gousses fendues, crème onctueuse.', 'La vanille est infusée dans la crème avant l’assemblage. À servir fraîche, seule ou sur un café. Contient du lait.', 'Crème de lait, alcool neutre, gousses de vanille, sucre.', 'Vanille, lait chaud, biscuit.', '', array['/demo/creme-de-vanille.webp']::text[], true, '2026-12-10T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000011', 'c0000000-0000-4000-8000-000000000005', 'chene-caramel', 'Chêne & Caramel', 680000, 35, 70, false, 'Un passage en fût qui laisse sa trace.', 'Une base d’eau-de-vie élevée sous bois, adoucie d’un caramel peu cuit. La bouche est ample, la finale boisée.', 'Eau-de-vie élevée en fût de chêne, caramel, sucre, eau.', 'Caramel, bois toasté, vanille.', '', array['/demo/chene-caramel.webp']::text[], true, '2026-12-11T00:00:00.000Z'),
  ('d0000000-0000-4000-8000-000000000012', 'c0000000-0000-4000-8000-000000000005', 'dix-epices', 'Dix Épices', 720000, 40, 70, true, 'Un assemblage d’écorces, de graines et de racines.', 'Cannelle, girofle, cardamome et sept autres épices macèrent séparément avant d’être assemblées. Une liqueur de caractère, à servir en petite quantité.', 'Eau-de-vie, cannelle, girofle, cardamome, muscade, gingembre, poivre, coriandre, badiane, écorce d’orange, vanille, sucre.', 'Cannelle, écorce d’orange, tabac blond.', '', array['/demo/dix-epices.webp']::text[], true, '2026-12-12T00:00:00.000Z')
on conflict do nothing;

update public.parametres set
  nom = 'Le Cabinet des Liqueurs',
  slogan = 'Des liqueurs de fruits, de plantes et de longue garde.',
  devise = 'GNF',
  age_minimum = 18,
  demonstration = true,
  telephone = '',
  whatsapp = '',
  email = '',
  adresse = '',
  horaires = '',
  presentation = 'Le Cabinet des Liqueurs rassemble dans un même catalogue des liqueurs de fruits, de plantes, de café et de cacao, des crèmes et des réserves vieillies.

Chaque référence a sa fiche : ce que contient la bouteille, ce que l’on y sent, son degré d’alcool, sa contenance et un prix indicatif. De quoi choisir en connaissance de cause, avant d’échanger avec nous.',
  vision = 'Une liqueur se choisit mieux quand on sait ce qu’elle contient. Nous voulons que chaque bouteille du catalogue soit présentée avec la même précision, qu’elle soit simple ou rare.',
  engagements = 'Des fiches précises : Composition, degré d’alcool, contenance et arômes figurent sur chaque fiche dès qu’ils nous sont connus.

Des prix annoncés comme tels : Les prix affichés sont indicatifs. Le prix définitif vous est confirmé lors de nos échanges.

Un catalogue réservé aux adultes : L’accès est soumis à une vérification d’âge, et nous refusons toute demande émanant d’un mineur.',
  raison_sociale = '',
  immatriculation = '',
  responsable = '',
  hebergeur = '',
  licence = ''
where id;
