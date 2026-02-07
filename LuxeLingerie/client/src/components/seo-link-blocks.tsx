import { Link } from "wouter";
import { titleCase } from "@shared/seo";

const nairobiPantyKeywords = [
  "panties",
  "panties kenya",
  "panties nairobi",
  "thongs",
  "thongs kenya",
  "thongs nairobi",
  "g-strings",
  "g-string nairobi",
  "seamless panties",
  "lace panties",
  "cotton panties",
  "boyshorts",
  "bikini panties",
  "cheeky panties",
  "high waist panties",
  "hipster panties",
  "bridal lingerie",
  "lingerie sets",
  "nightwear",
  "sleepwear",
  "bodysuits",
  "shapewear",
  "shapewear kenya",
  "bras",
  "bras kenya",
  "sports bras",
  "strapless bras",
  "push up bras",
  "bralettes",
  "lace bras",
  "innerwear nairobi",
  "innerwear kenya",
  "lingerie nairobi",
  "lingerie kenya",
];

const keywordToPath: Record<string, string> = {
  "panties": "/c/panties",
  "panties nairobi": "/nairobi/panties",
  "thongs": "/c/thongs",
  "thongs nairobi": "/nairobi/thongs",
  "g-strings": "/c/g-strings",
  "g-string nairobi": "/nairobi/g-strings",
  "seamless panties": "/c/seamless",
  "lace panties": "/c/lace",
  "cotton panties": "/c/cotton",
  "boyshorts": "/c/boyshorts",
  "bikini panties": "/c/bikini",
  "cheeky panties": "/c/cheeky",
  "high waist panties": "/c/high-waist",
  "hipster panties": "/c/hipster",
  "bridal lingerie": "/c/bridal",
  "lingerie sets": "/c/sets",
  "nightwear": "/c/nightwear",
  "sleepwear": "/c/sleepwear",
  "bodysuits": "/c/bodysuits",
  "shapewear": "/c/shapewear",
  "bras": "/c/bras",
  "sports bras": "/c/sports-bras",
  "strapless bras": "/c/strapless",
  "push up bras": "/c/push-up",
  "bralettes": "/c/bralettes",
  "lace bras": "/c/lace",
  "panties kenya": "/kenya/panties",
  "thongs kenya": "/kenya/thongs",
  "bras kenya": "/kenya/bras",
  "shapewear kenya": "/kenya/shapewear",
  "innerwear nairobi": "/nairobi/lingerie",
  "innerwear kenya": "/kenya/lingerie",
  "lingerie nairobi": "/nairobi/lingerie",
  "lingerie kenya": "/kenya/lingerie",
};

const nairobiIntentLinks = [
  { label: "Shop lingerie in Nairobi", href: "/location/nairobi" },
  { label: "Premium innerwear Kenya", href: "/location/kenya" },
  { label: "Nairobi lingerie fit guide", href: "/fit-guide" },
  { label: "Seamless underwear Nairobi", href: "/nairobi/seamless" },
  { label: "Luxury panties Nairobi", href: "/nairobi/panties" },
  { label: "Thong lingerie Nairobi", href: "/nairobi/thongs" },
  { label: "Shapewear Nairobi", href: "/nairobi/shapewear" },
  { label: "Bralettes Nairobi", href: "/nairobi/bralettes" },
  { label: "Bras Nairobi", href: "/nairobi/bras" },
  { label: "G-strings Nairobi", href: "/nairobi/g-strings" },
  { label: "Lingerie Kenya", href: "/kenya/lingerie" },
  { label: "Panties Kenya", href: "/kenya/panties" },
  { label: "Thongs Kenya", href: "/kenya/thongs" },
  { label: "Bras Kenya", href: "/kenya/bras" },
  { label: "Shapewear Kenya", href: "/kenya/shapewear" },
];

export default function SeoLinkBlocks() {
  return (
    <section className="py-10 bg-card border-y border-primary/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <details className="group rounded-2xl border border-primary/10 bg-white/80 p-5 sm:p-6">
          <summary className="flex cursor-pointer items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold">Nairobi Lingerie Discovery</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Explore the most searched innerwear terms in Nairobi and Kenya.
              </p>
            </div>
            <span className="text-sm text-secondary group-open:rotate-180 transition-transform">▾</span>
          </summary>

          <div className="mt-6 space-y-8">
            <div>
              <p className="text-muted-foreground">
                Each link opens a curated, searchable collection.
              </p>
              <div className="flex flex-wrap gap-3 mt-4 text-sm">
                {nairobiIntentLinks.map((link) => (
                  <Link key={link.href} href={link.href} className="text-secondary hover:underline">
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold">Panties & Innerwear keywords</h3>
              <div className="flex flex-wrap gap-3 mt-4 text-sm">
                {nairobiPantyKeywords.map((keyword) => {
                  const href = keywordToPath[keyword] || "/c/panties";
                  return (
                    <Link key={keyword} href={href} className="text-muted-foreground hover:text-secondary hover:underline">
                      {titleCase(keyword)}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}
