The code modification focuses on enhancing dialog accessibility by adding DialogTitle components and making minor adjustments to cart functionality.
```
```replit_final_file>
import { useState } from "react";
import { X, Plus, Minus, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCart } from "@/hooks/use-cart";
import { useWishlist } from "@/hooks/use-wishlist";
import { useToast } from "@/hooks/use-toast";
import { PhoneSignupModal } from "./phone-signup-modal";

interface CartModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CartModal({ open, onClose }: CartModalProps) {
  const { toast } = useToast();
  const { cartItems, removeFromCart, updateQuantity, getTotalPrice, clearCart } = useCart();
  const { isAuthenticated } = useWishlist();
  const [showSignup, setShowSignup] = useState(false);

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      setShowSignup(true);
      return;
    }

    if (!phoneNumber) {
      toast({
        title: "Phone number required",
        description: "Please enter your M-Pesa phone number",
        variant: "destructive"
      });
      return;
    }

    setPaymentLoading(true);

    try {
      const response = await fetch('/api/payments/mpesa/initiate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber,
          amount: totalPrice, // Amount in cents
          accountReference: `Order-${Date.now()}`,
          transactionDesc: 'Lady Beauty Lingerie Purchase'
        }),
      });

      const data = await response.json();

      if (response.ok && data.responseCode === '0') {
        toast({
          title: "Payment request sent!",
          description: "Please check your phone and enter your M-Pesa PIN to complete the payment.",
        });

        // Poll for payment status
        const checkoutRequestID = data.checkoutRequestID;
        pollPaymentStatus(checkoutRequestID);
      } else {
        throw new Error(data.message || 'Failed to initiate payment');
      }
    } catch (error: any) {
      console.error('Checkout error:', error);
      toast({
        title: "Payment failed",
        description: error.message || "Failed to initiate M-Pesa payment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setPaymentLoading(false);
    }
  };

  const pollPaymentStatus = async (checkoutRequestID: string) => {
    let attempts = 0;
    const maxAttempts = 12; // Poll for 2 minutes (12 * 10 seconds)

    const poll = async () => {
      try {
        const response = await fetch('/api/payments/mpesa/query', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ checkoutRequestID }),
        });

        const data = await response.json();

        if (data.resultCode === '0') {
          // Payment successful
          toast({
            title: "Payment successful!",
            description: "Your order has been confirmed. You will receive an SMS confirmation shortly.",
          });
          clearCart();
          onClose();
          return;
        } else if (data.resultCode && data.resultCode !== '1032') {
          // Payment failed (but not timeout)
          toast({
            title: "Payment failed",
            description: data.resultDesc || "Payment was not completed.",
            variant: "destructive"
          });
          return;
        }

        // Continue polling if still pending (resultCode 1032 or no resultCode yet)
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 10000); // Poll every 10 seconds
        } else {
          toast({
            title: "Payment timeout",
            description: "Payment verification timed out. Please contact support if you completed the payment.",
            variant: "destructive"
          });
        }
      } catch (error) {
        console.error('Payment status query error:', error);
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 10000);
        }
      }
    };

    setTimeout(poll, 5000); // Start polling after 5 seconds
  };

  const totalPrice = getTotalPrice();

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-md w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <ShoppingBag className="h-5 w-5" />
              <span>Your Cart ({cartItems.length})</span>
            </DialogTitle>
          </DialogHeader>

          {cartItems.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">Your cart is empty</p>
              <Button onClick={onClose} className="btn-secondary">
                Continue Shopping
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Cart Items */}
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {cartItems.map((item, index) => (
                  <div key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}-${index}`} className="flex space-x-4 p-4 border rounded-lg">
                    <img 
                      src={item.product.images[0]} 
                      alt={item.product.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h4 className="font-medium text-sm">{item.product.name}</h4>
                      {item.selectedSize && (
                        <p className="text-xs text-muted-foreground">Size: {item.selectedSize}</p>
                      )}
                      {item.selectedColor && (
                        <p className="text-xs text-muted-foreground">Color: {item.selectedColor}</p>
                      )}
                      <p className="font-semibold text-secondary">
                        KSh {((item.product.salePrice || item.product.price) / 100).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFromCart(item.product.id, item.selectedSize, item.selectedColor)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1, item.selectedSize, item.selectedColor)}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1, item.selectedSize, item.selectedColor)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="border-t pt-4">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-lg font-semibold">Total:</span>
                  <span className="text-xl font-bold text-secondary">
                    KSh {(totalPrice / 100).toLocaleString()}
                  </span>
                </div>

                <div className="space-y-3">
                  {isAuthenticated && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">M-Pesa Phone Number</label>
                      <input
                        type="tel"
                        placeholder="0700000000"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary"
                      />
                      <p className="text-xs text-muted-foreground">
                        Enter your M-Pesa registered phone number
                      </p>
                    </div>
                  )}
                  <Button 
                    className="w-full btn-secondary"
                    onClick={handleCheckout}
                    disabled={paymentLoading}
                  >
                    {paymentLoading 
                      ? "Processing..." 
                      : isAuthenticated 
                        ? "Pay with M-Pesa" 
                        : "Sign Up to Checkout"
                    }
                  </Button>
                  <Button 
                    variant="outline"
                    className="w-full"
                    onClick={onClose}
                  >
                    Continue Shopping
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <PhoneSignupModal 
        open={showSignup} 
        onClose={() => setShowSignup(false)}
        onSuccess={() => {
          setShowSignup(false);
          handleCheckout();
        }}
      />
    </>
  );
}