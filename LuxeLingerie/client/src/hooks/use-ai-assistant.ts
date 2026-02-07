import { useState, useCallback, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ChatMessage {
  message: string;
  response: string;
  suggestions?: string[];
  productRecommendations?: number[];
  shouldHandoffToWhatsApp?: boolean;
  whatsappNumber?: string;
}

export function useAIAssistant(
  quickQuestionsProp?: string[],
  chatOpen?: boolean,
  isAdmin?: boolean,
) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);

  // Session-based quick questions
  const [sessionQuickQuestions, setSessionQuickQuestions] = useState<string[]>(quickQuestionsProp || []);

  useEffect(() => {
    setSessionQuickQuestions(quickQuestionsProp || []);
  }, [quickQuestionsProp]);

  useEffect(() => {
    if (chatOpen === false) {
      setSessionQuickQuestions(quickQuestionsProp || []);
    }
  }, [chatOpen, quickQuestionsProp]);

  const removeQuickQuestion = (question: string) => {
    setSessionQuickQuestions(prev => prev.filter(q => q !== question));
  };

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest(
        "POST",
        "/api/chat",
        {
          message,
          sessionId,
        },
        Boolean(isAdmin), // send auth only for admin to allow backend to detect admin scope
      );
      return response.json();
    },
    onSuccess: (data, message) => {
      const newMessage: ChatMessage = {
        message,
        response: data.message,
        suggestions: data.suggestions,
        productRecommendations: data.productRecommendations,
        shouldHandoffToWhatsApp: data.shouldHandoffToWhatsApp,
        whatsappNumber: data.whatsappNumber,
      };

      setMessages(prev => [...prev, newMessage]);

      // Handle WhatsApp handoff if suggested
      if (data.shouldHandoffToWhatsApp) {
        toast({
          title: "Mrs.L recommends",
          description: "For detailed assistance, our WhatsApp support team is ready to help!",
        });
      }

      // Handle product recommendations
      if (data.productRecommendations?.length > 0) {
        toast({
          title: "Mrs.L found perfect matches!",
          description: `Check out ${data.productRecommendations.length} recommended products`,
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Mrs.L is temporarily unavailable",
        description: "Please try again in a moment, or contact us directly on WhatsApp",
        variant: "destructive",
      });
      console.error("AI Assistant error:", error);
    },
  });

  const sendMessage = useCallback(async (message: string) => {
    if (!message.trim()) return;
    
    await chatMutation.mutateAsync(message);
  }, [chatMutation]);

  const clearChat = useCallback(() => {
    setMessages([]);
  }, []);

  const getRecommendedProducts = useCallback(() => {
    const allRecommendations = messages
      .flatMap(msg => msg.productRecommendations || [])
      .filter((id, index, arr) => arr.indexOf(id) === index); // Remove duplicates
    
    return allRecommendations;
  }, [messages]);

  return {
    messages,
    isLoading: chatMutation.isPending,
    sendMessage,
    clearChat,
    quickQuestions: sessionQuickQuestions,
    sessionId,
    getRecommendedProducts,
    removeQuickQuestion,
    setSessionQuickQuestions,
  };
}

export function useAISearchSuggestions() {
  const suggestionsMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest("POST", "/api/search/suggestions", { query });
      return response.json();
    },
  });

  const getSuggestions = useCallback(async (query: string) => {
    if (!query.trim() || query.length < 2) return [];
    
    try {
      const result = await suggestionsMutation.mutateAsync(query);
      return result.suggestions || [];
    } catch (error) {
      console.error("Failed to get AI search suggestions:", error);
      return [];
    }
  }, [suggestionsMutation]);

  return {
    getSuggestions,
    isLoading: suggestionsMutation.isPending,
  };
}
