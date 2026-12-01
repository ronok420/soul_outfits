import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Pic, ReflectImg } from '@/shared/ui/Pic';
import { Skeleton } from '@/shared/ui';
import { formatPrice } from '@/shared/lib/formatPrice';
import { useReducedMotion } from '@/shared/hooks/useMediaQuery';
import { liveImages, mainImage, useAllProducts } from '@/features/catalog/api';
import type { Product, ProductImage, Variant } from '@/features/catalog/types';
import { markFlip } from '@/features/product/flip';
import { preloadGalleryImage, preloadProduct } from '@/features/product/preload';

interface Item { key: string; p: Product; v: Variant; vi: number; img?: ProductImage; live?: ProductImage }
const BASE_SPEED = 52; // px per second, right to left

/** Premium walnut hanger: brass swivel hook that wraps the rope, open wooden shoulders with a turned bar, brass end caps. Width follows the frame. */
function Hanger() {
  return (
    <svg viewBox="0 0 260 96" className="block w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="brass" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#fff3cf" /><stop offset=".35" stopColor="#d9b96e" /><stop offset=".7" stopColor="#8a6a2c" /><stop offset="1" stopColor="#f0dba4" /></linearGradient>
        <linearGradient id="wood" gradientUnits="userSpaceOnUse" x1="0" y1="44" x2="0" y2="92"><stop offset="0" stopColor="#a56f42" /><stop offset=".45" stopColor="#6a4426" /><stop offset="1" stopColor="#3a2412" /></linearGradient>
        <filter id="hs" x="-10%" y="-10%" width="120%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#000" floodOpacity=".6" /></filter>
      </defs>
      <g filter="url(#hs)" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* brass swivel hook around the rope, collar and neck */}
        <circle cx="130" cy="11" r="9.5" stroke="url(#brass)" strokeWidth="3.4" />
        <rect x="124.5" y="19" width="11" height="15" rx="3.5" fill="url(#brass)" stroke="none" />
        <rect x="124.5" y="19" width="11" height="3" rx="1.5" fill="#fff" opacity=".5" stroke="none" />
        <path d="M130 33 L130 50" stroke="url(#brass)" strokeWidth="5" />
        {/* open walnut shoulders */}
        <path d="M130 50 L24 80" stroke="url(#wood)" strokeWidth="9" />
        <path d="M130 50 L236 80" stroke="url(#wood)" strokeWidth="9" />
        <path d="M130 47.5 L26 77" stroke="#fff" strokeOpacity=".28" strokeWidth="1.6" />
        <path d="M130 47.5 L234 77" stroke="#fff" strokeOpacity=".28" strokeWidth="1.6" />
        {/* turned bar the frame hangs from */}
        <path d="M20 85 L240 85" stroke="url(#wood)" strokeWidth="12" />
        <path d="M24 81.5 L236 81.5" stroke="#fff" strokeOpacity=".3" strokeWidth="1.6" />
        <path d="M24 89 L236 89" stroke="#000" strokeOpacity=".35" strokeWidth="1.4" />
        {/* brass end caps */}
        <circle cx="16" cy="85" r="6" fill="url(#brass)" stroke="none" /><circle cx="244" cy="85" r="6" fill="url(#brass)" stroke="none" />
        <circle cx="14.5" cy="83" r="1.8" fill="#fff" opacity=".7" stroke="none" /><circle cx="242.5" cy="83" r="1.8" fill="#fff" opacity=".7" stroke="none" />
      </g>
    </svg>
  );
}

/** Brass spring clip gripping the top edge of a frame */
const Clip = ({ side }: { side: 'l' | 'r' }) => (
  <span aria-hidden className={`absolute -top-3 z-10 h-6 w-[22px] rounded-[3px] shadow-[0_6px_10px_-3px_rgba(0,0,0,.8)] ${side === 'l' ? 'left-[15%]' : 'right-[15%]'}`}
    style={{ background: 'linear-gradient(135deg,#fff3cf 0%,#d9b96e 34%,#7a5a23 66%,#e9d39a 100%)' }}>
    <i className="absolute inset-x-1 top-1.5 h-px bg-white/60" /><i className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-black/45" />
  </span>
);

function HangerCard({ it, cardW, i }: { it: Item; cardW: number; i: number }) {
  const [hot, setHot] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const warm = () => { setHot(true); preloadProduct(); preloadGalleryImage(it.img); };
  return (
    <div className="lean" style={{ width: cardW }}>
      <div className="sway" style={{ animationDelay: `${-((i * 1.37) % 6)}s` }}>
        <div style={{ width: '104%', marginLeft: '-2%' }}><Hanger /></div>
        <div className="relative -mt-[4%]">
          <Link to={`/product/${it.p.slug}`} state={{ vi: it.vi }} data-cursor="View" tabIndex={-1} draggable={false}
            onPointerEnter={warm} onPointerDown={warm} onFocus={warm} onClick={() => markFlip(it.p.slug, box.current)} className="group relative block">
            <Clip side="l" /><Clip side="r" />
            <div className="bezel rounded-md">
              <div ref={box} className="bezel-inner sheen relative overflow-hidden rounded-[3px] bg-charcoal" style={{ aspectRatio: '4/5' }}>
                <Pic image={it.img} ratio="4/5" sizes="(min-width:1024px) 300px, 70vw" className="absolute inset-0" imgClassName="origin-[50%_80%] scale-[1.4]" />
                {it.live && hot && <Pic image={it.live} ratio="4/5" sizes="(min-width:1024px) 300px, 70vw" className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
                <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,.28)_0%,rgba(255,255,255,.05)_28%,transparent_46%,rgba(0,0,0,.28)_100%)]" />
              </div>
            </div>
          </Link>
          {/* engraved glass price plate on two fine chains */}
          <div aria-hidden className="mx-auto flex h-4 w-[40%] justify-between"><span className="w-px bg-gradient-to-b from-brass to-brass/30" /><span className="w-px bg-gradient-to-b from-brass to-brass/30" /></div>
          <div className="glass mx-auto flex w-[90%] items-center justify-between gap-3 rounded-sm px-3.5 py-2.5 text-bone">
            <span className="min-w-0"><span className="block truncate text-[0.8125rem] font-semibold leading-tight">{it.p.name}</span><span className="mt-0.5 flex items-center gap-1.5 text-[0.6875rem] text-muted"><i className="inline-block size-2.5 rounded-full border border-white/40" style={{ background: it.v.colorHex }} />{it.v.colorName}</span></span>
            <span className="gold-text shrink-0 text-sm font-bold tabular-nums">{formatPrice(it.p.basePrice)}</span>
          </div>
          <ReflectImg image={it.img} className="mt-3 opacity-80" />
        </div>
      </div>
    </div>
  );
}

export default function HangerRack() {
  const { data: products, isLoading } = useAllProducts();
  const reduced = useReducedMotion();
  const items = useMemo<Item[]>(() => (products ?? []).flatMap((p) => p.variants.map((v, vi) => ({ key: `${p._id}-${v._id}`, p, v, vi, img: mainImage(v), live: liveImages(v)[0] }))).filter((x) => x.img), [products]);
  const N = items.length;

  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1200);
  const [running, setRunning] = useState(true);
  const motion = useRef({ pos: 0, speed: 0, angle: 0, vel: 0, nudge: 0, hover: false, focus: false, dragging: false, inView: true, running: true, setW: 1 });
  const drag = useRef<{ x: number; t: number; v: number; moved: boolean } | null>(null);

  // honour reduced motion by starting paused; the Play button still lets people choose to watch it
  useEffect(() => { if (reduced) setRunning(false); }, [reduced]);
  useEffect(() => { motion.current.running = running; }, [running]);

  useEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e!.contentRect.width)); ro.observe(el);
    const io = new IntersectionObserver(([e]) => { motion.current.inView = !!e?.isIntersecting; }, { threshold: 0.05 }); io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, [N]);

  const slot = w < 640 ? w * 0.66 : w < 1024 ? w * 0.38 : Math.min(330, w / 4);
  const cardW = Math.round(slot - 30);
  const setWidth = N * slot;
  const copies = N ? Math.ceil((w + slot) / setWidth) + 1 : 1;
  motion.current.setW = setWidth || 1;
  const list = useMemo(() => Array.from({ length: N * copies }, (_, i) => ({ ...items[i % N]!, uid: `${items[i % N]!.key}-${Math.floor(i / N)}`, i })), [items, N, copies]);
  const stageH = Math.round(110 + cardW * 2.2);

  // one animation loop: glide, ease speed, pendulum physics for the swing. Writes straight to the DOM (no re-renders).
  useEffect(() => {
    if (!N) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const m = motion.current, dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!m.inView) return;
      const target = !m.running || m.dragging ? 0 : BASE_SPEED * (m.hover || m.focus ? 0.28 : 1);
      if (!m.dragging) m.speed += (target - m.speed) * Math.min(1, dt * 2.4);
      let move = m.speed * dt;
      const n = m.nudge * Math.min(1, dt * 5); m.nudge -= n; move += n;
      m.pos = (((m.pos + move) % m.setW) + m.setW) % m.setW;
      if (track.current) track.current.style.transform = `translate3d(${-m.pos}px,0,0)`;
      // hangers lean away from the direction of travel; the spring overshoots, so starting and stopping makes them swing
      const lean = Math.max(-9, Math.min(9, -(m.speed + m.nudge * 4) * 0.06));
      m.vel += ((lean - m.angle) * 34 - m.vel * 2.6) * dt; m.angle += m.vel * dt;
      stage.current?.style.setProperty('--lean', `${m.angle.toFixed(3)}deg`);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [N]);

  const nudge = (d: 1 | -1) => { motion.current.nudge += d * slot; };

  if (isLoading) return <div className="stage px-4 py-24"><div className="mx-auto flex max-w-[1500px] gap-6 overflow-hidden">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[430px] w-[300px] shrink-0 rounded-md bg-white/10" />)}</div></div>;
  if (!N) return null;

  return (
    <section className="stage relative overflow-hidden pb-14 pt-12 lg:pb-20 lg:pt-16" aria-roledescription="carousel" aria-label="Our pieces on the rack"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') motion.current.hover = true; }} onPointerLeave={() => { motion.current.hover = false; }}
      onFocusCapture={() => { motion.current.focus = true; }} onBlurCapture={() => { motion.current.focus = false; }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') nudge(1); if (e.key === 'ArrowLeft') nudge(-1); }}>
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-end justify-between gap-6 px-4 sm:px-8 lg:px-10">
        <div>
          <p className="label-caps text-muted">The rack</p>
          <h2 className="display-lg mt-3">Hang. Pick. <em className="gold-text">Wear.</em></h2>
          <p className="mt-4 max-w-md text-muted">Every piece we make, gliding along one rope. Tap a hanger to step inside.</p>
        </div>
        <div className="flex items-center gap-2">
          <button aria-label={running ? 'Pause the rack' : 'Play the rack'} aria-pressed={!running} onClick={() => setRunning((v) => !v)} className="glass tap flex items-center gap-2 rounded-full px-4 text-bone">{running ? <Pause size={16} /> : <Play size={16} />}<span className="label-caps text-[0.6875rem]">{running ? 'Pause' : 'Play'}</span></button>
          <button aria-label="Previous piece" onClick={() => nudge(-1)} className="glass tap grid place-items-center rounded-full text-bone"><ChevronLeft size={20} /></button>
          <button aria-label="Next piece" onClick={() => nudge(1)} className="glass tap grid place-items-center rounded-full text-bone"><ChevronRight size={20} /></button>
        </div>
      </div>
      {reduced && !running && <p className="mx-auto mt-3 max-w-[1500px] px-4 text-xs text-muted sm:px-8 lg:px-10">Motion is paused because your device asks for reduced motion. Press Play to watch the rack glide.</p>}

      {/* keyboard and screen-reader access to the same pieces (the moving hangers are decorative) */}
      <ul className="sr-only">{items.map((it) => <li key={it.key}><Link to={`/product/${it.p.slug}`} state={{ vi: it.vi }}>{it.p.name}, {it.v.colorName}, {formatPrice(it.p.basePrice)}</Link></li>)}</ul>

      <div ref={stage} className="relative mt-12 select-none overflow-hidden" style={{ height: stageH, touchAction: 'pan-y' }} aria-hidden
        onPointerDown={(e) => { drag.current = { x: e.clientX, t: performance.now(), v: 0, moved: false }; }}
        onPointerMove={(e) => {
          const d = drag.current; if (!d) return;
          const dx = e.clientX - d.x;
          if (!d.moved && Math.abs(dx) > 8) { d.moved = true; motion.current.dragging = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
          if (d.moved) { const now = performance.now(), dt = Math.max(1, now - d.t) / 1000; const m = motion.current; m.pos = (((m.pos - dx) % m.setW) + m.setW) % m.setW; m.speed = -dx / dt; d.v = m.speed; d.x = e.clientX; d.t = now; }
        }}
        onPointerUp={() => { const d = drag.current; drag.current = null; if (d?.moved) { motion.current.dragging = false; motion.current.speed = Math.max(-900, Math.min(900, d.v)); } }}
        onPointerCancel={() => { drag.current = null; motion.current.dragging = false; }}
        onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}>
        <div aria-hidden className="absolute inset-x-[-14px] z-20" style={{ top: 12 }}><div className="rope" /></div>
        <div ref={track} className="absolute left-0 top-0 will-change-transform" style={{ width: setWidth * copies, height: '100%' }}>
          {list.map((it) => (
            <div key={it.uid} className="absolute top-0" style={{ left: it.i * slot + (slot - cardW) / 2, width: cardW }}>
              <HangerCard it={it} cardW={cardW} i={it.i} />
            </div>
          ))}
        </div>
        <div aria-hidden className="mirror-floor pointer-events-none absolute inset-x-0 bottom-0 h-2/5" />
      </div>
    </section>
  );
}
