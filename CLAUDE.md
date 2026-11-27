# Wishlist

A phone-first web app: paste one product link, we find it at other stores,
show every price with the best one highlighted, watch for price drops, and
give you a shareable list. Personal project for friends and family, UK
first. Full product spec: [docs/SPEC.md](docs/SPEC.md).

**Build status:** Step 1, "Foundation", is done — project scaffold, auth,
Supabase schema/RLS, and the paste-link → extract → save-item flow with a
plain `/wishlist` + `/archive` UI. Not yet built (see docs/SPEC.md §7 for
the full order): SerpApi multi-store discovery, daily price-tracking cron,
sharing, email alerts, and the design pass.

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
                                 affect the URL (still /wishlist, /archive)
      layout.tsx                 nav + sign-out, re-checks the session
      wishlist/{page,actions}.tsx
      archive/{page,actions}.tsx
  components/                   small, presentational; call server actions,
                                 never touch the DB directly
    auth/                        SignInForm, SignOutButton
    PasteBox.tsx, ItemCard.tsx, NoteEditor.tsx, ManualPriceInput.tsx
  lib/
    supabase/                    client.ts (browser), server.ts (SSR),
                                  middleware.ts (cookie refresh, used by
                                  proxy.ts), auth.ts (getCurrentUser /
                                  requireUser via getClaims()),
                                  database.types.ts
    db/                           data access layer (items/listings/
                                  priceHistory) — the only code that talks
                                  to Supabase tables; swap the design
                                  without touching this
    extract/                      product extraction, pure + unit-tested:
                                  jsonld.ts -> opengraph.ts -> <title>
                                  fallback (index.ts ties them together).
                                  fetchPage.ts is kept separate (imports
                                  server-only, which breaks under Vitest)
    security/ssrf.ts              blocks non-http(s) / private-network URLs
  proxy.ts                        refreshes the auth cookie every request;
                                  redirects signed-out users off protected
                                  routes (defense in depth: every action
                                  and the (authenticated) layout also
                                  re-check the session themselves)
supabase/migrations/              3 SQL files: schema, RLS, profile trigger
  — run by hand via the Supabase SQL editor (no CLI required)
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
  role (used starting with the SerpApi step) can touch it.
- **SSRF guard (`src/lib/security/ssrf.ts`) validates the URL being
  fetched, not where it might redirect to afterwards** — `fetch`'s
  `redirect: "follow"` doesn't re-check each hop. Flagged as a known
  limitation in that file; fine for this app's threat model, worth
  revisiting if it's ever exposed beyond friends and family.
- **Sale detection is a heuristic**, same as the spec itself calls out:
  it only fires when a store's structured data actually exposes an
  original/list price or a Facebook-style `product:sale_price` meta tag.
