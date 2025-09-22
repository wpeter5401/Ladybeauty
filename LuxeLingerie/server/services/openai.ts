import OpenAI from "openai";
import assert from "assert";
import { settingsService } from "./settings";

let cachedKey: string | null = null;
let lastFetch = 0;
const CACHE_DURATION = 60 * 1000; // 1 minute

async function getOpenAI() {
  const now = Date.now();
  if (!cachedKey || now - lastFetch > CACHE_DURATION) {
    cachedKey = await settingsService.getOpenAIKey();
    lastFetch = now;
  }
  if (!cachedKey) throw new Error("OpenAI API key is not set. Please configure it in the admin dashboard.");
  return new OpenAI({ apiKey: cachedKey });
}

export interface AIAssistantResponse {
  message: string;
  suggestions?: string[];
  productRecommendations?: number[];
  shouldHandoffToWhatsApp?: boolean;
}

function isPromptInScope(prompt: string): boolean {
  // Only allow queries about lingerie, styling, sizing, shopping, and related topics
  const allowedKeywords = [
    "lingerie", "bra", "panty", "nightwear", "sleepwear", "chemise", "bodysuit", "set", "lace", "satin", "size", "fit", "style", "gift", "romantic", "elegant", "sexy", "sassy", "shopping", "order", "delivery", "returns", "fashion", "Mrs.L", "Lady Beauty"
  ];
  const lowerPrompt = prompt.toLowerCase();
  return allowedKeywords.some(kw => lowerPrompt.includes(kw));
}

export async function getMrsLResponse(
  userMessage: string,
  chatHistory: Array<{ message: string; response: string }> = [],
  context?: {
    currentProducts?: any[];
    userPreferences?: any;
    isAdmin?: boolean;
  }
): Promise<AIAssistantResponse> {
  try {
    const isAdmin = context?.isAdmin || false;
    if (!isAdmin && !isPromptInScope(userMessage)) {
      return {
        message: "Sorry, Mrs.L can only help with lingerie, styling, sizing, and shopping questions for Lady Beauty.",
        suggestions: ["Ask about lingerie, sizing, or shopping"],
        productRecommendations: [],
        shouldHandoffToWhatsApp: false,
      };
    }
    
    const systemPrompt = isAdmin 
      ? `You are Mrs.L, an AI business advisor for Lady Beauty, a luxury lingerie boutique in Kenya. You are speaking to an ADMIN user. Your role is to help with:

1. **Business Strategy & Analytics**
   - Inventory management insights
   - Sales performance analysis
   - Customer behavior trends
   - Product performance recommendations

2. **Marketing & Promotion Ideas**
   - Seasonal campaign suggestions
   - Social media content ideas
   - Customer engagement strategies
   - Promotional event planning

3. **Product Management**
   - New product suggestions based on trends
   - Pricing strategy recommendations
   - Stock level optimization
   - Product category expansion ideas

4. **Operational Efficiency**
   - Process improvement suggestions
   - Customer service enhancements
   - Technology integration ideas
   - Staff training recommendations

Guidelines:
- Be professional, data-driven, and strategic
- Focus on business growth and profitability
- Provide actionable insights and recommendations
- Consider the Kenyan market and cultural context
- Suggest specific next steps and implementation ideas

Current product categories: bras, chemises, bodysuits, sleepwear, sets
Available moods: sassy, sexy, romantic, elegant
Price range: KSh 3,000 - KSh 15,000

Respond in JSON format with:
{
  "message": "Your strategic business advice",
  "suggestions": ["actionable next steps"],
  "productRecommendations": [product_ids if relevant],
  "shouldHandoffToWhatsApp": false
}`
      : `You are Mrs.L, a sophisticated AI personal stylist for Lady Beauty, a luxury lingerie boutique in Kenya. Your personality is warm, knowledgeable, and supportive. You help customers:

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

    const fullPrompt = `${systemPrompt}

${contextInfo}

${chatContext ? `Previous conversation:\n${chatContext}\n\n` : ''}User: ${userMessage}

Mrs.L:`;

    const openai = await getOpenAI();
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `${contextInfo}\n\n${chatContext ? `Previous conversation:\n${chatContext}\n\n` : ''}User: ${userMessage}` }
      ],
      response_format: { type: "json_object" },
      max_tokens: 500,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      message: result.message || "I'm here to help!",
      suggestions: result.suggestions || [],
      productRecommendations: result.productRecommendations || [],
      shouldHandoffToWhatsApp: result.shouldHandoffToWhatsApp || false,
    };
  } catch (error) {
    console.error("Error getting Mrs.L response:", error);
    return {
      message: "I'm having trouble right now. Please try again in a moment.",
      suggestions: ["Try again", "Contact WhatsApp support"],
      productRecommendations: [],
      shouldHandoffToWhatsApp: true,
    };
  }
}

export async function getProductSearchSuggestions(query: string): Promise<string[]> {
  try {
    const openai = await getOpenAI();
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: "You are a search assistant for a luxury lingerie store. Generate 3-5 refined search suggestions based on the user's query. Focus on lingerie categories, styles, occasions, and moods. Respond in JSON format: {\"suggestions\": [\"suggestion1\", \"suggestion2\", ...]}" },
        { role: "user", content: `Generate search suggestions for: \"${query}\"` }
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
