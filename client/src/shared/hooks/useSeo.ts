import { useEffect } from 'react';

const set = (sel: string, attr: string, key: string, value: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(sel);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', value);
};
/** Per-page title, description, Open Graph and optional JSON-LD. */
export function useSeo({ title, description, image, jsonLd }: { title: string; description?: string; image?: string; jsonLd?: object }) {
  useEffect(() => {
    document.title = title.includes('Soul Outfits') ? title : `${title} — Soul Outfits`;
    if (description) { set('meta[name=description]', 'name', 'description', description); set('meta[property="og:description"]', 'property', 'og:description', description); }
    set('meta[property="og:title"]', 'property', 'og:title', document.title);
    set('meta[property="og:type"]', 'property', 'og:type', jsonLd ? 'product' : 'website');
    if (image) set('meta[property="og:image"]', 'property', 'og:image', image);
    let ld: HTMLScriptElement | null = null;
    if (jsonLd) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.text = JSON.stringify(jsonLd); document.head.appendChild(ld); }
    return () => { ld?.remove(); };
  }, [title, description, image, JSON.stringify(jsonLd)]);
}
