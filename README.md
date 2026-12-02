# 9e Léger Uniform Guide

Website of the uniform guide of the 9e Léger, with member accounts, members-only sections and in-page editing.

- `site/` — the static website, published by Cloudflare Pages (project `9e-legere`) on every push to `main`.
  Build command: `sed -i "s/__V__/$(echo $CF_PAGES_COMMIT_SHA | cut -c1-8)/g" site/index.html`; output directory: `site`.
  Response headers are set in `site/_headers`. The custom domains 9e-legere.com and www.9e-legere.com are attached to the
  Pages project; DNS is served by Cloudflare.
- `supabase/` — database schema, squads list and multilingual e-mail templates.
- `test/` — browser tests against an in-memory stand-in for Supabase.

Content is stored in the Supabase database, not in this repository. Members-only content (`seed.json`, evidence images) must never be committed.
