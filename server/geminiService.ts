import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  generateFallbackChatReply,
  generateFallbackMealPlan,
} from '../src/lib/aiFallback';
import type {
  MatchedCartSuggestion,
  MealPlanResult,
  Product,
} from '../src/lib/types';

const GEMINI_TIMEOUT_MS = 4000;

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Gemini request timed out')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function runFreshDashChat(params: {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  products: Product[];
  area: string;
}): Promise<{
  content: string;
  matchedProducts: MatchedCartSuggestion[];
  recipeSteps?: string[];
  source: 'gemini' | 'local-fallback';
}> {
  const ai = getGeminiClient();
  if (!ai) {
    const fallback = generateFallbackChatReply(params.message, params.products, params.area);
    return { ...fallback, source: 'local-fallback' };
  }

  try {
    const catalogSummary = params.products
      .map((p) => `${p.id}|${p.name}|${p.brand}|${p.unit}|₹${p.price}|stock:${p.stock}`)
      .join('\n');

    const recentHistory = params.history
      .slice(-4)
      .map((h) => `${h.role.toUpperCase()}: ${h.content}`)
      .join('\n');

    const response = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Customer area: ${params.area}\nRecent chat:\n${recentHistory}\n\nCustomer request: ${params.message}\n\nAvailable FreshDash Catalog:\n${catalogSummary}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are FreshDash AI, an intelligent grocery assistant. Recommend recipes, grocery lists, and alternatives using ONLY product IDs from the provided FreshDash catalog. Keep responses concise, practical, and friendly.',
          responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            matchedProductIds: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  productId: { type: Type.STRING },
                  quantity: { type: Type.INTEGER },
                  reason: { type: Type.STRING },
                },
              },
            },
            recipeSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
        },
        },
      }),
      GEMINI_TIMEOUT_MS
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      reply?: string;
      matchedProductIds?: { productId: string; quantity?: number; reason?: string }[];
      recipeSteps?: string[];
    };

    const productMap = new Map(params.products.map((p) => [p.id, p]));
    const matchedProducts: MatchedCartSuggestion[] = [];
    for (const item of parsed.matchedProductIds ?? []) {
      const prod = productMap.get(item.productId);
      if (prod) {
        matchedProducts.push({
          productId: prod.id,
          name: prod.name,
          brand: prod.brand,
          unit: prod.unit,
          price: prod.price,
          quantity: Math.max(1, Math.min(prod.stock || 1, item.quantity || 1)),
          stock: prod.stock,
          reason: item.reason,
        });
      }
    }

    if (!parsed.reply) {
      throw new Error('Empty Gemini reply');
    }

    return {
      content: parsed.reply,
      matchedProducts,
      recipeSteps: parsed.recipeSteps,
      source: 'gemini',
    };
  } catch {
    const fallback = generateFallbackChatReply(params.message, params.products, params.area);
    return { ...fallback, source: 'local-fallback' };
  }
}

export async function runFreshDashMealPlan(params: {
  preference: string;
  mode: 'daily' | 'weekly';
  servings: number;
  products: Product[];
}): Promise<MealPlanResult> {
  const ai = getGeminiClient();
  if (!ai) {
    return generateFallbackMealPlan(params);
  }

  try {
    const catalogSummary = params.products
      .filter((p) => p.stock > 0)
      .map((p) => `${p.id}|${p.name}|${p.unit}|₹${p.price}`)
      .join('\n');

    const dayCount = params.mode === 'daily' ? 1 : 3;
    const response = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a ${params.mode} meal plan (${dayCount} days, Breakfast/Lunch/Dinner each) for ${params.servings} servings. Dietary preference: ${params.preference}. Match ingredients strictly to these FreshDash product IDs:\n${catalogSummary}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are FreshDash Meal Planner. Return structured meal plans matching FreshDash product IDs.',
          responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            days: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING },
                  meals: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        slot: { type: Type.STRING },
                        title: { type: Type.STRING },
                        prepMinutes: { type: Type.INTEGER },
                        productIds: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        },
      }),
      GEMINI_TIMEOUT_MS
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      days?: {
        day: string;
        meals: { slot: string; title: string; prepMinutes: number; productIds: string[] }[];
      }[];
    };

    if (!parsed.days || parsed.days.length === 0) {
      throw new Error('Empty Gemini meal plan');
    }

    const productMap = new Map(params.products.map((p) => [p.id, p]));
    const days = parsed.days.map((d) => ({
      day: d.day,
      meals: d.meals.map((m) => {
        const matchedProducts: MatchedCartSuggestion[] = [];
        for (const pid of m.productIds ?? []) {
          const prod = productMap.get(pid);
          if (prod) {
            matchedProducts.push({
              productId: prod.id,
              name: prod.name,
              brand: prod.brand,
              unit: prod.unit,
              price: prod.price,
              quantity: params.servings > 4 ? 2 : 1,
              stock: prod.stock,
            });
          }
        }
        const slotName: 'Breakfast' | 'Lunch' | 'Dinner' =
          m.slot === 'Breakfast' || m.slot === 'Lunch' || m.slot === 'Dinner'
            ? m.slot
            : 'Lunch';
        return {
          slot: slotName,
          title: m.title,
          prepMinutes: m.prepMinutes || 20,
          ingredients: matchedProducts.map((p) => `${p.name} (${p.unit})`),
          matchedProducts,
          estimatedCost: matchedProducts.reduce((s, p) => s + p.price * p.quantity, 0),
        };
      }),
    }));

    const totalEstimatedCost = days.reduce(
      (s, d) => s + d.meals.reduce((ms, m) => ms + m.estimatedCost, 0),
      0
    );

    return {
      preference: params.preference,
      mode: params.mode,
      servings: params.servings,
      totalEstimatedCost,
      days,
      source: 'gemini',
    };
  } catch {
    return generateFallbackMealPlan(params);
  }
}
