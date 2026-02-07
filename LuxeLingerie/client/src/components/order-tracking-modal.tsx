import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { useToast } from "@/hooks/use-toast";
import { Copy, PackageSearch } from "lucide-react";

interface OrderTrackingModalProps {
  open: boolean;
  onClose: () => void;
}

const LAST_ORDER_ID_KEY = "lb_last_order_id";
const LAST_ORDER_PHONE_KEY = "lb_last_order_phone";
const LAST_TRACKING_ID_KEY = "lb_last_tracking_id";

interface TrackedOrderItem {
  name?: string;
  quantity?: number;
  price?: number;
}

interface TrackedOrder {
  orderId: string;
  trackingId?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  totalAmount?: number | null;
  status?: string | null;
  paymentMethod?: string | null;
  createdAt?: string | null;
  items?: TrackedOrderItem[];
}

interface TrackedOrderSummary {
  orderId: string;
  trackingId?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  totalAmount?: number | null;
  status?: string | null;
  paymentMethod?: string | null;
  createdAt?: string | null;
}

export default function OrderTrackingModal({ open, onClose }: OrderTrackingModalProps) {
  const { toast } = useToast();
  const [phone, setPhone] = useState("");
  const [orderId, setOrderId] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [recentOrders, setRecentOrders] = useState<TrackedOrderSummary[]>([]);
  const [showOrderId, setShowOrderId] = useState(false);

  useEffect(() => {
    if (!open) return;
    const cachedPhone = typeof window !== "undefined" ? localStorage.getItem(LAST_ORDER_PHONE_KEY) : null;
    const cachedOrderId = typeof window !== "undefined" ? localStorage.getItem(LAST_ORDER_ID_KEY) : null;
    if (cachedPhone) setPhone(cachedPhone);
    if (cachedOrderId) setOrderId(cachedOrderId);
  }, [open]);

  const fetchRecentOrders = async () => {
    if (!phone) {
      toast({
        title: "Missing details",
        description: "Enter your phone number.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setOrder(null);
    setRecentOrders([]);

    try {
      const res = await fetch("/api/orders/guest-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        const text = await res.text().catch(() => "");
        throw new Error(text || "Unexpected response from server");
      }

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body?.message || "Could not load orders");
      }

      const list = (body?.orders || []) as TrackedOrderSummary[];
      setRecentOrders(list);

      if (typeof window !== "undefined") {
        localStorage.setItem(LAST_ORDER_PHONE_KEY, phone);
      }
    } catch (error: any) {
      toast({
        title: "No orders found",
        description: error?.message || "We couldn't find orders for that phone.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLookup = async (targetOrderId?: string) => {
    const finalOrderId = targetOrderId || orderId;
    if (!phone || !finalOrderId) {
      toast({
        title: "Missing details",
        description: "Enter your phone number and order ID.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setOrder(null);

    try {
      const res = await fetch("/api/orders/guest-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, orderId: finalOrderId }),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body?.message || "Order lookup failed");
      }

      const tracked = body?.order as TrackedOrder | undefined;
      if (!tracked) {
        throw new Error("Order not found");
      }

      setOrder(tracked);

      if (typeof window !== "undefined") {
        localStorage.setItem(LAST_ORDER_PHONE_KEY, phone);
        localStorage.setItem(LAST_ORDER_ID_KEY, tracked.orderId || finalOrderId);
        if (tracked.trackingId) {
          localStorage.setItem(LAST_TRACKING_ID_KEY, tracked.trackingId);
        }
      }
    } catch (error: any) {
      toast({
        title: "Order not found",
        description: error?.message || "Please check your details and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formattedDate = useMemo(() => {
    if (!order?.createdAt) return null;
    const date = new Date(order.createdAt);
    return Number.isNaN(date.getTime()) ? null : date.toLocaleString();
  }, [order?.createdAt]);

  const handleCopy = (value?: string | null) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    toast({ title: "Copied", description: "Copied to clipboard." });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md w-full">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackageSearch className="h-5 w-5 text-secondary" />
            Track Your Order
          </DialogTitle>
          <DialogDescription>
            Enter the phone number used at checkout and your order ID.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <PhoneInput
            value={phone}
            onChange={setPhone}
            label="Phone number"
            id="track-phone"
          />

          <Button onClick={fetchRecentOrders} disabled={loading} className="w-full btn-secondary">
            {loading ? "Looking up..." : "Find my orders"}
          </Button>

          <button
            className="text-xs text-secondary underline"
            onClick={() => setShowOrderId(!showOrderId)}
            type="button"
          >
            {showOrderId ? "Hide order ID" : "Search with order ID"}
          </button>

          {showOrderId && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Order ID</label>
              <Input
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="e.g. ORD-12345"
              />
              <Button onClick={() => handleLookup()} disabled={loading} className="w-full" variant="outline">
                {loading ? "Looking up..." : "Track this order"}
              </Button>
            </div>
          )}

          {recentOrders.length > 0 && (
            <div className="space-y-3 rounded-lg border border-secondary/20 bg-secondary/5 p-4">
              <p className="text-xs uppercase text-muted-foreground">Recent orders</p>
              <div className="space-y-2">
                {recentOrders.map((recent) => (
                  <div key={recent.orderId} className="flex items-center justify-between gap-3 rounded-md bg-white/60 p-3">
                    <div>
                      <p className="text-sm font-semibold">{recent.orderId}</p>
                      <p className="text-xs text-muted-foreground">
                        {recent.status || "pending"} · KSh {Number(recent.totalAmount || 0).toLocaleString()}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => handleLookup(recent.orderId)}>
                      View
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {order && (
            <div className="mt-2 space-y-3 rounded-lg border border-secondary/20 bg-secondary/5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase text-muted-foreground">Order</span>
                <button
                  className="flex items-center gap-1 text-xs text-secondary"
                  onClick={() => handleCopy(order.orderId)}
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
              <div className="text-lg font-semibold text-secondary">{order.orderId}</div>

              {order.trackingId && (
                <div className="text-xs text-muted-foreground">
                  Tracking ID: {order.trackingId}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">Status</div>
                  <div className="font-medium">{order.status || "Pending"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Total</div>
                  <div className="font-medium">KSh {Number(order.totalAmount || 0).toLocaleString()}</div>
                </div>
                {formattedDate && (
                  <div className="col-span-2">
                    <div className="text-xs text-muted-foreground">Placed</div>
                    <div className="font-medium">{formattedDate}</div>
                  </div>
                )}
              </div>

              {order.items && order.items.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs uppercase text-muted-foreground">Items</div>
                  <ul className="space-y-1 text-sm">
                    {order.items.map((item, idx) => (
                      <li key={`${item.name || "item"}-${idx}`} className="flex justify-between">
                        <span>{item.name || "Item"}</span>
                        <span className="text-muted-foreground">x{item.quantity || 1}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
