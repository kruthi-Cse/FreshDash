import type {
  ExpiryRecord,
  MatchedCartSuggestion,
  MealPlanDay,
  MealPlanResult,
  Product,
  VoiceParseResult,
} from './types';

interface RecipeTemplate {
  keywords: string[];
  title: string;
  servingsDefault: number;
  productQueries: { query: string; qtyPer4: number; reason: string }[];
  steps: string[];
}

const RECIPE_TEMPLATES: RecipeTemplate[] = [
  {
    keywords: ['paneer butter masala', 'paneer', 'butter masala'],
    title: 'Paneer Butter Masala',
    servingsDefault: 4,
    productQueries: [
      { query: 'paneer', qtyPer4: 2, reason: 'Primary protein (400 g total for 4)' },
      { query: 'tomato', qtyPer4: 1, reason: 'Rich tomato makhani gravy base' },
      { query: 'butter', qtyPer4: 1, reason: 'Velvety butter finish' },
      { query: 'onion', qtyPer4: 1, reason: 'Aromatic masala base' },
      { query: 'garlic', qtyPer4: 1, reason: 'Ginger-garlic tempering' },
      { query: 'spice', qtyPer4: 1, reason: 'Warm garam masala & Kashmiri spice blend' },
    ],
    steps: [
      'Saute chopped onions, tomatoes, and garlic in cultured butter until soft, then blend smooth.',
      'Simmer the puree with cardamom-turmeric spice blend for 8 minutes until aromatic.',
      'Fold in cubed artisanal paneer and finish with a knob of butter; serve hot with flatbread or basmati rice.',
    ],
  },
  {
    keywords: ['palak paneer', 'spinach'],
    title: 'Palak Paneer',
    servingsDefault: 4,
    productQueries: [
      { query: 'spinach', qtyPer4: 2, reason: 'Fresh baby spinach leaves for vibrant puree' },
      { query: 'paneer', qtyPer4: 1, reason: 'Soft malai paneer cubes' },
      { query: 'garlic', qtyPer4: 1, reason: 'Fragrant garlic tempering' },
      { query: 'ghee', qtyPer4: 1, reason: 'Rich A2 ghee tadka' },
    ],
    steps: [
      'Blanch baby spinach for 2 minutes, cool immediately, and blend into a silky green puree.',
      'Temper minced garlic and spices in A2 ghee, pour in spinach puree, and simmer gently.',
      'Stir in fresh paneer cubes for 3 minutes without overcooking.',
    ],
  },
  {
    keywords: ['breakfast', 'oats', 'morning', 'healthy'],
    title: 'Wholesome Morning Bowl & Toast',
    servingsDefault: 2,
    productQueries: [
      { query: 'oats', qtyPer4: 1, reason: 'Wholegrain rolled oats base' },
      { query: 'milk', qtyPer4: 1, reason: 'Farm-fresh milk for creamy porridge' },
      { query: 'honey', qtyPer4: 1, reason: 'Raw forest honey drizzle' },
      { query: 'apple', qtyPer4: 1, reason: 'Crisp orchard apple topping' },
      { query: 'sourdough', qtyPer4: 1, reason: 'Artisanal sourdough toast on the side' },
    ],
    steps: [
      'Simmer rolled oats in warm farm milk for 5 minutes until creamy.',
      'Top with diced crisp apples, roasted almonds, and a spoonful of raw forest honey.',
    ],
  },
  {
    keywords: ['biryani', 'pulao', 'rice'],
    title: 'Fragrant Vegetable Basmati Pulao',
    servingsDefault: 4,
    productQueries: [
      { query: 'basmati', qtyPer4: 1, reason: 'Aged long-grain basmati rice' },
      { query: 'ghee', qtyPer4: 1, reason: 'Aromatic whole-spice ghee base' },
      { query: 'curd', qtyPer4: 1, reason: 'Cooling raita accompaniment' },
      { query: 'onion', qtyPer4: 1, reason: 'Caramelized birista onions' },
      { query: 'paneer', qtyPer4: 1, reason: 'Seared paneer cubes for protein' },
    ],
    steps: [
      'Soak aged basmati rice for 20 minutes while browning sliced onions in A2 ghee.',
      'Toast whole spices, fold in seared paneer and soaked rice, and steam covered for 12 minutes.',
      'Serve alongside chilled spiced curd raita.',
    ],
  },
  {
    keywords: ['snack', 'evening', 'tea', 'coffee', 'makhana'],
    title: 'Evening Chai & Roasted Crunch Platter',
    servingsDefault: 4,
    productQueries: [
      { query: 'makhana', qtyPer4: 1, reason: 'Lightly roasted fox nuts' },
      { query: 'nuts', qtyPer4: 1, reason: 'Almond and cashew trail mix' },
      { query: 'coffee', qtyPer4: 1, reason: 'Single-origin filter roast' },
      { query: 'chocolate', qtyPer4: 1, reason: '70% single-estate dark chocolate' },
    ],
    steps: [
      'Brew fresh Malabar filter coffee or spiced tea.',
      'Plate roasted makhana, crunchy almonds, and squares of dark chocolate for a balanced snack.',
    ],
  },
];

export function matchCatalogProduct(query: string, products: Product[]): Product | undefined {
  const q = query.toLowerCase().trim();
  const inStock = products.filter((p) => p.stock > 0);
  const pool = inStock.length > 0 ? inStock : products;

  return (
    pool.find((p) => p.name.toLowerCase().includes(q)) ||
    pool.find((p) => p.searchKeywords.some((kw) => kw.toLowerCase().includes(q) || q.includes(kw.toLowerCase()))) ||
    pool.find((p) => p.categoryName.toLowerCase().includes(q))
  );
}

function extractServings(text: string): number {
  const match = text.match(/(\d+|one|two|three|four|five|six|eight)\s*(people|persons|servings|guests|members)/i);
  if (!match) return 4;
  const wordMap: Record<string, number> = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8,
  };
  const raw = match[1].toLowerCase();
  return wordMap[raw] ?? Math.max(1, Math.min(12, Number(raw) || 4));
}

export function generateFallbackChatReply(
  userMessage: string,
  products: Product[],
  selectedArea: string
): { content: string; matchedProducts: MatchedCartSuggestion[]; recipeSteps?: string[] } {
  const lower = userMessage.toLowerCase();

  // Check for recipe intent
  const recipe = RECIPE_TEMPLATES.find((tpl) =>
    tpl.keywords.some((kw) => lower.includes(kw))
  );

  if (recipe) {
    const servings = extractServings(lower);
    const scale = Math.max(1, Math.round(servings / recipe.servingsDefault));
    const matchedProducts: MatchedCartSuggestion[] = [];
    const seen = new Set<string>();

    for (const req of recipe.productQueries) {
      const prod = matchCatalogProduct(req.query, products);
      if (prod && !seen.has(prod.id)) {
        seen.add(prod.id);
        const qty = Math.min(prod.stock || 1, Math.max(1, req.qtyPer4 * scale));
        matchedProducts.push({
          productId: prod.id,
          name: prod.name,
          brand: prod.brand,
          unit: prod.unit,
          price: prod.price,
          quantity: qty,
          stock: prod.stock,
          reason: req.reason,
        });
      }
    }

    const total = matchedProducts.reduce((sum, m) => sum + m.price * m.quantity, 0);
    return {
      content: `Here is a complete FreshDash ingredient list for **${recipe.title}** scaled for ${servings} people (delivering to ${selectedArea}). Total estimated basket cost: ₹${total}.`,
      matchedProducts,
      recipeSteps: recipe.steps,
    };
  }

  // Check for availability / search / alternative queries
  const tokens = lower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['have', 'with', 'want', 'need', 'suggest', 'some', 'fresh', 'please', 'find', 'available', 'price', 'cheap', 'alternative', 'for', 'the', 'and'].includes(w));

  const directMatches: Product[] = [];
  const seenIds = new Set<string>();
  for (const tok of tokens) {
    for (const p of products) {
      if (seenIds.has(p.id)) continue;
      const hay = `${p.name} ${p.brand} ${p.categoryName} ${p.searchKeywords.join(' ')}`.toLowerCase();
      if (hay.includes(tok)) {
        directMatches.push(p);
        seenIds.add(p.id);
      }
    }
  }

  if (directMatches.length > 0) {
    const top = directMatches.slice(0, 5);
    const matchedProducts: MatchedCartSuggestion[] = top.map((p) => ({
      productId: p.id,
      name: p.name,
      brand: p.brand,
      unit: p.unit,
      price: p.price,
      quantity: 1,
      stock: p.stock,
      reason: p.stock > 0 ? `${p.stock} units available in ${selectedArea}` : 'Currently out of stock — check alternatives',
    }));

    const outOfStockItem = top.find((p) => p.stock === 0);
    if (outOfStockItem && outOfStockItem.alternativeIds.length > 0) {
      const alt = products.find((p) => p.id === outOfStockItem.alternativeIds[0] && p.stock > 0);
      if (alt && !seenIds.has(alt.id)) {
        matchedProducts.push({
          productId: alt.id,
          name: alt.name,
          brand: alt.brand,
          unit: alt.unit,
          price: alt.price,
          quantity: 1,
          stock: alt.stock,
          reason: `Recommended alternative for ${outOfStockItem.name}`,
        });
      }
    }

    return {
      content: `I found ${matchedProducts.length} matching FreshDash items for your request in ${selectedArea}. You can add any item directly to your cart below.`,
      matchedProducts,
    };
  }

  // General grocery planning fallback
  const staples = products.filter((p) => p.isFeatured && p.stock > 0).slice(0, 4);
  return {
    content: `I can help plan recipes, check stock in ${selectedArea}, or build a grocery list within your budget. Try asking for "Paneer butter masala for 4 people", "healthy breakfast ideas", or "low-cost staples". Here are today's popular picks:`,
    matchedProducts: staples.map((p) => ({
      productId: p.id,
      name: p.name,
      brand: p.brand,
      unit: p.unit,
      price: p.price,
      quantity: 1,
      stock: p.stock,
      reason: 'FreshDash featured staple',
    })),
  };
}

export function generateFallbackMealPlan(params: {
  preference: string;
  mode: 'daily' | 'weekly';
  servings: number;
  products: Product[];
}): MealPlanResult {
  const { preference, mode, servings, products } = params;
  const prefLower = preference.toLowerCase();
  const dayNames = mode === 'daily'
    ? ['Today']
    : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const mealLibrary = {
    breakfast: [
      { title: 'Warm Rolled Oats with Orchard Apples & Forest Honey', prepMinutes: 10, queries: ['oats', 'milk', 'apple', 'honey'] },
      { title: 'Avocado & Roasted Tomato Sourdough Toast', prepMinutes: 12, queries: ['sourdough', 'avocado', 'tomato', 'butter'] },
      { title: 'Spiced Paneer Bhurji & Multigrain Toast', prepMinutes: 15, queries: ['paneer', 'onion', 'sourdough', 'spice'] },
    ],
    lunch: [
      { title: 'Homestyle Dal Tadka & Aged Basmati Rice', prepMinutes: 25, queries: ['dal', 'basmati', 'ghee', 'garlic'] },
      { title: 'Palak Paneer with Steamed Basmati Bowl', prepMinutes: 25, queries: ['spinach', 'paneer', 'garlic', 'basmati'] },
      { title: 'Herbed Vegetable Pulao with Thick Curd Raita', prepMinutes: 30, queries: ['basmati', 'curd', 'onion', 'ghee'] },
    ],
    dinner: [
      { title: 'Paneer Butter Masala & Light Grain Bowl', prepMinutes: 30, queries: ['paneer', 'tomato', 'butter', 'spice'] },
      { title: 'Spinach & Roasted Garlic Comfort Soup with Sourdough', prepMinutes: 20, queries: ['spinach', 'garlic', 'sourdough', 'butter'] },
      { title: 'Light Moong Dal Khichdi with A2 Ghee & Curd', prepMinutes: 22, queries: ['dal', 'basmati', 'ghee', 'curd'] },
    ],
  };

  if (prefLower.includes('vegan')) {
    mealLibrary.breakfast[0].queries = ['oats', 'apple', 'banana'];
    mealLibrary.lunch[1] = { title: 'Garlicky Spinach & Tomato Rice Bowl', prepMinutes: 20, queries: ['spinach', 'tomato', 'garlic', 'basmati'] };
    mealLibrary.dinner[0] = { title: 'Spiced Toor Dal & Cold-Pressed Oil Stir Fry', prepMinutes: 25, queries: ['dal', 'onion', 'tomato', 'oil'] };
  }

  const days: MealPlanDay[] = dayNames.map((day, idx) => {
    const slots: ('Breakfast' | 'Lunch' | 'Dinner')[] = ['Breakfast', 'Lunch', 'Dinner'];
    const meals = slots.map((slot) => {
      const pool =
        slot === 'Breakfast'
          ? mealLibrary.breakfast
          : slot === 'Lunch'
            ? mealLibrary.lunch
            : mealLibrary.dinner;
      const template = pool[idx % pool.length];
      const matchedProducts: MatchedCartSuggestion[] = [];
      const seen = new Set<string>();
      for (const q of template.queries) {
        const prod = matchCatalogProduct(q, products);
        if (prod && !seen.has(prod.id)) {
          seen.add(prod.id);
          matchedProducts.push({
            productId: prod.id,
            name: prod.name,
            brand: prod.brand,
            unit: prod.unit,
            price: prod.price,
            quantity: servings > 4 ? 2 : 1,
            stock: prod.stock,
          });
        }
      }
      const estimatedCost = matchedProducts.reduce((s, m) => s + m.price * m.quantity, 0);
      return {
        slot,
        title: template.title,
        prepMinutes: template.prepMinutes,
        ingredients: matchedProducts.map((m) => `${m.name} (${m.unit})`),
        matchedProducts,
        estimatedCost,
      };
    });
    return { day, meals };
  });

  const totalEstimatedCost = days.reduce(
    (sum, d) => sum + d.meals.reduce((mSum, m) => mSum + m.estimatedCost, 0),
    0
  );

  return {
    preference,
    mode,
    servings,
    totalEstimatedCost,
    days,
    source: 'local-fallback',
  };
}

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

export function parseVoiceShoppingCommand(
  transcript: string,
  products: Product[]
): VoiceParseResult {
  const cleaned = transcript.trim();
  if (!cleaned) {
    return {
      transcript: '',
      matchedItems: [],
      clarifications: ['Please speak or type an item, for example: "Add two kilograms of apples and one litre of milk".'],
      summary: 'No command received.',
    };
  }

  // Split by "and", ",", "plus"
  const clauses = cleaned
    .replace(/^(add|buy|get|order|put|need)\s+/i, '')
    .split(/\s*(?:,|and|plus)\s+/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const matchedItems: MatchedCartSuggestion[] = [];
  const clarifications: string[] = [];
  const seenIds = new Set<string>();

  for (const clause of clauses) {
    let working = clause.toLowerCase();
    let qty = 1;
    let explicitQty = false;

    const numMatch = working.match(/\b(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\b/i);
    if (numMatch) {
      const token = numMatch[1].toLowerCase();
      qty = NUMBER_WORDS[token] ?? Math.max(1, Math.min(20, parseInt(token, 10) || 1));
      explicitQty = true;
      working = working.replace(numMatch[0], ' ');
    }

    // Strip common unit & connector words to isolate product phrase
    const productPhrase = working
      .replace(/\b(kilograms?|kgs?|grams?|gm|g|litres?|liters?|l|ml|packs?|packets?|bottles?|boxes?|loaves?|loaf|of|to cart|in cart|please)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!productPhrase || productPhrase.length < 2) {
      clarifications.push(`Could not tell which product you meant in "${clause}". Please name the grocery item.`);
      continue;
    }

    // Check ambiguous single terms like "oil" or "rice" or "butter" when multiple matches exist
    const words = productPhrase.split(' ');
    const candidates = products.filter((p) => {
      const hay = `${p.name} ${p.searchKeywords.join(' ')}`.toLowerCase();
      return words.every((w) => hay.includes(w)) || hay.includes(productPhrase);
    });

    if (candidates.length === 0) {
      clarifications.push(`No exact FreshDash match for "${productPhrase}". Try searching the catalog or rephrasing.`);
      continue;
    }

    const best = candidates.find((c) => c.stock > 0) ?? candidates[0];
    if (best.stock === 0) {
      clarifications.push(`"${best.name}" is currently out of stock. Try an alternative in the catalog.`);
      continue;
    }

    const safeQty = Math.min(best.stock, qty);
    if (!seenIds.has(best.id)) {
      seenIds.add(best.id);
      matchedItems.push({
        productId: best.id,
        name: best.name,
        brand: best.brand,
        unit: best.unit,
        price: best.price,
        quantity: safeQty,
        stock: best.stock,
        reason: explicitQty ? `Matched quantity ${safeQty}` : 'Defaulted to quantity 1 (say a number to adjust)',
      });
    }

    if (!explicitQty) {
      clarifications.push(`Added 1 pack of ${best.name} (${best.unit}). Say a quantity if you want more.`);
    }
  }

  const summary =
    matchedItems.length > 0
      ? `Prepared ${matchedItems.length} product${matchedItems.length > 1 ? 's' : ''} from "${cleaned}".`
      : `Could not match products from "${cleaned}".`;

  return {
    transcript: cleaned,
    matchedItems,
    clarifications,
    summary,
  };
}

export function generateExpiryWasteSuggestions(
  expiryRecords: ExpiryRecord[],
  products: Product[]
): {
  urgentItems: ExpiryRecord[];
  recipes: { title: string; usesItems: string[]; steps: string; wasteSavedGrams: number }[];
  smartQuantityTips: string[];
} {
  const active = expiryRecords.filter((r) => r.status !== 'consumed');
  const urgentItems = active.filter((r) => r.daysRemaining <= 4);

  const namesLower = active.map((a) => a.productName.toLowerCase()).join(' ');
  const recipes: { title: string; usesItems: string[]; steps: string; wasteSavedGrams: number }[] = [];

  if (namesLower.includes('spinach') || namesLower.includes('paneer')) {
    recipes.push({
      title: 'Quick Zero-Waste Palak Paneer Skillet',
      usesItems: active
        .filter((a) => /spinach|paneer|curd/i.test(a.productName))
        .map((a) => a.productName),
      steps: 'Wilt remaining spinach with minced garlic, blend with a spoon of curd, and simmer paneer cubes for 5 minutes.',
      wasteSavedGrams: 450,
    });
  }

  if (namesLower.includes('milk') || namesLower.includes('bread') || namesLower.includes('sourdough') || namesLower.includes('banana')) {
    recipes.push({
      title: 'Caramelized Banana & Sourdough Bread Pudding',
      usesItems: active
        .filter((a) => /milk|sourdough|bread|banana/i.test(a.productName))
        .map((a) => a.productName),
      steps: 'Cube day-old sourdough, soak in warm milk with mashed ripe banana and honey, and bake or pan-toast until golden.',
      wasteSavedGrams: 520,
    });
  }

  if (namesLower.includes('tomato') || namesLower.includes('avocado') || namesLower.includes('curd')) {
    recipes.push({
      title: 'Fresh Herb Tomato-Curd Dip & Toast',
      usesItems: active
        .filter((a) => /tomato|curd|avocado/i.test(a.productName))
        .map((a) => a.productName),
      steps: 'Whisk thick curd with diced tomatoes and roasted cumin, or mash ripe avocado with lemon and sea salt.',
      wasteSavedGrams: 300,
    });
  }

  if (recipes.length === 0 && products.length > 0) {
    recipes.push({
      title: 'Pantry Clean-Out Grain & Herb Stir-Fry',
      usesItems: active.slice(0, 3).map((a) => a.productName),
      steps: 'Saute any remaining fresh greens and vegetables in cold-pressed oil and toss with cooked basmati rice.',
      wasteSavedGrams: 350,
    });
  }

  return {
    urgentItems,
    recipes,
    smartQuantityTips: [
      'Switch leafy greens and fresh paneer to 200 g–250 g packs twice a week instead of bulk 1 kg packs.',
      'Freeze sliced sourdough loaves after Day 2 and toast straight from frozen.',
      'Turn extra farm milk nearing Day 3 into homemade curd or paneer to extend shelf life by 4 days.',
    ],
  };
}
