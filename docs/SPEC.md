# Wishlist App: Version 1 Spec

A phone-first web app where you paste one product link. The app finds the same product at other stores, shows every price with the cheapest highlighted, watches for price drops, and gives you a shareable list for friends and family.

**Audience:** personal project for friends and family
**Region:** UK first; users can choose region and currency
**Status:** backend first, design later (the design direction is being reworked separately)

---

## 1. Core user journey

1. Sign in with Google or an emailed sign-in link.
2. Paste **one** product link from any store.
3. The app reads the product (name, image, brand, barcode, price).
4. The app searches Google Shopping (via SerpApi) for the same product and finds **up to 5 stores** selling it.
5. The item card shows every store, its price and a direct link to the product page, with the **best price highlighted**.
6. Prices are re-checked daily. Drops appear in a banner the next time you open the app, plus an optional email.
7. Share a view-only link to the list.
8. Archive items you no longer want.

---

## 2. Features in version 1

### Adding items
- Paste a link.
- Read the product from the pasted page, using its built-in product data (schema.org JSON-LD, Open Graph and other meta tags): title, image, brand, GTIN/EAN barcode, price, currency, original price, availability.
- **Store discovery:** one SerpApi Google Shopping search **only when an item is added** (UK, GBP for UK users). Use the barcode if available, otherwise brand + title. Keep up to 5 store offers.
- Each store is saved with: store name, direct product link, price, original price if shown, sale flag, stock status if available.
- **Safety nets:**
  - "Not the same item?": the user can remove a wrong store.
  - "Add another store": the user can paste an extra link by hand.
  - If the price can't be read, the user types it in.
- Owner can add a **note** per item ("size 8", "the green one").

### Price tracking
- Daily background job re-checks each saved store link by **reading the page directly** with a plain web request (no headless browser, no API cost).
- If a store blocks the read, keep the last price and show "last checked on …"; the user can retry by hand.
- **Price drop rule:** alert when either:
  - the item's best price falls **≥5%** below the last best price you were alerted about (or the price when you added it), or
  - any store **newly marks the item as on sale** (an original price above the current price, or a sale flag).
- Save every check in a price history (for charts later).

### API usage control
- SerpApi free plan: **250 searches/month**.
- Count every SerpApi call in the database.
- When the monthly count reaches a safety limit (e.g. 230), skip automatic store discovery and tell the user to add stores by hand.

### Notifications
- **In-app banner:** "3 price drops since your last visit." Changed items are marked until opened.
- **Email (optional, off by default):** one daily summary of drops, sent through Resend.

### Wishlist
- One wishlist per user.
- Item statuses: active / archived.
- Archived items stop being tracked and are hidden from the shared view.

### Sharing
- Each user gets a share link: `/list/<random-slug>`.
- **View-only**: anyone with the link can see it, no login needed.
- Shows all stores and prices for each item, with the best price highlighted and the owner's notes.
- Custom link preview image (Open Graph) for WhatsApp and iMessage.

### Settings
- Region and currency (default: UK / GBP). No currency conversion in version 1.
- Email alerts on/off.
- Regenerate share link (to revoke the old one).

---

## 3. Not in version 1 (later)
- Gift claiming / reservations
- Gift planner mode and budgets
- Top 5 ranking
- "Still want this?" nudges
- Price history chart
- Stock availability alerts
- Multiple lists
- Weekly store re-discovery
- Headless browser (Playwright) for stores that need JavaScript
- Browser extension or phone share-sheet "add to wishlist"

---

## 4. Design
To be supplied separately; the design direction is being reworked. Until then:
- Phone-first, single-column layout; installable to the home screen (PWA).
- Keep the UI plain and keep components small and well separated, so the design can be applied later without touching data logic.
- Animations planned (e.g. an "add item" animation that also covers the search loading time).

---

## 5. Technical plan

### Stack
| Part | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Styling | Tailwind CSS |
| Database + login | Supabase (Postgres, Google login + email sign-in link, row-level security) |
| Hosting | Vercel |
| Scheduled jobs | Vercel Cron (daily) |
| Store discovery | SerpApi Google Shopping (free plan) |
| Page reading | Plain fetch + HTML parsing (e.g. cheerio) |
| Email | Resend |
| Validation | zod |

### Data model (first draft)
- **profiles**: id (= auth user id), display_name, email, region, currency, email_alerts (bool), share_slug (unique), last_seen_at, created_at
- **items**: id, user_id, title, brand, gtin, image_url, source_url, note, status (active/archived), last_alerted_best_price, created_at, updated_at
- **listings**: id, item_id, store_name, url, price, original_price, currency, on_sale (bool), in_stock, source (pasted/serpapi/manual), last_checked_at, last_check_ok (bool), created_at
- **price_history**: id, listing_id, price, original_price, on_sale, checked_at
- **alerts**: id, user_id, item_id, listing_id, old_price, new_price, reason (drop_5pct/on_sale), seen (bool), emailed (bool), created_at
- **api_usage**: id, provider, month (YYYY-MM), count

Row-level security: users can only read and write their own rows. The public share page reads through a server-side query by share_slug that returns only active items and safe fields.

### Pages
- `/`: landing / sign-in
- `/wishlist`: your list (paste bar, item cards, price-drop banner)
- `/item/[id]`: item detail (all stores, note, archive, add/remove store)
- `/archive`: archived items
- `/settings`: region, currency, email alerts, share link
- `/list/[slug]`: public view-only shared list

---

## 6. Risks
- **Matching accuracy:** Google may group variants (colour/size). Mitigation: barcode-first search, "Not the same item?" button.
- **Blocked stores:** some sites (often Amazon, Argos) block direct page reads. Mitigation: keep the last price, show when it was checked, allow manual retry. Consider Playwright later only for specific stores.
- **API limit:** usage counter and a fallback to manual store adding.
- **Sale detection** depends on stores showing an original price or sale flag.

---

## 7. Build order
1. **Foundation:** project setup, Supabase schema + security rules, login (Google + email link), paste link → read product → save item, plain list page.
2. **Store discovery:** SerpApi search on add, listings with the best price highlighted, add/remove store, usage counter.
3. **Price tracking:** daily cron, price history, drop rule, alerts, in-app banner.
4. **Sharing + settings:** public share page, region/currency, regenerate link.
5. **Email:** daily summary through Resend.
6. **Design pass:** apply the new design, animations, PWA install.
7. **Test** on real phones (iPhone Safari + Android Chrome), then share with family.
