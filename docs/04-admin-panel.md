# 4. Admin panel

**URL:** http://localhost:5173/admin (production: `https://your-store/admin`)
Not linked from the public site. Open the URL directly.

## Signing in

- Owner email: `roo00it00@gmail.com`
- Password: the random password printed when the owner was created. It is **not stored in this repository**. Pass: RP2NuXFRLpmZ2D6o
- Forgot or lost it? Reset it (this also unlocks the account):
  ```bash
  cd server
  npx tsx src/scripts/seed-admin.ts roo00it00@gmail.com Owner
  ```
  The new password prints once in the terminal. Sign in, then go to **Account & team** and change it to your own.
- 5 wrong passwords lock the account for 15 minutes. Sign-in is also rate limited by IP.
- Sessions use secure httpOnly cookies (15 minute access token, 7 day refresh, renewed automatically). **Sign out** is at the bottom of the sidebar.

## Roles

|                              | Owner | Staff     |
| ---------------------------- | ----- | --------- |
| Dashboard, orders, customers | yes   | yes       |
| Products, categories         | yes   | yes       |
| Settings                     | edit  | view only |
| Add or remove staff          | yes   | no        |

## Pages

| Route                                        | What you do there                                                                                                                                                                            |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/admin`                                     | **Dashboard**: revenue, orders, average order value for today / 7 / 30 days, pending orders (highlighted), revenue chart (with table view), top products, low stock, latest orders           |
| `/admin/orders`                              | **Orders list**: status tabs with counts, search (order number, phone, name), date range, pagination, tick several and change status in bulk, Export CSV                                     |
| `/admin/orders/:id`                          | **Order detail**: change status with a note, edit customer details, change quantities (0 removes a line), call or WhatsApp in one tap, print invoice / packing slip, internal notes, history |
| `/admin/products`                            | **Products**: search, price and total stock, visibility switch, duplicate, delete                                                                                                            |
| `/admin/products/new`, `/admin/products/:id` | **Product editor** (below)                                                                                                                                                                   |
| `/admin/categories`                          | Create, rename, describe, cover photo, reorder (arrows), hide, delete                                                                                                                        |
| `/admin/customers`                           | Customers grouped by phone, spend, order history                                                                                                                                             |
| `/admin/settings`                            | Store settings (below)                                                                                                                                                                       |
| `/admin/account`                             | Change your password; owner manages staff accounts                                                                                                                                           |

### Order workflow

`pending`, then `confirmed`, then `shipped`, then `delivered`. From pending or confirmed you can also `cancel`. After shipping, an order can be `returned`. You cannot skip steps. Cancelling or returning restores stock. Orders can only be edited (items) while pending or confirmed.

- **New order alert**: the sidebar badge shows pending orders (gold when unseen) and the panel checks every 30 seconds, plays a short beep and shows a toast when a new order arrives. Browsers only allow sound after you have clicked somewhere on the page.
- **Duplicate/fake warning**: an order shows a warning triangle (list) and a banner (detail) if the same phone placed other orders in the previous 24 hours.
- **CSV export**: respects the current filters. Cells starting with `=`, `+`, `-`, `@` are prefixed with `'` so spreadsheets cannot run them as formulas.

### Product editor

1. **Details**: name, category, price, optional compare-at price (shows the old price struck through and a Sale badge), description, fabric, fit, care, tags. Toggles: visible, featured, new arrival.
2. Click **Create product**, then add colours.
3. **Add a colour**: name plus swatch picker. Per colour:
   - **Stock by size** (sizes come from Settings). 0 shows as sold out. Click _Save colour & stock_.
   - **Photos**: choose whether the upload is _Studio (main)_ or _On body_, then drop files or click. Photos are optimised automatically (WebP + AVIF, up to 2400px). Drag a photo to reorder. The star marks the main photo. The bin deletes.
4. **Delete** a product hides it from the store but keeps it in the database (old orders still show it). **Duplicate** creates a hidden copy.

### Settings (owner)

Delivery charges (inside / outside Dhaka), free delivery threshold (empty = off), sizes offered (XXL is not offered; add it here if you ever stock it), announcement bar text, store phone, WhatsApp number (shows the chat button and WhatsApp order link), Facebook and Messenger links, address, hero photo (replaces the default home photo), size chart, fit-finder rules.

**Fit-finder rules** run top to bottom. A customer's height and weight are each matched to the first rule they fit under, and the larger size wins. Keep the last row high (for example 300 cm / 400 kg) so everyone matches.

## Security notes for admins

- Use a long unique password and change the initial one.
- Staff accounts should be given the _Staff_ role unless they need Settings or team control.
- Sign out on shared computers.
