import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Card({ id, title, aside, wide, children }: {
  id?: string;
  title: ReactNode;
  aside?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`card${wide ? ' card-wide' : ''}`}>
      <header className="card-header">
        <h3>{title}</h3>
        {aside}
      </header>
      {children}
    </section>
  );
}

type Variant = 'primary' | 'secondary' | 'success' | 'danger';

export function Button({ variant = 'secondary', busy, children, disabled, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  busy?: boolean;
}) {
  return (
    <button type="button" className={`btn btn-${variant}`} disabled={disabled || busy} aria-busy={busy} {...rest}>
      {children}
    </button>
  );
}

export function Field({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">
        {label}
        {hint && <span className="field-hint">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="note">{children}</p>;
}

/** 로또 공 — 동행복권 번호대별 색 (1~10 노랑, 11~20 파랑, 21~30 빨강, 31~40 회색, 41~45 초록) */
export function Ball({ n }: { n: number }) {
  const band = n <= 10 ? 1 : n <= 20 ? 2 : n <= 30 ? 3 : n <= 40 ? 4 : 5;
  return <span className={`ball ball-${band}`}>{n}</span>;
}
