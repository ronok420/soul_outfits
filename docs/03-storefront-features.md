# 3. Storefront features

## Pages
| Route | Page |
|---|---|
| `/` | Home |
| `/shop`, `/shop?category=zipper-sweatshirt` | Shop, filters synced to the URL |
| `/product/:slug` | Product page |
| `/cart` | Cart (also a drawer from the header icon) |
| `/checkout` | Cash-on-delivery checkout |
| `/order/:orderNumber` | Order confirmed |
| `/track` | Order tracking |
| `/wishlist` | Saved items |
| any other | 404 |

## Shop
Filters: colour (real swatches), size, price band. Sort: featured, newest, price. "Load more" pagination. On mobile the filters open as a bottom sheet. Filters are in the URL, so a filtered list can be shared.

## Product page
- **Studio / On body** toggle switches between the studio photo and the live photos.
- **Colour swatches** swap the whole photo set.
- **Sizes**: sold-out sizes are disabled; "Only N left" appears at 5 or fewer.
- **Fit finder**: customer enters height and weight and gets a size from the rules in Admin, Settings.
- **Size guide** modal reads the size chart from Settings.
- **Quantity** stepper; the price shown is unit price times quantity.
- **Order on WhatsApp** prefills product, colour, size and quantity. It appears only when a WhatsApp number is saved in Settings.
- Wishlist heart, share button, fabric/care/delivery accordions, "Complete the look".

### Photo zoom (`features/product/gallery`)
- **Desktop**: hover lens at 2.5x follows the cursor. Click opens the fullscreen viewer.
- **Viewer**: mouse wheel zoom, + / - buttons (or `+` `-` `0` keys), double-click to zoom to a point, drag to pan, arrow keys to change photo, `Esc` to close, thumbnail strip.
- **Phone**: pinch, double-tap, pan with edges, swipe left/right between photos, swipe down to close.
- The 2400px file loads only when zooming; a blur placeholder shows until it arrives.

## Cart
Edit quantity, size and colour in place. Remove shows an **Undo** toast. Prices and stock refresh from the server. A free-delivery progress bar appears when a threshold is set in Settings.

## Checkout
One page. Fields: name, phone (`01[3-9]xxxxxxxx`, `+880` accepted), optional alternate phone, district (all 64), area/thana, full address, optional note. Delivery is Dhaka (inside) or any other district (outside), and the total updates when the district changes. Name, phone and address are remembered on the device for the next order. After submit the customer sees the order number with a copy button and a Track link.

## Tracking
Order number plus the phone used. Shows a four-step timeline (placed, confirmed, shipped, delivered), or the cancelled/returned state.

## Search
Magnifier in the header. Debounced (250 ms), needs two letters, matches name and tags.

## Theme
Moon/sun icon. Follows the system setting by default; the choice is remembered. The admin area always uses the light palette.

## Motion
Headline line reveal, hero photo settle, clip-path wipes on scroll, card to product-page photo transition, magnetic buttons, custom cursor (desktop), cart count bounce. Everything is switched off when the device asks for reduced motion.

## Mobile
Designed from 360px. Bottom navigation (Home, Shop, Wishlist, Cart, Track), sticky Add to Cart bar on product pages, 44px tap targets.
