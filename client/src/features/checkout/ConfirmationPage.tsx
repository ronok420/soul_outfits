import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, Copy } from 'lucide-react';
import { Button, toast } from '@/shared/ui';
import { assetUrl } from '@/shared/lib/apiClient';
import { formatPrice } from '@/shared/lib/formatPrice';
import { useSeo } from '@/shared/hooks/useSeo';

export default function ConfirmationPage() {
  useSeo({ title: 'Order confirmed' });
  const { orderNumber } = useParams();
  const { state } = useLocation();
  const [copied, setCopied] = useState(false);
  let order = state?.order;
  if (!order) { try { const s = JSON.parse(sessionStorage.getItem('so-last-order') || 'null'); if (s?.orderNumber === orderNumber) order = s; } catch { /* ignore */ } }
  const copy = async () => { try { await navigator.clipboard.writeText(orderNumber!); setCopied(true); toast('Order number copied'); setTimeout(() => setCopied(false), 2000); } catch { toast('Copy failed', { tone: 'error' }); } };
  const phone = (() => { try { return JSON.parse(sessionStorage.getItem('so-last-order') || '{}').phone as string | undefined; } catch { return undefined; } })();

  return (
    <section className="mx-auto max-w-2xl px-4 py-16 text-center lg:py-24">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="mx-auto grid size-20 place-items-center rounded-full bg-brass text-ink">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.5 }} /></svg>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.5 }}>
        <p className="label-caps mt-8 text-muted">Order confirmed</p>
        <h1 className="display-lg mt-3">Thank you. It's on its way to being packed.</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">We'll call to confirm your order, then ship it. Keep the cash ready for delivery.</p>
        <div className="hairline mx-auto mt-10 flex max-w-sm items-center justify-between gap-4 rounded-xs bg-surface p-4 text-left">
          <div><p className="label-caps text-muted">Order number</p><p className="numeral mt-1 text-3xl">{orderNumber}</p></div>
          <button onClick={copy} aria-label="Copy order number" className="tap grid place-items-center rounded-full hover:bg-fg/8">{copied ? <Check size={20} /> : <Copy size={20} />}</button>
        </div>
        {order && (
          <div className="hairline mx-auto mt-6 max-w-sm rounded-xs p-4 text-left text-sm">
            <ul className="divide-y divide-line">{order.items.map((i: any, k: number) => (
              <li key={k} className="flex items-center gap-3 py-2">{i.image && <img src={assetUrl(i.image)} alt="" width={40} height={50} className="aspect-[4/5] rounded-xs object-cover" />}<span className="flex-1">{i.name}<span className="block text-muted">{i.color} · {i.size} · ×{i.quantity}</span></span><span className="tabular-nums">{formatPrice(i.lineTotal)}</span></li>))}</ul>
            <div className="hairline-t mt-2 flex justify-between pt-3 font-semibold"><span>Pay on delivery</span><span className="tabular-nums">{formatPrice(order.total)}</span></div>
          </div>
        )}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link to={`/track?orderNumber=${orderNumber}${phone ? `&phone=${phone}` : ''}`}><Button size="lg" variant="primary">Track order</Button></Link>
          <Link to="/shop"><Button size="lg" variant="outline">Keep shopping</Button></Link>
        </div>
      </motion.div>
    </section>
  );
}
