# Wishlist

A phone-first web app: paste one product link, track its price, get
notified by email (and an in-app banner) when it drops. Personal project
for friends and family, UK first. Full product spec:
[docs/SPEC.md](docs/SPEC.md) — note the spec describes a multi-store
discovery feature (SerpApi) that was built, then **deliberately removed**:
real testing showed Google Shopping's own result ranking is too
inconsistent to reliably guarantee "same product, different store" (see
the dedicated section below). The app is now a single-link price tracker
instead, which is simpler and matches what was actually wanted.

**Build status:** Foundation (auth, schema/RLS, paste-link → extract →
save-item), daily price-tracking + email alerts, and the design pass
(clothesline UI, landing intro, `/playground`) are done. Sharing (the
public `/list/<slug>` view) is not yet built.

## Stack

| Part | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS v4 (modern/clean design tokens — see below) |
| Animation | `motion` (Motion for React) — the clothesline's drag/sag/swing physics, card flip, landing intro |
| Database + auth | Supabase (Postgres, Google OAuth + email magic link, RLS) |
| Page reading | Plain `fetch` + `cheerio` (no headless browser) |
| Email | Resend (plain `fetch` to their REST API, no SDK) |
| Scheduled job | A route handler (`src/app/api/cron/check-prices`), meant for Vercel Cron once deployed |
| Validation | zod v4 |
| Tests | Vitest |

**Next.js 16 note:** `middleware.ts` was renamed to `proxy.ts` (same
behavior) — see `src/proxy.ts`. Cache Components / PPR (`cacheComponents`
in `next.config.ts`) is intentionally left **off**: it would require every
session-reading page to be restructured around `<Suspense>` +
`use cache: private`, which is a performance optimization with no payoff
yet for a plain, friends-and-family app. Revisit during the design pass.

## Folder structure

```
src/
  app/
    page.tsx                    signed-out landing (/) — renders LandingIntro;
                                 redirects to /wishlist if already signed in
    playground/{page,PlaygroundClient,mockItems}.tsx   dev-only clothesline
                                 physics tuner (8 mock items, 4 sliders).
                                 `page.tsx` calls notFound() when
                                 NODE_ENV === "production", so it 404s in
                                 any real deploy — no auth needed, mock
                                 data only
    actions.ts                  sign-out server action
    auth/callback/route.ts      OAuth + magic-link code exchange
    api/cron/check-prices/      daily job: re-reads every active item's
      route.ts                  price, records history, raises alerts,
                                 sends one digest email per affected user.
                                 Auth is a CRON_SECRET bearer token, not a
                                 user session — this runs with no signed-in
                                 user, across every user's items at once
    (authenticated)/            route group sharing one layout, doesn't
                                 affect the URL (still /wishlist, /archive,
                                 /settings)
      layout.tsx                 nav + sign-out, re-checks the session
      wishlist/{page,actions}.tsx   the clothesline UI + paste box + banner
      archive/{page,actions}.tsx    NOT yet moved to the clothesline UI —
                                 still the old plain ItemCard list (see
                                 "design pass" note below)
      settings/{page,actions}.tsx   just the email-alerts on/off toggle
                                  for now (not the fuller spec'd settings
                                  page — region/currency/share-link aren't
                                  built, not needed yet)
  components/                   small, presentational; call server actions,
                                 never touch the DB directly
    auth/                        SignInForm, SignOutButton
    landing/                     LandingIntro.tsx (the 3-step hero → tagline
                                 → pinned-clothesline-with-sign-in sequence)
                                 + landingItems.ts (decorative demo data,
                                 never real) — reuses clothesline/PolaroidCard,
                                 not a separate visual system
    clothesline/                 the wishlist's physical "cards hanging from
                                 pegs on a sagging string" UI — see its own
                                 section below
    PasteBox.tsx, ManualPriceInput.tsx, PriceDropBanner.tsx
    ItemCard.tsx                 only still used by the (not-yet-redesigned)
                                 /archive page
  lib/
    supabase/                    client.ts (browser), server.ts (SSR,
                                  RLS-scoped), middleware.ts (cookie
                                  refresh, used by proxy.ts), auth.ts
                                  (getCurrentUser/requireUser via
                                  getClaims()), admin.ts (service-role
                                  client — used only by the cron job,
                                  which has no signed-in user and must
                                  see every user's items), database.types.ts
    db/                           data access layer (items/listings/
                                  priceHistory/alerts/profiles) — the only
                                  code that talks to Supabase tables
    extract/                      product extraction, pure + unit-tested:
                                  jsonld.ts -> opengraph.ts -> <title>/
                                  URL-slug fallback (index.ts ties them
                                  together). Handles bare Product nodes,
                                  @graph-nested Product, AggregateOffer,
                                  and Shopify's ProductGroup/hasVariant
                                  shape (resolves the exact variant via
                                  the URL's ?variant= param). fetchPage.ts
                                  is kept separate (imports server-only,
                                  which breaks under Vitest)
    addStore/extractListingFromUrl.ts  the validate->fetch->extract
                                  pipeline used when adding an item
    priceTracking/                shouldAlert.ts (pure, unit-tested: the
                                  spec's 5%-drop-or-newly-on-sale rule),
                                  checkListingPrice.ts (re-fetch + re-
                                  extract a tracked listing, reusing
                                  extract/ directly)
    email/                        resend.ts (the API call),
                                  buildDigestEmail.ts (pure, unit-tested
                                  subject/HTML composer)
    security/ssrf.ts              blocks non-http(s) / private-network URLs
    format.ts                     formatPrice() — shared by ItemCard and
                                  the digest email
  proxy.ts                        refreshes the auth cookie every request;
                                  redirects signed-out users off protected
                                  routes (defense in depth: every action
                                  and the (authenticated) layout also
                                  re-check the session themselves)
supabase/migrations/              5 SQL files: schema, RLS, profile
  trigger, try_increment_api_usage() (now dropped by the 5th migration,
  _drop_api_usage — see below), applied by hand via the Supabase SQL
  editor (no CLI required)
```

## Commands

```
npm run dev      # start the dev server
npm run build    # production build (also type-checks everything)
npm run lint     # ESLint
npm run test     # Vitest
```

## The clothesline UI (`src/components/clothesline/`)

Cards hang from pegs on a draggable, sagging SVG string. Structure:

- `types.ts` — `ClotheslineItem` (the presentational shape; deliberately
  not `ItemWithListings`) and `ClotheslinePhysics` (the knobs `/playground`
  exposes: stiffness/damping/sag/swing).
- `mapToClotheslineItem.ts` — the one place that bridges DB rows to
  `ClotheslineItem`. Everything else under `clothesline/` has zero
  Supabase imports and is pure presentation.
- `useClotheslineTrack.ts` — track-level physics: drag position
  (`useMotionValue`), momentum/snap-to-nearest-card on release, and the
  string's sag curve (base sag + a velocity-reactive spring overshoot,
  written imperatively to the `<path d>` via `useMotionValueEvent` rather
  than trying to bind a non-style SVG attribute to a MotionValue directly).
- `ClotheslineCard.tsx` — per-card pendulum swing: every card reads the
  *same* shared drag-velocity signal, but through its own spring with a
  tiny index-seeded stiffness/damping multiplier, which is what reads as
  neighbours swinging slightly out of sync rather than in lockstep. Also
  owns the tap-wobble-then-open gesture and the new-card drop-in
  (`initial={{ y: -40, opacity: 0 }}` on mount — this fires for *any*
  freshly-mounted card, including every card on a normal page load, not
  only ones added live in-session; that's an intentional simplification,
  not a bug).
- `Clothesline.tsx` — orchestrates the above, plus the tap → "unclip and
  grow" (`layoutId` shared-layout transition) → flip-to-back-face
  (`rotateY` on two `backfaceVisibility: hidden` stacked faces) detail
  view, and the swipe-down-to-close gesture. Respects
  `useReducedMotion()` throughout (no springs/swing/flip — plain
  position/opacity, instant final state).
- **Card tap uses Motion's `onTap`, not a native `onClick`.** A plain
  `onClick` on an element nested inside a `drag="x"` ancestor still fires
  on mouseup regardless of how far the pointer moved (that's the DOM
  click spec, not a Motion quirk), so dragging the track would also "tap"
  whatever card ended up under the pointer. `onTap` is Motion's own
  gesture and is correctly cancelled once the ancestor's drag gesture
  claims the pointer. Found by testing an actual drag, not by reading the
  code — worth remembering if a future tap-target inside the draggable
  track starts misfiring.
- `PolaroidCard.tsx` (front) / `ItemDetailCard.tsx` (back) — one retailer
  only (the sketch's two-retailer back face was a multi-store-era
  leftover; superseded by the pivot). Sale price: original struck
  through → sale price in red, e.g. "£100 → £49".

**The peg + sale indicator are inline SVG/CSS in `ClotheslineCard.tsx`**
(a small circle+stem, plus a solid dot badge), not `<img>`-referenced
files. An earlier version used standalone doodle SVGs in
`public/doodles/` loaded via `<img>`, which turned out fragile for two
reasons worth remembering if that pattern comes back:
- **`currentColor` doesn't work on an `<img src="...svg">`** — it
  renders in its own isolated document and can't inherit `color` or CSS
  variables from the embedding page, so a colour has to be hard-coded
  into the SVG file itself.
- **XML comments forbid a literal `--` anywhere in their content** — an
  `<img>`-referenced SVG is parsed as strict XML (unlike inline SVG in
  HTML, which is lenient), so a comment mentioning a CSS custom property
  like `--color-sale` silently breaks the *entire file* into a
  broken-image icon, with no console error and a normal 200 response.

Inline SVG (written directly in JSX, as the peg now is) doesn't have
either problem, since it's part of the same document.

## Why the look changed from paper/handwritten to modern/techy

The first design pass built a hand-drawn "paper journal" aesthetic:
cream dot-grid background, a handwritten heading font (Caveat), rust-red
sale colour, small hand-drawn SVG doodles for the peg/sale-sticker. The
owner reviewed it against a Pinterest reference
(`docs/design/pinterest-cards.png`) and asked for a full pivot: clean
white cards, a thin grey line instead of hand-drawn linework, a
geometric sans headline font (Sora), a lavender accent, generous rounded
corners and soft shadows — "modern and techy, no longer scrapbooky and
handmade." The clothesline *structure* (cards hanging from pegs on a
draggable, sagging line) was kept — the reference itself uses the same
layout idea — only the visual tokens and the peg/sticker icons changed.
If you're looking at a commit before this pivot, the component
structure is the same; only `globals.css`'s token values, the heading
font, and `ClotheslineCard.tsx`'s peg markup differ.

## Why store discovery (SerpApi) was removed

It was fully built once (`src/lib/discover/`, an `/item/[id]` detail page,
an `api_usage` table to budget the 250/month free-plan calls) and then
deleted after real-world testing exposed a problem no amount of query
engineering could fix: re-running the *identical* SerpApi search twice in
a row, back to back, with caching disabled, returned correctly
brand-matched results once and completely unrelated products (wrong
brand, wrong category entirely) the next time. Google's own Shopping
ranking is simply inconsistent for a product without a lot of shopping
volume — not something a better query string, a brand-match filter, or a
GTIN lookup can reliably paper over. Given that, the owner chose to drop
"find it elsewhere" and keep the app to what it does reliably: track the
one link you paste. If this is ever revisited, `git log` has the full
history (including the three successive attempted fixes and what each one
actually found) under commits touching `src/lib/discover/`.

## Things worth knowing before touching this

- **RLS does the real access control.** Server Actions and data-access
  functions also filter by `user_id` where practical, but that's defense
  in depth — the Postgres policies in `supabase/migrations/*_rls.sql` are
  what actually stop one user reading another's data.
- **The cron job is the one place that deliberately bypasses RLS**, via
  `src/lib/supabase/admin.ts` (service-role key) — it has to see every
  user's active items in one run, with no signed-in user to scope to.
  Guarded by a `CRON_SECRET` bearer-token check in the route itself, not
  by RLS.
- **`last_alerted_best_price` is seeded at add-time** to the price first
  read (or when typed in by hand later, via `seedBaselinePriceIfUnset`)
  — per the spec's own wording ("...or the price when you added it").
  Without this the very first price check would have nothing to compare
  against and could never detect a drop, since this column otherwise only
  updates when an alert actually fires.
- **A failed digest email never loses the alert.** `createAlert` happens
  before `sendEmail` is attempted, and the two are independent — the
  alert is still visible in the in-app banner either way. Caught one real
  bug this way during testing: `RESEND_FROM_EMAIL ?? "onboarding@resend.dev"`
  silently sent with an empty `from` address, because an unset env var
  loaded from `.env.local` is an empty string, not `undefined`, and `??`
  only falls back on nullish values — fixed to `||` (see `src/lib/email/resend.ts`
  and the same pattern in `src/app/layout.tsx`'s `metadataBase`).
- **SSRF guard (`src/lib/security/ssrf.ts`) validates the URL being
  fetched, not where it might redirect to afterwards** — `fetch`'s
  `redirect: "follow"` doesn't re-check each hop. Flagged as a known
  limitation in that file; fine for this app's threat model, worth
  revisiting if it's ever exposed beyond friends and family.
- **Sale detection is a heuristic**, same as the spec itself calls out:
  it only fires when a store's structured data actually exposes an
  original/list price or a sale-tagged `priceSpecification`/OG tag.
