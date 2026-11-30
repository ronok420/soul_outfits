import { useState } from 'react';
import { Input } from '@/shared/ui';
import type { PublicSettings } from '@/shared/hooks/useSettings';

/** Height -> size and weight -> size using admin-editable rules; the larger of the two wins (between sizes, size up). */
export function recommendSize(h: number, w: number, rules: PublicSettings['fitFinderRules'], sizes: string[]) {
  const byH = rules.findIndex((r) => h <= r.maxHeightCm);
  const byW = rules.findIndex((r) => w <= r.maxWeightKg);
  const idx = Math.max(byH === -1 ? rules.length - 1 : byH, byW === -1 ? rules.length - 1 : byW);
  const size = rules[idx]?.size;
  return size && (sizes.includes(size) || !sizes.length) ? size : rules[rules.length - 1]?.size;
}

export function FitFinder({ rules, sizes, available, onPick }: { rules: PublicSettings['fitFinderRules']; sizes: string[]; available: (s: string) => boolean; onPick: (s: string) => void }) {
  const [h, setH] = useState(''); const [w, setW] = useState('');
  const hn = Number(h), wn = Number(w);
  const valid = hn >= 130 && hn <= 220 && wn >= 35 && wn <= 200;
  const rec = valid ? recommendSize(hn, wn, rules, sizes) : undefined;
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted">Tell us your height and weight. We'll suggest a size from our fit chart.</p>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Height (cm)" inputMode="numeric" placeholder="172" value={h} onChange={(e) => setH(e.target.value.replace(/\D/g, '').slice(0, 3))} />
        <Input label="Weight (kg)" inputMode="numeric" placeholder="70" value={w} onChange={(e) => setW(e.target.value.replace(/\D/g, '').slice(0, 3))} />
      </div>
      {(h || w) && !valid && <p className="text-sm text-muted">Enter height 130–220 cm and weight 35–200 kg.</p>}
      {rec && (
        <div className="hairline flex items-center justify-between gap-4 rounded-xs p-4" role="status">
          <div><p className="label-caps text-muted">We suggest</p><p className="numeral text-4xl">{rec}</p>{!available(rec) && <p className="mt-1 text-sm text-danger">Currently out of stock in this colour.</p>}</div>
          {available(rec) && <button onClick={() => onPick(rec)} className="label-caps tap rounded-xs bg-fg px-4 text-bg">Select {rec}</button>}
        </div>
      )}
    </div>
  );
}
