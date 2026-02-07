import type { Product } from "./schema";

export const SEO_DOMAIN = "https://ladybeauty.co.ke";

export const LOCATIONS = [
  {
    name: "Nairobi",
    slug: "nairobi",
    country: "Kenya",
    region: "KE",
  },
  {
    name: "Kenya",
    slug: "kenya",
    country: "Kenya",
    region: "KE",
  },
];

export const LOCATION_CATEGORY_TARGETS = [
  { location: "nairobi", category: "panties" },
  { location: "nairobi", category: "thongs" },
  { location: "nairobi", category: "g-strings" },
  { location: "nairobi", category: "seamless" },
  { location: "nairobi", category: "lace" },
  { location: "nairobi", category: "boyshorts" },
  { location: "nairobi", category: "bikini" },
  { location: "nairobi", category: "cheeky" },
  { location: "nairobi", category: "high-waist" },
  { location: "nairobi", category: "hipster" },
  { location: "nairobi", category: "cotton" },
  { location: "nairobi", category: "bras" },
  { location: "nairobi", category: "bralettes" },
  { location: "nairobi", category: "sports-bras" },
  { location: "nairobi", category: "strapless" },
  { location: "nairobi", category: "push-up" },
  { location: "nairobi", category: "shapewear" },
  { location: "nairobi", category: "bodysuits" },
  { location: "nairobi", category: "nightwear" },
  { location: "nairobi", category: "sleepwear" },
  { location: "nairobi", category: "sets" },
  { location: "nairobi", category: "bridal" },
  { location: "nairobi", category: "lingerie" },
  { location: "kenya", category: "panties" },
  { location: "kenya", category: "thongs" },
  { location: "kenya", category: "g-strings" },
  { location: "kenya", category: "seamless" },
  { location: "kenya", category: "lace" },
  { location: "kenya", category: "cotton" },
  { location: "kenya", category: "bras" },
  { location: "kenya", category: "bralettes" },
  { location: "kenya", category: "sports-bras" },
  { location: "kenya", category: "strapless" },
  { location: "kenya", category: "push-up" },
  { location: "kenya", category: "shapewear" },
  { location: "kenya", category: "bodysuits" },
  { location: "kenya", category: "nightwear" },
  { location: "kenya", category: "sets" },
  { location: "kenya", category: "bridal" },
  { location: "kenya", category: "lingerie" },
];

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const titleCase = (value: string) =>
  value
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export const getPrimaryColor = (product: Product) => product.colors?.[0] || "";
export const getPrimaryMood = (product: Product) => product.moods?.[0] || "";
export const getPrimarySize = (product: Product) => product.sizes?.[0] || "";

export const buildProductPath = (product: Product) =>
  `/p/${slugify(product.category)}/${slugify(product.name)}-${product.id}`;

export const buildProductUrl = (product: Product, domain: string = SEO_DOMAIN) =>
  `${domain}${buildProductPath(product)}`;

export const buildCategoryPath = (category: string) => `/c/${slugify(category)}`;
export const buildMoodPath = (mood: string) => `/m/${slugify(mood)}`;
export const buildColorPath = (color: string) => `/color/${slugify(color)}`;
export const buildSizePath = (size: string) => `/size/${slugify(size)}`;
export const buildLocationPath = (location: string) => `/location/${slugify(location)}`;
export const buildLocationCategoryPath = (location: string, category: string) => `/${slugify(location)}/${slugify(category)}`;

export const buildProductTitle = (product: Product, location = "Nairobi, Kenya") =>
  `${product.name} ${titleCase(product.category)} | Luxury Lingerie ${location} | Lady Beauty`;

export const buildProductDescription = (product: Product, location = "Nairobi, Kenya") => {
  const color = getPrimaryColor(product);
  const sizes = product.sizes?.length ? product.sizes.slice(0, 4).join(", ") : "";
  const mood = getPrimaryMood(product);
  const price = product.salePrice || product.price;
  const fragments = [
    `${product.name} ${titleCase(product.category)}`,
    color ? `in ${titleCase(color)}` : "",
    mood ? `with a ${mood.toLowerCase()} vibe` : "",
    sizes ? `Sizes: ${sizes}` : "",
    price ? `From KSh ${price}` : "",
    `Discreet delivery across ${location}`,
  ].filter(Boolean);

  return `${fragments.join(". ")}. Shop premium lingerie at Lady Beauty.`;
};

export const buildCollectionTitle = (label: string, location = "Nairobi, Kenya") =>
  `${titleCase(label)} Lingerie | Shop ${location} | Lady Beauty`;

export const buildCollectionDescription = (label: string, location = "Nairobi, Kenya") =>
  `Explore ${label.toLowerCase()} lingerie in ${location}. Curated, premium and discreetly delivered by Lady Beauty.`;

export const buildImageAlt = (product: Product, index: number) => {
  const color = getPrimaryColor(product);
  const mood = getPrimaryMood(product);
  return `${product.name} ${titleCase(product.category)}${color ? ` in ${titleCase(color)}` : ""}${mood ? ` (${mood})` : ""} image ${index + 1}`;
};

export const buildImageFilename = (product: Product, index: number) => {
  const base = `${product.name} ${product.category} ${getPrimaryColor(product)}`.trim();
  return `${slugify(base)}-${product.id}-${index + 1}.jpg`;
};

export const buildProductSchema = (product: Product, domain: string = SEO_DOMAIN) => {
  const productUrl = buildProductUrl(product, domain);
  const images = (product.images || []).map((img) =>
    img.startsWith("http") ? img : `${domain}${img.startsWith("/") ? "" : "/"}${img}`
  );
  const price = product.salePrice || product.price;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${productUrl}#product`,
        name: product.name,
        description: product.description,
        image: images,
        sku: `LB-${product.id}`,
        brand: { "@type": "Brand", name: "Lady Beauty" },
        category: product.category,
        color: product.colors,
        size: product.sizes,
        offers: {
          "@type": "Offer",
          priceCurrency: "KES",
          price,
          availability: product.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url: productUrl,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${productUrl}#breadcrumbs`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${domain}/` },
          { "@type": "ListItem", position: 2, name: titleCase(product.category), item: `${domain}${buildCategoryPath(product.category)}` },
          { "@type": "ListItem", position: 3, name: product.name, item: productUrl },
        ],
      },
      ...images.map((image, index) => ({
        "@type": "ImageObject",
        "@id": `${productUrl}#image-${index + 1}`,
        contentUrl: image,
        caption: buildImageAlt(product, index),
        name: buildImageFilename(product, index),
      })),
    ],
  };
};

export const buildCollectionSchema = (label: string, url: string, items: string[] = []) => ({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: titleCase(label),
  url,
  mainEntity: {
    "@type": "ItemList",
    itemListElement: items.slice(0, 20).map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: item,
    })),
  },
});
