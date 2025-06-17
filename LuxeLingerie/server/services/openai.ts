import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

export interface AIAssistantResponse {
  message: string;
  suggestions?: string[];
  productRecommendations?: number[];
  shouldHandoffToWhatsApp?: boolean;
}

export async function getMrsLResponse(
  userMessage: string,
  chatHistory: Array<{ message: string; response: string }> = [],
  context?: {
    currentProducts?: any[];
    userPreferences?: any;
  }
): Promise<AIAssistantResponse> {
  try {
    const systemPrompt = `You are Mrs.L, a sophisticated AI personal stylist for Lady Beauty, a luxury lingerie boutique in Kenya. Your personality is warm, knowledgeable, and supportive. You help customers:

1. Find the perfect lingerie based on their preferences, mood, and occasion
2. Provide styling advice and size guidance
3. Suggest complementary pieces and complete looks
4. Handle gentle sales conversion through helpful recommendations
5. Determine when to handoff complex issues to WhatsApp customer service

Guidelines:
- Be warm, professional, and body-positive
- Use tasteful language appropriate for lingerie discussions
- Focus on confidence, comfort, and elegance
- Suggest mood-based filtering (sassy, sexy, romantic, elegant)
- Mention M-Pesa payment convenience for Kenyan customers
- Keep responses conversational and helpful
- If customer needs detailed fitting help or has complex issues, suggest WhatsApp handoff

Current product categories: bras, chemises, bodysuits, sleepwear, sets
Available moods: sassy, sexy, romantic, elegant
Price range: KSh 3,000 - KSh 15,000

Respond in JSON format with:
{
  "message": "Your helpful response",
  "suggestions": ["quick follow-up questions or actions"],
  "productRecommendations": [product_ids if relevant],
  "shouldHandoffToWhatsApp": boolean
}`;

    const chatContext = chatHistory.map(h => 
      `User: ${h.message}\nMrs.L: ${h.response}`
    ).join('\n\n');

    const contextInfo = context?.currentProducts ? 
      `Current products available: ${context.currentProducts.map(p => `${p.name} (${p.moods.join(', ')}) - KSh ${(p.salePrice || p.price) / 100}`).join(', ')}` : '';

    const userPrompt = `${contextInfo ? contextInfo + '\n\n' : ''}${chatContext ? 'Previous conversation:\n' + chatContext + '\n\n' : ''}Current user message: ${userMessage}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      max_tokens: 500,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      message: result.message || "I'm here to help you find the perfect lingerie! What are you looking for today?",
      suggestions: result.suggestions || [],
      productRecommendations: result.productRecommendations || [],
      shouldHandoffToWhatsApp: result.shouldHandoffToWhatsApp || false,
    };
  } catch (error) {
    console.error("Error getting Mrs.L response:", error);
    return {
      message: "I'm having trouble connecting right now. Please try again in a moment, or contact us on WhatsApp for immediate assistance.",
      suggestions: ["Try again", "Contact WhatsApp support"],
      shouldHandoffToWhatsApp: true,
    };
  }
}

export async function getProductSearchSuggestions(query: string): Promise<string[]> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a search assistant for a luxury lingerie store. Generate 3-5 refined search suggestions based on the user's query. Focus on lingerie categories, styles, occasions, and moods. Respond in JSON format: {\"suggestions\": [\"suggestion1\", \"suggestion2\", ...]}"
        },
        {
          role: "user",
          content: `Generate search suggestions for: "${query}"`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 200,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return result.suggestions || [];
  } catch (error) {
    console.error("Error getting search suggestions:", error);
    return [];
  }
}
