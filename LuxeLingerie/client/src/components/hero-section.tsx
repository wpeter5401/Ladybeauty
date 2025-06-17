import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { type Banner } from "@shared/schema";
import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import WhatsAppSignup from "@/components/whatsapp-signup";
import { useToast } from "@/hooks/use-toast";

export default function HeroSection() {
  const { data: banners = [] } = useQuery<Banner[]>({
    queryKey: ["/api/banners"],
  });

  const activeBanner = banners[0]; // Use first active banner
  const { toast } = useToast();

  const handleWhatsAppSignup = async (phoneNumber: string) => {
    // Simulate API call to save WhatsApp number
    await new Promise(resolve => setTimeout(resolve, 1000));

    toast({
      title: "Welcome to Lady Beauty! 💖",
      description: "You'll receive exclusive offers and styling tips on WhatsApp soon.",
    });
  };

  const scrollToProducts = () => {
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative bg-gradient-to-r from-primary/20 to-accent/20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center min-h-[70vh] py-luxury">
          {/* Hero Content */}
          <div className="lg:w-1/2 space-y-8 text-center lg:text-left">
            <h2 className="text-display text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
              {activeBanner?.title?.split(" ").map((word, index) => (
                <span key={index}>
                  {word === "Confidence" ? (
                    <span className="text-secondary">{word}</span>
                  ) : (
                    word
                  )}
                  {index < activeBanner.title.split(" ").length - 1 && (
                    index === 0 ? <br /> : " "
                  )}
                </span>
              )) || (
                <>
                  Unveiling<br />
                  <span className="text-secondary">Confidence</span><br />
                  & Elegance
                </>
              )}
            </h2>
            <p className="text-lg text-foreground/80 max-w-md mx-auto lg:mx-0">
              {activeBanner?.subtitle || "Discover our curated collection of luxurious lingerie tailored to celebrate your unique beauty and style."}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Button 
                className="btn-secondary luxury-shadow-lg"
                onClick={scrollToProducts}
              >
                {activeBanner?.buttonText || "SHOP NOW"}
              </Button>
              <Button 
                variant="outline" 
                className="btn-outline"
              >
                VIEW MORE
              </Button>
            </div>
            <div className="mt-8 max-w-md">
                <WhatsAppSignup
                  title="Get Exclusive Offers!"
                  description="Receive styling tips, exclusive discounts, and new arrivals directly on WhatsApp"
                  buttonText="Get Offers"
                  onSubmit={handleWhatsAppSignup}
                />
              </div>
          </div>

          {/* Hero Image */}
          <div className="lg:w-1/2 mt-8 lg:mt-0">
            <img 
              src={activeBanner?.imageUrl || "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=1000"} 
              alt="Elegant woman in luxury lingerie" 
              className="rounded-2xl luxury-shadow-lg w-full max-w-md mx-auto object-cover h-[600px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}