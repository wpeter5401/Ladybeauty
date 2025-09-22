import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePhoneAuth } from "@/hooks/use-wishlist";
import { useToast } from "@/hooks/use-toast";

interface PhoneSignupModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function PhoneSignupModal({ open, onClose, onSuccess }: PhoneSignupModalProps) {
  const { toast } = useToast();
  const { login, isLoading } = usePhoneAuth();
  const [phone, setPhone] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!phone.trim()) {
      toast({
        title: "Phone number required",
        description: "Please enter your phone number to continue",
        variant: "destructive",
      });
      return;
    }

    try {
      await login(phone);
      toast({
        title: "Welcome to Lady Beauty!",
        description: "You can now add items to your wishlist and checkout.",
      });
      onSuccess?.();
    } catch (error) {
      toast({
        title: "Authentication failed",
        description: "Please check your phone number and try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Sign Up to Continue</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="phone" className="block text-sm font-medium mb-2">
              WhatsApp/Phone Number
            </label>
            <Input
              type="tel"
              id="phone-signup"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g., +254 700 000 000"
              required
            />
            <p className="text-xs text-muted-foreground mt-1">
              We'll use this for order updates and M-Pesa payments
            </p>
          </div>

          <div className="space-y-2">
            <Button 
              type="submit" 
              className="w-full btn-secondary"
              disabled={isLoading}
            >
              {isLoading ? "Signing up..." : "Sign Up & Continue"}
            </Button>
            <Button 
              type="button"
              variant="outline"
              className="w-full"
              onClick={onClose}
            >
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}