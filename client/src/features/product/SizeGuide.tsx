import type { PublicSettings } from '@/shared/hooks/useSettings';

export function SizeGuide({ chart }: { chart: PublicSettings['sizeChart'] }) {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead><tr className="hairline-b label-caps text-muted">{['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'].map((h) => <th key={h} className="py-3 pr-4 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{chart.map((r) => <tr key={r.size} className="hairline-b"><th className="py-3 pr-4 font-semibold">{r.size}</th><td className="pr-4">{r.chest}"</td><td className="pr-4">{r.length}"</td><td className="pr-4">{r.shoulder}"</td><td>{r.sleeve}"</td></tr>)}</tbody>
        </table>
      </div>
      <p className="mt-4 text-sm text-muted">Measurements are in inches, taken flat on the garment. Between two sizes? Take the larger.</p>
    </div>
  );
}
