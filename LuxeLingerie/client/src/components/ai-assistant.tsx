import { useState } from "react";
import { MessageCircle, X, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useAIAssistant } from "@/hooks/use-ai-assistant";

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");

  const {
    messages,
    isLoading,
    sendMessage,
    quickQuestions
  } = useAIAssistant();

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    await sendMessage(message);
    setMessage("");
  };

  const handleQuickQuestion = (question: string) => {
    sendMessage(question);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Assistant Bubble */}
      <div className="relative">
        <Button
          className="w-16 h-16 rounded-full gradient-secondary luxury-shadow-lg hover:scale-110 transition-all duration-300"
          onClick={() => {
          try {
            console.log('Chat button clicked');
            // Handle chat opening logic here
          } catch (error) {
            console.error('Chat open error:', error);
          }
        }}
        >
          {isOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <MessageCircle className="h-6 w-6" />
          )}
        </Button>

        {/* Online Indicator */}
        <div className="absolute -top-2 -right-2 w-6 h-6 bg-success rounded-full flex items-center justify-center">
          <div className="w-3 h-3 bg-white rounded-full animate-pulse-slow" />
        </div>
      </div>

      {/* Chat Interface */}
      {isOpen && (
        <Card className="absolute bottom-20 right-0 w-80 h-96 luxury-shadow-lg animate-slide-up">
          <CardHeader className="gradient-secondary text-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-lg">Mrs.L</CardTitle>
                  <p className="text-xs opacity-90">Your Personal Stylist</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="text-white hover:bg-white/20"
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
                    <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center text-white text-xs">
                      <MessageCircle className="h-4 w-4" />
                    </div>
                    <div className="bg-muted rounded-lg p-3 max-w-60">
                      <p className="text-sm">
                        Hi! I'm Mrs.L, your personal lingerie stylist. How can I help you find something beautiful today? 💕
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
                  placeholder="Ask Mrs.L for styling advice..."
                  className="flex-1"
                  disabled={isLoading}
                />
                <Button 
                  onClick={handleSendMessage}
                  disabled={!message.trim() || isLoading}
                  className="btn-secondary"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>

              {/* Quick Questions */}
              <div className="flex flex-wrap gap-2">
                {quickQuestions.map((question, index) => (
                  <Badge
                    key={index}
                    variant="outline"
                    className="cursor-pointer hover:bg-primary/20 text-xs"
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