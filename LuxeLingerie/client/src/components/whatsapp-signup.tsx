
import { useState } from "react";
import { Phone, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

interface WhatsAppSignupProps {
  title: string;
  description: string;
  placeholder?: string;
  buttonText?: string;
  onSubmit?: (phoneNumber: string) => void;
}

export default function WhatsAppSignup({ 
  title, 
  description, 
  placeholder = "e.g., +254 700 000 000",
  buttonText = "Get Updates",
  onSubmit 
}: WhatsAppSignupProps) {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!phoneNumber.trim()) {
      toast({
        title: "Phone number required",
        description: "Please enter your WhatsApp number",
        variant: "destructive"
      });
      return;
    }

    // Basic phone number validation
    const phoneRegex = /^(\+254|0)[7-9]\d{8}$/;
    if (!phoneRegex.test(phoneNumber.replace(/\s/g, ''))) {
      toast({
        title: "Invalid phone number",
        description: "Please enter a valid Kenyan phone number",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      if (onSubmit) {
        await onSubmit(phoneNumber);
      }
      
      toast({
        title: "Success! 🎉",
        description: "You'll receive updates on your WhatsApp soon!"
      });
      
      setPhoneNumber("");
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
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-sm font-medium">
              WhatsApp Number
            </Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="phone"
                type="tel"
                placeholder={placeholder}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="pl-10"
                disabled={isLoading}
              />
            </div>
          </div>
          
          <Button 
            type="submit" 
            className="w-full btn-secondary"
            disabled={isLoading || !phoneNumber.trim()}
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
