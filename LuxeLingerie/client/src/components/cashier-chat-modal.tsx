import { useState, useEffect } from "react";
import { X, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Product } from "@shared/schema";

type ProductWithInStock = Product & { in_stock: boolean };

interface CashierChatModalProps {
  product: ProductWithInStock | null;
  open: boolean;
  onClose: () => void;
  selectedSize?: string;
  selectedColor?: string;
}

interface ChatMessage {
  id: string;
  type: "user" | "cashier";
  text: string;
  timestamp: Date;
}

export default function CashierChatModal({
  product,
  open,
  onClose,
  selectedSize,
  selectedColor,
}: CashierChatModalProps) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [settings, setSettings] = useState<any>(null);
  const isAvailable = !!settings?.whatsappNumber;

  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch("/api/settings");
        if (!res.ok) throw new Error("Failed to fetch settings");
        const data = await res.json();
        setSettings(data);
      } catch (err) {
        setSettings(null);
      }
    }
    fetchSettings();
  }, []);

  // Reset messages when modal opens with a new product
  useEffect(() => {
    if (open && product) {
      setMessages([
        {
          id: "welcome",
          type: "cashier",
          text: isAvailable
            ? `Hi there! 👋 I'm Mrs. L, your personal cashier. I see you're interested in the ${product.name}${
                selectedSize ? ` in size ${selectedSize}` : ""
              }${selectedColor ? ` and color ${selectedColor}` : ""}. How can I help you today?`
            : `Hi there! 👋 I'm Mrs. L. I'm currently away from WhatsApp, but I can still assist you here. What would you like to know about the ${product.name}?`,
          timestamp: new Date(),
        },
      ]);
      setInputValue("");
    }
  }, [open, product, selectedSize, selectedColor, isAvailable]);

  if (!product || !open) return null;

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: "user",
      text: inputValue,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const currentInput = inputValue;
    setInputValue("");

    // Simulate cashier response with a slight delay
    setTimeout(() => {
      const cashierResponses = [
        "Great question! Let me help you with that.",
        "Absolutely, I can assist you with that!",
        "That's a wonderful choice! Anything else I can help with?",
        "I'm here to help! Would you like to proceed with the purchase?",
        "Thanks for asking! Feel free to ask me anything else.",
      ];

      const randomResponse =
        cashierResponses[Math.floor(Math.random() * cashierResponses.length)];

      const cashierMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: "cashier",
        text: randomResponse,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, cashierMessage]);
    }, 500);
  };

  const handleContactWhatsApp = () => {
    const rawNumber = settings?.whatsappNumber;
    if (!rawNumber) {
      toast({
        title: "WhatsApp not set",
        description: "I can help you here while WhatsApp is unavailable.",
      });
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 2).toString(),
          type: "cashier",
          text: "I can't reach WhatsApp right now, but I'm here to help right here.",
          timestamp: new Date(),
        },
      ]);
      return;
    }

    const whatsappNumber = rawNumber.replace(/^\+/, "");
    const message = `Hi Mrs. L! I'm interested in the ${product.name}${
      selectedSize ? ` (Size: ${selectedSize})` : ""
    }${selectedColor ? ` (Color: ${selectedColor})` : ""}. Can you help me?`;
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank");
    toast({ title: "Opening WhatsApp..." });
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-end sm:justify-center pointer-events-auto"
      style={{ background: "transparent" }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div
        className="pointer-events-auto w-full sm:w-96 h-[70vh] sm:h-[500px] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col border border-gray-200"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b p-4 bg-gradient-to-r from-secondary/10 to-primary/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-white text-sm font-bold">
              L
            </div>
            <div>
              <p className="font-semibold text-foreground text-sm">Mrs. L</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    isAvailable ? "bg-green-500" : "bg-amber-500"
                  }`}
                ></span>
                {isAvailable ? "Online" : "Away (replying here)"}
              </p>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            onMouseDown={(e) => e.stopPropagation()}
            className="h-6 w-6 rounded hover:bg-gray-200 flex items-center justify-center"
            type="button"
            aria-label="Close chat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.type === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-xs px-4 py-2 rounded-lg ${
                  msg.type === "user"
                    ? "bg-secondary text-secondary-foreground rounded-br-none"
                    : "bg-white border border-gray-200 text-foreground rounded-bl-none"
                }`}
              >
                <p className="text-sm">{msg.text}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Input Area */}
        <div className="border-t p-4 space-y-2 bg-white">
          <div className="flex gap-2 items-center">
            <input
              type="text"
              placeholder="Ask about size, color, delivery..."
              value={inputValue}
              onChange={(e) => {
                e.stopPropagation();
                setInputValue(e.target.value);
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (inputValue.trim()) {
                    handleSendMessage();
                  }
                }
              }}
              onClick={(e) => e.stopPropagation()}
              onFocus={(e) => e.stopPropagation()}
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary"
              autoFocus
              disabled={false}
            />
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSendMessage();
              }}
              onMouseDown={(e) => e.stopPropagation()}
              disabled={!inputValue.trim()}
              className="h-9 w-9 rounded-md bg-secondary text-white flex items-center justify-center hover:bg-secondary/90 disabled:opacity-50 disabled:cursor-not-allowed"
              type="button"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleContactWhatsApp();
            }}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full text-xs"
            type="button"
            disabled={!settings?.whatsappNumber}
          >
            {settings?.whatsappNumber ? "💬 Continue on WhatsApp" : "💬 WhatsApp unavailable"}
          </Button>
        </div>
      </div>
    </div>
  );
}
