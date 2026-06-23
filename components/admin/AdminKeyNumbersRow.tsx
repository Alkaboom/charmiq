import { ADMIN_UI } from '@/lib/admin-analytics-ui';

type Item = {
  label: string;
  value: number;
  sub?: string;
};

type Props = {
  items: Item[];
};

function Num({ value }: { value: number }) {
  const muted = value === 0;
  return (
    <p
      className="text-[28px] font-bold leading-none tabular-nums sm:text-[30px]"
      style={{ color: muted ? ADMIN_UI.numberMuted : ADMIN_UI.number }}
    >
      {value}
    </p>
  );
}

export function AdminKeyNumbersRow({ items }: Props) {
  return (
    <div
      className="grid grid-cols-1 divide-y rounded-[14px] border bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      style={{ borderColor: ADMIN_UI.border }}
    >
      {items.map((item) => (
        <div key={item.label} className="px-5 py-5">
          <Num value={item.value} />
          <p className="mt-2 text-xs font-medium" style={{ color: ADMIN_UI.label }}>
            {item.label}
          </p>
          {item.sub ? (
            <p className="mt-0.5 text-[10px]" style={{ color: ADMIN_UI.numberMuted }}>
              {item.sub}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
