import type { ReactNode } from 'react';

import { ADMIN_UI } from '@/lib/admin-analytics-ui';

type Props = {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
};

export function AdminCard({ children, className = '', title, subtitle }: Props) {
  return (
    <section
      className={`rounded-[14px] border bg-white p-5 ${className}`}
      style={{ borderColor: ADMIN_UI.border, backgroundColor: ADMIN_UI.cardBg }}
    >
      {title ? (
        <div className="mb-4">
          <h2 className="text-sm font-semibold" style={{ color: ADMIN_UI.number }}>
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-1 text-xs" style={{ color: ADMIN_UI.label }}>
              {subtitle}
            </p>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
