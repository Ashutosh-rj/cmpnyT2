import React from 'react';

// ── Input ──────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: React.ReactNode;
}

export function Input({ label, error, icon, id, ...props }: InputProps) {
  const inputId = id || label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-xs font-medium uppercase tracking-wider"
        style={{ color: 'var(--sp-muted)' }}
      >
        {label}
      </label>
      <div className="relative">
        {icon && (
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--sp-muted)' }}
          >
            {icon}
          </span>
        )}
        <input
          id={inputId}
          {...props}
          className={`w-full rounded-lg px-3 py-2.5 text-sm outline-none transition-all ${
            icon ? 'pl-9' : ''
          } ${props.className || ''}`}
          style={{
            background: 'var(--sp-surface)',
            border: `1px solid ${error ? 'var(--sp-danger)' : 'var(--sp-border)'}`,
            color: 'var(--sp-text)',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = error ? 'var(--sp-danger)' : 'var(--sp-accent)';
            e.currentTarget.style.boxShadow = `0 0 0 3px ${error ? 'rgba(239,68,68,0.1)' : 'var(--sp-accent-glow)'}`;
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = error ? 'var(--sp-danger)' : 'var(--sp-border)';
            e.currentTarget.style.boxShadow = 'none';
            props.onBlur?.(e);
          }}
        />
      </div>
      {error && (
        <span className="text-xs" style={{ color: 'var(--sp-danger)' }}>
          {error}
        </span>
      )}
    </div>
  );
}

// ── Button ─────────────────────────────────────────────────────────────────
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  variant?: 'primary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}

export function Button({
  children,
  loading,
  variant = 'primary',
  size = 'md',
  disabled,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed';
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2.5 text-sm' };
  const variants = {
    primary: 'text-white',
    ghost: 'border',
    danger: 'text-white',
  };

  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`${base} ${sizes[size]} ${variants[variant]} ${props.className || ''}`}
      style={{
        ...(variant === 'primary'
          ? { background: 'var(--sp-accent)' }
          : variant === 'danger'
          ? { background: 'var(--sp-danger)' }
          : {
              background: 'transparent',
              borderColor: 'var(--sp-border)',
              color: 'var(--sp-muted)',
            }),
        ...props.style,
      }}
      onMouseEnter={(e) => {
        if (variant === 'primary')
          e.currentTarget.style.filter = 'brightness(1.15)';
        if (variant === 'ghost')
          e.currentTarget.style.borderColor = 'var(--sp-accent)';
        props.onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.filter = '';
        if (variant === 'ghost')
          e.currentTarget.style.borderColor = 'var(--sp-border)';
        props.onMouseLeave?.(e);
      }}
    >
      {loading && (
        <span
          className="w-4 h-4 rounded-full border-2 animate-spin"
          style={{ borderColor: 'rgba(255,255,255,0.3)', borderTopColor: 'white' }}
        />
      )}
      {children}
    </button>
  );
}

// ── Card ───────────────────────────────────────────────────────────────────
export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl p-6 ${className}`}
      style={{ background: 'var(--sp-surface)', border: '1px solid var(--sp-border)' }}
    >
      {children}
    </div>
  );
}

// ── Spinner ────────────────────────────────────────────────────────────────
export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-10 h-10' };
  return (
    <span
      className={`${sizes[size]} rounded-full border-2 animate-spin inline-block`}
      style={{ borderColor: 'var(--sp-border)', borderTopColor: 'var(--sp-accent)' }}
    />
  );
}
