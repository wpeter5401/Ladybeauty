import { useMemo, useState } from "react";
import { Crown, Copy, CheckCircle2, Clock, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PhoneInput } from "@/components/ui/phone-input";
import { useToast } from "@/hooks/use-toast";

interface CheckoutPaymentProps {
  totalAmount: number;
  phoneNumber: string;
  setPhoneNumber: (value: string) => void;
  onPayAuto: () => void;
  onPayManual: () => void;
  isLoading: boolean;
  settings: any;
  mpesaCode: string;
  setMpesaCode: (value: string) => void;
}

export function CheckoutPayment({
  totalAmount,
  phoneNumber,
  setPhoneNumber,
  onPayAuto,
  onPayManual,
  isLoading,
  settings,
  mpesaCode,
  setMpesaCode
}: CheckoutPaymentProps) {
  const { toast } = useToast();
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast({
      title: "Copied!",
      description: `${field} copied to clipboard`,
    });
    setTimeout(() => setCopiedField(null), 2000);
  };

  const mpesaAutoAvailable = settings?.mpesa?.enabled;
  const mpesaPaybill = settings?.mpesaPaybill || settings?.mpesa?.businessShortCode || "";
  const mpesaTill = settings?.mpesaTill || settings?.mpesa_till || settings?.manualPayment?.mpesaTill || settings?.manualPayment?.mpesa_till || "";
  const mpesaPhoneRaw = settings?.mpesaPhone || settings?.mpesa_phone || settings?.manualPayment?.mpesaPhone || settings?.manualPayment?.mpesa_phone || settings?.store?.contactPhone || "";
  const mpesaAccountName = settings?.mpesaAccountName || settings?.manualPayment?.mpesaAccountName || settings?.manualPayment?.accountName || settings?.store?.name || "Lady Beauty";
  const whatsappNumber = settings?.whatsappNumber || settings?.store?.contactPhone || "";

  const formatKenyanLocal = (phone: string) => {
    if (!phone) return "";
    const digits = phone.replace(/\D/g, "");
    if (digits.startsWith("254")) return `0${digits.slice(3)}`;
    if (digits.startsWith("7")) return `0${digits}`;
    if (digits.startsWith("0")) return `0${digits.slice(1)}`;
    return phone;
  };

  const mpesaPhoneDisplay = useMemo(() => formatKenyanLocal(mpesaPhoneRaw), [mpesaPhoneRaw]);

  return (
    <div className="space-y-4">
      {/* Mrs.L Premium Header */}
      <div className="bg-gradient-to-br from-secondary/10 to-secondary/5 border border-secondary/20 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-secondary rounded-full flex items-center justify-center flex-shrink-0">
            <Crown className="h-5 w-5 text-secondary-foreground" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-secondary mb-1">✨ Mrs.L is guiding your checkout</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Choose your preferred payment method below. I'm here to ensure a seamless, elegant experience.
            </p>
          </div>
        </div>
      </div>

      <Tabs defaultValue={mpesaAutoAvailable ? "auto" : "manual"} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="auto" disabled={!mpesaAutoAvailable}>
            {mpesaAutoAvailable ? "Instant Pay" : "Unavailable"}
          </TabsTrigger>
          <TabsTrigger value="manual">Manual Payment</TabsTrigger>
        </TabsList>

        {/* Automatic M-Pesa Payment */}
        <TabsContent value="auto" className="space-y-4 mt-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-green-900 mb-1">Instant STK Push</p>
                <p className="text-sm text-green-700">
                  Enter your M-Pesa number and approve the prompt on your phone. Payment is instant and automatic.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <PhoneInput
              value={phoneNumber}
              onChange={setPhoneNumber}
              label="M-Pesa Phone Number"
              id="mpesa-phone"
              required
            />
          </div>

          <div className="bg-secondary/5 border border-secondary/20 rounded-lg p-3">
            <p className="text-sm font-semibold text-secondary mb-1">Amount to Pay</p>
            <p className="text-2xl font-bold text-secondary">KSh {totalAmount.toLocaleString()}</p>
          </div>

          <Button
            className="w-full btn-secondary"
            onClick={onPayAuto}
            disabled={isLoading || !phoneNumber}
          >
            {isLoading ? "Processing..." : `Pay KSh ${totalAmount.toLocaleString()}`}
          </Button>
        </TabsContent>

        {/* Manual M-Pesa Payment */}
        <TabsContent value="manual" className="space-y-4 mt-4">
          <div className="bg-gradient-to-br from-secondary/10 to-secondary/5 border border-secondary/20 rounded-lg p-4">
            <div className="flex items-start gap-3 mb-4">
              <Clock className="h-5 w-5 text-secondary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-secondary mb-1">Manual Payment Process</p>
                <p className="text-sm text-gray-700">
                  Send payment via M-Pesa and enter your transaction code. We'll confirm your order within minutes.
                </p>
              </div>
            </div>

            {/* Payment Details */}
            <div className="space-y-3 bg-white rounded-lg p-3 border border-secondary/10">
              <h4 className="font-semibold text-sm text-gray-900">Payment Details</h4>

              {!mpesaPaybill && !mpesaTill && !mpesaPhoneRaw && (
                <p className="text-sm text-muted-foreground">Payment details are not configured yet. Please contact support.</p>
              )}
              
              {mpesaPaybill && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Paybill Number:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-secondary">{mpesaPaybill}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(mpesaPaybill, "Paybill")}
                      className="h-7 w-7 p-0"
                    >
                      {copiedField === "Paybill" ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              )}

              {mpesaTill && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Till Number:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-secondary">{mpesaTill}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(mpesaTill, "Till")}
                      className="h-7 w-7 p-0"
                    >
                      {copiedField === "Till" ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              )}

              {mpesaPhoneDisplay && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">M-Pesa Number:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-secondary">{mpesaPhoneDisplay}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(mpesaPhoneDisplay, "Phone")}
                      className="h-7 w-7 p-0"
                    >
                      {copiedField === "Phone" ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              )}

              {mpesaAccountName && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Account Name:</span>
                  <span className="font-semibold text-secondary">{mpesaAccountName}</span>
                </div>
              )}

              <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                <span className="text-sm font-semibold text-gray-700">Amount:</span>
                <span className="text-lg font-bold text-secondary">KSh {totalAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* M-Pesa Code Input */}
          <div className="space-y-2">
            <label className="text-sm font-medium">M-Pesa Transaction Code (Optional)</label>
            <input
              type="text"
              placeholder="e.g. QA12BC34DE"
              value={mpesaCode}
              onChange={(e) => setMpesaCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary font-mono"
            />
            <p className="text-xs text-muted-foreground">
              Enter your M-Pesa confirmation code after payment (or add it later via WhatsApp)
            </p>
          </div>

          <Button
            className="w-full btn-secondary"
            onClick={onPayManual}
            disabled={isLoading}
          >
            {isLoading ? "Creating Order..." : "Complete Order"}
          </Button>

          {/* WhatsApp Support */}
          <div className="border-t pt-3">
            <p className="text-xs text-gray-600 text-center mb-2">
              Need help with payment?
            </p>
            <a
              href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi Mrs.L! I need help completing my payment of KSh ${totalAmount.toLocaleString()}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full bg-secondary/10 hover:bg-secondary/20 text-secondary text-sm py-2 px-3 rounded-lg transition-all font-medium"
            >
              <MessageSquare className="h-4 w-4" />
              Chat with Mrs.L Team
            </a>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
