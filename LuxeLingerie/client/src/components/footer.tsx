import { Instagram, Facebook } from "lucide-react";
import { Button } from "@/components/ui/button";
import WhatsAppSignup from "@/components/whatsapp-signup";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";

export default function Footer() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<any>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  useEffect(() => {
    async function fetchSettings() {
      setSettingsLoading(true);
      try {
        const res = await fetch("/api/settings");
        if (!res.ok) throw new Error("Failed to fetch settings");
        const data = await res.json();
        setSettings(data);
      } catch (err) {
        setSettings(null);
      } finally {
        setSettingsLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const handleWhatsAppSubscribe = async (phoneNumber: string) => {
    // Simulate API call to save WhatsApp number
    await new Promise(resolve => setTimeout(resolve, 1000));

    toast({
      title: "Thank you for subscribing! 💖",
      description: "You'll receive our latest updates and exclusive offers on WhatsApp.",
    });
  };

  const whatsappNumber = settings?.whatsappNumber?.replace(/^\+/, "") || "254700000000";
  const whatsappLink = `https://wa.me/${whatsappNumber}`;
  const socialLinks = [
    { icon: Instagram, href: settings?.socialLinks?.instagram || "#", label: "Instagram" },
    { icon: Facebook, href: settings?.socialLinks?.facebook || "#", label: "Facebook" },
    { icon: XIcon, href: settings?.socialLinks?.twitter?.replace("twitter.com", "x.com") || "#", label: "X" },
  ];

  const quickLinks = [
    { label: "About Us", href: "#" },
    { label: "Lingerie Fit Guide", href: "/fit-guide" },
    { label: "Shop Nairobi", href: "/location/nairobi" },
    { label: "Care Instructions", href: "#" },
    { label: "Returns & Exchanges", href: "#" },
    { label: "Privacy Policy", href: "#" },
  ];

  const customerService = [
    { label: "Contact Us", href: "#" },
    { label: "Track Your Order", href: "#" },
    { label: "Shipping Info", href: "#" },
    { label: "FAQ", href: "#" },
    { label: "Chat with Mrs.L", href: "#" },
  ];

  // X (formerly Twitter) SVG icon
  function XIcon(props: any) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" {...props}>
        <path d="M17.53 2.47a.75.75 0 0 1 1.06 1.06l-5.22 5.22 5.22 5.22a.75.75 0 0 1-1.06 1.06l-5.22-5.22-5.22 5.22a.75.75 0 0 1-1.06-1.06l5.22-5.22-5.22-5.22A.75.75 0 0 1 6.25 2.47l5.22 5.22 5.22-5.22z" fill="currentColor"/>
      </svg>
    );
  }

  return (
    <footer className="bg-card border-t border-primary/20 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">

          {/* Company Info */}
          <div className="space-y-4">
            <h3 className="text-display text-xl font-semibold text-foreground">
              {settings?.companyInfo?.name || "Lady Beauty"}
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {settings?.companyInfo?.description || "Celebrating confidence and elegance through luxurious lingerie that makes every woman feel beautiful and empowered."}
            </p>

            {/* Social Links */}
            <div className="flex space-x-4">
              {socialLinks.map(({ icon: Icon, href, label }) => (
                <Button
                  key={label}
                  variant="ghost"
                  size="icon"
                  asChild
                  className="text-muted-foreground hover:text-secondary transition-colors"
                >
                  <a href={href} aria-label={label} target="_blank" rel="noopener noreferrer">
                    <Icon className="h-5 w-5" />
                  </a>
                </Button>
              ))}

              {/* WhatsApp */}
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="text-muted-foreground hover:text-secondary transition-colors"
              >
                <a href={whatsappLink} aria-label="WhatsApp" target="_blank" rel="noopener noreferrer">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/>
                  </svg>
                </a>
              </Button>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="font-medium text-foreground">Quick Links</h4>
            <ul className="space-y-3">
              {quickLinks.map(({ label, href }) => (
                <li key={label}>
                  <a 
                    href={href}
                    className="text-sm text-muted-foreground hover:text-secondary transition-colors"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Service */}
          <div className="space-y-4">
            <h4 className="font-medium text-foreground">Customer Service</h4>
            <ul className="space-y-3">
              {customerService.map(({ label, href }) => (
                <li key={label}>
                  <a 
                    href={href}
                    className="text-sm text-muted-foreground hover:text-secondary transition-colors"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div className="space-y-4">
            <h4 className="font-medium text-foreground">Stay Connected</h4>
            <p className="text-sm text-muted-foreground">
              Get styling tips and exclusive offers from Mrs.L
            </p>

            <WhatsAppSignup
              title="Stay Connected"
              description="Get styling tips, exclusive offers, and be the first to know about new collections on WhatsApp."
              buttonText="Subscribe"
              onSubmit={handleWhatsAppSubscribe}
            />
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-primary/20 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <p className="text-sm text-muted-foreground">
            © 2026 Lady Beauty. All rights reserved.
          </p>

          {/* Features */}
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div className="flex items-center space-x-2 text-success">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
              </svg>
              <span className="text-muted-foreground">M-Pesa Payments</span>
            </div>

            <div className="flex items-center space-x-2 text-success">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20,8H4V6H20M20,18H4V12H20M20,4H4C2.89,4 2,4.89 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V6C22,4.89 21.1,4 20,4Z"/>
              </svg>
              <span className="text-muted-foreground">Flexible Delivery</span>
            </div>

            <div className="flex items-center space-x-2 text-success">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12,5A3.5,3.5 0 0,0 8.5,8.5A3.5,3.5 0 0,0 12,12A3.5,3.5 0 0,0 15.5,8.5A3.5,3.5 0 0,0 12,5M12,2A6.5,6.5 0 0,1 18.5,8.5C18.5,12.27 12,21 12,21S5.5,12.27 5.5,8.5A6.5,6.5 0 0,1 12,2Z"/>
              </svg>
              <span className="text-muted-foreground">Easy Returns</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}