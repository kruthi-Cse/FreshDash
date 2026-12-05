export type UserRole = 'customer' | 'admin';

export interface Address {
  id: string;
  label: string;
  line1: string;
  area: DeliveryArea;
  pincode: string;
  isDefault: boolean;
}

export type DeliveryArea =
  | 'Indiranagar'
  | 'Koramangala'
  | 'Whitefield'
  | 'Jayanagar'
  | 'HSR Layout'
  | 'Malleshwaram';

export const DELIVERY_AREAS: DeliveryArea[] = [
  'Indiranagar',
  'Koramangala',
  'Whitefield',
  'Jayanagar',
  'HSR Layout',
  'Malleshwaram',
];

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  loyaltyPoints: number;
  addresses: Address[];
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
}

export type IllustrationKey =
  | 'apple'
  | 'avocado'
  | 'spinach'
  | 'tomato'
  | 'banana'
  | 'paneer'
  | 'milk'
  | 'curd'
  | 'butter'
  | 'ghee'
  | 'rice'
  | 'spice'
  | 'oil'
  | 'dal'
  | 'flour'
  | 'bread'
  | 'oats'
  | 'honey'
  | 'coffee'
  | 'makhana'
  | 'nuts'
  | 'juice'
  | 'chocolate'
  | 'tea'
  | 'eggs'
  | 'cheese'
  | 'onion'
  | 'garlic';

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  description: string;
  unit: string;
  price: number;
  originalPrice: number;
  stock: number;
  isFeatured: boolean;
  isTrending: boolean;
  dietaryTags: string[];
  illustrationKey: IllustrationKey;
  imageUrl: string;
  expiryDays: number;
  rating: number;
  searchKeywords: string[];
  alternativeIds: string[];
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export type OfferType = 'percentage' | 'fixed';

export type OfferScope =
  | 'first_order'
  | 'location'
  | 'combo'
  | 'cart_threshold'
  | 'expiry_markdown'
  | 'seasonal'
  | 'loyalty'
  | 'category';

export interface Offer {
  id: string;
  code: string;
  title: string;
  description: string;
  tagline: string;
  discountType: OfferType;
  discountValue: number;
  maxDiscount?: number;
  minOrderValue: number;
  scope: OfferScope;
  eligibleAreas?: DeliveryArea[];
  eligibleCategoryIds?: string[];
  eligibleProductIds?: string[];
  firstOrderOnly?: boolean;
  usageLimit: number;
  usedCount: number;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
  aiRecommendedReason?: string;
}

export type OrderStatus =
  | 'confirmed'
  | 'packing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  area: DeliveryArea;
  addressText: string;
  paymentMethod: 'Demo UPI' | 'Demo Card' | 'Cash on Delivery';
  paymentModeLabel: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  couponCode?: string;
  total: number;
  estimatedMinutes: number;
  isSimulatedTracking: boolean;
  createdAt: string;
}

export interface AreaDemandSignal {
  area: DeliveryArea;
  categoryId: string;
  categoryName: string;
  productId: string;
  productName: string;
  historicalOrders7d: number;
  searchSignals7d: number;
  cartAdds7d: number;
  seasonalFactor: number;
  currentStock: number;
}

export interface LocalPulseForecast {
  area: DeliveryArea;
  productId: string;
  productName: string;
  categoryName: string;
  actualOrders7d: number;
  predictedDemand7d: number;
  confidencePct: number;
  trendDirection: 'rising' | 'steady' | 'cooling';
  stockRisk: 'healthy' | 'watch' | 'restock_soon';
  recommendedRestockQty: number;
  isSyntheticDemo: boolean;
  limitationNote: string;
}

export interface ExpiryRecord {
  id: string;
  productId: string;
  productName: string;
  brand: string;
  categoryName: string;
  batchCode: string;
  purchasedDate: string;
  expiryDate: string;
  daysRemaining: number;
  quantityLabel: string;
  status: 'fresh' | 'use_soon' | 'urgent' | 'consumed';
  isDemoBatch: boolean;
}

export interface FamilyListItem {
  id: string;
  productId: string;
  productName: string;
  unit: string;
  price: number;
  quantity: number;
  addedByName: string;
  addedByEmail: string;
  checked: boolean;
  updatedAt: string;
}

export interface FamilySharedList {
  id: string;
  name: string;
  shareCode: string;
  ownerEmail: string;
  members: { name: string; email: string }[];
  items: FamilyListItem[];
  createdAt: string;
}

export interface MatchedCartSuggestion {
  productId: string;
  name: string;
  brand: string;
  unit: string;
  price: number;
  quantity: number;
  stock: number;
  reason?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  matchedProducts?: MatchedCartSuggestion[];
  recipeSteps?: string[];
  source?: 'gemini' | 'local-fallback';
  createdAt: string;
}

export interface MealPlanDay {
  day: string;
  meals: {
    slot: 'Breakfast' | 'Lunch' | 'Dinner';
    title: string;
    prepMinutes: number;
    ingredients: string[];
    matchedProducts: MatchedCartSuggestion[];
    estimatedCost: number;
  }[];
}

export interface MealPlanResult {
  preference: string;
  mode: 'daily' | 'weekly';
  servings: number;
  totalEstimatedCost: number;
  days: MealPlanDay[];
  source: 'gemini' | 'local-fallback';
}

export interface BudgetPlanResult {
  budget: number;
  totalCost: number;
  remainingBudget: number;
  isOverBudget: boolean;
  utilizationPct: number;
  items: MatchedCartSuggestion[];
  affordableSwaps: {
    fromName: string;
    toProduct: MatchedCartSuggestion;
    savings: number;
  }[];
  tips: string[];
}

export interface VoiceParseResult {
  transcript: string;
  matchedItems: MatchedCartSuggestion[];
  clarifications: string[];
  summary: string;
}
