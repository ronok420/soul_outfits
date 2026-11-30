import { useRef, type ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

/** Native scroll-snap row that also drags with a mouse. */
export function DragScroll({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const st = useRef({ down: false, x: 0, left: 0, moved: false });
  return (
    <div ref={ref} data-lenis-prevent-wheel className={cn('flex cursor-grab snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scrollbar-width:none] active:cursor-grabbing [&::-webkit-scrollbar]:hidden', className)}
      onPointerDown={(e) => { if (e.pointerType !== 'mouse') return; st.current = { down: true, x: e.clientX, left: ref.current!.scrollLeft, moved: false }; }}
      onPointerMove={(e) => { const s = st.current; if (!s.down) return; const dx = e.clientX - s.x; if (Math.abs(dx) > 4) { s.moved = true; ref.current!.style.scrollSnapType = 'none'; } ref.current!.scrollLeft = s.left - dx; }}
      onPointerUp={() => { st.current.down = false; ref.current!.style.scrollSnapType = ''; }}
      onPointerLeave={() => { st.current.down = false; ref.current!.style.scrollSnapType = ''; }}
      onClickCapture={(e) => { if (st.current.moved) { e.preventDefault(); e.stopPropagation(); st.current.moved = false; } }}>
      {children}
    </div>
  );
}
