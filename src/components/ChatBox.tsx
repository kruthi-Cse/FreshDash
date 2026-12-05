import { useEffect, useRef, useState } from 'react';
import { Loader2, Plus, Send, Sparkles } from 'lucide-react';
import type { ChatMessage, DeliveryArea, MatchedCartSuggestion } from '../lib/types';

interface ChatBoxProps {
  selectedArea: DeliveryArea;
  messages: ChatMessage[];
  onMessagesChange: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onAddSuggestionToCart: (item: MatchedCartSuggestion) => void;
  onAddAllToCart: (items: MatchedCartSuggestion[]) => void;
  compact?: boolean;
}

const SUGGESTED_PROMPTS = [
  'I want to prepare paneer butter masala for four people.',
  'Suggest a healthy high-protein breakfast basket.',
  'Do you have artisanal sourdough or alternatives?',
  'Plan a quick vegetarian dinner with basmati rice.',
];

export function ChatBox({
  selectedArea,
  messages,
  onMessagesChange,
  onAddSuggestionToCart,
  onAddAllToCart,
  compact = false,
}: ChatBoxProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  // Strict synchronous effect setup and cleanup: never return a Promise or call unguarded .destroy()
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (listEndRef.current && typeof listEndRef.current.scrollIntoView === 'function') {
      listEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, loading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    onMessagesChange(nextHistory);
    setInput('');
    setLoading(true);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          area: selectedArea,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = (await res.json()) as {
        content?: string;
        matchedProducts?: MatchedCartSuggestion[];
        recipeSteps?: string[];
        source?: 'gemini' | 'local-fallback';
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || 'Unable to reach FreshDash AI.');
      }

      if (!isMountedRef.current) return;

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: data.content || 'Here are matching items from FreshDash.',
        matchedProducts: data.matchedProducts ?? [],
        recipeSteps: data.recipeSteps,
        source: data.source ?? 'local-fallback',
        createdAt: new Date().toISOString(),
      };
      onMessagesChange((prev) => [...prev, assistantMsg]);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      if (!isMountedRef.current) return;
      setError((err as Error).message || 'Assistant request failed.');
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <div
      className={`flex flex-col rounded-2xl border border-[#E5E2D8] bg-white overflow-hidden ${
        compact ? 'h-[480px]' : 'h-[600px]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-[#E5E2D8] bg-[#FAF9F5] px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#0D6E4E]" aria-hidden="true" />
          <span className="font-display text-sm font-bold text-[#14241D]">
            FreshDash AI Grocery Assistant
          </span>
        </div>
        <span className="text-xs text-[#54655D]">{selectedArea} catalog</span>
      </div>

      {/* Suggested prompts */}
      <div className="border-b border-[#E5E2D8] bg-white px-4 py-2.5 flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => void sendMessage(prompt)}
            className="rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-2.5 py-1 text-xs text-[#14241D] hover:border-[#0D6E4E] hover:text-[#0D6E4E] text-left transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#0D6E4E] text-white'
                  : 'border border-[#E5E2D8] bg-[#FAF9F5] text-[#14241D]'
              }`}
            >
              <p className="whitespace-pre-line">{msg.content}</p>

              {msg.recipeSteps && msg.recipeSteps.length > 0 && (
                <ol className="mt-3 space-y-1 border-t border-[#E5E2D8] pt-2 text-xs text-[#54655D] list-decimal list-inside">
                  {msg.recipeSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              )}

              {msg.matchedProducts && msg.matchedProducts.length > 0 && (
                <div className="mt-3 space-y-2 border-t border-[#E5E2D8] pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#14241D]">
                      Matched FreshDash Items
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddAllToCart(msg.matchedProducts!)}
                      className="rounded-md bg-[#0D6E4E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#09543B]"
                    >
                      Add all to cart
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {msg.matchedProducts.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E2D8] bg-white px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#14241D] truncate">
                            {item.name} ({item.quantity} × {item.unit})
                          </p>
                          {item.reason && (
                            <p className="text-[11px] text-[#54655D] truncate">{item.reason}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-num font-semibold text-[#14241D]">
                            ₹{item.price * item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.stock === 0}
                            onClick={() => onAddSuggestionToCart(item)}
                            aria-label={`Add ${item.name} to cart`}
                            className="inline-flex items-center gap-1 rounded-md border border-[#0D6E4E] px-2 py-1 text-[11px] font-semibold text-[#0D6E4E] hover:bg-[#0D6E4E] hover:text-white disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" /> Add
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {msg.role === 'assistant' && msg.source && (
                <p className="mt-2 text-[10px] text-[#7D8C84]">
                  {msg.source === 'gemini'
                    ? 'Powered by Gemini AI'
                    : 'Local rule-based catalog assistant'}
                </p>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#54655D]">
            <Loader2 className="h-4 w-4 animate-spin text-[#0D6E4E]" />
            <span>Matching recipes &amp; FreshDash catalog...</span>
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {error && (
        <div className="border-t border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-[#E5E2D8] bg-white p-3"
      >
        <label htmlFor="freshdash-ai-input" className="sr-only">
          Ask FreshDash AI
        </label>
        <input
          id="freshdash-ai-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for a recipe, shopping list, or product swap..."
          className="flex-1 rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#14241D] focus:border-[#0D6E4E] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message to FreshDash AI"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D6E4E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#09543B] disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
