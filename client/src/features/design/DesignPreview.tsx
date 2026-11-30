import { useState } from 'react';
import { Badge, Button, Dialog, Input, Select, Sheet, Skeleton, Swatch, Textarea, toast } from '@/shared/ui';
import { ThemeToggle } from '@/shared/ui/ThemeToggle';
import { Logo } from '@/shared/ui/Logo';
import { formatPrice } from '@/shared/lib/formatPrice';

const brand = [
  ['ink', '#0E0E0E'], ['charcoal', '#1A1918'], ['bone', '#F3EFE8'], ['paper', '#FAF8F4'], ['stone', '#8A847B'], ['brass', '#B8935A'], ['oxblood', '#6B1E1E'],
];
const Sec = ({ n, t, children, dark }: { n: string; t: string; children: React.ReactNode; dark?: boolean }) => (
  <section className={dark ? 'bg-ink px-4 py-16 text-bone lg:px-10' : 'px-4 py-16 lg:px-10'}>
    <div className="mx-auto max-w-[1200px]">
      <div className="hairline-b mb-10 flex items-baseline gap-5 pb-4" style={dark ? { borderColor: 'rgb(243 239 232 / .14)' } : undefined}>
        <span className="numeral text-5xl text-brass">{n}</span><h2 className="label-caps">{t}</h2>
      </div>
      {children}
    </div>
  </section>
);

export default function DesignPreview() {
  const [dlg, setDlg] = useState(false);
  const [sheet, setSheet] = useState<false | 'right' | 'bottom'>(false);
  const [sw, setSw] = useState(0);
  const swatches = [['Black', '#111111'], ['Green', '#2F6B4F'], ['Brown', '#5B3A29'], ['Light Black', '#2E2E30']];
  return (
    <main className="grain bg-bg">
      <header className="flex items-center justify-between bg-ink px-4 py-3 text-bone lg:px-10"><Logo height={40} /><h1 className="sr-only">Soul Outfits design system</h1><div className="flex items-center gap-4"><span className="label-caps hidden text-stone sm:block">Design system / Phase 4</span><ThemeToggle className="hover:bg-bone/10" /></div></header>

      <Sec n="01" t="Brand colour">
        <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4 lg:grid-cols-7">
          {brand.map(([n, h]) => (
            <div key={n} className="bg-bg">
              <div className="h-28 border-b border-line" style={{ background: h }} />
              <div className="p-3"><p className="label-caps">{n}</p><p className="mt-1 text-xs text-muted">{h}</p></div>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-2xl text-sm text-muted">Brass is the single accent: CTAs, highlights, price emphasis. On light surfaces, brass text switches to a deeper brass so it passes AA contrast (5.1:1). Product photos are never tinted.</p>
      </Sec>

      <Sec n="02" t="Type">
        <p className="display-xl">Quiet <em>weight.</em></p>
        <p className="display-lg mt-8">Heavyweight, cut clean.</p>
        <p className="display-md mt-8 italic">Brushed checks with real structure.</p>
        <p className="label-caps mt-10 text-muted">Label / tracked uppercase / 0.2em</p>
        <p className="mt-4 max-w-xl text-base leading-relaxed">Body copy in Manrope. Clean, legible at small sizes, quiet next to the serif. Price: <span className="font-semibold">{formatPrice(1890)}</span> <s className="text-muted">{formatPrice(2200)}</s></p>
      </Sec>

      <Sec n="03" t="Buttons & badges">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Add to cart</Button><Button variant="brass">Place order</Button><Button variant="outline">Track order</Button><Button variant="ghost">Cancel</Button><Button variant="danger">Cancel order</Button><Button loading>Saving</Button><Button disabled>Out of stock</Button>
        </div>
        <div className="mt-6 flex flex-wrap gap-3"><Badge>New</Badge><Badge tone="brass">Featured</Badge><Badge tone="sale">Only 3 left</Badge><Badge tone="dark">Sold out</Badge><Badge tone="success">Delivered</Badge></div>
      </Sec>

      <Sec n="04" t="Form controls">
        <div className="grid max-w-3xl gap-5 sm:grid-cols-2">
          <Input label="Full name" placeholder="Rafi Ahmed" />
          <Input label="Phone" placeholder="01XXXXXXXXX" error="Enter a valid Bangladeshi mobile number" />
          <Select label="District" defaultValue="Dhaka"><option>Dhaka</option><option>Chattogram</option><option>Sylhet</option></Select>
          <Input label="Area / Thana" hint="Mirpur, Dhanmondi, Uttara..." />
          <Textarea label="Order note" className="sm:col-span-2" placeholder="Anything we should know?" />
        </div>
        <div className="mt-8"><p className="label-caps mb-1 text-muted">Colour swatches</p><div className="flex">{swatches.map(([n, h], i) => <Swatch key={n} name={n!} hex={h!} selected={sw === i} onClick={() => setSw(i)} />)}</div></div>
      </Sec>

      <Sec n="05" t="Overlays & feedback">
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setDlg(true)}>Dialog</Button>
          <Button variant="outline" onClick={() => setSheet('right')}>Cart drawer</Button>
          <Button variant="outline" onClick={() => setSheet('bottom')}>Filter sheet</Button>
          <Button variant="outline" onClick={() => toast('Added to cart', { action: { label: 'Undo', onClick: () => toast('Removed') } })}>Toast</Button>
          <Button variant="outline" onClick={() => toast('Could not place order', { tone: 'error' })}>Error toast</Button>
        </div>
        <div className="mt-10 grid max-w-xl grid-cols-[96px_1fr] gap-4"><Skeleton className="aspect-[4/5]" /><div className="grid content-start gap-3"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-1/4" /></div></div>
      </Sec>

      <Sec n="06" t="Dark section" dark>
        <div className="grid items-end gap-8 lg:grid-cols-[2fr_1fr]">
          <p className="display-lg">Pages turn from <em className="text-brass">bone</em> to ink.</p>
          <div className="grid gap-4"><p className="text-bone/70">Dark sections hold the lookbook and the brand story. Photos sit on neutral surfaces so colour stays true.</p><Button variant="brass">Shop this look</Button></div>
        </div>
      </Sec>

      <Dialog open={dlg} onClose={() => setDlg(false)} title="Size guide"><p className="text-muted">Focus is trapped. Esc, the close button, or a click outside closes it.</p><div className="mt-6"><Button onClick={() => setDlg(false)}>Got it</Button></div></Dialog>
      <Sheet open={!!sheet} side={sheet || 'right'} onClose={() => setSheet(false)} title={sheet === 'bottom' ? 'Filters' : 'Your cart'} footer={<Button full variant="brass" size="lg">Checkout</Button>}>
        <p className="text-muted">Spring-physics drawer. {sheet === 'bottom' ? 'Drag the handle down to dismiss.' : 'Slides from the right.'}</p>
      </Sheet>
    </main>
  );
}
