import { useEffect } from "react";
import { Link } from "wouter";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { setJsonLd, setShareMeta } from "@/lib/share";

export default function FitGuidePage() {
  useEffect(() => {
    const title = "Lingerie Fit Guide Kenya | Bra & Panty Size Help | Lady Beauty";
    const description =
      "Learn how to measure your bra and panty size, fix common fit issues, and shop the best lingerie in Nairobi, Kenya. Discreet delivery by Lady Beauty.";
    const url = new URL("/fit-guide", window.location.origin).toString();

    setShareMeta({ title, description, url, type: "website" });

    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "How do I measure my bra size at home?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Use a soft tape measure. Measure snugly under the bust for band size, then measure the fullest part of the bust. The difference gives your cup size."
          }
        },
        {
          "@type": "Question",
          name: "What if the bra band rides up?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Your band is likely too loose. Try a smaller band or adjust with sister sizing while keeping cup volume similar."
          }
        },
        {
          "@type": "Question",
          name: "How should panties fit?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Panties should sit flat on the waist and hips without digging in. If lines show, try seamless or a different cut like bikini or boyshort."
          }
        },
        {
          "@type": "Question",
          name: "Which fabrics are best for Nairobi weather?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Breathable fabrics like cotton, microfiber, and mesh are ideal for Nairobi’s warm days, while lace and satin work well for evenings."
          }
        }
      ]
    };

    const howToSchema = {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: "How to measure your bra size",
      description: "Simple at-home steps to measure your band and cup size.",
      step: [
        { "@type": "HowToStep", name: "Measure band", text: "Wrap the tape snugly under your bust. Round to the nearest even number." },
        { "@type": "HowToStep", name: "Measure bust", text: "Measure the fullest part of your bust while standing straight." },
        { "@type": "HowToStep", name: "Find cup size", text: "Subtract band from bust. 1 inch = A, 2 = B, 3 = C, 4 = D, and so on." }
      ]
    };

    setJsonLd("fit-guide-faq", faqSchema as any);
    setJsonLd("fit-guide-howto", howToSchema as any);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header onSearchOpen={() => {}} onFilterOpen={() => {}} />
      <main className="max-w-5xl mx-auto px-4 py-12 space-y-12">
        <header className="space-y-4">
          <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">Lady Beauty Fit Guide</p>
          <h1 className="text-3xl sm:text-4xl font-semibold">Lingerie Fit Guide for Nairobi, Kenya</h1>
          <p className="text-muted-foreground">
            Master your perfect fit with easy measuring tips, style guidance, and Nairobi-friendly fabric choices.
            Explore curated picks from Lady Beauty with discreet delivery across Kenya.
          </p>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link href="/location/nairobi" className="text-secondary hover:underline">Shop Lingerie in Nairobi</Link>
            <Link href="/c/bras" className="text-secondary hover:underline">Bras</Link>
            <Link href="/c/panties" className="text-secondary hover:underline">Panties</Link>
            <Link href="/c/shapewear" className="text-secondary hover:underline">Shapewear</Link>
          </div>
        </header>

        <section className="space-y-6">
          <h2 className="text-2xl font-semibold">Measure Your Bra Size</h2>
          <ol className="list-decimal pl-6 space-y-2 text-muted-foreground">
            <li>Measure snugly under your bust to get the band size.</li>
            <li>Measure the fullest part of your bust for the bust size.</li>
            <li>Subtract band from bust to determine cup size.</li>
            <li>If between sizes, choose the larger cup and adjust the band.</li>
          </ol>
          <div className="rounded-xl bg-card border border-primary/10 p-4 text-sm text-muted-foreground">
            <p className="font-medium text-foreground mb-2">Common Bra Fit Issues</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Band rides up: go down a band size.</li>
              <li>Cup gaping: try a smaller cup or a plunge style.</li>
              <li>Straps slipping: tighten straps or choose a racerback.</li>
            </ul>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl font-semibold">Panty Fit & Style Guide</h2>
          <p className="text-muted-foreground">
            Panties should sit smoothly on the hips without digging. For Nairobi outfits, seamless and thong styles
            minimize lines, while cotton briefs keep you cool during warmer days.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-card border border-primary/10 p-4">
              <p className="font-medium text-foreground mb-2">Most‑searched in Nairobi</p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>Thong & G‑string</li>
                <li>Seamless panties</li>
                <li>Lace bikini panties</li>
                <li>Boyshorts</li>
              </ul>
            </div>
            <div className="rounded-xl bg-card border border-primary/10 p-4">
              <p className="font-medium text-foreground mb-2">Shop by style</p>
              <div className="flex flex-wrap gap-2 text-sm">
                <Link href="/c/thongs" className="text-secondary hover:underline">Thongs</Link>
                <Link href="/c/g-strings" className="text-secondary hover:underline">G‑strings</Link>
                <Link href="/c/panties" className="text-secondary hover:underline">Panties</Link>
                <Link href="/c/boyshorts" className="text-secondary hover:underline">Boyshorts</Link>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl font-semibold">Shapewear Fit Tips</h2>
          <p className="text-muted-foreground">
            Choose your true size for everyday comfort and size down only if you want firm compression.
            Look for breathable fabrics for Nairobi’s climate and avoid rolling by selecting high‑waist designs.
          </p>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link href="/c/shapewear" className="text-secondary hover:underline">Shop Shapewear</Link>
            <Link href="/m/elegant" className="text-secondary hover:underline">Elegant Mood</Link>
            <Link href="/color/black" className="text-secondary hover:underline">Black Essentials</Link>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl font-semibold">Nairobi Fabric Guide</h2>
          <div className="grid gap-4 sm:grid-cols-3 text-sm text-muted-foreground">
            <div className="rounded-xl bg-card border border-primary/10 p-4">
              <p className="font-medium text-foreground mb-1">Daytime</p>
              <p>Cotton, microfiber, mesh for breathability.</p>
            </div>
            <div className="rounded-xl bg-card border border-primary/10 p-4">
              <p className="font-medium text-foreground mb-1">Evening</p>
              <p>Silk, satin, lace for premium feel and style.</p>
            </div>
            <div className="rounded-xl bg-card border border-primary/10 p-4">
              <p className="font-medium text-foreground mb-1">Active</p>
              <p>Stretch blends for movement and comfort.</p>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Explore by Intent</h2>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link href="/m/sexy" className="text-secondary hover:underline">Sexy mood</Link>
            <Link href="/m/romantic" className="text-secondary hover:underline">Romantic mood</Link>
            <Link href="/m/sassy" className="text-secondary hover:underline">Sassy mood</Link>
            <Link href="/c/bridal" className="text-secondary hover:underline">Bridal lingerie</Link>
            <Link href="/c/sleepwear" className="text-secondary hover:underline">Sleepwear</Link>
            <Link href="/c/bodysuits" className="text-secondary hover:underline">Bodysuits</Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
