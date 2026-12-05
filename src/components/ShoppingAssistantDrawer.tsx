import { MessageSquare, X } from 'lucide-react';
import type { ChatMessage, DeliveryArea, MatchedCartSuggestion } from '../lib/types';
import { ChatBox } from './ChatBox';

interface ShoppingAssistantDrawerProps {
  open: boolean;
  onToggle: () => void;
  selectedArea: DeliveryArea;
  messages: ChatMessage[];
  onMessagesChange: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onAddSuggestionToCart: (item: MatchedCartSuggestion) => void;
  onAddAllToCart: (items: MatchedCartSuggestion[]) => void;
}

export function ShoppingAssistantDrawer({
  open,
  onToggle,
  selectedArea,
  messages,
  onMessagesChange,
  onAddSuggestionToCart,
  onAddAllToCart,
}: ShoppingAssistantDrawerProps) {
  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="w-[360px] max-w-[calc(100vw-2.5rem)] shadow-xl rounded-2xl overflow-hidden border border-[#E5E2D8] bg-white">
          <div className="flex items-center justify-between bg-[#14241D] px-4 py-2.5 text-white">
            <span className="text-xs font-semibold">FreshDash AI Quick Helper</span>
            <button
              type="button"
              onClick={onToggle}
              aria-label="Close FreshDash AI quick helper"
              className="rounded p-1 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <ChatBox
            selectedArea={selectedArea}
            messages={messages}
            onMessagesChange={onMessagesChange}
            onAddSuggestionToCart={onAddSuggestionToCart}
            onAddAllToCart={onAddAllToCart}
            compact
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={onToggle}
          aria-label="Open FreshDash AI Assistant"
          className="inline-flex items-center gap-2 rounded-full bg-[#14241D] px-4 py-3 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#0D6E4E]"
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          <span>FreshDash AI</span>
        </button>
      )}
    </div>
  );
}
