/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useRef, Component } from 'react';
import type { ReactNode } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import toast from 'react-hot-toast';
import {
  Wallet,
  Plus,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  RefreshCw,
  Hash,
  BadgeCheck,
} from 'lucide-react';
import { Card, Button, Input } from '../components/ui';
import { walletApi, transactionApi } from '../api/wallet';
import { useAuth } from '../context/AuthContext';
import type { WalletDto, TransactionDto } from '../types';

// ── Currency Helpers ───────────────────────────────────────────────────────
const fmt = (amount: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

const fmtShort = (amount: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount);

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

// ── Skeleton Components ────────────────────────────────────────────────────
function SkeletonPulse({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded ${className}`}
      style={{ background: 'var(--sp-surface-2)' }}
    />
  );
}

function WalletCardSkeleton() {
  return (
    <Card className="relative overflow-hidden">
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between">
          <SkeletonPulse className="h-6 w-24" />
          <SkeletonPulse className="h-7 w-16 rounded-full" />
        </div>
        <SkeletonPulse className="h-14 w-48" />
        <div className="flex items-center gap-2 mt-2">
          <SkeletonPulse className="h-4 w-32" />
        </div>
      </div>
    </Card>
  );
}

function StatCardSkeleton() {
  return (
    <Card>
      <SkeletonPulse className="h-4 w-28 mb-3" />
      <SkeletonPulse className="h-8 w-36" />
    </Card>
  );
}

function ChartSkeleton() {
  return (
    <Card>
      <SkeletonPulse className="h-5 w-40 mb-6" />
      <SkeletonPulse className="h-52 w-full rounded-lg" />
    </Card>
  );
}

// ── Error Boundary ─────────────────────────────────────────────────────────
interface EBState { hasError: boolean; message: string }
class WalletErrorBoundary extends Component<{ children: ReactNode }, EBState> {
  state: EBState = { hasError: false, message: '' };
  static getDerivedStateFromError(err: Error): EBState {
    return { hasError: true, message: err.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <Card>
          <div className="flex flex-col items-center py-10 gap-3">
            <AlertCircle className="w-10 h-10" style={{ color: 'var(--sp-danger)' }} />
            <p className="font-semibold" style={{ color: 'var(--sp-text)' }}>Something went wrong</p>
            <p className="text-sm" style={{ color: 'var(--sp-muted)' }}>{this.state.message}</p>
            <Button size="sm" onClick={() => window.location.reload()}>Reload</Button>
          </div>
        </Card>
      );
    }
    return this.props.children;
  }
}

// ── Balance Chart Helpers ──────────────────────────────────────────────────
interface ChartPoint { date: string; balance: number }

function buildChartData(transactions: TransactionDto[], currentBalance: number, userId?: number): ChartPoint[] {
  if (!transactions.length) return [];
  const sorted = [...transactions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  let running = currentBalance;
  const points: ChartPoint[] = [{ date: formatDate(new Date().toISOString()), balance: running }];
  const reversed = [...sorted].reverse();
  for (const txn of reversed) {
    if (txn.status !== 'SUCCESS') continue;
    const isCredit =
      txn.type === 'ADD_MONEY' ||
      (txn.type === 'TRANSFER' && txn.receiverUserId === userId);
    running = isCredit ? running - txn.amount : running + txn.amount;
    points.unshift({ date: formatDate(txn.createdAt), balance: Math.max(running, 0) });
  }
  const seen = new Map<string, ChartPoint>();
  for (const p of points) seen.set(p.date, p);
  return Array.from(seen.values());
}

interface TooltipProps { active?: boolean; payload?: Array<{ value: number }>; label?: string; currency: string }
function CustomTooltip({ active, payload, label, currency }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3 py-2 rounded-lg text-sm"
      style={{ background: 'var(--sp-surface-2)', border: '1px solid var(--sp-border)', color: 'var(--sp-text)' }}>
      <p style={{ color: 'var(--sp-muted)' }} className="text-xs mb-1">{label}</p>
      <p className="font-semibold">{fmt(payload[0].value, currency)}</p>
    </div>
  );
}

// ── Add Money Panel ────────────────────────────────────────────────────────
function AddMoneyPanel({ currency, onSuccess, onCancel }: { currency: string; onSuccess: (w: WalletDto) => void; onCancel: () => void }) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleSubmit = async () => {
    const parsed = parseFloat(amount);
    if (!amount || isNaN(parsed) || parsed < 0.01) {
      setError('Please enter a valid amount (minimum 0.01)');
      return;
    }
    setError('');
    setLoading(true);
    const toastId = toast.loading('Processing…');
    try {
      const res = await walletApi.addMoney({ amount: parsed, description: description || undefined });
      toast.success(`${fmt(parsed, currency)} added successfully!`, { id: toastId });
      onSuccess(res.data);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to add money.';
      toast.error(msg, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  const presets = [100, 500, 1000, 5000];

  return (
    <Card className="mt-4">
      <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--sp-text)' }}>
        <Plus className="w-4 h-4" style={{ color: 'var(--sp-accent)' }} />
        Add Money
      </h3>
      <div className="flex gap-2 mb-4 flex-wrap">
        {presets.map((p) => (
          <button key={p} onClick={() => setAmount(String(p))}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: amount === String(p) ? 'var(--sp-accent)' : 'var(--sp-surface-2)',
              color: amount === String(p) ? 'white' : 'var(--sp-muted)',
              border: '1px solid var(--sp-border)',
            }}>
            {fmtShort(p, currency)}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <Input label="Amount" type="number" min="0.01" step="0.01" placeholder="0.00"
          value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} error={error} />
        <Input label="Description (optional)" type="text" placeholder="e.g. Salary deposit"
          value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="flex gap-3 mt-1">
          <Button onClick={handleSubmit} loading={loading} className="flex-1">
            Add {amount && !isNaN(parseFloat(amount)) ? fmt(parseFloat(amount), currency) : 'Money'}
          </Button>
          <Button variant="ghost" onClick={onCancel} disabled={loading}>Cancel</Button>
        </div>
      </div>
    </Card>
  );
}

// ── Balance Card ───────────────────────────────────────────────────────────
function BalanceCard({ wallet, onAddMoney, showAddMoney }: { wallet: WalletDto; onAddMoney: () => void; showAddMoney: boolean }) {
  return (
    <Card className="relative overflow-hidden">
      <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full blur-3xl pointer-events-none"
        style={{ background: 'var(--sp-accent-glow)' }} />
      <div className="relative flex flex-col gap-5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5" style={{ color: 'var(--sp-accent)' }} />
            <span className="text-sm font-medium" style={{ color: 'var(--sp-muted)' }}>My Wallet</span>
          </div>
          <div className="flex items-center gap-2">
            {wallet.active && (
              <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium"
                style={{ background: 'rgba(16,185,129,0.12)', color: 'var(--sp-success)', border: '1px solid rgba(16,185,129,0.2)' }}>
                <BadgeCheck className="w-3.5 h-3.5" /> Active
              </span>
            )}
            <span className="text-xs px-2.5 py-1 rounded-full font-semibold"
              style={{ background: 'var(--sp-surface-2)', color: 'var(--sp-accent)', border: '1px solid var(--sp-border)' }}>
              {wallet.currency}
            </span>
          </div>
        </div>
        <div>
          <p className="text-xs mb-1" style={{ color: 'var(--sp-muted)' }}>Available Balance</p>
          <p className="text-5xl font-bold tracking-tight"
            style={{ color: 'var(--sp-text)', fontFamily: 'DM Mono, monospace' }}>
            {new Intl.NumberFormat('en-IN', { style: 'currency', currency: wallet.currency, minimumFractionDigits: 2 }).format(wallet.balance)}
          </p>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg"
            style={{ background: 'var(--sp-surface-2)', color: 'var(--sp-muted)', border: '1px solid var(--sp-border)', fontFamily: 'DM Mono, monospace' }}>
            <Hash className="w-3.5 h-3.5" /> {wallet.walletNumber}
          </div>
          <Button size="sm" onClick={onAddMoney}>
            {showAddMoney ? 'Cancel' : <><Plus className="w-4 h-4" /> Add Money</>}
          </Button>
        </div>
      </div>
    </Card>
  );
}

function StatCard({ label, value, icon, color, bg }: { label: string; value: string; icon: ReactNode; color: string; bg: string }) {
  return (
    <Card>
      <div className="flex items-center gap-3 mb-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: bg, color }}>{icon}</div>
        <span className="text-sm" style={{ color: 'var(--sp-muted)' }}>{label}</span>
      </div>
      <p className="text-2xl font-bold" style={{ color: 'var(--sp-text)', fontFamily: 'DM Mono, monospace' }}>{value}</p>
    </Card>
  );
}

function BalanceChart({ data, currency }: { data: ChartPoint[]; currency: string }) {
  return (
    <Card>
      <h3 className="font-semibold mb-5 flex items-center gap-2" style={{ color: 'var(--sp-text)' }}>
        <TrendingUp className="w-4 h-4" style={{ color: 'var(--sp-accent)' }} /> Balance Over Time
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2d40" vertical={false} />
          <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false}
            tickFormatter={(v) => fmtShort(v, currency)} width={68} />
          <Tooltip content={<CustomTooltip currency={currency} />} />
          <Area type="monotone" dataKey="balance" stroke="#3b82f6" strokeWidth={2} fill="url(#balanceGrad)"
            dot={false} activeDot={{ r: 4, fill: '#3b82f6', stroke: '#111827', strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}

function CreateWalletCTA({ onCreateWallet, loading }: { onCreateWallet: () => void; loading: boolean }) {
  return (
    <Card>
      <div className="flex flex-col items-center py-12 gap-4 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'var(--sp-surface-2)' }}>
          <Wallet className="w-8 h-8" style={{ color: 'var(--sp-accent)' }} />
        </div>
        <div>
          <h3 className="font-semibold text-lg mb-1" style={{ color: 'var(--sp-text)' }}>No Wallet Found</h3>
          <p className="text-sm max-w-xs mx-auto" style={{ color: 'var(--sp-muted)' }}>
            You don't have a wallet yet. Create one to start sending, receiving, and managing funds.
          </p>
        </div>
        <Button onClick={onCreateWallet} loading={loading}>
          <Plus className="w-4 h-4" /> Create Wallet
        </Button>
      </div>
    </Card>
  );
}

// ── Main WalletPage ────────────────────────────────────────────────────────
export default function WalletPage() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<WalletDto | null>(null);
  const [transactions, setTransactions] = useState<TransactionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [txnLoading, setTxnLoading] = useState(true);
  const [walletNotFound, setWalletNotFound] = useState(false);
  const [networkError, setNetworkError] = useState(false);
  const [showAddMoney, setShowAddMoney] = useState(false);
  const [creatingWallet, setCreatingWallet] = useState(false);

  const fetchWallet = useCallback(async () => {
    setLoading(true);
    setWalletNotFound(false);
    setNetworkError(false);
    try {
      const res = await walletApi.getMyWallet();
      setWallet(res.data);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404) setWalletNotFound(true);
      else setNetworkError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTransactions = useCallback(async () => {
    setTxnLoading(true);
    try {
      const res = await transactionApi.getMyHistory(0, 100);
      setTransactions(res.data?.content ?? []);
    } catch { /* non-critical */ }
    finally { setTxnLoading(false); }
  }, []);

  useEffect(() => { fetchWallet(); fetchTransactions(); }, [fetchWallet, fetchTransactions]);

  const handleCreateWallet = async () => {
    if (!user) return;
    setCreatingWallet(true);
    const toastId = toast.loading('Creating your wallet…');
    try {
      const res = await walletApi.createWallet(user.userId);
      setWallet(res.data);
      setWalletNotFound(false);
      toast.success('Wallet created!', { id: toastId });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not create wallet.';
      toast.error(msg, { id: toastId });
    } finally {
      setCreatingWallet(false);
    }
  };

  // ── Computed stats ────────────────────────────────────────────────────────
  const userId = user?.userId;
  const completedTxns = transactions.filter((t) => t.status === 'SUCCESS');

  const totalCredited = completedTxns
    .filter((t) => t.type === 'ADD_MONEY' || (t.type === 'TRANSFER' && t.receiverUserId === userId))
    .reduce((sum, t) => sum + t.amount, 0);

  const totalDebited = completedTxns
    .filter((t) => t.type === 'PAYMENT' || (t.type === 'TRANSFER' && t.senderUserId === userId))
    .reduce((sum, t) => sum + t.amount, 0);

  const currency = wallet?.currency ?? 'INR';
  const chartData = wallet ? buildChartData(transactions, wallet.balance, userId) : [];

  if (networkError) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold" style={{ color: 'var(--sp-text)' }}>Wallet</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--sp-muted)' }}>Manage your balance and funds</p>
        </div>
        <Card>
          <div className="flex flex-col items-center py-12 gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.1)' }}>
              <AlertCircle className="w-7 h-7" style={{ color: 'var(--sp-danger)' }} />
            </div>
            <p className="font-semibold" style={{ color: 'var(--sp-text)' }}>Network Error</p>
            <p className="text-sm" style={{ color: 'var(--sp-muted)' }}>
              Could not reach wallet service. Check that all services are running.
            </p>
            <Button size="sm" onClick={() => { fetchWallet(); fetchTransactions(); }} className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" /> Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--sp-text)' }}>Wallet</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--sp-muted)' }}>Manage your balance and funds</p>
      </div>

      <WalletErrorBoundary>
        <div className="flex flex-col gap-5">
          {/* Balance Card */}
          {loading ? <WalletCardSkeleton /> :
            walletNotFound ? <CreateWalletCTA onCreateWallet={handleCreateWallet} loading={creatingWallet} /> :
            wallet ? (
              <>
                <BalanceCard wallet={wallet} onAddMoney={() => setShowAddMoney((v) => !v)} showAddMoney={showAddMoney} />
                {showAddMoney && (
                  <AddMoneyPanel currency={currency}
                    onSuccess={(updated) => { setWallet(updated); setShowAddMoney(false); fetchTransactions(); }}
                    onCancel={() => setShowAddMoney(false)} />
                )}
              </>
            ) : null}

          {/* Stat Cards */}
          {txnLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><StatCardSkeleton /><StatCardSkeleton /></div>
          ) : wallet ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StatCard label="Total Credited" value={fmt(totalCredited, currency)}
                icon={<TrendingUp className="w-5 h-5" />} color="var(--sp-success)" bg="rgba(16,185,129,0.1)" />
              <StatCard label="Total Debited" value={fmt(totalDebited, currency)}
                icon={<TrendingDown className="w-5 h-5" />} color="var(--sp-danger)" bg="rgba(239,68,68,0.1)" />
            </div>
          ) : null}

          {/* Chart */}
          {txnLoading ? <ChartSkeleton /> :
            wallet && chartData.length > 1 ? <BalanceChart data={chartData} currency={currency} /> :
            wallet ? (
              <Card>
                <p className="text-sm text-center py-8" style={{ color: 'var(--sp-muted)' }}>
                  No transaction history yet — make your first transaction to see balance trends.
                </p>
              </Card>
            ) : null}
        </div>
      </WalletErrorBoundary>
    </div>
  );
}
