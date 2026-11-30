import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui';

/** Temporary home: shows the typographic voice until the Phase 5 storefront replaces it. */
export default function HomeShell() {
  return (
    <>
      <section className="mx-auto grid max-w-[1500px] items-end gap-10 px-4 pb-24 pt-16 lg:grid-cols-[1.5fr_1fr] lg:px-10 lg:pt-28">
        <div>
          <p className="label-caps text-muted">Soul Outfits &nbsp;/&nbsp; Menswear, Dhaka</p>
          <h1 className="display-xl mt-6">Made for the man who <em className="text-accent">doesn't</em> need to shout.</h1>
        </div>
        <div className="grid gap-6 lg:pb-4">
          <p className="max-w-sm text-lg leading-relaxed text-muted">Heavyweight sweatshirts and brushed checks. Cut clean, built to last, delivered to your door. Pay when it arrives.</p>
          <div className="flex flex-wrap gap-3"><Link to="/shop"><Button variant="primary" size="lg">The collection</Button></Link><Link to="/design"><Button variant="outline" size="lg">Design system</Button></Link></div>
        </div>
      </section>
      <section className="bg-ink px-4 py-24 text-bone lg:px-10">
        <div className="mx-auto flex max-w-[1500px] items-baseline gap-6"><span className="numeral text-6xl text-brass">01</span><span className="label-caps text-stone">/ Light and dark, like turning pages</span></div>
      </section>
    </>
  );
}
