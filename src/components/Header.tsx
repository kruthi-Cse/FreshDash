import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';

export type AppSection = 'shop' | 'dealzone' | 'ai' | 'pantry' | 'account' | 'admin';

interface HeaderProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  cartCount: number;
  onOpenCart: () => void;
  isAdmin: boolean;
}

export function Header({
  activeSection,
  onNavigate,
  cartCount,
  onOpenCart,
  isAdmin,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: AppSection; label: string }[] = [
    { id: 'shop', label: 'Shop' },
    { id: 'dealzone', label: 'DealZone' },
    { id: 'ai', label: 'AI Studio' },
    { id: 'pantry', label: 'Pantry & Family' },
    { id: 'account', label: isAdmin ? 'Account · Admin' : 'Account' },
  ];

  const handleSelect = (id: AppSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E2D8] bg-[#FAF9F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('shop')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D6E4E]"
        >
          <svg viewBox="0 0 28 28" className="h-7 w-7 shrink-0" aria-hidden="true">
            <rect width="28" height="28" rx="7" fill="#0D6E4E" />
            <path
              d="M8 17 C8 11, 14 7, 20 8 C19 14, 15 19, 8 17 Z"
              fill="#FAF9F5"
            />
            <path
              d="M8 19 L17 19"
              stroke="#D9F99D"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-xl font-bold tracking-tight text-[#14241D]">
            FreshDash
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive =
              activeSection === item.id ||
              (item.id === 'account' && activeSection === 'admin');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  isActive
                    ? 'border-[#0D6E4E] text-[#0D6E4E]'
                    : 'border-transparent text-[#54655D] hover:text-[#14241D]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0D6E4E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#09543B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E4E]"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Cart</span>
            <span className="font-mono-num text-xs bg-white/20 px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-[#E5E2D8] p-2 text-[#14241D] hover:bg-[#F3F1EA]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          className="md:hidden border-t border-[#E5E2D8] bg-[#FAF9F5] px-4 py-3 flex flex-col gap-1"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive
                    ? 'bg-[#0D6E4E]/10 text-[#0D6E4E]'
                    : 'text-[#14241D] hover:bg-[#F3F1EA]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
