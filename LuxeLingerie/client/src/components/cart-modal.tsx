import { useState, useEffect } from "react";
import { X, Plus, Minus, ShoppingBag, ArrowRight, Crown, Copy, CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PhoneInput } from "@/components/ui/phone-input";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { useProducts } from "@/hooks/use-products";
import { CheckoutPayment } from "./checkout-payment";
import { OrderConfirmation } from "./order-confirmation";
import { useLocation } from "wouter";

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
  const { cartItems, removeFromCart, updateQuantity, getTotalPrice, clearCart, addItem } = useCart();
  const [, navigate] = useLocation();
  
  // Fetch featured products to show in empty cart state
  const { data: featuredProducts = [] } = useProducts({ featured: true });

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [deliveryDetails, setDeliveryDetails] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    county: "Nairobi",
    location: "CBD",
    pickupPoint: ""
  });
  const [deliveryFee, setDeliveryFee] = useState(300);
  const [settings, setSettings] = useState<any>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'auto' | 'manual'>('auto');
  const [mpesaCode, setMpesaCode] = useState("");
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'details' | 'payment' | 'confirmation'>('cart');
  const [orderNumber, setOrderNumber] = useState("");
  const [orderTrackingId, setOrderTrackingId] = useState<string | null>(null);

  useEffect(() => {
    if (!phoneNumber && deliveryDetails.phone) {
      setPhoneNumber(deliveryDetails.phone);
    }
  }, [deliveryDetails.phone, phoneNumber]);

  const proceedToPayment = async () => {
    if (!deliveryDetails.name || !deliveryDetails.phone || !deliveryDetails.pickupPoint) {
      toast({
        title: "Missing details",
        description: "Please fill in all delivery details",
        variant: "destructive"
      });
      return;
    }

    setCheckoutStep('payment');
  };

  useEffect(() => {
    async function fetchSettings() {
      setSettingsLoading(true);
      setSettingsError(null);
      try {
        const res = await fetch("/api/settings", {
          signal: AbortSignal.timeout(5000) // 5 second timeout
        });
        
        if (!res.ok) {
          console.warn(`Settings API returned ${res.status}, using defaults`);
          throw new Error(`Settings API returned ${res.status}`);
        }
        
        const contentType = res.headers.get('content-type');
        if (!contentType?.includes('application/json')) {
          console.warn('Settings API returned non-JSON response, using defaults');
          throw new Error('Invalid response format');
        }
        
        const data = await res.json();
        setSettings(data);
        // Set initial delivery fee based on default county
        setDeliveryFee(data.deliveryFee?.nairobi ?? 300);
      } catch (err: any) {
        console.warn('Settings fetch error (using defaults):', err.message);
        // Don't set error, just use defaults - cart should still work
        setSettings({
          deliveryFee: { nairobi: 300, other: 500 },
          mpesa: { enabled: false },
          store: {}
        });
        setDeliveryFee(300);
      } finally {
        setSettingsLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const createOrder = async (paymentMethodValue: 'mpesa_auto' | 'mpesa_manual', paymentStatusValue: string) => {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: cartItems,
        totalAmount: grandTotal,
        shippingAddress: deliveryDetails,
        deliveryAddress: deliveryDetails,
        customerName: deliveryDetails.name,
        customerEmail: deliveryDetails.email,
        customerPhone: deliveryDetails.phone,
        paymentMethod: paymentMethodValue,
        paymentStatus: paymentStatusValue,
        phone: deliveryDetails.phone,
        notes: mpesaCode ? `M-Pesa Code: ${mpesaCode}` : undefined,
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const text = await response.text().catch(() => '');
      throw new Error(text || 'Unexpected response from server');
    }

    const order = await response.json();
    if (!response.ok) {
      throw new Error(order?.message || 'Failed to create order');
    }
    const resolvedOrderNumber = order?.orderNumber || order?.order_number || "";
    const resolvedTrackingId = order?.trackingId || order?.guest_order_tracking_id || null;
    setOrderNumber(resolvedOrderNumber);
    setOrderTrackingId(resolvedTrackingId);

    if (typeof window !== 'undefined') {
      if (resolvedOrderNumber) localStorage.setItem('lb_last_order_id', resolvedOrderNumber);
      if (deliveryDetails.phone) localStorage.setItem('lb_last_order_phone', deliveryDetails.phone);
      if (resolvedTrackingId) localStorage.setItem('lb_last_tracking_id', resolvedTrackingId);
    }

    // Reconcile cart after order is placed
    clearCart();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent("lb:orders-updated"));
    }

    return order;
  };

  const handleCheckout = async (methodOverride?: 'auto' | 'manual') => {
    // Validate delivery details
    if (!deliveryDetails.name || !deliveryDetails.phone || !deliveryDetails.pickupPoint) {
      toast({
        title: "Missing details",
        description: "Please fill in all delivery details",
        variant: "destructive"
      });
      return;
    }

    const selectedMethod = methodOverride ?? paymentMethod;
    if (methodOverride && methodOverride !== paymentMethod) {
      setPaymentMethod(methodOverride);
    }

    if (selectedMethod === 'auto') {
      // Automatic M-Pesa STK Push
      const stkPhone = phoneNumber || deliveryDetails.phone;
      if (!stkPhone) {
        toast({
          title: "Phone number required",
          description: "Please enter your M-Pesa phone number",
          variant: "destructive"
        });
        return;
      }
      if (!phoneNumber && stkPhone) {
        setPhoneNumber(stkPhone);
      }
      if (!settings?.mpesa?.enabled) {
        toast({
          title: "M-Pesa unavailable",
          description: "Automatic M-Pesa is currently unavailable. Please use manual payment.",
          variant: "destructive"
        });
        return;
      }
      setPaymentLoading(true);
      try {
        const order = await createOrder('mpesa_auto', 'pending');
        const response = await fetch('/api/payments/mpesa/initiate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            phoneNumber: stkPhone,
            amount: grandTotal,
            accountReference: order?.orderNumber || `Order-${Date.now()}`,
            transactionDesc: 'Lady Beauty Lingerie Purchase',
            deliveryDetails,
            items: cartItems
          }),
        });
        const data = await response.json();
        if (response.ok && data.responseCode === '0') {
          setCheckoutStep('payment');
          toast({
            title: "Payment request sent!",
            description: "Please check your phone and enter your M-Pesa PIN.",
          });
          const checkoutRequestID = data.checkoutRequestID;
          pollPaymentStatus(checkoutRequestID);
        } else {
          throw new Error(data.message || 'Failed to initiate payment');
        }
      } catch (error: any) {
        console.error('Checkout error:', error);
        toast({
          title: "Payment failed",
          description: error.message || "Automatic M-Pesa failed. Please try manual payment.",
          variant: "destructive"
        });
      } finally {
        setPaymentLoading(false);
      }
    } else {
      // Manual M-Pesa Payment
      handleManualPayment();
    }
  };

  const handleManualPayment = async () => {
    setPaymentLoading(true);
    try {
      await createOrder('mpesa_manual', 'awaiting_confirmation');
      setCheckoutStep('confirmation');
      
      toast({
        title: "Order created!",
        description: "Please complete payment and we'll confirm your order.",
      });
    } catch (error: any) {
      console.error('Manual payment error:', error);
      toast({
        title: "Order failed",
        description: error.message || "Failed to create order. Please try again.",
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
          setCheckoutStep('confirmation');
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
        <DialogContent className="max-w-md w-full max-h-[90vh] sm:max-h-[85vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-4">
            <DialogTitle className="flex items-center space-x-2">
              <ShoppingBag className="h-5 w-5" />
              <span>Your Cart ({cartItems.length})</span>
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-1 h-[70vh] sm:h-[65vh] px-1 overflow-y-auto">
            <div className="px-6">
            {cartItems.length === 0 ? (
              <div className="text-center py-8">
              <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg font-semibold mb-2">Your cart is empty</p>
              <p className="text-sm text-muted-foreground mb-6">
                Explore our collection and add items to your cart
              </p>
              
              {/* Featured Products Preview */}
              {featuredProducts.length > 0 && (
                <div className="mb-6 border-t pt-6">
                  <h3 className="text-sm font-semibold mb-4 text-left">Featured Products</h3>
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                    {featuredProducts.slice(0, 3).map((product) => (
                      <div
                        key={product.id}
                        className="flex items-center gap-3 p-3 border rounded-lg hover:bg-secondary/5 cursor-pointer transition-colors"
                        onClick={() => {
                          addItem(product);
                          toast({
                            title: "Added to cart!",
                            description: `${product.name} has been added to your cart`
                          });
                        }}
                      >
                        <img
                          src={product.images?.[0] || "/placeholder.jpg"}
                          alt={product.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                        <div className="flex-1 text-left">
                          <p className="text-sm font-medium line-clamp-1">{product.name}</p>
                          <p className="text-xs text-secondary font-semibold">
                            KSh {(product.salePrice || product.price).toLocaleString()}
                          </p>
                        </div>
                        <Plus className="h-4 w-4 text-secondary" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="space-y-2">
                <Button 
                  onClick={onClose} 
                  className="w-full btn-secondary flex items-center justify-center gap-2"
                >
                  Continue Shopping <ArrowRight className="h-4 w-4" />
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    navigate("/");
                    onClose();
                  }}
                >
                  Back to Home
                </Button>
              </div>
            </div>
          ) : checkoutStep === 'confirmation' ? (
            <OrderConfirmation
              orderNumber={orderNumber}
              trackingId={orderTrackingId}
              totalAmount={grandTotal}
              onClose={() => {
                clearCart();
                onClose();
                setCheckoutStep('cart');
              }}
              paymentMethod={paymentMethod}
              settings={settings}
            />
          ) : checkoutStep === 'payment' ? (
            <div className="space-y-4">
              <CheckoutPayment
                totalAmount={grandTotal}
                phoneNumber={phoneNumber}
                setPhoneNumber={setPhoneNumber}
                onPayAuto={() => {
                  handleCheckout('auto');
                }}
                onPayManual={() => {
                  handleCheckout('manual');
                }}
                isLoading={paymentLoading}
                settings={settings}
                mpesaCode={mpesaCode}
                setMpesaCode={setMpesaCode}
              />
              <Button 
                variant="outline"
                className="w-full"
                onClick={() => setCheckoutStep('cart')}
              >
                Back to Cart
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
                    <PhoneInput
                      value={deliveryDetails.phone}
                      onChange={phone => setDeliveryDetails({ ...deliveryDetails, phone })}
                      label="Delivery Phone Number"
                      id="delivery-phone"
                      required
                    />
                    <input
                      type="email"
                      placeholder="Email (optional)"
                      value={deliveryDetails.email}
                      onChange={e => setDeliveryDetails({ ...deliveryDetails, email: e.target.value })}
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
                  <Button 
                    className="w-full btn-secondary"
                    onClick={proceedToPayment}
                    disabled={paymentLoading}
                  >
                    Continue to Payment
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    We'll use your phone number to track your order.
                  </p>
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
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

    </>
  );
}