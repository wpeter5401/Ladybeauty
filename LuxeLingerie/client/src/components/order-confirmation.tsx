import { Crown, CheckCircle2, Copy, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface OrderConfirmationProps {
  orderNumber: string;
  trackingId?: string | null;
  totalAmount: number;
  onClose: () => void;
  paymentMethod: 'auto' | 'manual';
  settings: any;
}

export function OrderConfirmation({
  orderNumber,
  trackingId,
  totalAmount,
  onClose,
  paymentMethod,
  settings
}: OrderConfirmationProps) {
  const { toast } = useToast();
  const whatsappNumber = settings?.whatsappNumber || "+254700000000";

  const copyOrderNumber = () => {
    navigator.clipboard.writeText(orderNumber);
    toast({
      title: "Copied!",
      description: "Order number copied to clipboard",
    });
  };

  return (
    <div className="space-y-6 py-4">
      {/* Success Header with Mrs.L Branding */}
      <div className="text-center">
        <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4 ring-4 ring-secondary/20">
          <Crown className="h-8 w-8 text-secondary-foreground animate-pulse" />
        </div>
        <h2 className="text-2xl font-bold text-secondary mb-2">✨ Order Placed!</h2>
        <p className="text-sm text-gray-600">
          Mrs.L and her team are preparing your exquisite pieces
        </p>
      </div>

      {/* Order Details */}
      <div className="bg-gradient-to-br from-secondary/10 to-secondary/5 border border-secondary/20 rounded-lg p-4">
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Order Number:</span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-secondary">{orderNumber}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={copyOrderNumber}
                className="h-7 w-7 p-0"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {trackingId && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Tracking ID:</span>
              <span className="font-mono text-xs text-gray-700">{trackingId}</span>
            </div>
          )}
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Total Amount:</span>
            <span className="text-lg font-bold text-secondary">KSh {totalAmount.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Status:</span>
            <span className="text-sm font-medium text-yellow-600">
              {paymentMethod === 'auto' ? 'Payment Processing' : 'Awaiting Confirmation'}
            </span>
          </div>
        </div>
      </div>

      {/* Next Steps */}
      <div className="space-y-3">
        <h3 className="font-semibold text-sm text-gray-900">What happens next?</h3>
        
        {paymentMethod === 'auto' ? (
          <div className="space-y-2">
            <div className="flex items-start gap-3 text-sm">
              <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">Payment Processing</p>
                <p className="text-gray-600">We're confirming your M-Pesa payment</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <div className="h-5 w-5 rounded-full border-2 border-gray-300 flex-shrink-0 mt-0.5"></div>
              <div>
                <p className="font-medium text-gray-900">Order Confirmation</p>
                <p className="text-gray-600">You'll receive SMS confirmation once payment clears</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <div className="h-5 w-5 rounded-full border-2 border-gray-300 flex-shrink-0 mt-0.5"></div>
              <div>
                <p className="font-medium text-gray-900">Delivery</p>
                <p className="text-gray-600">Your order will be delivered within 1-3 business days</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-start gap-3 text-sm">
              <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">Order Received</p>
                <p className="text-gray-600">We've received your order details</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <div className="h-5 w-5 rounded-full border-2 border-yellow-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                <div className="h-2 w-2 rounded-full bg-yellow-500"></div>
              </div>
              <div>
                <p className="font-medium text-gray-900">Payment Confirmation</p>
                <p className="text-gray-600">Complete your M-Pesa payment and share the code via WhatsApp</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <div className="h-5 w-5 rounded-full border-2 border-gray-300 flex-shrink-0 mt-0.5"></div>
              <div>
                <p className="font-medium text-gray-900">Delivery</p>
                <p className="text-gray-600">Order ships once payment is confirmed</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Manual Payment Reminder */}
      {paymentMethod === 'manual' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <MessageSquare className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-yellow-900 mb-2">Complete Your Payment</p>
              <p className="text-sm text-yellow-800 mb-3">
                Send KSh {totalAmount.toLocaleString()} to the M-Pesa details provided and share your transaction code with us on WhatsApp.
              </p>
              <a
                href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi Mrs.L! I've completed payment for order ${orderNumber}. My M-Pesa code is: `)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground text-sm py-2 px-3 rounded-lg transition-all font-medium"
              >
                <MessageSquare className="h-4 w-4" />
                Share M-Pesa Code
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2">
        <Button
          className="w-full btn-secondary"
          onClick={onClose}
        >
          Continue Shopping
        </Button>
        <a
          href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi Mrs.L! I have a question about order ${orderNumber}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full border border-secondary/30 hover:bg-secondary/5 text-secondary text-sm py-2 px-3 rounded-lg transition-all font-medium"
        >
          <MessageSquare className="h-4 w-4" />
          Contact Support
        </a>
      </div>

      {/* Mrs.L Signature Message */}
      <div className="text-center pt-4 border-t">
        <p className="text-xs text-gray-500 italic">
          "Thank you for choosing Lady Beauty. Your elegance is my passion."
        </p>
        <p className="text-xs text-secondary font-semibold mt-1">— Mrs.L ✨</p>
      </div>
    </div>
  );
}
