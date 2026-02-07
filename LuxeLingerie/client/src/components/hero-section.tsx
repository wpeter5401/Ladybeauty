import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { type Banner } from "@shared/schema";
import { useState, useEffect } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { setShareMeta, toAbsoluteUrl } from "@/lib/share";

const mapBannerFromApi = (banner: any) => ({
  ...banner,
  imageUrl: banner.image_url || "",
  buttonText: banner.button_text,
  buttonLink: banner.button_link,
  isActive: banner.is_active,
});

export default function HeroSection() {
  const { data: rawBanners = [] } = useQuery<Banner[]>({
    queryKey: ["/api/banners"],
    queryFn: async () => {
      const res = await fetch("/api/banners");
      if (!res.ok) throw new Error("Failed to fetch banners");
      return res.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
  
  const banners = rawBanners.map(mapBannerFromApi);
  const displayBanners = banners.filter((banner) => banner.isActive !== false && banner.imageUrl);

  const [current, setCurrent] = useState(0);
  // Auto-rotate banners every 7 seconds with smoother transitions
  useEffect(() => {
    if (displayBanners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % displayBanners.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [displayBanners.length]);

  const handlePrevious = () => {
    setCurrent((current - 1 + displayBanners.length) % displayBanners.length);
  };

  const handleNext = () => {
    setCurrent((current + 1) % displayBanners.length);
  };

  useEffect(() => {
    if (current >= displayBanners.length) setCurrent(0);
  }, [current, displayBanners.length]);

  const activeBanner = displayBanners[current];

  useEffect(() => {
    if (!displayBanners.length) return;

    const firstHero = displayBanners[0];
    const heroImage = toAbsoluteUrl(firstHero?.imageUrl);
    const description = activeBanner?.subtitle ||
      "Discover our curated collection of luxurious lingerie tailored to celebrate your unique beauty and style.";

    setShareMeta({
      title: "Lady Beauty",
      description,
      url: window.location.origin,
      imageUrl: heroImage,
      type: "website",
    });
  }, [displayBanners, activeBanner?.subtitle]);

  const scrollToProducts = () => {
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  };

  // Function to apply branding to alternating word positions (2nd, 4th, 6th...)
  const renderBrandedTitle = (title: string) => {
    const words = title.split(" ");
    const brandStyles = [
      { color: "#FFD700", className: "text-secondary" },
      { color: "#FFB6C1", className: "text-pink-300" }
    ];

    return (
      <>
        {words.map((word, i) => {
          const position = i + 1;
          const shouldBrand = position % 2 === 0;
          
          if (shouldBrand) {
            const style = brandStyles[(position / 2 - 1) % brandStyles.length];
            return (
              <span
                key={i}
                className={`${style.className} font-extrabold`}
                style={{
                  color: style.color,
                  textShadow: "0 2px 8px #000",
                }}
              >
                {word}{" "}
              </span>
            );
          }
          return (
            <span key={i} className="text-white">
              {word}{" "}
            </span>
          );
        })}
      </>
    );
  };

  if (displayBanners.length === 0) {
    return null;
  }

  return (
    <section
      className="relative min-h-[60vh] flex items-center justify-center overflow-hidden bg-black"
      style={{
        backgroundImage: `url(${activeBanner?.imageUrl})`,
        backgroundSize: "cover",
        backgroundPosition: `${50}% ${50}%`,
        backgroundAttachment: "fixed",
      }}
    >
      {/* Animated overlay for smooth transitions */}
      <div 
        className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/80 z-0 transition-opacity duration-700 ease-\[cubic-bezier(0.16,1,0.3,1)\]"
      />
      
      <div 
        key={current}
        className="relative z-10 flex flex-col items-center justify-center text-center px-4 py-24 w-full animate-hero-slide"
      >
        <h2 
          className="text-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-4"
          style={{
            color: '#fff',
            textShadow: '0 4px 24px rgba(0,0,0,0.7), 0 1px 0 #fff',
            letterSpacing: '0.01em',
          }}
        >
          {activeBanner?.title ? (
            renderBrandedTitle(activeBanner.title)
          ) : (
            <>
              <span className="text-white">Unveiling </span>
              <span className="text-secondary font-extrabold" style={{color: '#FFD700', textShadow: '0 2px 8px #000'}}>Confidence</span>
              <span className="text-white"> & </span>
              <span className="text-pink-300 font-extrabold" style={{color: '#FFB6C1', textShadow: '0 2px 8px #000'}}>Elegance</span>
            </>
          )}
        </h2>
        
        <p 
          className="text-lg max-w-xl mx-auto mb-8"
          style={{
            color: '#fff', 
            textShadow: '0 2px 12px #000',
          }}
        >
          {activeBanner?.subtitle || "Discover our curated collection of luxurious lingerie tailored to celebrate your unique beauty and style."}
        </p>
        
        {activeBanner?.buttonText && (
          <Button
            size="lg"
              className="mb-4 hover:shadow-2xl hover:scale-105 transition-all duration-300"
            onClick={() => {
                const link = activeBanner.buttonLink;
                if (!link) return;

                if (link.startsWith("product:")) {
                  const productId = link.replace("product:", "");
                  const url = new URL(window.location.href);
                  url.searchParams.set("productId", productId);
                  url.hash = "products";
                  window.history.pushState({}, "", url.toString());
                  window.dispatchEvent(new CustomEvent("banner:product", { detail: { productId } }));
                  scrollToProducts();
                  return;
                }

                if (link.startsWith("#")) {
                  scrollToProducts();
                } else {
                  window.open(link, "_blank");
                }
              }}
            >
              {activeBanner.buttonText} <ArrowRight className="ml-2 h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
        )}
        
        {/* Modern carousel controls */}
        {displayBanners.length > 1 && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <button
              aria-label="Previous banner"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/30 transition-all duration-300 flex items-center justify-center text-white hover:scale-110 active:scale-95"
              onClick={handlePrevious}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            
            {/* Animated dots indicator */}
            <div className="flex items-center justify-center gap-2">
              {displayBanners.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`transition-all duration-300 rounded-full ${
                    i === current 
                      ? 'w-8 h-2.5 bg-white shadow-lg' 
                      : 'w-2.5 h-2.5 bg-white/40 hover:bg-white/60'
                  }`}
                  aria-label={`Go to banner ${i + 1}`}
                />
              ))}
            </div>
            
            <button
              aria-label="Next banner"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/30 transition-all duration-300 flex items-center justify-center text-white hover:scale-110 active:scale-95"
              onClick={handleNext}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}