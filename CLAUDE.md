# Wishlist

A phone-first web app: paste one product link, we find it at other stores,
show every price with the best one highlighted, watch for price drops, and
give you a shareable list. Personal project for friends and family, UK
first. Full product spec: [docs/SPEC.md](docs/SPEC.md).

**Build status:** Steps 1–2 are done — project scaffold, auth, Supabase
schema/RLS, the paste-link → extract → save-item flow, and SerpApi
multi-store discovery with a `/wishlist` list (every store shown, best
price highlighted) + `/item/[id]` detail page (remove/add store) +
`/archive`. Not yet built (see docs/SPEC.md §7 for the full order): daily
price-tracking cron, sharing, email alerts, and the design pass.

## Stack

| Part | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS v4 |
| Database + auth | Supabase (Postgres, Google OAuth + email magic link, RLS) |
| Page reading | Plain `fetch` + `cheerio` (no headless browser) |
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
    page.tsx                    landing / sign-in (/)
    actions.ts                  sign-out server action
    auth/callback/route.ts      OAuth + magic-link code exchange
    (authenticated)/            route group sharing one layout, doesn't
                                 affect the URL (still /wishlist, /archive,
                                 /item/[id])
      layout.tsx                 nav + sign-out, re-checks the session
      wishlist/{page,actions}.tsx
      archive/{page,actions}.tsx
      item/[id]/{page,actions}.tsx  detail page: all stores, remove a
                                  wrong one, "add another store" by hand
  components/                   small, presentational; call server actions,
                                 never touch the DB directly
    auth/                        SignInForm, SignOutButton
    PasteBox.tsx, AddStoreForm.tsx, ItemCard.tsx, NoteEditor.tsx,
    ManualPriceInput.tsx
  lib/
    supabase/                    client.ts (browser), server.ts (SSR),
                                  middleware.ts (cookie refresh, used by
                                  proxy.ts), auth.ts (getCurrentUser /
                                  requireUser via getClaims()), admin.ts
                                  (service-role client, api_usage only),
                                  database.types.ts
    db/                           data access layer (items/listings/
                                  priceHistory/apiUsage) — the only code
                                  that talks to Supabase tables; swap the
                                  design without touching this
    extract/                      product extraction, pure + unit-tested:
                                  jsonld.ts -> opengraph.ts -> <title>/
                                  URL-slug fallback (index.ts ties them
                                  together). fetchPage.ts is kept separate
                                  (imports server-only, which breaks under
                                  Vitest)
    discover/                     SerpApi Google Shopping: parse.ts (pure,
                                  unit-tested), serpapi.ts (network call),
                                  discoverAdditionalStores.ts (orchestrates
                                  the search + saves up to 5 listings,
                                  never throws — a failed search just means
                                  fewer stores found)
    addStore/extractListingFromUrl.ts  the validate->fetch->extract
                                  pipeline shared between "paste one link"
                                  (new item) and "add another store"
                                  (existing item)
    security/ssrf.ts              blocks non-http(s) / private-network URLs
    format.ts                     formatPrice() — shared by ItemCard and
                                  the item detail page
  proxy.ts                        refreshes the auth cookie every request;
                                  redirects signed-out users off protected
                                  routes (defense in depth: every action
                                  and the (authenticated) layout also
                                  re-check the session themselves)
supabase/migrations/              4 SQL files: schema, RLS, profile
  trigger, try_increment_api_usage() — run by hand via the Supabase SQL
  editor (no CLI required)
```

## Commands

```
npm run dev      # start the dev server
npm run build    # production build (also type-checks everything)
npm run lint     # ESLint
npm run test     # Vitest — the extraction module's unit tests
```

## Things worth knowing before touching this

- **RLS does the real access control.** Server Actions and data-access
  functions also filter by `user_id` where practical, but that's defense
  in depth — the Postgres policies in `supabase/migrations/*_rls.sql` are
  what actually stop one user reading another's data.
- **`api_usage` has RLS enabled with zero policies.** Only the service
  role touches it, via `try_increment_api_usage()` — a single atomic
  "insert or increment, but only below the limit" SQL function, so there's
  no read-then-write race between checking the monthly cap and counting a
  call. Called from `src/lib/db/apiUsage.ts`.
- **SerpApi costs exactly one call per add.** `discoverAdditionalStores`
  deliberately doesn't make a second per-store "get direct link" call
  (SerpApi's API supports one) to stay within the 250/month free plan —
  see the comment in `src/lib/discover/parse.ts` for the response-shape
  trade-off that follows from that.
- **Google Shopping's own ranking is noisy, not just the query text.**
  Confirmed by re-running the identical query back to back with caching
  off: correctly brand-matched once, unrelated products the next time.
  `buildSearchQuery.ts` avoids the query patterns that are *reliably*
  bad (a bare GTIN as the whole query — the spec's barcode-first idea
  doesn't actually work against this search endpoint), but the real
  safeguard is `filterPlausibleOffers.ts`, which drops any discovered
  offer whose own title doesn't mention the known brand — validating
  results rather than trusting Google's ranking to be deterministic.
  The spec's own "Not the same item?" removal button is still there for
  whatever slips through (e.g. a wrong product from the *same* brand).
- **SSRF guard (`src/lib/security/ssrf.ts`) validates the URL being
  fetched, not where it might redirect to afterwards** — `fetch`'s
  `redirect: "follow"` doesn't re-check each hop. Flagged as a known
  limitation in that file; fine for this app's threat model, worth
  revisiting if it's ever exposed beyond friends and family.
- **Sale detection is a heuristic**, same as the spec itself calls out:
  it only fires when a store's structured data actually exposes an
  original/list price or a Facebook-style `product:sale_price` meta tag.
