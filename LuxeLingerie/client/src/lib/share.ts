import { buildProductPath } from "@shared/seo";

type ShareMeta = {
  title: string;
  description?: string;
  url: string;
  imageUrl?: string;
  type?: "website" | "product";
};

const getAbsoluteUrl = (maybeRelative?: string) => {
  if (!maybeRelative) return "";
  if (maybeRelative.startsWith("http://") || maybeRelative.startsWith("https://")) {
    return maybeRelative;
  }
  return new URL(maybeRelative, window.location.origin).toString();
};

const upsertMetaTag = (attr: "property" | "name", key: string, value: string) => {
  if (!value) return;
  const selector = `meta[${attr}="${key}"]`;
  let tag = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", value);
};

const upsertLinkTag = (rel: string, href: string) => {
  if (!href) return;
  const selector = `link[rel="${rel}"]`;
  let tag = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!tag) {
    tag = document.createElement("link");
    tag.setAttribute("rel", rel);
    document.head.appendChild(tag);
  }
  tag.setAttribute("href", href);
};

const upsertJsonLd = (id: string, data: Record<string, any>) => {
  const scriptId = `jsonld-${id}`;
  let script = document.head.querySelector(`#${scriptId}`) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = scriptId;
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
};

export const setShareMeta = ({ title, description, url, imageUrl, type = "website" }: ShareMeta) => {
  if (title) {
    document.title = title;
  }
  if (description) {
    upsertMetaTag("name", "description", description);
  }

  upsertLinkTag("canonical", url);

  upsertMetaTag("property", "og:title", title);
  upsertMetaTag("property", "og:description", description || "");
  upsertMetaTag("property", "og:url", url);
  upsertMetaTag("property", "og:type", type);
  upsertMetaTag("property", "og:site_name", "Lady Beauty");
  if (imageUrl) {
    upsertMetaTag("property", "og:image", imageUrl);
  }

  upsertMetaTag("name", "twitter:card", "summary_large_image");
  upsertMetaTag("name", "twitter:title", title);
  upsertMetaTag("name", "twitter:description", description || "");
  if (imageUrl) {
    upsertMetaTag("name", "twitter:image", imageUrl);
  }
};

export const buildProductShareLink = (product: { id: number; name: string; category: string }) => {
  const path = buildProductPath(product as any);
  return new URL(path, window.location.origin).toString();
};

export const buildProductShareMessage = (productName: string, price: number, url: string, imageUrl?: string) => {
  const lines = [
    `Check out this ${productName} from Lady Beauty!`,
    `Price: KSh ${price.toLocaleString()}`,
    url,
  ];
  if (imageUrl) {
    lines.push(`Image: ${imageUrl}`);
  }
  return lines.join("\n");
};

export const shareProduct = async ({
  title,
  text,
  url,
  imageUrl,
}: {
  title: string;
  text: string;
  url: string;
  imageUrl?: string;
}) => {
  const shareText = imageUrl ? `${text}\n${imageUrl}` : text;
  if (navigator.share) {
    try {
      await navigator.share({ title, text: shareText, url });
      return "native";
    } catch {
      // fall back to WhatsApp
    }
  }
  const message = `${shareText}\n${url}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.open(whatsappUrl, "_blank");
  return "whatsapp";
};

export const toAbsoluteUrl = getAbsoluteUrl;

export const setJsonLd = (id: string, data: Record<string, any>) => {
  upsertJsonLd(id, data);
};
