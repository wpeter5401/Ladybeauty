import { productService } from "./products";
import {
  buildCategoryPath,
  buildColorPath,
  buildLocationPath,
  buildLocationCategoryPath,
  buildMoodPath,
  buildProductUrl,
  buildSizePath,
  LOCATIONS,
  LOCATION_CATEGORY_TARGETS,
  titleCase,
} from "../../shared/seo";
import type { Product } from "../../shared/schema";

export const getSeoEntities = async () => {
  const products = await productService.getProducts();
  const categories = new Set<string>();
  const moods = new Set<string>();
  const colors = new Set<string>();
  const sizes = new Set<string>();

  products.forEach((product) => {
    if (product.category) categories.add(product.category);
    product.moods?.forEach((mood) => moods.add(mood));
    product.colors?.forEach((color) => colors.add(color));
    product.sizes?.forEach((size) => sizes.add(size));
  });

  return {
    products,
    categories: Array.from(categories.values()).sort(),
    moods: Array.from(moods.values()).sort(),
    colors: Array.from(colors.values()).sort(),
    sizes: Array.from(sizes.values()).sort(),
    locations: LOCATIONS.map((loc) => loc.name),
  };
};

export const buildProductInternalLinks = (product: Product, domain: string) => {
  const links = new Set<string>();

  links.add(`${domain}${buildCategoryPath(product.category)}`);
  product.moods?.forEach((mood) => links.add(`${domain}${buildMoodPath(mood)}`));
  product.colors?.forEach((color) => links.add(`${domain}${buildColorPath(color)}`));
  product.sizes?.forEach((size) => links.add(`${domain}${buildSizePath(size)}`));
  LOCATIONS.forEach((loc) => links.add(`${domain}${buildLocationPath(loc.slug)}`));

  return Array.from(links.values()).map((href) => ({
    href,
    label: titleCase(href.split("/").pop() || ""),
  }));
};

export const buildSitemapEntries = (products: Product[], domain: string) => {
  const entries: { loc: string; changefreq: string; priority: string }[] = [];

  entries.push({ loc: `${domain}/`, changefreq: "daily", priority: "1.0" });

  products.forEach((product) => {
    entries.push({
      loc: buildProductUrl(product, domain),
      changefreq: "weekly",
      priority: "0.8",
    });
  });

  const categories = new Set(products.map((p) => p.category).filter(Boolean));
  categories.forEach((category) => {
    entries.push({ loc: `${domain}${buildCategoryPath(category)}`, changefreq: "weekly", priority: "0.6" });
  });

  const moods = new Set(products.flatMap((p) => p.moods || []));
  moods.forEach((mood) => {
    entries.push({ loc: `${domain}${buildMoodPath(mood)}`, changefreq: "weekly", priority: "0.5" });
  });

  const colors = new Set(products.flatMap((p) => p.colors || []));
  colors.forEach((color) => {
    entries.push({ loc: `${domain}${buildColorPath(color)}`, changefreq: "monthly", priority: "0.4" });
  });

  const sizes = new Set(products.flatMap((p) => p.sizes || []));
  sizes.forEach((size) => {
    entries.push({ loc: `${domain}${buildSizePath(size)}`, changefreq: "monthly", priority: "0.3" });
  });

  LOCATIONS.forEach((loc) => {
    entries.push({ loc: `${domain}${buildLocationPath(loc.slug)}`, changefreq: "weekly", priority: "0.7" });
  });

  LOCATION_CATEGORY_TARGETS.forEach((target) => {
    entries.push({
      loc: `${domain}${buildLocationCategoryPath(target.location, target.category)}`,
      changefreq: "weekly",
      priority: "0.75",
    });
  });

  return entries;
};
