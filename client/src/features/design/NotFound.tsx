import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui';

export default function NotFound() {
  return (
    <section className="mx-auto grid max-w-3xl place-items-center gap-6 px-6 py-28 text-center">
      <p className="numeral text-[clamp(7rem,28vw,16rem)] text-fg/90">404</p>
      <h1 className="display-md italic">This one never made it off the rack.</h1>
      <p className="max-w-md text-muted">The page you wanted is gone, moved, or never existed. The good news: the rest of the collection is right where we left it.</p>
      <Link to="/shop"><Button variant="brass" size="lg">Back to the collection</Button></Link>
    </section>
  );
}
