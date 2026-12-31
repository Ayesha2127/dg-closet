/**
 * DEV SEED DATA — development only.
 *
 * Sizes, stock, and any prices/descriptions without supplied copy are
 * PLACEHOLDERS. Pieces with real copy from DG Closet (prices, colours,
 * fabrics, descriptions) carry that supplied data below. Everything is
 * seeded into the catalog store on first access and then managed from
 * Admin → Products. Do not publish this file as production truth.
 *
 * Media paths follow the public/collection/<dress-folder>/ convention.
 * Products with videos list them FIRST in `images` so the gallery opens
 * on the video, then the photos.
 */

import type { Collection, Product } from "@/lib/catalog/types";

export type { Collection, Product } from "@/lib/catalog/types";

const SEED_TIME = "2026-01-01T00:00:00.000Z";

// Real copy supplied by DG Closet. Prices live on each product entry.
const DESC_FESTIVE =
  "This collection contains four separate colour variants.";

const DESC_FESTIVE_TEAL = `Colour: Teal Green

A beautiful teal green ensemble featuring intricate floral embroidery with delicate detailing throughout the shirt. Designed with an elegant embroidered neckline, beautifully adorned sleeves and an eye-catching embroidered border that adds the perfect finishing touch.

Paired with a gorgeous chiffon dupatta featuring intricate prints and detailed borders for an effortlessly graceful look.

Perfect for festive gatherings, intimate daawats and special occasions.`;

const DESC_FESTIVE_NAVY = `Colour: Deep Navy Blue
Fabric: Premium Self Cotton Lawn

Crafted in premium self cotton lawn, this elegant deep navy blue ensemble features intricate floral embroidery with delicate threadwork and subtle embellishments throughout the shirt.

The beautifully detailed embroidered neckline and statement sleeves with contrasting floral embroidery add an extra touch of elegance.

Paired with a graceful chiffon dupatta featuring delicate embroidered detailing to complete the look.

Perfect for festive gatherings, intimate daawats and special occasions.`;

const DESC_FESTIVE_YELLOW = `Colour: Yellow
Fabric: Premium Textured Cotton

Our beautiful yellow outfit from the Festive Edit Collection is designed to bring effortless elegance to your festive wardrobe.

Crafted from premium textured cotton fabric featuring a subtle self-check weave, this ensemble showcases a beautiful sunshine yellow shade with soft pastel embroidery.

The delicate embroidery and elegant detailing add a graceful charm, creating a refreshing and sophisticated look.

Perfect for daytime outings, lunch dates, festive gatherings and intimate daawats.`;

const DESC_FESTIVE_PINK = `Colour: Pink
Fabric: Premium Textured Cotton

Our beautiful pink outfit from the Festive Edit Collection is designed to bring effortless elegance to your festive wardrobe.

Crafted from premium textured cotton fabric featuring a subtle self-check weave, this ensemble showcases a beautiful soft pink shade with delicate pastel embroidery.

The delicate embroidery and elegant detailing add a graceful charm, creating a refreshing and sophisticated look.

Perfect for daytime outings, lunch dates, festive gatherings and intimate daawats.`;

const DESC_HEER = `Colour: Ivory Gold

Elegance woven in every detail.

Meet HEER — a timeless statement of grace, featuring a stunning ivory-gold canvas adorned with intricate embellishments, delicate sequin work and luxurious detailing that makes every moment feel special.

Designed for the girl who loves to shine effortlessly, HEER is your perfect pick for wedding festivities, intimate celebrations and those unforgettable moments.

A little sparkle, a lot of elegance — because some outfits are simply unforgettable.`;

const DESC_TEAL = `Colour: Teal
Fabric: Premium Russian Silk
Outfit: 3-Piece

Discover timeless luxury with this beautiful teal Russian silk three-piece ensemble.

Crafted from high-quality Russian silk, this elegant outfit features a beautifully designed dress paired with a luxurious heavy dupatta.

The dupatta is finished with delicate lace detailing along all four sides, adding a refined and sophisticated touch to the overall look.

Its rich fabric and elegant finishing make it a perfect choice for festive celebrations, formal gatherings and special occasions.`;

const DESC_MAHTAB = `Colour: Sky Baby Blue
Fabric: Russian Silk
Outfit: 2-Piece (Shirt & Palazzos)

MAHTAB is a beautiful two-piece ensemble crafted in luxurious Russian Silk, featuring a full-length shirt adorned with delicate sequin embellishments, paired with matching wide-leg palazzos.

The look is completed with a dreamy sky baby blue dupatta, beautifully detailed with intricate Cut Dana work — adding the perfect touch of sparkle.

Product Details:
- Fabric: Russian Silk
- Outfit: 2-Piece (Shirt & Palazzos)
- Shirt: Full-length with delicate sequin detailing
- Dupatta: Sky Baby Blue with Cut Dana work

MAHTAB — where elegance meets sparkle.`;

const DESC_YILDIZ = `Colour: Deep Maroon
Fabric: Velvet
Outfit: 2-Piece (Long Shirt & Shawl)

A winter statement piece designed to make an impression.

YILDIZ is a deep maroon velvet kaftan-style two-piece featuring a beautifully tailored long shirt with elegant side slits and a matching shawl.

The rich velvet texture paired with its flowy silhouette creates an effortlessly graceful and luxurious appearance.

Designed for women who appreciate timeless elegance, YILDIZ is a perfect pick for winter festivities, intimate occasions and sophisticated evening gatherings.

Timeless, graceful and effortlessly luxurious.`;

const DESC_MEHR = `Colour: Blue
Fabric: Velvet
Outfit: 3-Piece

Step into elegance with MEHR, our stunning blue velvet three-piece ensemble, designed to make every moment unforgettable.

This luxurious outfit features an intricately detailed neckline that adds a touch of sophistication and charm.

The delicate lace detailing on the sleeves and daman enhances the overall grace of the ensemble, while the heavy fancy-shaded shawl complements the outfit beautifully.

A perfect combination of richness, elegance and traditional charm, MEHR is an ideal choice for winter festivities, formal gatherings and special occasions.`;

const DESC_HASEEN = `Colour: Dark Green
Fabric: Premium Velvet
Dupatta: Soft Chiffon
Style: Elegant | Festive | Formal Wear

Introducing HASEEN, a stunning dark green ensemble crafted from premium velvet, designed for a rich and sophisticated appearance.

The luxurious velvet fabric creates an elegant look, beautifully complemented by a soft chiffon dupatta that adds a graceful and delicate finishing touch.

Its timeless styling and rich colour make it a beautiful choice for festive celebrations, formal gatherings, evening events and special occasions.

HASEEN is all about effortless sophistication, traditional elegance and timeless charm.`;

const DESC_DAIZY = `Colour: Grey
Customisation: Available

Product description and additional specifications will be provided separately.`;

const DESC_ISTAAGBAL = `Colour: Sage Green
Outfit: Stitched 3-Piece
Fabric: Stretchable Fabric & Crepe Silk Lehenga
Dupatta: Mesh Pre-Draped Pearl Dupatta

Introducing ISTAQBAAL-E-HAYAT, an exquisite statement ensemble designed to bring elegance and sparkle to your special occasions.

Featuring a beautifully hand-embroidered top adorned with reflective Cut Dana work, this stunning outfit catches the light with its radiant embellishments. Crafted on stretchable fabric, the top is designed to accentuate the silhouette beautifully.

Paired with a luxurious crepe silk lehenga that adds graceful movement and sophistication to the ensemble.

The look is completed with a dreamy mesh pre-draped dupatta adorned with delicate pearl detailing, creating a perfect balance of glamour and elegance.

Size & Fit:
- Stitched Article
- 3-Piece Outfit
- Model Height: 5’2”
- Model Wearing: Small`;

const DESC_DHANAK = `Colour: Gold
Outfit: Stitched 3-Piece

Introducing DHANAK, a beautiful gold traditional ensemble that combines timeless charm with delicate contemporary detailing.

Featuring an elegant U-shaped neckline adorned with exquisite pearls, mirrors and sequins, this outfit creates a graceful and eye-catching look.

The beautifully highlighted georgette shirt is embellished with sparkling sequins, adding richness and sophistication to the design.

Paired with elegant pants and a flowy dupatta featuring intricate four-sided border detailing, DHANAK is a perfect combination of traditional craftsmanship and effortless elegance.

A stunning choice for festive celebrations, daawats and special occasions.`;

const DESC_QURBAT = `Colour: Dark Green, Pink
Outfit: Lehenga Choli Ensemble
Dupatta: Chiffon with Kiran-Gotta Detailing

Discover timeless bridal elegance with QURBAT E QALB, a meticulously crafted lehenga choli ensemble in beautiful dark green and pink shades.

The ensemble features a stunning choli adorned with intricate threadwork and delicate sequin embellishments, creating a luxurious and beautifully detailed appearance.

The matching lehenga adds timeless sophistication and graceful movement, making the outfit a statement of traditional elegance.

Completing this exquisite ensemble is a chiffon Kiran-Gotta dupatta featuring delicate handworked butti detailing.

Showcasing beautiful craftsmanship and refined design, QURBAT E QALB perfectly blends traditional artistry with modern elegance.`;

const DESC_CARNATION = `Colour: Multi
Fabric: Lawn
Outfit: Stitched 3-Piece
Shirt: Embroidered Lawn Shirt
Trouser: Lawn Trouser
Dupatta: Chiffon

Introducing CARNATION, a beautiful and comfortable everyday ensemble designed to bring effortless elegance to your wardrobe.

Crafted from comfortable lawn fabric, this stitched three-piece outfit features a colourful floral print that adds a refreshing and vibrant touch to its overall appearance.

The embroidered shirt brings delicate detailing, while the matching trouser creates a coordinated and graceful look.

Paired with a lightweight chiffon dupatta that adds an elegant finishing touch, CARNATION is perfect for everyday wear, casual outings and relaxed daytime gatherings.

A lovely combination of comfort, colour and everyday sophistication.`;

const DESC_JHILK = `Colours: Ferozi (Light Blue), Light Pink, Dark Blue, Sea Blue, Grey, Yellow, Red
Fabric: Sequined Silk Net
Dupatta: Silk Net with Borders

Introducing JHILK, an exquisite Eid ensemble designed to make every celebration extra special.

Beautifully crafted from luxurious sequined silk net, this elegant outfit features a graceful drape with delicate sparkle that creates a sophisticated and ethereal appearance.

The shimmering sequined fabric adds a touch of glamour, making it a perfect statement piece for festive occasions.

Paired with a matching silk net dupatta featuring beautifully detailed borders, the ensemble is completed with an elegant and refined finish.

Perfect for Eid celebrations, festive gatherings, weddings and special occasions.

Note: Actual colour may vary slightly due to lighting conditions and photo editing.`;

const DESC_GULNAAR = `Colour: Deep Red
Dupatta: Chiffon with Borders

Introducing GULNAAR, a stunning deep red ensemble designed to make a timeless statement this Eid.

Featuring a beautiful one-colour deep red design, this elegant outfit embraces the richness and sophistication of a classic deep red shade.

The graceful silhouette and flowy appearance create an effortlessly elegant look, while the matching chiffon dupatta with beautifully detailed borders adds an extra touch of refinement.

Perfect for Eid celebrations, festive gatherings, intimate daawats and special occasions.

GULNAAR is a beautiful expression of timeless colour, effortless grace and understated elegance.`;

const DESC_CHAAND = `Colour: White
Fabric: Chiffon
Dupatta: Matching Chiffon

Introducing CHAAND, a dreamy white chiffon ensemble designed to make you feel like a Chand Ka Tukra.

Crafted from lightweight and graceful chiffon fabric, this beautiful outfit features delicate border detailing on the daman and sleeves, adding an elegant touch to its overall design.

The soft and flowy fabric drapes beautifully, ensuring comfort while creating a graceful and sophisticated silhouette.

Paired with a matching chiffon dupatta, this timeless ensemble offers versatile styling possibilities and completes the look with effortless charm.

Perfect for weddings, festive celebrations, Eid gatherings and special occasions.

CHAAND is all about purity, elegance and timeless beauty.`;

const DESC_SIYAAH = `Colour: Black
Outfit: 3-Piece
Dress & Dupatta Fabric: Silk Net
Trouser Fabric: Cotton Silk
Embroidery: Heavy Intricate Embroidery
Dupatta: Heavy Dupatta with Four-Sided Lace Trim & Sequins
Customisation: Size Customisation Available

Introducing SIYAAH, a stunning black three-piece embroidered ensemble designed for those who love timeless sophistication and statement dressing.

Crafted with luxurious silk net fabric for the dress and dupatta, this elegant outfit features heavy and intricate embroidery that adds richness and exquisite detailing throughout the ensemble.

The matching cotton silk trouser completes the look with a refined finish.

The highlight of SIYAAH is its heavy dupatta, beautifully enhanced with sparkling sequin details and delicate lace trimming along all four sides.

A perfect combination of luxurious textures, intricate craftsmanship and classic black elegance.

Ideal for weddings, evening events, formal celebrations and special occasions.`;

const DESC_ZARDKAARI = `Colour: Vibrant Yellow
Fabric: Premium Lawn
Dupatta: Chiffon
Embroidery: Chikankari Work

Introducing ZARDKAARI, a beautiful sunshine-yellow lawn ensemble designed to brighten your wardrobe with effortless elegance.

Crafted from premium lawn fabric, this lightweight and comfortable outfit features a vibrant yellow shade that radiates warmth and freshness.

The front is adorned with exquisite Chikankari embroidery, adding delicate traditional craftsmanship and a sophisticated touch to the overall design.

Paired with a graceful chiffon dupatta, the ensemble creates a beautiful balance of comfort, elegance and timeless charm.

Perfect for daytime gatherings, casual festive occasions, lunch dates and special celebrations.

ZARDKAARI is the perfect choice for those who appreciate classic traditional detailing with a refreshing modern touch.`;

const DESC_RAQS = `Colour: Black & Beige
Fabric: High-Quality Lawn
Print: Black & Beige Floral Print
Sleeves: Long Sleeves with Black Lace Cuffs
Dupatta: Matching Chiffon
Details: Intricate Cutwork

Introducing RAQS, an elegant floral lawn ensemble that beautifully combines classic prints with delicate contemporary detailing.

Crafted from high-quality lawn fabric, this outfit offers a soft, breathable and comfortable feel, making it a beautiful choice for special occasions and daytime gatherings.

Featuring a captivating black and beige floral print, RAQS creates a sophisticated and timeless appearance.

The long sleeves are enhanced with delicate black lace detailing on the cuffs, adding a refined touch of elegance. Intricate cutwork details further elevate the design and bring a distinctive charm to the ensemble.

Paired with a matching chiffon dupatta, this outfit offers a graceful and coordinated look.

RAQS is a beautiful blend of classic design, comfort and modern elegance.`;

const DESC_XENIA = `Fabric: Premium Lawn
Outfit: Shalwar Kameez
Print: Floral Print
Dupatta: Matching Chiffon

Introducing XENIA, a beautiful floral lawn shalwar kameez designed to bring effortless elegance and everyday comfort to your wardrobe.

Crafted from premium lawn fabric, this ensemble offers a soft texture and breathable feel, making it perfect for comfortable all-day wear.

The vibrant and eye-catching floral print adds a refreshing and feminine touch, creating a graceful look that never goes out of style.

Paired with a matching chiffon dupatta, the outfit is completed with an elegant and sophisticated finish.

Thoughtfully designed to offer a flattering fit and effortless styling, XENIA is perfect for casual outings, daytime gatherings and everyday occasions.

A timeless combination of comfort, freshness and classic elegance.`;

const DESC_MIRAAL = `Colour: Pure White
Fabric: Lawn
Dupatta: Heavily Embellished with Indian Handwork

Introducing MIRAAL, an exquisite white lawn ensemble that celebrates understated elegance with luxurious traditional craftsmanship.

The outfit features a beautifully refined plain white lawn base, offering a comfortable, versatile and timeless look.

The true highlight of MIRAAL is its breathtaking dupatta, showcasing exquisite Indian craftsmanship and elaborate handwork.

Lavishly adorned with detailed embroidery, shimmering Sheesha mirror work and radiant Kundan embellishments, the dupatta adds exceptional richness and grandeur to the overall ensemble.

The beautiful contrast between the minimal white outfit and the heavily embellished dupatta creates a sophisticated statement look.

Perfect for festive celebrations, weddings, intimate daawats and special occasions.

MIRAAL is where simplicity meets extraordinary craftsmanship.`;

const DESC_ZIMAL =
    "Colour: Dark Purple\n\nProduct description and additional specifications are yet to be provided.";

const DESC_LAMELIA = `Colours: Black, Purple, Red, Light Mauve Pink, Royal Blue, Beige

Introducing LAMELIA, a beautiful ensemble available in six colour options.

Explore the elegance of LAMELIA in multiple shades, offering customers the flexibility to choose their preferred colour.`;

const DESC_TULIP = `Colour: Multi
Fabric: Lawn
Outfit: Stitched 3-Piece
Shirt: Embroidered Lawn Shirt
Trouser: Lawn Trouser
Dupatta: Chiffon
Cut: Basic

Introducing TULIP, a beautiful and comfortable three-piece lawn ensemble designed to bring effortless elegance to your everyday wardrobe.

Crafted from comfortable lawn fabric, this outfit features a colourful floral print that adds a refreshing and feminine touch to its overall appearance.

The embroidered shirt brings delicate detailing, while the matching trouser creates a coordinated and graceful look.

Paired with a lightweight chiffon dupatta, TULIP offers the perfect combination of comfort, style and everyday sophistication.

Perfect for casual outings, daytime gatherings and everyday wear.`;

const DESC_GUL = `Colour: Black with Red Floral Print

A graceful black ensemble featuring a beautiful red floral print with delicate contrasting details. Designed with an elegant high neckline, stylish long sleeves and a flowing flared silhouette, this outfit creates a timeless yet statement-making look.

The vibrant red floral patterns beautifully complement the black base, adding a touch of bold elegance and feminine charm.

Perfect for evening gatherings, festive occasions and special celebrations.`;

const DESC_KAYA = `Colour: Black
Fabric: Velvet

Introducing KAYA, an elegant black velvet ensemble designed to make a sophisticated statement.

Crafted in luxurious black velvet, this outfit features intricate ivory embroidery along the front neckline, creating a beautifully detailed and graceful look.

The elegant sleeves and hemline are enhanced with matching ivory embellishments, while the coordinating black dupatta, finished with beautifully embroidered borders, completes the ensemble.

A perfect blend of traditional elegance and timeless sophistication, KAYA is ideal for formal gatherings, evening occasions and festive celebrations.`;

export const collections: Collection[] = [
  { slug: "qurbat", name: "Qurbat E Qalb", coverImage: "/collection/qurbat1/dg-1.jpg", description: DESC_QURBAT },
  { slug: "hayat", name: "Istaqbaal-E-Hayat", coverImage: "/collection/hayat2/dg-2.jpg", description: DESC_ISTAAGBAL },
  { slug: "jhilk", name: "Jhilk", homeFeatured: true, coverImage: "/collection/jhilk3/dg-3.jpg", description: DESC_JHILK },
  { slug: "gulnaar", name: "Gulnaar", homeFeatured: true, coverImage: "/collection/gulnaar4/dg-4.jpg", description: DESC_GULNAAR },
  { slug: "chaand", name: "Chaand", coverImage: "/collection/chaand5/dg-5.jpg", description: DESC_CHAAND },
  { slug: "siyaah", name: "Siyaah", homeFeatured: true, coverImage: "/collection/siyaah6/dg-6.jpg", description: DESC_SIYAAH },
  { slug: "zardkaari", name: "Zardkaari", coverImage: "/collection/zardkaari7/dg-7.jpg", description: DESC_ZARDKAARI },
  { slug: "raqs", name: "Raqs", coverImage: "/collection/raqs8/dg-8.jpg", description: DESC_RAQS },
  { slug: "dhanak", name: "Dhanak", homeFeatured: true, coverImage: "/collection/dhanak9/dg-9.jpg", coverVideo: "/collection/dhanak9/dg-9i.mp4", description: DESC_DHANAK },
  { slug: "miraal", name: "Miraal", coverImage: "/collection/miraal10/dg-10.jpg", description: DESC_MIRAAL },
  { slug: "carnation", name: "Carnation", coverImage: "/collection/carnation11/dg-11.jpg", description: DESC_CARNATION },
  { slug: "tulip", name: "Tulip", coverImage: "/collection/tulip12/dg-12.jpg", description: DESC_TULIP },
  { slug: "xenia", name: "Xenia", coverImage: "/collection/Xenia13/dg-13.jpg", description: DESC_XENIA },
  { slug: "heer", name: "HEER", coverImage: "/collection/heer17/dg-17.jpeg", description: DESC_HEER },
  { slug: "mahtab", name: "MAHTAB", coverImage: "/collection/mahtab19/dg-19.jpeg", description: DESC_MAHTAB },
  { slug: "zimal", name: "ZIMAL", coverImage: "/collection/zimal23/dg-23.jpeg", description: DESC_ZIMAL },
  { slug: "lamelia", name: "LAMELIA", coverImage: "/collection/lamelia18/dg-18.jpeg", description: DESC_LAMELIA },
  { slug: "gul", name: "Gul", coverImage: "/collection/gul15/dg-15.jpeg", description: DESC_GUL },
  { slug: "haseen", name: "HASEEN", coverImage: "/collection/haseen16/dg-16.jpeg", description: DESC_HASEEN },
  { slug: "makhmal", name: "KAYA", coverImage: "/collection/kaya14/dg-14b.jpeg", description: DESC_KAYA },
  { slug: "yildiz", name: "YILDIZ", coverImage: "/collection/yildiz22/dg-22.jpeg", description: DESC_YILDIZ },
  { slug: "teal", name: "Teal Russian Silk Ensemble", coverImage: "/collection/teal21/dg-21.jpeg", description: DESC_TEAL },
  { slug: "mehr", name: "MEHR", coverImage: "/collection/mehr20/dg-20.jpeg", description: DESC_MEHR },
  {
    slug: "daisy-saree",
    name: "DAIZY",
    coverImage: "/collection/daisy(saree)28/dg-28.jpeg",
    description: DESC_DAIZY,
  },
  {
    slug: "festive-edit",
    name: "Festive Edit",
    coverImage: "/collection/festive-edit/pink25/dg-25.jpeg",
    description: DESC_FESTIVE,
  },
];

/** Sizes follow the brand size chart (public/size-chart.png): S, M, L. */
const PLACEHOLDER_SIZES = ["S", "M", "L"];
const PLACEHOLDER_COLORS = ["Ivory", "Mauve", "Black"];
const PLACEHOLDER_STOCK = 10;

type SeedDefaults =
  | "sizes"
  | "colors"
  | "stock"
  | "video"
  | "care"
  | "fabric"
  | "sizeChart"
  | "published"
  | "createdAt"
  | "updatedAt";

type SeedInput = Omit<Product, SeedDefaults> & Partial<Pick<Product, SeedDefaults>>;

function product(input: SeedInput): Product {
  return {
    sizes: PLACEHOLDER_SIZES,
    colors: PLACEHOLDER_COLORS,
    stock: PLACEHOLDER_STOCK,
    video: null,
    care: null,
    fabric: null,
    sizeChart: "/size-chart.png",
    published: true,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    ...input,
  };
}

export const products: Product[] = [
  product({
    slug: "qurbat",
    name: "Qurbat E Qalb",
    collection: "Qurbat E Qalb",
    collectionSlug: "qurbat",
    price: 19500,
    coverImage: "/collection/qurbat1/dg-1.jpg",
    images: [
      "/collection/qurbat1/dg-1.jpg",
      "/collection/qurbat1/dg-1b.jpg",
      "/collection/qurbat1/dg-1c.jpg",
      "/collection/qurbat1/dg-1d.jpg",
    ],
    description: DESC_QURBAT,
      colors: ["Dark Green", "Pink"],
    featured: true,
  }),
  product({
    slug: "hayat",
    name: "Istaqbaal-E-Hayat",
    collection: "Istaqbaal-E-Hayat",
    collectionSlug: "hayat",
    price: 17770,
    coverImage: "/collection/hayat2/dg-2.jpg",
    images: [
      "/collection/hayat2/dg-2.jpg",
      "/collection/hayat2/dg-2b.jpg",
      "/collection/hayat2/dg-2c.jpg",
      "/collection/hayat2/dg-2d.jpg",
    ],
      description: DESC_ISTAAGBAL,
      colors: ["Sage Green"],
      fabric: "Stretchable Fabric & Crepe Silk Lehenga",
    featured: true,
  }),
  product({
    slug: "jhilk",
    name: "Jhilk",
    collection: "Jhilk",
    collectionSlug: "jhilk",
    price: 15000,
    coverImage: "/collection/jhilk3/dg-3.jpg",
    images: [
      "/collection/jhilk3/dg-3e.mp4",
      "/collection/jhilk3/dg-3.jpg",
      "/collection/jhilk3/dg-3b.jpg",
      "/collection/jhilk3/dg-3c.jpg",
      "/collection/jhilk3/dg-3d.jpg",
      "/collection/jhilk3/dg-e3.jpg",
    ],
    video: "/collection/jhilk3/dg-3e.mp4",
      description: DESC_JHILK,
      colors: [
        "Ferozi (Light Blue)",
        "Light Pink",
        "Dark Blue",
        "Sea Blue",
        "Grey",
        "Yellow",
        "Red",
      ],
      fabric: "Sequined Silk Net",
    featured: true,
  }),
  product({
    slug: "gulnaar",
    name: "Gulnaar",
    collection: "Gulnaar",
    collectionSlug: "gulnaar",
    price: 15000,
    coverImage: "/collection/gulnaar4/dg-4.jpg",
    images: [
      "/collection/gulnaar4/dg-4f.mp4",
      "/collection/gulnaar4/dg-4.jpg",
      "/collection/gulnaar4/dg-4b.jpg",
      "/collection/gulnaar4/dg-4c.jpg",
      "/collection/gulnaar4/dg-4d.jpg",
      "/collection/gulnaar4/dg-e2.jpg",
    ],
    video: "/collection/gulnaar4/dg-4f.mp4",
    description: DESC_GULNAAR,
      colors: ["Deep Red"],
    featured: true,
  }),
  product({
    slug: "chaand",
    name: "Chaand",
    collection: "Chaand",
    collectionSlug: "chaand",
    price: 14500,
    coverImage: "/collection/chaand5/dg-5.jpg",
    images: [
      "/collection/chaand5/dg-5.jpg",
      "/collection/chaand5/dg-5b.jpg",
      "/collection/chaand5/dg-5c.jpg",
      "/collection/chaand5/dg-5d.jpg",
      "/collection/chaand5/dg-e1.jpg",
    ],
    description: DESC_CHAAND,
    colors: ["White"],
    fabric: "Chiffon",
    featured: true,
  }),
  product({
    slug: "siyaah",
    name: "Siyaah",
    collection: "Siyaah",
    collectionSlug: "siyaah",
    price: 16800,
    coverImage: "/collection/siyaah6/dg-6.jpg",
    images: [
      "/collection/siyaah6/dg-6e.mp4",
      "/collection/siyaah6/dg-6.jpg",
      "/collection/siyaah6/dg-6b.jpg",
      "/collection/siyaah6/dg-6c.jpg",
      "/collection/siyaah6/dg-6d.jpg",
    ],
    video: "/collection/siyaah6/dg-6e.mp4",
    description: DESC_SIYAAH,
    colors: ["Black"],
    fabric: "Silk Net",
    featured: true,
  }),
  product({
    slug: "zardkaari",
    name: "Zardkaari",
    collection: "Zardkaari",
    collectionSlug: "zardkaari",
    price: 10480,
    coverImage: "/collection/zardkaari7/dg-7.jpg",
    images: [
      "/collection/zardkaari7/dg-7.jpg",
      "/collection/zardkaari7/dg-7b.jpg",
      "/collection/zardkaari7/dg-7c.jpg",
      "/collection/zardkaari7/dg-7d.jpg",
    ],
    description: DESC_ZARDKAARI,
    colors: ["Vibrant Yellow"],
    fabric: "Premium Lawn",
    featured: true,
  }),
  product({
    slug: "raqs",
    name: "Raqs",
    collection: "Raqs",
    collectionSlug: "raqs",
    price: 10480,
    coverImage: "/collection/raqs8/dg-8.jpg",
    images: [
      "/collection/raqs8/dg-8.jpg",
      "/collection/raqs8/dg-8b.jpg",
      "/collection/raqs8/dg-8c.jpg",
      "/collection/raqs8/dg-8d.jpg",
    ],
    description: DESC_RAQS,
    colors: ["Black & Beige"],
    fabric: "High-Quality Lawn",
    featured: true,
  }),
  product({
    slug: "dhanak",
    name: "Dhanak",
    collection: "Dhanak",
    collectionSlug: "dhanak",
    price: 18000,
    coverImage: "/collection/dhanak9/dg-9.jpg",
    images: [
      "/collection/dhanak9/dg-9f.mp4",
      "/collection/dhanak9/dg-9g.mp4",
      "/collection/dhanak9/dg-9h.mp4",
      "/collection/dhanak9/dg-9i.mp4",
      "/collection/dhanak9/dg-9.jpg",
      "/collection/dhanak9/dg-9b.jpg",
      "/collection/dhanak9/dg-9c.jpg",
      "/collection/dhanak9/dg-9d.jpg",
      "/collection/dhanak9/dg-e4.jpg",
    ],
    video: "/collection/dhanak9/dg-9f.mp4",
    description: DESC_DHANAK,
      colors: ["Gold"],
    featured: false,
  }),
  product({
    slug: "miraal",
    name: "Miraal",
    collection: "Miraal",
    collectionSlug: "miraal",
    price: 10890,
    coverImage: "/collection/miraal10/dg-10.jpg",
    images: [
      "/collection/miraal10/dg-10.jpg",
      "/collection/miraal10/dg-10b.jpg",
      "/collection/miraal10/dg-10c.jpg",
      "/collection/miraal10/dg-10d.jpg",
    ],
    description: DESC_MIRAAL,
    colors: ["Pure White"],
    fabric: "Lawn",
    featured: false,
  }),
  product({
    slug: "carnation",
    name: "Carnation",
    collection: "Carnation",
    collectionSlug: "carnation",
    price: 7500,
    coverImage: "/collection/carnation11/dg-11c.jpg",
    images: [
      "/collection/carnation11/dg-11.jpg",
      "/collection/carnation11/dg-11b.jpg",
      "/collection/carnation11/dg-11c.jpg",
      "/collection/carnation11/dg-11d.jpg",
    ],
    description: DESC_CARNATION,
    colors: ["Cream Floral Print"],
    fabric: "Lawn",
    featured: false,
  }),
  product({
    slug: "tulip",
    name: "Tulip",
    collection: "Tulip",
    collectionSlug: "tulip",
    price: 7500,
    coverImage: "/collection/tulip12/dg-12.jpg",
    images: [
      "/collection/tulip12/dg-12.jpg",
      "/collection/tulip12/dg-12b.jpg",
      "/collection/tulip12/dg-12c.jpg",
      "/collection/tulip12/dg-12d.jpg",
    ],
    description: DESC_TULIP,
    colors: ["White Floral Print"],
    fabric: "Lawn",
    featured: false,
  }),
  product({
    slug: "xenia",
    name: "Xenia",
    collection: "Xenia",
    collectionSlug: "xenia",
    price: 9480,
    coverImage: "/collection/Xenia13/dg-13c.jpg",
    images: [
      "/collection/Xenia13/dg-13.jpg",
      "/collection/Xenia13/dg-13b.jpg",
      "/collection/Xenia13/dg-13c.jpg",
      "/collection/Xenia13/dg-13d.jpg",
    ],
      description: DESC_XENIA,
      colors: ["Ivory Floral Print"],
      fabric: "Premium Lawn",
    featured: false,
  }),
  product({
    slug: "heer",
    name: "HEER",
    collection: "HEER",
    collectionSlug: "heer",
    price: 18500,
    coverImage: "/collection/heer17/dg-17.jpeg",
    images: [
      "/collection/heer17/dg-17d.mp4",
      "/collection/heer17/dg-17e.mp4",
      "/collection/heer17/dg-17.jpeg",
      "/collection/heer17/dg-17b.jpeg",
      "/collection/heer17/dg-17c.jpeg",
      "/collection/heer17/dg-17d.jpeg",
    ],
    video: "/collection/heer17/dg-17d.mp4",
    description: DESC_HEER,
    colors: ["Ivory Gold"],
    featured: true,
    homepageSection: "new-arrivals",
  }),
  product({
    slug: "mahtab",
    name: "MAHTAB",
    collection: "MAHTAB",
    collectionSlug: "mahtab",
    price: 15550,
    coverImage: "/collection/mahtab19/dg-19.jpeg",
    images: [
      "/collection/mahtab19/dg-19e.mp4",
      "/collection/mahtab19/dg-19.jpeg",
      "/collection/mahtab19/dg-19b.jpeg",
      "/collection/mahtab19/dg-19c.jpeg",
      "/collection/mahtab19/dg-19d.jpeg",
    ],
    video: "/collection/mahtab19/dg-19e.mp4",
    description: DESC_MAHTAB,
    colors: ["Sky Baby Blue"],
    fabric: "Russian Silk",
    featured: true,
    homepageSection: "new-arrivals",
  }),
  product({
    slug: "zimal",
    name: "ZIMAL",
    collection: "ZIMAL",
    collectionSlug: "zimal",
    price: 15550,
    coverImage: "/collection/zimal23/dg-23d.jpeg",
    images: [
      "/collection/zimal23/dg-23f.mp4",
      "/collection/zimal23/dg-23.jpeg",
      "/collection/zimal23/dg-23b.jpeg",
      "/collection/zimal23/dg-23c.jpeg",
      "/collection/zimal23/dg-23d.jpeg",
      "/collection/zimal23/dg-23e.jpeg",
    ],
    video: "/collection/zimal23/dg-23f.mp4",
    description: DESC_ZIMAL,
    colors: ["Dark Purple"],
    featured: true,
    homepageSection: "new-arrivals",
  }),
  product({
    slug: "lamelia",
    name: "LAMELIA",
    collection: "LAMELIA",
    collectionSlug: "lamelia",
    price: 15550,
    coverImage: "/collection/lamelia18/dg-18c.jpeg",
    images: [
      "/collection/lamelia18/dg-18i.mp4",
      "/collection/lamelia18/dg-18.jpeg",
      "/collection/lamelia18/dg-18b.jpeg",
      "/collection/lamelia18/dg-18c.jpeg",
      "/collection/lamelia18/dg-18d.jpeg",
      "/collection/lamelia18/dg-18e.jpeg",
      "/collection/lamelia18/dg-18f.jpeg",
      "/collection/lamelia18/dg-18g.jpeg",
      "/collection/lamelia18/dg-18h.jpeg",
    ],
    video: "/collection/lamelia18/dg-18i.mp4",
      description: DESC_LAMELIA,
      colors: ["Black", "Purple", "Red", "Light Mauve Pink", "Royal Blue", "Beige"],
      featured: true,
      homepageSection: "new-arrivals",
  }),
  product({
    slug: "makhmal",
    name: "KAYA",
    collection: "KAYA",
    collectionSlug: "makhmal",
    price: 17550,
    coverImage: "/collection/kaya14/dg-14d.jpeg",
    images: [
      "/collection/kaya14/dg-14.mp4",
      "/collection/kaya14/dg-14b.jpeg",
      "/collection/kaya14/dg-14c.jpeg",
      "/collection/kaya14/dg-14d.jpeg",
      "/collection/kaya14/dg-14e.jpeg",
    ],
    video: "/collection/kaya14/dg-14.mp4",
    description: DESC_KAYA,
    colors: ["Black"],
    fabric: "Velvet",
    featured: false,
    homepageSection: "winter",
  }),
  product({
    slug: "yildiz",
    name: "YILDIZ",
    collection: "YILDIZ",
    collectionSlug: "yildiz",
    price: 17550,
    coverImage: "/collection/yildiz22/dg-22.jpeg",
    images: [
      "/collection/yildiz22/dg-22e.mp4",
      "/collection/yildiz22/dg-22.jpeg",
      "/collection/yildiz22/dg-22b.jpeg",
      "/collection/yildiz22/dg-22c.jpeg",
      "/collection/yildiz22/dg-22d.jpeg",
    ],
    video: "/collection/yildiz22/dg-22e.mp4",
    description: DESC_YILDIZ,
    colors: ["Deep Maroon"],
    fabric: "Velvet",
    featured: false,
    homepageSection: "winter",
  }),
  product({
    slug: "gul",
    name: "Gul",
    collection: "Gul",
    collectionSlug: "gul",
    price: 16500,
    coverImage: "/collection/gul15/dg-15.jpeg",
    images: [
      "/collection/gul15/dg-15e.mp4",
      "/collection/gul15/dg-15.jpeg",
      "/collection/gul15/dg-15b.jpeg",
      "/collection/gul15/dg-15c.jpeg",
      "/collection/gul15/dg-15d.jpeg",
    ],
    video: "/collection/gul15/dg-15e.mp4",
    description: DESC_GUL,
    colors: ["Black with Red Floral Print"],
    featured: false,
  }),
  product({
    slug: "haseen",
    name: "HASEEN",
    collection: "HASEEN",
    collectionSlug: "haseen",
    price: 17000,
    coverImage: "/collection/haseen16/dg-16.jpeg",
    coverPos: "50% 85%",
    images: [
      "/collection/haseen16/dg-16e.mp4",
      "/collection/haseen16/dg-16.jpeg",
      "/collection/haseen16/dg-16b.jpeg",
      "/collection/haseen16/dg-16c.jpeg",
      "/collection/haseen16/dg-16d.jpeg",
    ],
    video: "/collection/haseen16/dg-16e.mp4",
    description: DESC_HASEEN,
    colors: ["Dark Green"],
    fabric: "Premium Velvet",
    featured: false,
  }),
  product({
    slug: "teal",
    name: "Teal Russian Silk Ensemble",
    collection: "Teal Russian Silk Ensemble",
    collectionSlug: "teal",
    price: 21500,
    coverImage: "/collection/teal21/dg-21.jpeg",
    coverPos: "50% 0%",
    images: [
      "/collection/teal21/dg-21e.mp4",
      "/collection/teal21/dg-21.jpeg",
      "/collection/teal21/dg-21b.jpeg",
      "/collection/teal21/dg-21c.jpeg",
      "/collection/teal21/dg-21d.jpeg",
    ],
    video: "/collection/teal21/dg-21e.mp4",
    description: DESC_TEAL,
    colors: ["Teal"],
    fabric: "Premium Russian Silk",
    featured: false,
  }),
  product({
    slug: "deep-navy-blue",
    name: "Deep Navy Blue",
    collection: "Festive Edit",
    collectionSlug: "festive-edit",
    price: 9999,
    coverImage: "/collection/festive-edit/deep-navy-blue24/dg-24.jpeg",
    images: [
      "/collection/festive-edit/deep-navy-blue24/dg-24e.mp4",
      "/collection/festive-edit/deep-navy-blue24/dg-24.jpeg",
      "/collection/festive-edit/deep-navy-blue24/dg-24b.jpeg",
      "/collection/festive-edit/deep-navy-blue24/dg-24c.jpeg",
      "/collection/festive-edit/deep-navy-blue24/dg-24d.jpeg",
    ],
    video: "/collection/festive-edit/deep-navy-blue24/dg-24e.mp4",
    description: DESC_FESTIVE_NAVY,
    colors: ["Deep Navy Blue"],
    fabric: "Premium Self Cotton Lawn",
    featured: false,
    homepageSection: "festive",
  }),
  product({
    slug: "pink",
    name: "Pink",
    collection: "Festive Edit",
    collectionSlug: "festive-edit",
    price: 9999,
    coverImage: "/collection/festive-edit/pink25/dg-25.jpeg",
    images: [
      "/collection/festive-edit/pink25/dg-25e.mp4",
      "/collection/festive-edit/pink25/dg-25.jpeg",
      "/collection/festive-edit/pink25/dg-25b.jpeg",
      "/collection/festive-edit/pink25/dg-25c.jpeg",
      "/collection/festive-edit/pink25/dg-25d.jpeg",
    ],
    video: "/collection/festive-edit/pink25/dg-25e.mp4",
    description: DESC_FESTIVE_PINK,
      colors: ["Pink"],
    fabric: "Premium Textured Cotton",
    featured: false,
    homepageSection: "festive",
  }),
  product({
    slug: "teal-green",
    name: "Teal Green",
    collection: "Festive Edit",
    collectionSlug: "festive-edit",
    price: 9999,
    coverImage: "/collection/festive-edit/teal-green26/dg-26.jpeg",
    images: [
      "/collection/festive-edit/teal-green26/dg-26e.mp4",
      "/collection/festive-edit/teal-green26/dg-26.jpeg",
      "/collection/festive-edit/teal-green26/dg-26b.jpeg",
      "/collection/festive-edit/teal-green26/dg-26c.jpeg",
      "/collection/festive-edit/teal-green26/dg-26d.jpeg",
    ],
    video: "/collection/festive-edit/teal-green26/dg-26e.mp4",
    description: DESC_FESTIVE_TEAL,
    colors: ["Teal Green"],
    featured: false,
    homepageSection: "festive",
  }),
  product({
    slug: "yellow",
    name: "Yellow",
    collection: "Festive Edit",
    collectionSlug: "festive-edit",
    price: 9999,
    coverImage: "/collection/festive-edit/yellow27/dg-27b.jpeg",
    images: [
      "/collection/festive-edit/yellow27/dg-27e.mp4",
      "/collection/festive-edit/yellow27/dg-27f.mp4",
      "/collection/festive-edit/yellow27/dg-27.jpeg",
      "/collection/festive-edit/yellow27/dg-27b.jpeg",
      "/collection/festive-edit/yellow27/dg-27c.jpeg",
      "/collection/festive-edit/yellow27/dg-27d.jpeg",
    ],
    video: "/collection/festive-edit/yellow27/dg-27e.mp4",
    description: DESC_FESTIVE_YELLOW,
      colors: ["Yellow"],
    fabric: "Premium Textured Cotton",
    featured: false,
    homepageSection: "festive",
  }),
  product({
    slug: "mehr",
    name: "MEHR",
    collection: "MEHR",
    collectionSlug: "mehr",
    price: 16550,
    coverImage: "/collection/mehr20/dg-20.jpeg",
    images: [
      "/collection/mehr20/dg-20f.mp4",
      "/collection/mehr20/dg-20.jpeg",
      "/collection/mehr20/dg-20b.jpeg",
      "/collection/mehr20/dg-20c.jpeg",
      "/collection/mehr20/dg-20d.jpeg",
      "/collection/mehr20/dg-20e.jpeg",
    ],
    video: "/collection/mehr20/dg-20f.mp4",
      description: DESC_MEHR,
      colors: ["Navy Blue"],
      fabric: "Velvet",
      featured: false,
      homepageSection: "winter",
  }),
  product({
    slug: "daisy-saree",
    name: "DAIZY",
    collection: "DAIZY",
    collectionSlug: "daisy-saree",
    price: 35000,
    coverImage: "/collection/daisy(saree)28/dg-28c.jpeg",
    images: [
      "/collection/daisy(saree)28/dg-28e.mp4",
      "/collection/daisy(saree)28/dg-28.jpeg",
      "/collection/daisy(saree)28/dg-28b.jpeg",
      "/collection/daisy(saree)28/dg-28c.jpeg",
      "/collection/daisy(saree)28/dg-28d.jpeg",
    ],
    video: "/collection/daisy(saree)28/dg-28e.mp4",
      description: DESC_DAIZY,
      colors: ["Silver Grey"],
      featured: false,
  }),
];

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function formatPrice(price: number | null): string {
  if (price === null) return "Price to be announced";
  return `PKR ${price.toLocaleString("en-PK")}`;
}
