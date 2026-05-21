/* eslint-disable react-hooks/set-state-in-effect */
import {
  useState,
  useEffect,
  useCallback,
  useRef,
  Component,
} from 'react';
import type { ReactNode } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  PlusCircle,
  X,
  Search,
  ChevronDown,
  Loader2,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Send,
  ShoppingCart,
  RefreshCw,
  Copy,
  CheckCheck,
} from 'lucide-react';
import { Card, Button, Input } from '../components/ui';
import { transactionApi, userApi } from '../api/wallet';
import { useAuth } from '../context/AuthContext';
import type { TransactionDto, UserDto, TxnFilter } from '../types';

// ── Currency helper ────────────────────────────────────────────────────────
const fmt = (amount: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtDateShort(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// ── Error Boundary ─────────────────────────────────────────────────────────
interface EBState { hasError: boolean; message: string }
class TxnErrorBoundary extends Component<{ children: ReactNode }, EBState> {
  state: EBState = { hasError: false, message: '' };
  static getDerivedStateFromError(e: Error): EBState {
    return { hasError: true, message: e.message };
  }
  render() {
    if (this.state.hasError)
      return (
        <Card>
          <div className="flex flex-col items-center py-10 gap-3">
            <AlertCircle className="w-9 h-9" style={{ color: 'var(--sp-danger)' }} />
            <p className="font-semibold" style={{ color: 'var(--sp-text)' }}>Something went wrong</p>
            <p className="text-sm" style={{ color: 'var(--sp-muted)' }}>{this.state.message}</p>
            <Button size="sm" onClick={() => window.location.reload()}>Reload</Button>
          </div>
        </Card>
      );
    return this.props.children;
  }
}

// ── Skeleton ───────────────────────────────────────────────────────────────
function RowSkeleton() {
  return (
    <div className="flex items-center gap-4 px-5 py-4" style={{ borderBottom: '1px solid var(--sp-border)' }}>
      <div className="w-10 h-10 rounded-full animate-pulse flex-shrink-0" style={{ background: 'var(--sp-surface-2)' }} />
      <div className="flex-1 flex flex-col gap-2">
        <div className="h-3.5 w-36 rounded animate-pulse" style={{ background: 'var(--sp-surface-2)' }} />
        <div className="h-3 w-24 rounded animate-pulse" style={{ background: 'var(--sp-surface-2)' }} />
      </div>
      <div className="flex flex-col items-end gap-2">
        <div className="h-4 w-20 rounded animate-pulse" style={{ background: 'var(--sp-surface-2)' }} />
        <div className="h-3 w-14 rounded-full animate-pulse" style={{ background: 'var(--sp-surface-2)' }} />
      </div>
    </div>
  );
}

// ── Status Badge ───────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: TransactionDto['status'] }) {
  const cfg = {
    SUCCESS:  { icon: CheckCircle2, color: 'var(--sp-success)', bg: 'rgba(16,185,129,0.12)', label: 'Success' },
    PENDING:  { icon: Clock,        color: 'var(--sp-warning)', bg: 'rgba(245,158,11,0.12)', label: 'Pending' },
    FAILED:   { icon: XCircle,      color: 'var(--sp-danger)',  bg: 'rgba(239,68,68,0.12)',  label: 'Failed'  },
  }[status] ?? { icon: Clock, color: 'var(--sp-muted)', bg: 'var(--sp-surface-2)', label: status };

  const Icon = cfg.icon;
  return (
    <span
      className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium"
      style={{ background: cfg.bg, color: cfg.color }}
    >
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

// ── Tx type icon ───────────────────────────────────────────────────────────
function TxIcon({ txn, userId }: { txn: TransactionDto; userId?: number }) {
  const isSent = txn.senderUserId === userId && txn.type !== 'ADD_MONEY';
  const cfg = txn.type === 'ADD_MONEY'
    ? { icon: PlusCircle,    color: 'var(--sp-success)', bg: 'rgba(16,185,129,0.12)' }
    : txn.type === 'PAYMENT'
    ? { icon: ShoppingCart,  color: 'var(--sp-warning)', bg: 'rgba(245,158,11,0.12)' }
    : isSent
    ? { icon: ArrowUpRight,  color: 'var(--sp-danger)',  bg: 'rgba(239,68,68,0.10)'  }
    : { icon: ArrowDownLeft, color: 'var(--sp-success)', bg: 'rgba(16,185,129,0.12)' };

  const Icon = cfg.icon;
  return (
    <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
      style={{ background: cfg.bg }}>
      <Icon className="w-4.5 h-4.5" style={{ color: cfg.color, width: 18, height: 18 }} />
    </div>
  );
}

// ── Filter bar ─────────────────────────────────────────────────────────────
const FILTERS: { key: TxnFilter; label: string }[] = [
  { key: 'ALL',      label: 'All' },
  { key: 'TRANSFER', label: 'Transfers' },
  { key: 'PAYMENT',  label: 'Payments' },
  { key: 'ADD_MONEY',label: 'Top-ups' },
  { key: 'SENT',     label: 'Sent' },
  { key: 'RECEIVED', label: 'Received' },
];

function FilterBar({ active, onChange }: { active: TxnFilter; onChange: (f: TxnFilter) => void }) {
  return (
    <div className="flex gap-1.5 flex-wrap">
      {FILTERS.map(({ key, label }) => (
        <button key={key} onClick={() => onChange(key)}
          className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
          style={{
            background: active === key ? 'var(--sp-accent)' : 'var(--sp-surface-2)',
            color: active === key ? 'white' : 'var(--sp-muted)',
            border: `1px solid ${active === key ? 'transparent' : 'var(--sp-border)'}`,
          }}>
          {label}
        </button>
      ))}
    </div>
  );
}

function applyFilter(txns: TransactionDto[], filter: TxnFilter, userId?: number): TransactionDto[] {
  switch (filter) {
    case 'TRANSFER':  return txns.filter(t => t.type === 'TRANSFER');
    case 'PAYMENT':   return txns.filter(t => t.type === 'PAYMENT');
    case 'ADD_MONEY': return txns.filter(t => t.type === 'ADD_MONEY');
    case 'SENT':      return txns.filter(t => t.senderUserId === userId && t.type !== 'ADD_MONEY');
    case 'RECEIVED':  return txns.filter(t => t.receiverUserId === userId || t.type === 'ADD_MONEY');
    default:          return txns;
  }
}

// ── Username typeahead ─────────────────────────────────────────────────────
function UserTypeahead({
  label, placeholder, onSelect, error,
}: {
  label: string;
  placeholder: string;
  onSelect: (user: UserDto | null) => void;
  error?: string;
}) {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lookup = useCallback(async (username: string) => {
    if (!username.trim() || username.length < 2) {
      setResult(null);
      onSelect(null);
      setLookupError('');
      return;
    }
    setLoading(true);
    setLookupError('');
    try {
      const res = await userApi.getByUsername(username.trim());
      setResult(res.data);
      onSelect(res.data);
    } catch {
      setResult(null);
      onSelect(null);
      setLookupError('User not found');
    } finally {
      setLoading(false);
    }
  }, [onSelect]);

  const handleChange = (val: string) => {
    setQuery(val);
    if (result) { setResult(null); onSelect(null); }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => lookup(val), 600);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--sp-muted)' }}>
        {label}
      </label>
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--sp-muted)' }}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </div>
        <input
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={e => handleChange(e.target.value)}
          className="w-full rounded-lg pl-9 pr-3 py-2.5 text-sm outline-none transition-all"
          style={{
            background: 'var(--sp-surface)',
            border: `1px solid ${error || lookupError ? 'var(--sp-danger)' : result ? 'var(--sp-success)' : 'var(--sp-border)'}`,
            color: 'var(--sp-text)',
          }}
          onFocus={e => {
            e.currentTarget.style.borderColor = error || lookupError ? 'var(--sp-danger)' : result ? 'var(--sp-success)' : 'var(--sp-accent)';
            e.currentTarget.style.boxShadow = `0 0 0 3px var(--sp-accent-glow)`;
          }}
          onBlur={e => {
            e.currentTarget.style.borderColor = error || lookupError ? 'var(--sp-danger)' : result ? 'var(--sp-success)' : 'var(--sp-border)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        />
      </div>
      {lookupError && <span className="text-xs" style={{ color: 'var(--sp-danger)' }}>{lookupError}</span>}
      {error && !lookupError && <span className="text-xs" style={{ color: 'var(--sp-danger)' }}>{error}</span>}
      {result && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg mt-0.5"
          style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
          <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--sp-success)' }} />
          <span className="text-xs" style={{ color: 'var(--sp-success)' }}>
            {result.fullName} (@{result.username}) · ID {result.id}
          </span>
        </div>
      )}
    </div>
  );
}

// ── Transfer Modal ─────────────────────────────────────────────────────────
function TransferModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [receiver, setReceiver] = useState<UserDto | null>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!receiver) e.receiver = 'Please select a valid recipient';
    const amt = parseFloat(amount);
    if (!amount || isNaN(amt) || amt < 0.01) e.amount = 'Enter a valid amount (min 0.01)';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || !receiver) return;
    setLoading(true);
    const id = toast.loading('Sending transfer…');
    try {
      await transactionApi.transfer({
        receiverUserId: receiver.id,
        amount: parseFloat(amount),
        description: description || undefined,
      });
      toast.success(`${fmt(parseFloat(amount))} sent to ${receiver.fullName}!`, { id });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Transfer failed.';
      toast.error(msg, { id });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell title="Transfer Funds" icon={<Send className="w-5 h-5" />} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <UserTypeahead label="Recipient Username" placeholder="Search by username…"
          onSelect={setReceiver} error={errors.receiver} />
        <Input label="Amount" type="number" min="0.01" step="0.01" placeholder="0.00"
          value={amount} onChange={e => { setAmount(e.target.value); setErrors(p => ({ ...p, amount: '' })); }}
          error={errors.amount} />
        <Input label="Description (optional)" type="text" placeholder="e.g. Rent payment"
          value={description} onChange={e => setDescription(e.target.value)} />
        <div className="flex gap-3 pt-1">
          <Button onClick={handleSubmit} loading={loading} className="flex-1">
            Send Transfer
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancel</Button>
        </div>
      </div>
    </ModalShell>
  );
}

// ── Payment Modal ──────────────────────────────────────────────────────────
function PaymentModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [merchant, setMerchant] = useState<UserDto | null>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!merchant) e.merchant = 'Please select a valid merchant';
    const amt = parseFloat(amount);
    if (!amount || isNaN(amt) || amt < 0.01) e.amount = 'Enter a valid amount (min 0.01)';
    if (!description.trim()) e.description = 'Description is required for payments';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || !merchant) return;
    setLoading(true);
    const id = toast.loading('Processing payment…');
    try {
      await transactionApi.payment({
        merchantUserId: merchant.id,
        amount: parseFloat(amount),
        description: description.trim(),
      });
      toast.success(`Payment of ${fmt(parseFloat(amount))} to ${merchant.fullName} successful!`, { id });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Payment failed.';
      toast.error(msg, { id });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell title="Make a Payment" icon={<ShoppingCart className="w-5 h-5" />} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <UserTypeahead label="Merchant Username" placeholder="Search merchant by username…"
          onSelect={setMerchant} error={errors.merchant} />
        <Input label="Amount" type="number" min="0.01" step="0.01" placeholder="0.00"
          value={amount} onChange={e => { setAmount(e.target.value); setErrors(p => ({ ...p, amount: '' })); }}
          error={errors.amount} />
        <Input label="Description" type="text" placeholder="e.g. Invoice #1042"
          value={description} onChange={e => { setDescription(e.target.value); setErrors(p => ({ ...p, description: '' })); }}
          error={errors.description} />
        <div className="flex gap-3 pt-1">
          <Button onClick={handleSubmit} loading={loading} className="flex-1">
            Pay Now
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancel</Button>
        </div>
      </div>
    </ModalShell>
  );
}

// ── Detail Modal ───────────────────────────────────────────────────────────
function DetailModal({ txn, userId, onClose }: { txn: TransactionDto; userId?: number; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(txn.transactionId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const isSent = txn.senderUserId === userId && txn.type !== 'ADD_MONEY';
  const amtColor = isSent || txn.type === 'PAYMENT' ? 'var(--sp-danger)' : 'var(--sp-success)';
  const amtSign  = isSent || txn.type === 'PAYMENT' ? '−' : '+';

  const typeLabel: Record<string, string> = {
    TRANSFER: 'Transfer',
    PAYMENT: 'Payment',
    ADD_MONEY: 'Top-up',
    CREDIT: 'Credit',
    DEBIT: 'Debit',
  };

  return (
    <ModalShell title="Transaction Details" icon={<ArrowLeftRight className="w-5 h-5" />} onClose={onClose}>
      {/* Amount hero */}
      <div className="flex flex-col items-center py-5 mb-2 rounded-xl" style={{ background: 'var(--sp-surface-2)' }}>
        <TxIcon txn={txn} userId={userId} />
        <p className="mt-3 text-3xl font-bold" style={{ color: amtColor, fontFamily: 'DM Mono, monospace' }}>
          {amtSign}{fmt(txn.amount, txn.currency)}
        </p>
        <p className="text-sm mt-1" style={{ color: 'var(--sp-muted)' }}>
          {typeLabel[txn.type] ?? txn.type}
        </p>
      </div>

      {/* Detail rows */}
      <dl className="flex flex-col gap-0 divide-y" style={{ borderColor: 'var(--sp-border)' }}>
        {[
          { label: 'Status',      value: <StatusBadge status={txn.status} /> },
          { label: 'Date',        value: fmtDateTime(txn.createdAt) },
          { label: 'Type',        value: typeLabel[txn.type] ?? txn.type },
          { label: 'Sender ID',   value: `#${txn.senderUserId}` },
          ...(txn.receiverUserId ? [{ label: 'Receiver ID', value: `#${txn.receiverUserId}` }] : []),
          ...(txn.description    ? [{ label: 'Description', value: txn.description }] : []),
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between items-center py-3 gap-4">
            <dt className="text-sm flex-shrink-0" style={{ color: 'var(--sp-muted)' }}>{label}</dt>
            <dd className="text-sm font-medium text-right" style={{ color: 'var(--sp-text)' }}>
              {value}
            </dd>
          </div>
        ))}
        {/* Transaction ID row with copy */}
        <div className="flex justify-between items-center py-3 gap-4">
          <dt className="text-sm flex-shrink-0" style={{ color: 'var(--sp-muted)' }}>Transaction ID</dt>
          <dd className="flex items-center gap-2">
            <span className="text-xs font-mono truncate max-w-[140px]" style={{ color: 'var(--sp-muted)' }}>
              {txn.transactionId}
            </span>
            <button onClick={copy} style={{ color: copied ? 'var(--sp-success)' : 'var(--sp-muted)' }}>
              {copied ? <CheckCheck className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </dd>
        </div>
      </dl>
    </ModalShell>
  );
}

// ── Shared modal shell ─────────────────────────────────────────────────────
function ModalShell({
  title, icon, onClose, children,
}: {
  title: string; icon: ReactNode; onClose: () => void; children: ReactNode;
}) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-6 flex flex-col gap-5 relative max-h-[90vh] overflow-y-auto"
        style={{ background: 'var(--sp-surface)', border: '1px solid var(--sp-border)' }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--sp-text)' }}>
            <span style={{ color: 'var(--sp-accent)' }}>{icon}</span>
            {title}
          </h2>
          <button onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
            style={{ color: 'var(--sp-muted)', background: 'var(--sp-surface-2)' }}>
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Transaction Row ────────────────────────────────────────────────────────
function TxRow({ txn, userId, onClick }: { txn: TransactionDto; userId?: number; onClick: () => void }) {
  const isSent = txn.senderUserId === userId && txn.type !== 'ADD_MONEY';
  const amtColor = isSent || txn.type === 'PAYMENT' ? 'var(--sp-danger)' : 'var(--sp-success)';
  const amtSign  = isSent || txn.type === 'PAYMENT' ? '−' : '+';

  const counterLabel =
    txn.type === 'ADD_MONEY'
      ? 'Wallet Top-up'
      : txn.type === 'PAYMENT'
      ? `Merchant #${txn.receiverUserId}`
      : isSent
      ? `To User #${txn.receiverUserId}`
      : `From User #${txn.senderUserId}`;

  const typeLabel: Record<string, string> = {
    TRANSFER: 'Transfer',
    PAYMENT: 'Payment',
    ADD_MONEY: 'Top-up',
    CREDIT: 'Credit',
    DEBIT: 'Debit',
  };

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-4 px-5 py-4 text-left transition-colors"
      style={{ borderBottom: '1px solid var(--sp-border)' }}
      onMouseEnter={e => (e.currentTarget.style.background = 'var(--sp-surface-2)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
    >
      <TxIcon txn={txn} userId={userId} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate" style={{ color: 'var(--sp-text)' }}>
          {counterLabel}
        </p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--sp-muted)' }}>
          {typeLabel[txn.type] ?? txn.type} · {fmtDateShort(txn.createdAt)}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        <span className="text-sm font-semibold" style={{ color: amtColor, fontFamily: 'DM Mono, monospace' }}>
          {amtSign}{fmt(txn.amount, txn.currency)}
        </span>
        <StatusBadge status={txn.status} />
      </div>
    </button>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────
function EmptyState({ filter }: { filter: TxnFilter }) {
  const label = filter === 'ALL' ? 'No transactions yet' : `No ${filter.toLowerCase()} transactions`;
  return (
    <div className="flex flex-col items-center py-14 gap-3">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
        style={{ background: 'var(--sp-surface-2)' }}>
        <ArrowLeftRight className="w-5 h-5" style={{ color: 'var(--sp-muted)' }} />
      </div>
      <p className="font-medium text-sm" style={{ color: 'var(--sp-text)' }}>{label}</p>
      <p className="text-xs" style={{ color: 'var(--sp-muted)' }}>
        {filter === 'ALL' ? 'Make a transfer or payment to get started.' : 'Try a different filter.'}
      </p>
    </div>
  );
}

// ── Main TransactionsPage ──────────────────────────────────────────────────
const PAGE_SIZE = 10;

type Modal = 'transfer' | 'payment' | 'detail' | null;

export default function TransactionsPage() {
  const { user } = useAuth();

  // Data state
  const [transactions, setTransactions] = useState<TransactionDto[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  // UI state
  const [filter, setFilter] = useState<TxnFilter>('ALL');
  const [modal, setModal] = useState<Modal>(null);
  const [selectedTxn, setSelectedTxn] = useState<TransactionDto | null>(null);

  const fetchPage = useCallback(async (pageNum: number, replace: boolean) => {
    if (pageNum === 0) setLoading(true);
    else setLoadingMore(true);
    setNetworkError(false);
    try {
      const res = await transactionApi.getMyHistory(pageNum, PAGE_SIZE);
      const incoming = res.data?.content ?? [];
      setTransactions(prev => replace ? incoming : [...prev, ...incoming]);
      setTotalPages(res.data?.totalPages ?? 1);
      setPage(pageNum);
    } catch {
      setNetworkError(true);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => { fetchPage(0, true); }, [fetchPage]);

  const handleLoadMore = () => {
    if (page + 1 < totalPages && !loadingMore) {
      fetchPage(page + 1, false);
    }
  };

  const openDetail = async (txn: TransactionDto) => {
    setModal('detail');
    setSelectedTxn(txn); // show immediately with cached data
    try {
      const res = await transactionApi.getById(txn.transactionId);
      setSelectedTxn(res.data);
    } catch {
      // keep cached version
    }
  };

  const afterAction = () => fetchPage(0, true);

  const filtered = applyFilter(transactions, filter, user?.userId);
  const hasMore = page + 1 < totalPages;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--sp-text)' }}>Transactions</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--sp-muted)' }}>
          Full history · transfers · payments
        </p>
      </div>

      <TxnErrorBoundary>
        {/* Action bar */}
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <Button size="sm" onClick={() => setModal('transfer')}
            className="flex items-center gap-1.5">
            <Send className="w-4 h-4" /> Transfer
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setModal('payment')}
            className="flex items-center gap-1.5">
            <ShoppingCart className="w-4 h-4" /> Pay
          </Button>
          <button
            onClick={() => fetchPage(0, true)}
            className="ml-auto p-2 rounded-lg transition-colors"
            style={{ color: 'var(--sp-muted)', background: 'var(--sp-surface-2)' }}
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Filter bar */}
        <div className="mb-4">
          <FilterBar active={filter} onChange={setFilter} />
        </div>

        {/* Table card */}
        <Card className="p-0 overflow-hidden">
          {networkError ? (
            <div className="flex flex-col items-center py-12 gap-3">
              <AlertCircle className="w-8 h-8" style={{ color: 'var(--sp-danger)' }} />
              <p className="text-sm font-medium" style={{ color: 'var(--sp-text)' }}>Network Error</p>
              <p className="text-xs" style={{ color: 'var(--sp-muted)' }}>
                Could not reach transaction service.
              </p>
              <Button size="sm" onClick={() => fetchPage(0, true)}
                className="flex items-center gap-2 mt-1">
                <RefreshCw className="w-4 h-4" /> Retry
              </Button>
            </div>
          ) : loading ? (
            <>{Array.from({ length: 6 }).map((_, i) => <RowSkeleton key={i} />)}</>
          ) : filtered.length === 0 ? (
            <EmptyState filter={filter} />
          ) : (
            <>
              {filtered.map(txn => (
                <TxRow key={txn.transactionId} txn={txn} userId={user?.userId}
                  onClick={() => openDetail(txn)} />
              ))}

              {/* Load more */}
              {hasMore && filter === 'ALL' && (
                <div className="flex justify-center py-4"
                  style={{ borderTop: '1px solid var(--sp-border)' }}>
                  <Button size="sm" variant="ghost" onClick={handleLoadMore}
                    loading={loadingMore} className="flex items-center gap-2">
                    {!loadingMore && <ChevronDown className="w-4 h-4" />}
                    Load more
                  </Button>
                </div>
              )}

              {/* Summary footer */}
              <div className="px-5 py-3 flex items-center justify-between"
                style={{ borderTop: '1px solid var(--sp-border)' }}>
                <span className="text-xs" style={{ color: 'var(--sp-muted)' }}>
                  Showing {filtered.length} transaction{filtered.length !== 1 ? 's' : ''}
                  {filter !== 'ALL' ? ` (${filter.toLowerCase()} filter)` : ''}
                </span>
                {filter === 'ALL' && (
                  <span className="text-xs" style={{ color: 'var(--sp-muted)' }}>
                    Page {page + 1} of {totalPages}
                  </span>
                )}
              </div>
            </>
          )}
        </Card>
      </TxnErrorBoundary>

      {/* Modals */}
      {modal === 'transfer' && (
        <TransferModal onClose={() => setModal(null)} onSuccess={afterAction} />
      )}
      {modal === 'payment' && (
        <PaymentModal onClose={() => setModal(null)} onSuccess={afterAction} />
      )}
      {modal === 'detail' && selectedTxn && (
        <DetailModal
          txn={selectedTxn}
          userId={user?.userId}
          onClose={() => { setModal(null); setSelectedTxn(null); }}
        />
      )}
    </div>
  );
}
