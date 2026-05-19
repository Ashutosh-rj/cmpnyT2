import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui';
import { Wallet, ArrowLeftRight, TrendingUp, ShieldCheck, AlertCircle } from 'lucide-react';
import { walletApi, transactionApi } from '../api/wallet';
import type { WalletDto, TransactionDto } from '../types';

const fmt = (amount: number, currency = 'USD') =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    notation: 'compact',
  }).format(amount);

export default function DashboardPage() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<WalletDto | null>(null);
  const [txns, setTxns] = useState<TransactionDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [walletRes, txnRes] = await Promise.allSettled([
          walletApi.getMyWallet(),
          transactionApi.getMyHistory(0, 5),
        ]);
        if (!mounted) return;
        if (walletRes.status === 'fulfilled') setWallet(walletRes.value.data);
        if (txnRes.status === 'fulfilled') setTxns(txnRes.value.data?.content ?? []);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  const currency = wallet?.currency ?? 'USD';
  const successTxns = txns.filter(t => t.status === 'SUCCESS');

  const stats = [
    {
      label: 'Wallet Balance',
      value: loading ? '…' : wallet ? fmt(wallet.balance, currency) : 'No wallet',
      sub: wallet ? `#${wallet.walletNumber}` : 'Create one in Wallet tab',
      icon: <Wallet className="w-5 h-5" />,
      color: 'var(--sp-accent)',
    },
    {
      label: 'Recent Transactions',
      value: loading ? '…' : String(successTxns.length),
      sub: 'Last 5 (successful)',
      icon: <ArrowLeftRight className="w-5 h-5" />,
      color: 'var(--sp-success)',
    },
    {
      label: 'Total Spent',
      value: loading ? '…' : fmt(
        successTxns
          .filter(t => t.senderUserId === user?.userId && t.type !== 'ADD_MONEY')
          .reduce((s, t) => s + t.amount, 0),
        currency,
      ),
      sub: 'From last 5 transactions',
      icon: <TrendingUp className="w-5 h-5" />,
      color: 'var(--sp-gold)',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--sp-text)' }}>
          Welcome,{' '}
          <span style={{ color: 'var(--sp-accent)' }}>{user?.username}</span> 👋
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--sp-muted)' }}>
          Here's your financial overview
        </p>
      </div>

      {user?.role === 'ADMIN' && (
        <div
          className="flex items-center gap-2 px-4 py-3 rounded-xl mb-6 text-sm font-medium"
          style={{
            background: 'rgba(245,158,11,0.1)',
            border: '1px solid rgba(245,158,11,0.3)',
            color: 'var(--sp-gold)',
          }}
        >
          <ShieldCheck className="w-4 h-4" />
          You have administrator privileges
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.map((s) => (
          <Card key={s.label}>
            <div className="flex items-start justify-between mb-3">
              <span className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--sp-muted)' }}>
                {s.label}
              </span>
              <span
                className="p-2 rounded-lg"
                style={{ background: `${s.color}20`, color: s.color }}
              >
                {s.icon}
              </span>
            </div>
            <div className="text-2xl font-bold mb-1" style={{ color: 'var(--sp-text)' }}>
              {s.value}
            </div>
            <div className="text-xs" style={{ color: 'var(--sp-muted)' }}>
              {s.sub}
            </div>
          </Card>
        ))}
      </div>

      {/* Recent transactions preview */}
      <Card>
        <h3 className="font-semibold mb-4" style={{ color: 'var(--sp-text)' }}>
          Recent Activity
        </h3>
        {loading ? (
          <p className="text-sm text-center py-6" style={{ color: 'var(--sp-muted)' }}>Loading…</p>
        ) : txns.length === 0 ? (
          <div className="flex flex-col items-center py-10 gap-2">
            <AlertCircle className="w-8 h-8" style={{ color: 'var(--sp-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--sp-muted)' }}>
              No transactions yet — head to Wallet to add funds.
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y" style={{ borderColor: 'var(--sp-border)' }}>
            {txns.map((t) => (
              <div key={t.transactionId} className="flex justify-between items-center py-3 text-sm">
                <div>
                  <p style={{ color: 'var(--sp-text)' }}>{t.description || t.type}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--sp-muted)' }}>
                    {new Date(t.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <span
                  className="font-semibold"
                  style={{
                    color: t.senderUserId === user?.userId && t.type !== 'ADD_MONEY'
                      ? 'var(--sp-danger)'
                      : 'var(--sp-success)',
                    fontFamily: 'DM Mono, monospace',
                  }}
                >
                  {t.senderUserId === user?.userId && t.type !== 'ADD_MONEY' ? '−' : '+'}
                  {fmt(t.amount, t.currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
