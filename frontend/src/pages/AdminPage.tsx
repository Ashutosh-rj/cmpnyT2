import { Card } from '../components/ui';
import { ShieldCheck } from 'lucide-react';

export default function AdminPage() {
  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--sp-text)' }}>
          Admin Panel
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--sp-muted)' }}>
          Restricted to administrators only
        </p>
      </div>
      <Card>
        <div className="text-center py-16">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
            style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)' }}
          >
            <ShieldCheck className="w-7 h-7" style={{ color: 'var(--sp-gold)' }} />
          </div>
          <h3 className="font-semibold mb-2" style={{ color: 'var(--sp-text)' }}>
            Admin Tools — Phase 2
          </h3>
          <p className="text-sm" style={{ color: 'var(--sp-muted)' }}>
            User management, system health, and audit logs coming in Phase 2.
          </p>
        </div>
      </Card>
    </div>
  );
}
