import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PhoneInput } from "@/components/ui/phone-input";
import { useToast } from "@/hooks/use-toast";
import { formatKenyanPhone, validateKenyanPhone } from "@/lib/phone-utils";

interface WhatsAppSignupProps {
  title: string;
  description: string;
  buttonText?: string;
  onSubmit?: (phoneNumber: string) => void;
}

export default function WhatsAppSignup({ 
  title, 
  description, 
  buttonText = "Get Updates",
  onSubmit 
}: WhatsAppSignupProps) {
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!phone.trim()) {
      toast({
        title: "Phone number required",
        description: "Please enter your WhatsApp number",
        variant: "destructive"
      });
      return;
    }

    // Validate phone number
    if (!validateKenyanPhone(phone)) {
      toast({
        title: "Invalid phone number",
        description: "Please enter a valid Kenyan phone number (e.g., 0712345678)",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      const formattedPhone = formatKenyanPhone(phone);
      if (onSubmit) {
        await onSubmit(formattedPhone);
      }
      
      toast({
        title: "Success! 🎉",
        description: "You'll receive updates on your WhatsApp soon!"
      });
      
      setPhone("");
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="luxury-shadow">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-2">
          <div className="bg-green-100 p-3 rounded-full">
            <MessageCircle className="h-6 w-6 text-green-600" />
          </div>
        </div>
        <CardTitle className="text-display text-xl">{title}</CardTitle>
        <p className="text-muted-foreground text-sm">{description}</p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <PhoneInput
            value={phone}
            onChange={setPhone}
            label="WhatsApp Number"
            id="phone-whatsapp"
            required
            disabled={isLoading}
          />
          
          <Button 
            type="submit" 
            className="w-full btn-secondary"
            disabled={isLoading || !phone.trim()}
          >
            {isLoading ? "Submitting..." : buttonText}
          </Button>
          
          <p className="text-xs text-muted-foreground text-center">
            By submitting, you agree to receive WhatsApp messages from Lady Beauty. 
            You can unsubscribe anytime.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
