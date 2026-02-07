import OpenAI from 'openai';
import { settingsService } from './settings';

export interface AIAssistantResponse {
  message: string;
  suggestions?: string[];
  productRecommendations?: number[];
  shouldHandoffToWhatsApp?: boolean;
  whatsappNumber?: string;
}

type AIProvider = 'huggingface' | 'openai';

type AIConfig = {
  apiKey: string;
  provider: AIProvider;
  model: string;
};

const DEFAULT_HF_MODEL = 'mistralai/Mistral-7B-Instruct-v0.2';
const DEFAULT_OPENAI_MODEL = 'gpt-4o';
const CACHE_DURATION = 60 * 1000; // 1 minute

let cachedConfig: AIConfig | null = null;
let lastFetch = 0;

async function getAIConfig(): Promise<AIConfig> {
  const now = Date.now();
  if (!cachedConfig || now - lastFetch > CACHE_DURATION) {
    const settings = await settingsService.getAISettings();
    const providerRaw = (settings.provider || process.env.AI_PROVIDER || 'huggingface').toLowerCase();
    const provider: AIProvider = providerRaw === 'openai' ? 'openai' : 'huggingface';
    const model = settings.model || process.env.AI_MODEL || (provider === 'openai' ? DEFAULT_OPENAI_MODEL : DEFAULT_HF_MODEL);
    const envOpenAIKey = process.env.OPENAI_API_KEY || process.env.AI_API_KEY || '';
    const envHfKey = process.env.HUGGINGFACE_API_KEY || process.env.AI_API_KEY || '';

    cachedConfig = {
      apiKey: settings.apiKey || (provider === 'openai' ? envOpenAIKey : envHfKey),
      provider,
      model,
    };
    lastFetch = now;
  }

  if (!cachedConfig.apiKey) {
    throw new Error(`AI API key is not configured for provider ${cachedConfig.provider}`);
  }

  return cachedConfig;
}

async function callOpenAI(systemPrompt: string, userContent: string, maxTokens: number): Promise<string> {
  const config = await getAIConfig();
  const openai = new OpenAI({ apiKey: config.apiKey });
  const response = await openai.chat.completions.create({
    model: config.model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent }
    ],
    response_format: { type: 'json_object' },
    max_tokens: maxTokens,
  });
  return response.choices[0]?.message?.content || '';
}

async function callHuggingFace(systemPrompt: string, userContent: string, maxTokens: number): Promise<string> {
  const config = await getAIConfig();
  const model = config.model;
  const prompt = `${systemPrompt}\n\nUser: ${userContent}\n\nAssistant:`;

  const apiKey = config.apiKey;

  const hfUrl = `https://router.huggingface.co/models/${encodeURIComponent(model)}`;
  const response = await fetch(hfUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs: prompt,
      parameters: {
        max_new_tokens: maxTokens,
        temperature: 0.7,
        return_full_text: false,
      },
    }),
  });

  // Hugging Face sometimes returns plain-text errors (e.g., "Not Found"), so guard JSON parsing
  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const rawBody = await response.text();

  let data: any = null;
  if (isJson) {
    try {
      data = JSON.parse(rawBody);
    } catch (error) {
      throw new Error(`Hugging Face response was not valid JSON (status ${response.status}): ${rawBody}`);
    }
  }

  if (!response.ok) {
    const message = (data && (data.error || data.message)) || rawBody || `Hugging Face request failed (status ${response.status})`;
    throw new Error(message);
  }

  if (Array.isArray(data)) {
    return data[0]?.generated_text || '';
  }

  if (!isJson) {
    return rawBody;
  }

  return data?.generated_text || '';
}

function extractJson(text: string): any {
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (first === -1 || last === -1 || last <= first) {
    throw new Error('AI response did not contain JSON');
  }
  return JSON.parse(text.slice(first, last + 1));
}

function isPromptInScope(prompt: string): boolean {
  const allowedKeywords = [
    'lingerie', 'bra', 'panty', 'nightwear', 'sleepwear', 'chemise', 
    'bodysuit', 'set', 'lace', 'satin', 'size', 'fit', 'style', 
    'gift', 'romantic', 'elegant', 'sexy', 'sassy', 'shopping', 
    'order', 'delivery', 'returns', 'fashion', 'Mrs.L', 'Lady Beauty'
  ];
  
  const lowerPrompt = prompt.toLowerCase();
  return allowedKeywords.some(kw => lowerPrompt.includes(kw));
}

export async function getMrsLResponse(
  userMessage: string,
  chatHistory: Array<{ message: string; response: string }> = [],
  context?: {
    currentProducts?: any[];
    isAdmin?: boolean;
    whatsappNumber?: string;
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

    const chatContext = chatHistory
      .map(h => `User: ${h.message}\nMrs.L: ${h.response}`)
      .join('\n\n');

    const contextInfo = context?.currentProducts
      ? `Current products available: ${context.currentProducts
          .map(p => `${p.name} (${p.moods.join(', ')}) - KSh ${(p.salePrice || p.price) / 100}`)
          .join(', ')}`
      : '';

    const userContent = `${contextInfo}\n\n${chatContext ? `Previous conversation:\n${chatContext}\n\n` : ''}User: ${userMessage}`.trim();

    const { provider } = await getAIConfig();
    const rawResponse = provider === 'openai'
      ? await callOpenAI(systemPrompt, userContent, 500)
      : await callHuggingFace(systemPrompt, userContent, 500);

    try {
      const parsed = extractJson(rawResponse || '{}');
      return {
        message: parsed.message,
        suggestions: parsed.suggestions || [],
        productRecommendations: parsed.productRecommendations || [],
        shouldHandoffToWhatsApp: parsed.shouldHandoffToWhatsApp || false,
        whatsappNumber: context?.whatsappNumber || "",
      };
    } catch {
      return {
        message: rawResponse || "",
        suggestions: [],
        productRecommendations: [],
        shouldHandoffToWhatsApp: false,
        whatsappNumber: context?.whatsappNumber || "",
      };
    }
  } catch (error) {
    console.error('AI error:', error);
    throw error;
  }
}

export async function getProductSearchSuggestions(query: string): Promise<string[]> {
  try {
    const systemPrompt = 'You are a helpful assistant that provides lingerie search suggestions. Return 3-5 relevant search terms as a JSON object: {"suggestions": ["term1", "term2", ...]}.';
    const userContent = `User is searching for: "${query}". Provide relevant lingerie-related search suggestions.`;

    const { provider } = await getAIConfig();
    const rawResponse = provider === 'openai'
      ? await callOpenAI(systemPrompt, userContent, 100)
      : await callHuggingFace(systemPrompt, userContent, 100);

    const parsed = extractJson(rawResponse || '{}');
    return parsed.suggestions || [];
  } catch (error) {
    console.error('Search suggestions error:', error);
    return [];
  }
}
