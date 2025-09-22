import { useState, useEffect } from "react";
import { MessageCircle, X, Send } from "lucide-react";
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
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [isAdminPage, setIsAdminPage] = useState(false);
  const [adminLabel, setAdminLabel] = useState("");
  const [adminColor, setAdminColor] = useState("");
  const [adminTitle, setAdminTitle] = useState("");
  const [location] = useLocation();

  const {
    messages,
    isLoading,
    sendMessage,
    quickQuestions
  } = useAIAssistant();

  // Quick questions state (session-based)
  const adminQuickQuestions = [
    "Show sales analytics",
    "Suggest a promotion",
    "Inventory insights",
    "Customer trends",
    "Marketing ideas"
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
      setAdminLabel("Mrs.L (Admin Advisor)");
      setAdminColor("bg-[#800020] text-[#FFD700]"); // Burgundy bg, gold text
      setAdminTitle("Business & Analytics");
      setSessionQuickQuestions(adminQuickQuestions);
    } else {
      setIsAdminPage(false);
      setAdminLabel("Mrs.L");
      setAdminColor("bg-white");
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
    setSessionQuickQuestions([]); // Hide quick action bar after selection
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

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!dragging || !dragStart) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setDragging(false);
    setDragStart(null);
  };

  useEffect(() => {
    if (dragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    } else {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragging]);

  // Drag handlers for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    setDragging(true);
    setDragStart({
      x: e.touches[0].clientX - position.x,
      y: e.touches[0].clientY - position.y,
    });
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!dragging || !dragStart) return;
    setPosition({
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y,
    });
  };
  const handleTouchEnd = () => {
    setDragging(false);
    setDragStart(null);
  };

  return (
    <div
      className={`fixed z-50 flex flex-col items-center ${isAdminPage ? 'admin-mrs-l' : ''}`}
      style={{
        left: position.x || 'auto',
        right: position.x ? 'auto' : 24,
        top: position.y || 'auto',
        bottom: position.y ? 'auto' : 24,
        touchAction: 'none',
        cursor: dragging ? 'grabbing' : 'grab',
      }}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Mrs.L label above the bubble with crown */}
      <div className={`mb-1 flex items-center rounded-full px-2 py-0.5 shadow text-xs font-semibold ${adminColor}`}>
        <Crown className={`h-3 w-3 ${isAdminPage ? 'text-[#FFD700]' : 'text-yellow-500'} mr-1`} /> {adminLabel}
      </div>
      {/* Assistant Bubble as a chat message bubble (rounded rectangle with tail) */}
      <div className="relative">
        <Button
          className={`ai-chat-bubble ${isAdminPage ? 'bg-[#800020] text-[#FFD700]' : 'gradient-secondary'} luxury-shadow-lg hover:scale-110 transition-all duration-300 flex items-center justify-center p-0`}
          style={{ minWidth: 48, minHeight: 40, borderRadius: 20, padding: 0, position: 'relative' }}
          onClick={() => {
            try {
              setIsOpen(!isOpen);
            } catch (error) {
              console.error('Chat open error:', error);
            }
          }}
        >
          {isOpen ? (
            <X className="h-5 w-5 text-[#FFD700]" />
          ) : null}
          {/* Bubble tail */}
          <span
            style={{
              position: 'absolute',
              bottom: -8,
              left: 16,
              width: 0,
              height: 0,
              borderLeft: '8px solid transparent',
              borderRight: '8px solid transparent',
              borderTop: isAdminPage ? '8px solid #800020' : '8px solid var(--secondary)',
            }}
          />
        </Button>
        {/* Online Indicator */}
        <div className="absolute -top-2 -right-2 w-5 h-5 bg-success rounded-full flex items-center justify-center">
          <div className="w-2.5 h-2.5 bg-white rounded-full animate-pulse-slow" />
        </div>
      </div>
      {/* Chat Interface */}
      {isOpen && (
        <Card className={`absolute bottom-20 right-0 w-80 h-96 luxury-shadow-lg animate-slide-up ${isAdminPage ? 'border-[#800020]' : ''}`}>
          <CardHeader className={`${isAdminPage ? 'bg-[#800020] text-[#FFD700]' : 'gradient-secondary text-white'} p-4`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 ${isAdminPage ? 'bg-[#800020]/20' : 'bg-white/20'} rounded-full flex items-center justify-center relative`}>
                  <Crown className={`absolute -top-2 left-1/2 -translate-x-1/2 ${isAdminPage ? 'text-[#FFD700]' : 'text-yellow-500'} w-6 h-6 drop-shadow`} />
                </div>
                <div>
                  <CardTitle className="text-lg">{adminLabel}</CardTitle>
                  <p className="text-xs opacity-90">{adminTitle}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className={isAdminPage ? "text-[#FFD700] hover:bg-[#FFD700]/10" : "text-white hover:bg-white/20"}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0 flex flex-col h-80">
            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.length === 0 && (
                  <div className="flex space-x-3">
                    <div className={`w-8 h-8 ${isAdminPage ? 'bg-[#800020]' : 'bg-secondary'} rounded-full flex items-center justify-center text-white text-xs`}>
                      <MessageCircle className="h-4 w-4" />
                    </div>
                    <div className="bg-muted rounded-lg p-3 max-w-60">
                      <p className="text-sm">
                        {isAdminPage
                          ? "Hi! I'm Mrs.L, your business advisor. Ask me about analytics, inventory, marketing, or operations."
                          : "Hi! I'm Mrs.L, your personal lingerie stylist. How can I help you find something beautiful today? 💕"}
                      </p>
                    </div>
                  </div>
                )}

                {messages.map((msg, index) => (
                  <div key={index} className="space-y-2">
                    {/* User Message */}
                    <div className="flex justify-end">
                      <div className="bg-primary text-primary-foreground rounded-lg p-3 max-w-60">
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

                {isLoading && (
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

            {/* Input */}
            <div className="border-t p-4 space-y-3">
              <div className="flex space-x-2">
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={isAdminPage ? "Ask Mrs.L for business advice..." : "Ask Mrs.L for styling advice..."}
                  className="flex-1"
                  disabled={isLoading}
                />
                <Button 
                  onClick={handleSendMessage}
                  disabled={!message.trim() || isLoading}
                  className={isAdminPage ? "btn-secondary bg-[#FFD700] text-[#800020]" : "btn-secondary"}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>

              {/* Quick Questions */}
              <div className="flex flex-wrap gap-2">
                {sessionQuickQuestions.map((question, index) => (
                  <Badge
                    key={index}
                    variant="outline"
                    className={`cursor-pointer text-xs ${isAdminPage ? 'border-[#FFD700] text-[#FFD700] hover:bg-[#FFD700]/10' : 'hover:bg-primary/20'}`}
                    onClick={() => handleQuickQuestion(question)}
                  >
                    {question}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}