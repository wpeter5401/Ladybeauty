import { useState, useEffect } from "react";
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

const COUNTY_OPTIONS = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo Marakwet", "Embu", "Garissa", "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi", "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita Taveta", "Tana River", "Tharaka Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot", "Other"
];

const COUNTY_LOCATIONS: Record<string, string[]> = {
  Nairobi: ["CBD", "Westlands", "Karen", "Kilimani", "Eastlands", "South B", "South C", "Lavington", "Runda", "Other"],
  Mombasa: ["Mombasa Island", "Nyali", "Likoni", "Changamwe", "Kisauni", "Other"],
  Kisumu: ["Milimani", "Nyalenda", "Manyatta", "Mamboleo", "Other"],
  Nakuru: ["Nakuru Town", "Lanet", "Njoro", "Other"],
  Eldoret: ["Eldoret Town", "Kapsoya", "Langas", "Other"],
  Kiambu: ["Thika", "Ruiru", "Githurai", "Other"],
  Machakos: ["Machakos Town", "Athi River", "Mlolongo", "Other"],
  Kajiado: ["Kitengela", "Ongata Rongai", "Ngong", "Other"],
  Kakamega: ["Kakamega Town", "Mumias", "Other"],
  Bungoma: ["Bungoma Town", "Webuye", "Other"],
  Meru: ["Meru Town", "Maua", "Other"],
  Kisii: ["Kisii Town", "Other"],
  Nyeri: ["Nyeri Town", "Other"],
  "Murang'a": ["Murang'a Town", "Other"],
  Embu: ["Embu Town", "Other"],
  Kitui: ["Kitui Town", "Other"],
  Migori: ["Migori Town", "Other"],
  Siaya: ["Siaya Town", "Other"],
  "Homa Bay": ["Homa Bay Town", "Other"],
  Kericho: ["Kericho Town", "Other"],
  Bomet: ["Bomet Town", "Other"],
  Nandi: ["Kapsabet", "Other"],
  "Uasin Gishu": ["Eldoret", "Other"],
  "Trans Nzoia": ["Kitale", "Other"],
  "West Pokot": ["Kapenguria", "Other"],
  Turkana: ["Lodwar", "Other"],
  Samburu: ["Maralal", "Other"],
  Laikipia: ["Nanyuki", "Other"],
  Nyandarua: ["Ol Kalou", "Other"],
  Nyamira: ["Nyamira Town", "Other"],
  "Taita Taveta": ["Voi", "Other"],
  Kwale: ["Ukunda", "Other"],
  Kilifi: ["Kilifi Town", "Malindi", "Other"],
  "Tana River": ["Hola", "Other"],
  Lamu: ["Lamu Town", "Other"],
  Garissa: ["Garissa Town", "Other"],
  Wajir: ["Wajir Town", "Other"],
  Mandera: ["Mandera Town", "Other"],
  Marsabit: ["Marsabit Town", "Other"],
  Isiolo: ["Isiolo Town", "Other"],
  "Tharaka Nithi": ["Chuka", "Other"],
  Baringo: ["Kabarnet", "Other"],
  "Elgeyo Marakwet": ["Iten", "Other"],
  Vihiga: ["Mbale", "Other"],
  Busia: ["Other"],
  Kirinyaga: ["Other"],
  Makueni: ["Other"],
  Narok: ["Other"],
  Other: ["Other"]
};

export default function CartModal({ open, onClose }: CartModalProps) {
  const { toast } = useToast();
  const { cartItems, removeFromCart, updateQuantity, getTotalPrice, clearCart } = useCart();
  const { isAuthenticated } = useWishlist();
  const [showSignup, setShowSignup] = useState(false);

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [deliveryDetails, setDeliveryDetails] = useState({
    name: "",
    phone: "",
    address: "",
    county: "Nairobi",
    location: "CBD",
    pickupPoint: ""
  });
  const [deliveryFee, setDeliveryFee] = useState(300);
  const [settings, setSettings] = useState<any>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSettings() {
      setSettingsLoading(true);
      setSettingsError(null);
      try {
        const res = await fetch("/api/admin/settings");
        if (!res.ok) throw new Error("Failed to fetch settings");
        const data = await res.json();
        setSettings(data);
        // Set initial delivery fee based on default county
        setDeliveryFee(data.deliveryFee?.nairobi ?? 300);
      } catch (err: any) {
        setSettingsError(err.message || "Failed to load settings");
      } finally {
        setSettingsLoading(false);
      }
    }
    fetchSettings();
  }, []);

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
    if (!settings?.mpesa?.enabled) {
      toast({
        title: "M-Pesa unavailable",
        description: "M-Pesa payments are currently disabled. Please try again later.",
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
          amount: grandTotal, // Amount in KSh (whole number)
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
  const grandTotal = totalPrice + deliveryFee;

  // Update delivery fee when county changes
  const handleCountyChange = (county: string) => {
    setDeliveryDetails({
      ...deliveryDetails,
      county,
      location: COUNTY_LOCATIONS[county]?.[0] || "Other"
    });
    if (settings) {
      setDeliveryFee(county === "Nairobi" ? settings.deliveryFee?.nairobi ?? 300 : settings.deliveryFee?.other ?? 450);
    } else {
      setDeliveryFee(county === "Nairobi" ? 300 : 450);
    }
  };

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

          {settingsLoading ? (
            <div className="text-center py-8">Loading settings...</div>
          ) : settingsError ? (
            <div className="text-center py-8 text-red-500">{settingsError}</div>
          ) : cartItems.length === 0 ? (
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
                  <div key={`${item.id}-${item.selectedSize}-${item.selectedColor}-${index}`} className="flex space-x-4 p-4 border rounded-lg">
                    <img 
                      src={item.images?.[0] || "/placeholder.jpg"} 
                      alt={item.name || "Product image"}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h4 className="font-medium text-sm">{item.name}</h4>
                      {item.selectedSize && (
                        <p className="text-xs text-muted-foreground">Size: {item.selectedSize}</p>
                      )}
                      {item.selectedColor && (
                        <p className="text-xs text-muted-foreground">Color: {item.selectedColor}</p>
                      )}
                      <p className="font-semibold text-secondary">
                        KSh {(item.salePrice || item.price).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFromCart(item.id, item.selectedSize, item.selectedColor)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateQuantity(item.id, item.quantity - 1, item.selectedSize, item.selectedColor)}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateQuantity(item.id, item.quantity + 1, item.selectedSize, item.selectedColor)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Details */}
              <div className="border-t pt-4">
                <div className="mb-4">
                  <h4 className="font-semibold mb-2">Delivery Details</h4>
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={deliveryDetails.name}
                      onChange={e => setDeliveryDetails({ ...deliveryDetails, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                    <input
                      type="tel"
                      placeholder="Phone Number"
                      value={deliveryDetails.phone}
                      onChange={e => setDeliveryDetails({ ...deliveryDetails, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                    <select
                      value={deliveryDetails.county}
                      onChange={e => handleCountyChange(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary"
                    >
                      {COUNTY_OPTIONS.map(county => (
                        <option key={county} value={county}>{county}</option>
                      ))}
                    </select>
                    {/* Location select appears after county is chosen */}
                    <select
                      value={deliveryDetails.location}
                      onChange={e => setDeliveryDetails({ ...deliveryDetails, location: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary"
                    >
                      {(COUNTY_LOCATIONS[deliveryDetails.county] || ["Other"]).map(loc => (
                        <option key={loc} value={loc}>{loc}</option>
                      ))}
                    </select>
                    {/* Pickup point input always shown */}
                    <input
                      type="text"
                      placeholder="Pickup Point (e.g. shop, building, stage)"
                      value={deliveryDetails.pickupPoint}
                      onChange={e => setDeliveryDetails({ ...deliveryDetails, pickupPoint: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                  </div>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-base font-semibold">Subtotal:</span>
                  <span className="text-base font-bold text-secondary">KSh {totalPrice.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-base font-semibold">Delivery Fee:</span>
                  <span className="text-base font-bold text-secondary">KSh {deliveryFee.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center mb-4">
                  <span className="text-lg font-semibold">Total:</span>
                  <span className="text-xl font-bold text-secondary">KSh {grandTotal.toLocaleString()}</span>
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