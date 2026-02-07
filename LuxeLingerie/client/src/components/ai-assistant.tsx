import { useState, useEffect } from "react";
import { MessageCircle, X, Send, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useAIAssistant } from "@/hooks/use-ai-assistant";
import { Crown } from "lucide-react";
import { useLocation } from "wouter";

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isAdminPage, setIsAdminPage] = useState(false);
  const [adminLabel, setAdminLabel] = useState("");
  const [adminTitle, setAdminTitle] = useState("");
  const [location] = useLocation();
  
  // Settings state
  const [settings, setSettings] = useState<any>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [mrsLEnabled, setMrsLEnabled] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [unavailableReason, setUnavailableReason] = useState<string | null>(null);

  const {
    messages,
    isLoading,
    sendMessage,
    quickQuestions
  } = useAIAssistant(undefined, undefined, isAdminPage);

  // Fetch settings on mount
  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch("/api/settings", {
          signal: AbortSignal.timeout(5000)
        });
        
        if (!res.ok) {
          console.warn(`Settings API returned ${res.status}, Mrs. L will use defaults`);
          setUnavailableReason("Mrs.L is temporarily loading configuration");
          throw new Error("Failed to fetch settings");
        }
        
        const contentType = res.headers.get('content-type');
        if (!contentType?.includes('application/json')) {
          console.warn('Settings API returned non-JSON response, Mrs. L will use defaults');
          setUnavailableReason("Configuration format error");
          throw new Error('Invalid response format');
        }
        
        const data = await res.json();
        setSettings(data);
        
        // Check assistant.enabled flag from settings
        const enabled = data.assistant?.enabled !== false; // Default to true if not specified
        setMrsLEnabled(enabled);
        
        // Use WhatsApp number from settings
        const whatsapp = data.whatsappNumber || data.store?.contactPhone || "";
        setWhatsappNumber(whatsapp);
        
        // Set unavailable reason if Mrs. L is disabled
        if (!enabled) {
          setUnavailableReason("Mrs.L is not configured - Please configure AI settings in admin");
        } else {
          setUnavailableReason(null);
        }
      } catch (err: any) {
        console.warn('Settings unavailable (using defaults):', err.message);
        setUnavailableReason("Settings unavailable - using fallback");
        setMrsLEnabled(false);
        setWhatsappNumber("+254700000000"); // Fallback number
      } finally {
        setSettingsLoading(false);
      }
    }
    
    fetchSettings();
  }, []);

  // Quick questions state (session-based)
  const adminQuickQuestions = [
    "Revenue snapshot",
    "Top performing products",
    "Inventory alerts",
    "Promotion ideas",
    "AI billing status"
  ];
  const userQuickQuestions = [
    "Find my size",
    "Style advice",
    "Gift ideas",
    "Romantic sets",
    "Everyday comfort",
    "Special occasions",
    "Color matching",
    "Care instructions"
  ];
  const [sessionQuickQuestions, setSessionQuickQuestions] = useState<string[]>(userQuickQuestions);

  useEffect(() => {
    if (location === "/admin") {
      setIsAdminPage(true);
      setAdminLabel("Mrs.L • Admin");
      setAdminTitle("Operations & Billing");
      setSessionQuickQuestions(adminQuickQuestions);
    } else {
      setIsAdminPage(false);
      setAdminLabel("Mrs.L");
      setAdminTitle("Your Personal Stylist");
      setSessionQuickQuestions(userQuickQuestions);
    }
  }, [location]);

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    await sendMessage(message);
    setMessage("");
  };

  // Remove quick question after use
  const handleQuickQuestion = (question: string) => {
    sendMessage(question);
    setSessionQuickQuestions([]);
  };

  // Reset quick questions when chat is closed
  useEffect(() => {
    if (!isOpen) {
      setSessionQuickQuestions(isAdminPage ? adminQuickQuestions : userQuickQuestions);
    }
    // eslint-disable-next-line
  }, [isOpen, isAdminPage]);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Handle button click - toggle open/close
  const handleButtonClick = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-6 z-40 flex flex-col items-end gap-2">
      {/* Mrs.L label with crown - Using brand secondary color */}
      <div
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 shadow-lg backdrop-blur-sm transition-all duration-300 ${isAdminPage ? 'bg-slate-900 text-white' : 'bg-secondary text-secondary-foreground'} ${isOpen ? 'scale-105' : 'scale-100'}`}
      >
        <Crown className={`h-4 w-4 drop-shadow-[0_0_8px_rgba(255,255,255,0.4)] ${isAdminPage ? 'text-white' : 'text-secondary-foreground'} ${mrsLEnabled ? 'animate-pulse' : ''}`} />
        <span className="text-xs font-semibold tracking-wide">{adminLabel}</span>
      </div>

      {/* Chat Button - Using brand secondary color */}
      <div className="relative">
        <Button
          onClick={handleButtonClick}
          className={`group relative h-14 w-14 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 active:scale-95 border-2 ${isAdminPage ? 'bg-slate-900 hover:bg-slate-800 text-white border-white/10' : 'bg-secondary hover:bg-secondary/90 text-secondary-foreground border-secondary/30'}`}
        >
          {isOpen ? (
            <X className="h-6 w-6 transition-transform duration-300 group-hover:rotate-90" />
          ) : (
            <MessageCircle className="h-6 w-6 transition-transform duration-300 group-hover:scale-110" />
          )}
        </Button>
        
        {/* Online Status Indicator */}
        <div className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75"></span>
          <span className="relative inline-flex h-3 w-3 rounded-full bg-green-500 ring-2 ring-white"></span>
        </div>
      </div>

      {/* Chat Interface - Show for both enabled and disabled states */}
      {isOpen && (
        <Card className={`absolute bottom-20 right-0 w-[90vw] max-w-md h-[600px] shadow-2xl border-2 animate-in slide-in-from-bottom-4 fade-in duration-300 ${isAdminPage ? 'border-slate-200' : 'border-secondary/30'}`}>
          <CardHeader className={`p-4 ${isAdminPage ? 'bg-slate-900 text-white' : 'bg-secondary text-secondary-foreground'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`relative flex h-12 w-12 items-center justify-center rounded-full ${isAdminPage ? 'bg-white/10 ring-white/20' : 'bg-secondary-foreground/20 ring-secondary-foreground/30'} ring-2`}>
                  <Crown className={`h-6 w-6 ${isAdminPage ? 'text-white' : 'text-secondary-foreground'} drop-shadow-[0_0_10px_rgba(255,255,255,0.5)] ${
                    mrsLEnabled ? 'animate-pulse' : ''
                  }`} />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold">{adminLabel}</CardTitle>
                  <p className="text-xs font-medium opacity-90">
                    {mrsLEnabled ? adminTitle : isAdminPage ? "Billing required to enable AI" : "Premium Personal Stylist"}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className={`rounded-full transition-all hover:scale-110 ${isAdminPage ? 'text-white hover:bg-white/10' : 'text-secondary-foreground hover:bg-secondary-foreground/20'}`}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="flex h-[calc(600px-80px)] flex-col p-0 overflow-hidden">
            {/* Messages */}
            <ScrollArea className="flex-1 bg-gradient-to-b from-white to-gray-50">
              <div className="space-y-4 p-4">
                {!mrsLEnabled ? (
                  // Smart Handoff Message - Premium Mrs.L Experience
                  <div className="flex space-x-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs ${isAdminPage ? 'bg-slate-900' : 'bg-secondary'}`}>
                      <MessageCircle className="h-4 w-4" />
                    </div>
                    {isAdminPage ? (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 max-w-60">
                        <p className="text-sm font-semibold mb-2 text-slate-900">Admin notice</p>
                        <p className="text-sm text-slate-700 mb-3">
                          AI is paused for this workspace. Please complete billing to re‑enable Mrs.L insights.
                        </p>
                        <p className="text-xs text-slate-600">
                          Go to Settings → AI Provider to update your key or billing.
                        </p>
                      </div>
                    ) : (
                      <div className="bg-gradient-to-br from-secondary/10 to-secondary/5 border border-secondary/20 rounded-lg p-4 max-w-60">
                        <p className="text-sm font-semibold mb-3 text-secondary">
                          ✨ Mrs.L here
                        </p>
                        <p className="text-sm mb-3 text-gray-700 leading-relaxed">
                          I'm stepping away momentarily, but I never leave you without exquisite care. Our premium styling team is on WhatsApp, ready to continue your journey to elegance.
                        </p>
                        <p className="text-xs text-gray-600 mb-4 italic">
                          Experience the Lady Beauty difference—personalized, immediate, premium.
                        </p>
                        <a
                          href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent("Hi Mrs.L team! I'd love styling advice for Lady Beauty lingerie.")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground text-sm py-2.5 px-3 rounded-lg transition-all active:scale-95 font-semibold shadow-sm"
                        >
                          <MessageSquare className="h-5 w-5" />
                          Continue on WhatsApp
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  // Normal Mrs.L Messages
                  <>
                    {messages.length === 0 && (
                      <div className="flex space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs ${isAdminPage ? 'bg-slate-900' : 'bg-secondary'}`}>
                          <MessageCircle className="h-4 w-4" />
                        </div>
                        <div className="bg-muted rounded-lg p-3 max-w-60">
                          <p className="text-sm">
                            {isAdminPage
                              ? "Hi! I'm Mrs.L for Admin. Ask about revenue, inventory, promos, or AI billing status."
                              : "Hi! I'm Mrs.L, your personal lingerie stylist. How can I help you find something beautiful today? 💕"}
                          </p>
                        </div>
                      </div>
                    )}

                    {messages.map((msg, index) => (
                      <div key={index} className="space-y-2">
                        {/* User Message */}
                        <div className="flex justify-end">
                          <div className="bg-secondary text-secondary-foreground rounded-lg p-3 max-w-60">
                            <p className="text-sm">{msg.message}</p>
                          </div>
                        </div>

                        {/* AI Response */}
                        <div className="flex space-x-3">
                          <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center text-white text-xs">
                            <MessageCircle className="h-4 w-4" />
                          </div>
                          <div className="bg-muted rounded-lg p-3 max-w-60">
                            <p className="text-sm">{msg.response}</p>
                            
                            {/* WhatsApp Handoff Button */}
                            {msg.shouldHandoffToWhatsApp && msg.whatsappNumber && (
                              <div className="mt-3 pt-2 border-t border-muted-foreground/20">
                                <a
                                  href={`https://wa.me/${msg.whatsappNumber.replace(/\D/g, '')}?text=Hi, I need help with Lady Beauty products`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-center gap-2 w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground text-xs py-2 px-3 rounded-lg transition-all active:scale-95 font-medium"
                                >
                                  <MessageSquare className="h-4 w-4" />
                                  Chat on WhatsApp
                                </a>
                              </div>
                            )}
                            
                            {msg.suggestions && msg.suggestions.length > 0 && (
                              <div className="mt-2 space-y-1">
                                {msg.suggestions.map((suggestion, i) => (
                                  <Button
                                    key={i}
                                    variant="ghost"
                                    size="sm"
                                    className="text-xs h-6 px-2"
                                    onClick={() => handleQuickQuestion(suggestion)}
                                  >
                                    {suggestion}
                                  </Button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                )}

                {isLoading && mrsLEnabled && (
                  <div className="flex space-x-3">
                    <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center text-white text-xs">
                      <MessageCircle className="h-4 w-4" />
                    </div>
                    <div className="bg-muted rounded-lg p-3">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
                        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Input - Only show if Mrs.L is enabled */}
            {mrsLEnabled && (
              <div className="border-t bg-white p-4 space-y-3">
                <div className="flex gap-2">
                  <Input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder={isAdminPage ? "Ask Mrs.L for business advice..." : "Ask Mrs.L for styling advice..."}
                    className="flex-1 border-secondary/30 focus-visible:ring-secondary"
                    disabled={isLoading}
                  />
                  <Button 
                    onClick={handleSendMessage}
                    disabled={!message.trim() || isLoading}
                    size="icon"
                    className="h-10 w-10 rounded-full transition-all hover:scale-110 active:scale-95 bg-secondary text-secondary-foreground hover:bg-secondary/90"
                  >
                    <Send className="h-5 w-5" />
                  </Button>
                </div>

                {/* Quick Questions */}
                {sessionQuickQuestions.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {sessionQuickQuestions.slice(0, 5).map((question, index) => (
                      <Badge
                        key={index}
                        variant="outline"
                        className="cursor-pointer text-xs transition-all hover:scale-105 active:scale-95 border-secondary/50 bg-secondary/5 text-secondary hover:bg-secondary/20 hover:border-secondary"
                        onClick={() => handleQuickQuestion(question)}
                      >
                        {question}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
