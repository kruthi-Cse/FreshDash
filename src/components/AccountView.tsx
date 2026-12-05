import { useState } from 'react';
import { Award, LogOut, MapPin, Plus, Shield, Trash2, UserCheck } from 'lucide-react';
import { DELIVERY_AREAS, type DeliveryArea, type PublicUser } from '../lib/types';

interface AccountViewProps {
  user: PublicUser | null;
  adminClaimed: boolean;
  onDemoCustomerLogin: () => Promise<void>;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string, area: DeliveryArea) => Promise<void>;
  onClaimAdmin: (name: string, email: string, password: string) => Promise<void>;
  onLogout: () => void;
  onAddAddress: (payload: {
    label: string;
    line1: string;
    area: DeliveryArea;
    pincode: string;
    isDefault: boolean;
  }) => Promise<void>;
  onDeleteAddress: (id: string) => Promise<void>;
  onOpenAdminDashboard: () => void;
}

export function AccountView({
  user,
  adminClaimed,
  onDemoCustomerLogin,
  onLogin,
  onRegister,
  onClaimAdmin,
  onLogout,
  onAddAddress,
  onDeleteAddress,
  onOpenAdminDashboard,
}: AccountViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'admin-claim'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [area, setArea] = useState<DeliveryArea>('Indiranagar');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // New address state
  const [addrLabel, setAddrLabel] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrArea, setAddrArea] = useState<DeliveryArea>('Indiranagar');
  const [addrPin, setAddrPin] = useState('560038');

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (authMode === 'login') {
        await onLogin(email, password);
      } else if (authMode === 'register') {
        await onRegister(name, email, password, area);
      } else {
        await onClaimAdmin(name || 'FreshDash Admin', email, password);
      }
      setPassword('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-7 rounded-2xl border border-[#E5E2D8] bg-white p-6 space-y-5">
            <div className="flex flex-wrap gap-1 rounded-xl bg-[#F3F1EA] p-1 border border-[#E5E2D8]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setError(null);
                }}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold ${
                  authMode === 'login' ? 'bg-white text-[#0D6E4E]' : 'text-[#54655D]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setError(null);
                }}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold ${
                  authMode === 'register' ? 'bg-white text-[#0D6E4E]' : 'text-[#54655D]'
                }`}
              >
                Create Account
              </button>
              {!adminClaimed && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('admin-claim');
                    setEmail('admin@freshdash.local');
                    setError(null);
                  }}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold ${
                    authMode === 'admin-claim' ? 'bg-white text-[#0D6E4E]' : 'text-[#54655D]'
                  }`}
                >
                  Setup Admin
                </button>
              )}
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-[#14241D]">
                {authMode === 'login'
                  ? 'Sign in to FreshDash'
                  : authMode === 'register'
                    ? 'Create your FreshDash account'
                    : 'Claim Workshop Admin Console'}
              </h1>
              <p className="mt-1 text-xs text-[#54655D]">
                {authMode === 'admin-claim'
                  ? 'First-run admin setup: choose a password (min 6 chars) to unlock the protected Admin Dashboard & LocalPulse console.'
                  : 'Access saved addresses, loyalty points, family shared lists, and order tracking.'}
              </p>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {(authMode === 'register' || authMode === 'admin-claim') && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#54655D] mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={authMode === 'admin-claim' ? 'Operations Admin' : 'Aarav Rao'}
                    className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2.5 text-sm"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#54655D] mb-1">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#54655D] mb-1">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2.5 text-sm"
                />
              </div>

              {authMode === 'register' && (
                <div>
                  <label htmlFor="auth-area" className="block text-xs font-medium text-[#54655D] mb-1">
                    Primary Delivery Area
                  </label>
                  <select
                    id="auth-area"
                    value={area}
                    onChange={(e) => setArea(e.target.value as DeliveryArea)}
                    className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2.5 text-sm"
                  >
                    {DELIVERY_AREAS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
              )}

              {error && (
                <p className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#0D6E4E] py-2.5 text-sm font-semibold text-white hover:bg-[#09543B] disabled:opacity-50"
              >
                {busy
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Sign In'
                    : authMode === 'register'
                      ? 'Create Customer Account'
                      : 'Create Admin Account & Sign In'}
              </button>
            </form>
          </div>

          <div className="md:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[#E5E2D8] bg-[#F3F1EA] p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D6E4E]">
                <UserCheck className="h-4 w-4" />
                <span>Local Demo Mode</span>
              </div>
              <h2 className="font-display text-lg font-bold text-[#14241D]">
                Instant Workshop Customer Sign-In
              </h2>
              <p className="text-xs text-[#54655D] leading-relaxed">
                Explore checkout, loyalty points, order history, and the pre-seeded Rao Household shared cart without creating a password.
              </p>
              <button
                type="button"
                onClick={() => void onDemoCustomerLogin()}
                className="w-full rounded-lg bg-[#14241D] py-2.5 text-xs font-semibold text-white hover:bg-[#0D6E4E]"
              >
                Continue as Demo Customer (Aarav Rao)
              </button>
            </div>

            {!adminClaimed && (
              <div className="rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#14241D]">
                  <Shield className="h-4 w-4 text-[#0D6E4E]" />
                  Workshop Admin Access
                </p>
                <p className="text-xs text-[#54655D]">
                  No admin password is set yet. Switch to the <strong>Setup Admin</strong> tab to claim admin access with your chosen password.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E2D8] bg-white p-6">
        <div>
          <p className="text-xs font-semibold text-[#0D6E4E]">
            {user.role === 'admin' ? 'FreshDash Operations Admin' : 'FreshDash Member'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#14241D]">
            {user.name}
          </h1>
          <p className="text-sm text-[#54655D]">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-[#E5E2D8] bg-[#FAF9F5] px-4 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#54655D]">
              <Award className="h-3.5 w-3.5 text-[#B45309]" />
              Loyalty Points:
            </span>
            <span className="ml-1.5 font-mono-num font-bold text-[#14241D]">
              {user.loyaltyPoints}
            </span>
          </div>

          {user.role === 'admin' && (
            <button
              type="button"
              onClick={onOpenAdminDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D6E4E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09543B]"
            >
              <Shield className="h-3.5 w-3.5" /> Open Admin Dashboard
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D8] px-4 py-2 text-xs font-semibold text-[#14241D] hover:bg-[#F3F1EA]"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Address Management */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#14241D]">
            Saved Delivery Addresses
          </h2>
          <div className="space-y-3">
            {user.addresses.map((addr) => (
              <div
                key={addr.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#E5E2D8] bg-white p-4"
              >
                <div className="flex items-start gap-2.5 text-sm">
                  <MapPin className="h-4 w-4 text-[#0D6E4E] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-[#14241D]">
                      {addr.label} {addr.isDefault ? '· Default' : ''}
                    </p>
                    <p className="text-xs text-[#54655D]">
                      {addr.line1}, {addr.area}, Bengaluru {addr.pincode}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Delete address ${addr.label}`}
                  onClick={() => void onDeleteAddress(addr.id)}
                  className="p-1.5 text-[#7D8C84] hover:text-[#B91C1C]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!addrLabel.trim() || !addrLine.trim()) return;
            await onAddAddress({
              label: addrLabel,
              line1: addrLine,
              area: addrArea,
              pincode: addrPin,
              isDefault: user.addresses.length === 0,
            });
            setAddrLabel('');
            setAddrLine('');
          }}
          className="lg:col-span-5 rounded-2xl border border-[#E5E2D8] bg-white p-5 space-y-3.5 h-fit"
        >
          <h3 className="font-display text-base font-bold text-[#14241D]">
            Add New Address
          </h3>
          <div>
            <label htmlFor="new-addr-label" className="block text-xs font-medium text-[#54655D] mb-1">
              Label
            </label>
            <input
              id="new-addr-label"
              type="text"
              required
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="Home / Hostel / Lab"
              className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="new-addr-line" className="block text-xs font-medium text-[#54655D] mb-1">
              Street Address
            </label>
            <input
              id="new-addr-line"
              type="text"
              required
              value={addrLine}
              onChange={(e) => setAddrLine(e.target.value)}
              placeholder="Building, street, landmark"
              className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-addr-area" className="block text-xs font-medium text-[#54655D] mb-1">
                Area
              </label>
              <select
                id="new-addr-area"
                value={addrArea}
                onChange={(e) => setAddrArea(e.target.value as DeliveryArea)}
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm"
              >
                {DELIVERY_AREAS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="new-addr-pin" className="block text-xs font-medium text-[#54655D] mb-1">
                Pincode
              </label>
              <input
                id="new-addr-pin"
                type="text"
                required
                value={addrPin}
                onChange={(e) => setAddrPin(e.target.value)}
                className="w-full rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-2 text-sm font-mono-num"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0D6E4E] py-2.5 text-xs font-semibold text-white hover:bg-[#09543B]"
          >
            <Plus className="h-3.5 w-3.5" /> Save Address
          </button>
        </form>
      </div>
    </section>
  );
}
