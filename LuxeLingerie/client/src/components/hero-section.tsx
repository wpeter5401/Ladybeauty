import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { type Banner } from "@shared/schema";
import { useState, useEffect } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import WhatsAppSignup from "@/components/whatsapp-signup";
import { useToast } from "@/hooks/use-toast";

const mapBannerFromApi = (banner: any) => ({
  ...banner,
  imageUrl: banner.image_url ? `${banner.image_url}${banner.image_url.includes('?') ? '&' : '?'}t=${Date.now()}` : '',
  buttonText: banner.button_text,
  buttonLink: banner.button_link,
  isActive: banner.is_active,
});

export default function HeroSection() {
  const { data: rawBanners = [] } = useQuery<Banner[]>({
    queryKey: ["/api/banners"],
  });
  const banners = rawBanners.map(mapBannerFromApi);

  const [current, setCurrent] = useState(0);
  const { toast } = useToast();

  // Auto-rotate banners every 5 seconds
  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [banners.length]);

  if (!banners.length) return null;
  const activeBanner = banners[current];

  const scrollToProducts = () => {
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      className="relative min-h-[60vh] flex items-center justify-center overflow-hidden bg-black"
      style={{
        backgroundImage: `url(${activeBanner?.imageUrl || "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=1000"})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Overlay for readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/80 z-0" />
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 py-24 w-full">
        <h2 className="text-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-4"
            style={{
              color: '#fff',
              textShadow: '0 4px 24px rgba(0,0,0,0.7), 0 1px 0 #fff',
              letterSpacing: '0.01em',
            }}>
          {activeBanner?.title ? (
            <>
              {activeBanner.title.split(' ').map((word, i) => {
                if (word.toLowerCase() === 'confidence') {
                  return <span key={i} className="text-secondary font-extrabold" style={{color: '#FFD700', textShadow: '0 2px 8px #000'}}>Confidence</span>;
                }
                if (word.toLowerCase() === 'elegance') {
                  return <span key={i} className="text-pink-300 font-extrabold" style={{color: '#FFB6C1', textShadow: '0 2px 8px #000'}}>Elegance</span>;
                }
                return <span key={i} className="text-white">{word} </span>;
              })}
            </>
          ) : (
            <>
              <span className="text-white">Unveiling </span>
              <span className="text-secondary font-extrabold" style={{color: '#FFD700', textShadow: '0 2px 8px #000'}}>Confidence</span>
              <span className="text-white"> & </span>
              <span className="text-pink-300 font-extrabold" style={{color: '#FFB6C1', textShadow: '0 2px 8px #000'}}>Elegance</span>
            </>
          )}
        </h2>
        <p className="text-lg max-w-xl mx-auto mb-8" style={{color: '#fff', textShadow: '0 2px 12px #000'}}>
          {activeBanner?.subtitle || "Discover our curated collection of luxurious lingerie tailored to celebrate your unique beauty and style."}
        </p>
        {activeBanner?.buttonText && (
          <Button
            size="lg"
            className="mb-4"
            onClick={() => {
              if (activeBanner.buttonLink?.startsWith("#")) {
                scrollToProducts();
              } else if (activeBanner.buttonLink) {
                window.open(activeBanner.buttonLink, "_blank");
              }
            }}
          >
            {activeBanner.buttonText} <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        )}
        {/* Carousel controls */}
        {banners.length > 1 && (
          <div className="flex items-center justify-center gap-3 mt-6">
            <button
              aria-label="Previous banner"
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 flex items-center justify-center text-white"
              onClick={() => setCurrent((current - 1 + banners.length) % banners.length)}
            >
              <span className="sr-only">Previous</span>
              &#8592;
            </button>
            {banners.map((_, i) => (
              <span
                key={i}
                className={`inline-block w-3 h-3 rounded-full mx-1 ${i === current ? 'bg-white' : 'bg-white/40'}`}
              />
            ))}
            <button
              aria-label="Next banner"
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 flex items-center justify-center text-white"
              onClick={() => setCurrent((current + 1) % banners.length)}
            >
              <span className="sr-only">Next</span>
              &#8594;
            </button>
          </div>
        )}
      </div>
    </section>
  );
}