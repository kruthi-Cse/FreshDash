import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Loader2,
  Mic,
  MicOff,
  PiggyBank,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type {
  BudgetPlanResult,
  ChatMessage,
  DeliveryArea,
  MatchedCartSuggestion,
  MealPlanResult,
  VoiceParseResult,
} from '../lib/types';
import { ChatBox } from './ChatBox';

interface AIStudioViewProps {
  selectedArea: DeliveryArea;
  chatMessages: ChatMessage[];
  onChatMessagesChange: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onAddSuggestionToCart: (item: MatchedCartSuggestion) => void;
  onAddAllToCart: (items: MatchedCartSuggestion[]) => void;
}

type AITab = 'assistant' | 'meal-planner' | 'budget-guardian' | 'voice-shopping';

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function AIStudioView({
  selectedArea,
  chatMessages,
  onChatMessagesChange,
  onAddSuggestionToCart,
  onAddAllToCart,
}: AIStudioViewProps) {
  const [activeTab, setActiveTab] = useState<AITab>('assistant');

  // Meal Planner state
  const [preference, setPreference] = useState('Balanced Vegetarian');
  const [mealMode, setMealMode] = useState<'daily' | 'weekly'>('daily');
  const [servings, setServings] = useState(2);
  const [mealPlan, setMealPlan] = useState<MealPlanResult | null>(null);
  const [mealLoading, setMealLoading] = useState(false);

  // Budget Guardian state
  const [budgetInput, setBudgetInput] = useState('800');
  const [budgetPref, setBudgetPref] = useState<'balanced' | 'vegetarian' | 'high-protein' | 'essentials'>('balanced');
  const [budgetPlan, setBudgetPlan] = useState<BudgetPlanResult | null>(null);
  const [budgetLoading, setBudgetLoading] = useState(false);
  const [budgetError, setBudgetError] = useState<string | null>(null);

  // Voice Shopping state
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceText, setVoiceText] = useState('Add two kilograms of apples and one litre of milk');
  const [voiceResult, setVoiceResult] = useState<VoiceParseResult | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const supported = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
    setVoiceSupported(supported);

    return () => {
      const rec = recognitionRef.current;
      if (rec && typeof rec.stop === 'function') {
        try {
          rec.stop();
        } catch {
          // Safe cleanup on unmount
        }
      }
      recognitionRef.current = null;
    };
  }, []);

  const handleGenerateMealPlan = async () => {
    setMealLoading(true);
    try {
      const res = await fetch('/api/ai/meal-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preference, mode: mealMode, servings }),
      });
      const data = (await res.json()) as MealPlanResult;
      setMealPlan(data);
    } finally {
      setMealLoading(false);
    }
  };

  const handleGenerateBudgetPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setBudgetError(null);
    setBudgetLoading(true);
    try {
      const res = await fetch('/api/ai/budget-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ budget: Number(budgetInput), preference: budgetPref }),
      });
      const data = (await res.json()) as BudgetPlanResult & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not compute budget plan.');
      setBudgetPlan(data);
    } catch (err) {
      setBudgetError((err as Error).message);
    } finally {
      setBudgetLoading(false);
    }
  };

  const handleParseVoiceText = async (transcriptToParse: string) => {
    setVoiceError(null);
    const res = await fetch('/api/ai/voice-parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: transcriptToParse }),
    });
    const data = (await res.json()) as VoiceParseResult;
    setVoiceResult(data);
  };

  const startVoiceCapture = () => {
    setVoiceError(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError('Browser speech recognition is unavailable here. Use the manual text command box below.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        setVoiceText(transcript);
        void handleParseVoiceText(transcript);
      };
      rec.onerror = (ev) => {
        setVoiceError(`Microphone error (${ev.error}). You can edit or submit the command manually below.`);
        setListening(false);
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setVoiceError('Could not start microphone capture. Use manual command input below.');
      setListening(false);
    }
  };

  const stopVoiceCapture = () => {
    const rec = recognitionRef.current;
    if (rec && typeof rec.stop === 'function') {
      try {
        rec.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setListening(false);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E2D8] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#0D6E4E]">
            FreshDash Intelligence Suite
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#14241D]">
            AI Studio &amp; Smart Planning
          </h1>
          <p className="mt-1 text-sm text-[#54655D]">
            Natural-language grocery assistant, meal planning, budget guardian, and voice shopping.
          </p>
        </div>

        {/* Clean segmented tabs */}
        <div className="flex flex-wrap gap-1 rounded-xl bg-[#F3F1EA] p-1 border border-[#E5E2D8]" role="tablist">
          {[
            { id: 'assistant', label: 'AI Assistant', icon: Sparkles },
            { id: 'meal-planner', label: 'Meal Planner', icon: Calendar },
            { id: 'budget-guardian', label: 'Budget Guardian', icon: PiggyBank },
            { id: 'voice-shopping', label: 'Voice Shopping', icon: Mic },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id as AITab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0D6E4E] shadow-xs'
                    : 'text-[#54655D] hover:text-[#14241D]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'assistant' && (
        <ChatBox
          selectedArea={selectedArea}
          messages={chatMessages}
          onMessagesChange={onChatMessagesChange}
          onAddSuggestionToCart={onAddSuggestionToCart}
          onAddAllToCart={onAddAllToCart}
        />
      )}

      {activeTab === 'meal-planner' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E5E2D8] bg-white p-5 grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
            <div>
              <label htmlFor="meal-pref" className="block text-xs font-medium text-[#54655D] mb-1">
                Food Preference
              </label>
              <select
                id="meal-pref"
                value={preference}
                onChange={(e) => setPreference(e.target.value)}
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2.5 text-sm"
              >
                <option value="Balanced Vegetarian">Balanced Vegetarian</option>
                <option value="High-Protein Indian">High-Protein Indian</option>
                <option value="Vegan Wholefood">Vegan Wholefood</option>
                <option value="Quick 15-Minute Meals">Quick 15-Minute Meals</option>
              </select>
            </div>

            <div>
              <label htmlFor="meal-mode" className="block text-xs font-medium text-[#54655D] mb-1">
                Plan Horizon
              </label>
              <select
                id="meal-mode"
                value={mealMode}
                onChange={(e) => setMealMode(e.target.value as 'daily' | 'weekly')}
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2.5 text-sm"
              >
                <option value="daily">Daily Plan (1 Day)</option>
                <option value="weekly">Weekly Plan (7 Days)</option>
              </select>
            </div>

            <div>
              <label htmlFor="meal-servings" className="block text-xs font-medium text-[#54655D] mb-1">
                Servings
              </label>
              <input
                id="meal-servings"
                type="number"
                min={1}
                max={10}
                value={servings}
                onChange={(e) => setServings(Number(e.target.value) || 2)}
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2.5 text-sm font-mono-num"
              />
            </div>

            <button
              type="button"
              disabled={mealLoading}
              onClick={handleGenerateMealPlan}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D6E4E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#09543B] disabled:opacity-50"
            >
              {mealLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Generate Meal Plan
            </button>
          </div>

          {mealPlan && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5E2D8] bg-[#F3F1EA] px-5 py-3.5">
                <div className="text-sm">
                  <span className="font-semibold text-[#14241D]">
                    {mealPlan.preference} · {mealPlan.days.length}-day plan ({mealPlan.servings} servings)
                  </span>
                  <span className="ml-3 text-xs text-[#54655D]">
                    Estimated grocery cost: <strong className="font-mono-num text-[#14241D]">₹{mealPlan.totalEstimatedCost}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const allItems = mealPlan.days.flatMap((d) =>
                      d.meals.flatMap((m) => m.matchedProducts)
                    );
                    onAddAllToCart(allItems);
                  }}
                  className="rounded-lg bg-[#0D6E4E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09543B]"
                >
                  Convert All Ingredients to Cart
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {mealPlan.days.map((day) => (
                  <div
                    key={day.day}
                    className="rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4"
                  >
                    <h2 className="font-display text-lg font-bold text-[#14241D] border-b border-[#E5E2D8] pb-2">
                      {day.day}
                    </h2>
                    <div className="space-y-3">
                      {day.meals.map((meal) => (
                        <div
                          key={meal.slot}
                          className="rounded-xl border border-[#E5E2D8] bg-[#FAF9F5] p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0D6E4E]">
                              {meal.slot} · {meal.prepMinutes} mins
                            </span>
                            <span className="font-mono-num text-xs font-semibold text-[#14241D]">
                              Est. ₹{meal.estimatedCost}
                            </span>
                          </div>
                          <p className="font-semibold text-sm text-[#14241D]">{meal.title}</p>
                          <p className="text-xs text-[#54655D]">
                            {meal.ingredients.join(' · ')}
                          </p>
                          <button
                            type="button"
                            onClick={() => onAddAllToCart(meal.matchedProducts)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#0D6E4E] bg-white px-2.5 py-1 text-xs font-semibold text-[#0D6E4E] hover:bg-[#0D6E4E] hover:text-white"
                          >
                            <Plus className="h-3 w-3" /> Add meal ingredients
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'budget-guardian' && (
        <div className="space-y-6">
          <form
            onSubmit={handleGenerateBudgetPlan}
            className="rounded-2xl border border-[#E5E2D8] bg-white p-5 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
          >
            <div>
              <label htmlFor="budget-amount" className="block text-xs font-medium text-[#54655D] mb-1">
                Shopping Budget (₹)
              </label>
              <div className="relative flex items-center">
                <Wallet className="pointer-events-none absolute left-3 h-4 w-4 text-[#0D6E4E]" />
                <input
                  id="budget-amount"
                  type="number"
                  min={100}
                  max={10000}
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] py-2.5 pl-9 pr-3 text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label htmlFor="budget-pref" className="block text-xs font-medium text-[#54655D] mb-1">
                Basket Focus
              </label>
              <select
                id="budget-pref"
                value={budgetPref}
                onChange={(e) => setBudgetPref(e.target.value as typeof budgetPref)}
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2.5 text-sm"
              >
                <option value="balanced">Balanced Household</option>
                <option value="vegetarian">Fresh Vegetarian</option>
                <option value="high-protein">High Protein</option>
                <option value="essentials">Lowest-Cost Essentials</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={budgetLoading}
              className="rounded-lg bg-[#0D6E4E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#09543B]"
            >
              {budgetLoading ? 'Calculating...' : 'Optimize Grocery Basket'}
            </button>
          </form>

          {budgetError && (
            <p className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
              {budgetError}
            </p>
          )}

          {budgetPlan && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#14241D]">
                      Budget-Guarded Basket
                    </h2>
                    <p className="text-xs text-[#54655D]">
                      {budgetPlan.isOverBudget
                        ? `Warning: Exceeds ₹${budgetPlan.budget} budget by ₹${Math.abs(budgetPlan.remainingBudget)}.`
                        : `Within budget: ₹${budgetPlan.remainingBudget} remaining.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddAllToCart(budgetPlan.items)}
                    className="rounded-lg bg-[#0D6E4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09543B]"
                  >
                    Add Basket to Cart
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#54655D]">Budget usage</span>
                    <span className="font-mono-num font-semibold text-[#14241D]">
                      ₹{budgetPlan.totalCost} / ₹{budgetPlan.budget} ({budgetPlan.utilizationPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAE6DA]">
                    <div
                      className={`h-full transition-all ${
                        budgetPlan.isOverBudget ? 'bg-[#B91C1C]' : 'bg-[#0D6E4E]'
                      }`}
                      style={{ width: `${Math.min(100, budgetPlan.utilizationPct)}%` }}
                    />
                  </div>
                </div>

                <ul className="divide-y divide-[#E5E2D8]">
                  {budgetPlan.items.map((item) => (
                    <li key={item.productId} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-[#14241D]">{item.name}</p>
                        <p className="text-xs text-[#54655D]">{item.unit} · {item.reason}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-num font-semibold text-[#14241D]">₹{item.price}</span>
                        <button
                          type="button"
                          onClick={() => onAddSuggestionToCart(item)}
                          className="rounded border border-[#0D6E4E] px-2.5 py-1 text-xs font-semibold text-[#0D6E4E] hover:bg-[#0D6E4E] hover:text-white"
                        >
                          Add
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-3">
                  <h3 className="font-display text-base font-bold text-[#14241D]">
                    Affordable Swap Recommendations
                  </h3>
                  {budgetPlan.affordableSwaps.length === 0 ? (
                    <p className="text-xs text-[#54655D]">
                      Your basket already uses the lowest-cost items in each selected category.
                    </p>
                  ) : (
                    budgetPlan.affordableSwaps.map((swap, i) => (
                      <div key={i} className="rounded-xl border border-[#E5E2D8] bg-[#FAF9F5] p-3 text-xs space-y-1">
                        <p className="text-[#54655D]">
                          Replace <strong>{swap.fromName}</strong> with{' '}
                          <strong className="text-[#14241D]">{swap.toProduct.name}</strong>
                        </p>
                        <p className="font-semibold text-[#0D6E4E]">
                          Save ₹{swap.savings} per pack
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-2xl border border-[#E5E2D8] bg-[#F3F1EA] p-5 space-y-2">
                  <h3 className="font-display text-base font-bold text-[#14241D]">
                    Smart Savings Tips
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#54655D] list-disc list-inside">
                    {budgetPlan.tips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'voice-shopping' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-2xl border border-[#E5E2D8] bg-white p-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14241D]">
                Voice-Based Grocery Ordering
              </h2>
              <p className="mt-1 text-xs text-[#54655D]">
                Speak naturally (e.g., &ldquo;Add two kilograms of apples and one litre of milk&rdquo;) or type your voice command below as a universal fallback.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={listening ? stopVoiceCapture : startVoiceCapture}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors ${
                  listening ? 'bg-[#B91C1C]' : 'bg-[#0D6E4E] hover:bg-[#09543B]'
                }`}
              >
                {listening ? (
                  <>
                    <MicOff className="h-4 w-4" /> Stop Listening
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" /> {voiceSupported ? 'Start Microphone' : 'Microphone Fallback'}
                  </>
                )}
              </button>
              <span className="text-xs text-[#54655D]">
                {voiceSupported
                  ? 'Browser Web Speech API detected'
                  : 'Speech API unsupported in this browser — manual fallback active'}
              </span>
            </div>

            {voiceError && (
              <p className="rounded-lg border border-[#FCD34D] bg-[#FFFBEB] p-3 text-xs text-[#92400E]">
                {voiceError}
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleParseVoiceText(voiceText);
              }}
              className="space-y-3"
            >
              <label htmlFor="voice-transcript-input" className="block text-xs font-medium text-[#54655D]">
                Recognized Text / Manual Command Fallback
              </label>
              <textarea
                id="voice-transcript-input"
                rows={3}
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] p-3 text-sm text-[#14241D] focus:border-[#0D6E4E] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#14241D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0D6E4E]"
              >
                Parse Command &amp; Match Products
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-[#E5E2D8] bg-white p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#14241D]">
              Parsed Cart Actions
            </h3>
            {!voiceResult ? (
              <p className="text-sm text-[#54655D]">
                Click &ldquo;Parse Command &amp; Match Products&rdquo; or speak into the microphone to preview matched cart items.
              </p>
            ) : (
              <div className="space-y-4">
                <p className="text-xs font-medium text-[#54655D]">{voiceResult.summary}</p>

                {voiceResult.clarifications.length > 0 && (
                  <div className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-3 space-y-1">
                    {voiceResult.clarifications.map((c, idx) => (
                      <p key={idx} className="text-xs text-[#92400E]">{c}</p>
                    ))}
                  </div>
                )}

                {voiceResult.matchedItems.length > 0 && (
                  <>
                    <ul className="space-y-2">
                      {voiceResult.matchedItems.map((item) => (
                        <li
                          key={item.productId}
                          className="flex items-center justify-between rounded-xl border border-[#E5E2D8] bg-[#FAF9F5] p-3 text-sm"
                        >
                          <div>
                            <p className="font-semibold text-[#14241D]">
                              {item.name} × {item.quantity}
                            </p>
                            <p className="text-xs text-[#54655D]">
                              {item.unit} · {item.reason}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onAddSuggestionToCart(item)}
                            className="rounded-lg border border-[#0D6E4E] bg-white px-3 py-1.5 text-xs font-semibold text-[#0D6E4E] hover:bg-[#0D6E4E] hover:text-white"
                          >
                            Add ₹{item.price * item.quantity}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => onAddAllToCart(voiceResult.matchedItems)}
                      className="w-full rounded-lg bg-[#0D6E4E] py-2.5 text-sm font-semibold text-white hover:bg-[#09543B]"
                    >
                      Add All Matched Items to Cart
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
