import fs from 'node:fs';
import path from 'node:path';

export const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const LIVE_RE = /[\s_-]*live[\s_-]*(\d+)?$/i;

export const COLORS: Record<string, { name: string; hex: string }> = {
  black: { name: 'Black', hex: '#111111' }, white: { name: 'White', hex: '#F5F5F2' },
  navy: { name: 'Navy', hex: '#1F2A44' }, blue: { name: 'Blue', hex: '#2F5DA8' },
  grey: { name: 'Grey', hex: '#8E8E8E' }, gray: { name: 'Grey', hex: '#8E8E8E' },
  charcoal: { name: 'Charcoal', hex: '#36383B' }, maroon: { name: 'Maroon', hex: '#6B1E2A' },
  olive: { name: 'Olive', hex: '#6B6B34' }, green: { name: 'Green', hex: '#2F6B4F' },
  beige: { name: 'Beige', hex: '#D8C7A8' }, cream: { name: 'Cream', hex: '#EFE6D2' },
  brown: { name: 'Brown', hex: '#5B3A29' }, red: { name: 'Red', hex: '#B3262E' },
  mustard: { name: 'Mustard', hex: '#C9962B' }, khaki: { name: 'Khaki', hex: '#B5A27A' },
  lightblack: { name: 'Light Black', hex: '#2E2E30' },
  sky: { name: 'Sky Blue', hex: '#8FBCE0' }, teal: { name: 'Teal', hex: '#1F6F6B' },
};
// single-letter codes: accepted but flagged as ambiguous
const COLOR_LETTERS: Record<string, string> = { b: 'brown', g: 'green', r: 'red', w: 'white', k: 'black' };

const CATEGORY_KEYWORDS: [RegExp, string][] = [
  [/sweat\s?shirt|hoodie|pullover/i, 'Sweatshirts'],
  [/check(ed)?[\s_-]*shirt|plaid|flannel/i, 'Checked Shirts'],
  [/polo/i, 'Polos'], [/t[\s_-]?shirt|tee/i, 'T-Shirts'],
  [/jacket|coat/i, 'Jackets'], [/pant|trouser|jean/i, 'Bottoms'], [/shirt/i, 'Shirts'],
];

export interface ParsedFile {
  file: string; rel: string; category: string | null; productName: string;
  colorKey: string | null; colorName: string | null; colorHex: string | null;
  type: 'main' | 'live'; order: number; warnings: string[];
}

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : IMG_EXT.has(path.extname(e.name).toLowerCase()) ? [p] : [];
  });
}

export function parseFile(root: string, file: string): ParsedFile | null {
  const rel = path.relative(root, file);
  let base = path.basename(file, path.extname(file));
  if (/^(logo|brand)/i.test(base)) return null;
  const warnings: string[] = [];
  let type: 'main' | 'live' = 'main', order = 0;
  const m = base.match(LIVE_RE);
  if (m) {
    type = 'live';
    base = base.slice(0, m.index);
    if (m[1]) order = Number(m[1]);
    else { order = 1; warnings.push('live photo has no number, assumed live1'); }
  }
  const tokens = base.split(/[\s_-]+/).filter(Boolean);
  let colorKey: string | null = null;
  const last = tokens[tokens.length - 1]?.toLowerCase();
  if (last && COLORS[last]) { colorKey = last; tokens.pop(); }
  else if (last && COLOR_LETTERS[last]) {
    colorKey = COLOR_LETTERS[last]!;
    tokens.pop();
    warnings.push(`color code "${last}" mapped to "${colorKey}" (confirmed by owner)`);
  }
  const productName = titleCase(tokens.join(' ').toLowerCase());
  const sub = path.dirname(rel) !== '.' ? path.dirname(rel).split(path.sep).pop()! : null;
  let category = sub ? titleCase(sub.replace(/[_-]+/g, ' ')) : null;
  if (!category || /photo/i.test(category)) {
    category = CATEGORY_KEYWORDS.find(([re]) => re.test(productName))?.[1] ?? null;
  }
  if (!category) warnings.push('category not detected');
  const c = colorKey ? COLORS[colorKey]! : null;
  return { file, rel, category, productName, colorKey, colorName: c?.name ?? null, colorHex: c?.hex ?? null, type, order, warnings };
}

export interface Variant { colorName: string; colorHex: string; defaulted: boolean; images: ParsedFile[] }
export interface Product { category: string; name: string; variants: Variant[] }

export function groupFiles(parsed: ParsedFile[]) {
  const issues: string[] = [];
  const products = new Map<string, Product>();
  for (const f of parsed) {
    const cat = f.category ?? 'Uncategorized';
    const key = `${cat}|${f.productName}`;
    const p = products.get(key) ?? { category: cat, name: f.productName, variants: [] };
    products.set(key, p);
    const cn = f.colorName ?? 'Default';
    let v = p.variants.find((x) => x.colorName === cn);
    if (!v) { v = { colorName: cn, colorHex: f.colorHex ?? '#8A847B', defaulted: !f.colorName, images: [] }; p.variants.push(v); }
    v.images.push(f);
    f.warnings.forEach((w) => issues.push(`${f.rel}: ${w}`));
  }
  for (const p of products.values()) {
    for (const v of p.variants) {
      v.images.sort((a, b) => (a.type === b.type ? a.order - b.order : a.type === 'main' ? -1 : 1));
      const mains = v.images.filter((i) => i.type === 'main').length;
      const label = `${p.name} / ${v.colorName}`;
      if (mains === 0) issues.push(`${label}: MISSING main image (orphan live photos)`);
      if (mains > 1) issues.push(`${label}: ${mains} main images`);
      if (v.defaulted) issues.push(`${label}: no color in filename, using "Default"`);
    }
  }
  return { products: [...products.values()], issues };
}
