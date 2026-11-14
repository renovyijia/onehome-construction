# OneHome Construction · 亿居工程 — website

Bilingual (English / 简体中文) Hugo site for **onehomeconstruction.com**.
Custom theme, no third-party Hugo theme.

```
hugo server            # preview at http://localhost:1313
hugo --gc --minify     # production build → ./public
```

## Where things live

| What | File |
|---|---|
| Phone, WeChat, email, hours, insurance, **service areas** | `data/business.yaml` (single source of truth) |
| Project photos + captions (EN/ZH) + categories | `data/projects.yaml` + `assets/images/projects/` |
| Page text — English | `content/en/…` |
| Page text — Chinese | `content/zh/…` (same file names as English) |
| Button / UI labels | `i18n/en.yaml`, `i18n/zh.yaml` |
| Colours, fonts, layout | `assets/css/main.css` (tokens at the top) |
| Logos | `static/brand/` (SVG traced from the new logo, colour `#31200C` on `#E6DED3`) |
| Site settings (form endpoint, GA4, Instagram feed, AI chat) | `hugo.toml` → `[params]` |

### Add a project photo
1. Put the image in `assets/images/projects/` (use a descriptive file name, e.g. `underpinning-markham-2026.jpg`).
2. Add a line to `data/projects.yaml` with `file`, `cat`, `en` and `zh` captions. Hugo resizes and converts it to WebP automatically.

### Add a service page
Create `content/en/services/<slug>.md` **and** `content/zh/services/<slug>.md` (copy an existing one).
Front matter drives the page: `includes`, `process`, `faqs`, `projectCats`, `image`.

## Language behaviour
* English at `/`, Chinese at `/zh/`. Every page links to its translation (`hreflang`).
* First visit only: browsers set to Chinese are sent to the `/zh/` version of the same page. The choice is remembered, and the 中文/EN toggle always overrides it.
* English pages lead with **phone (647) 978-3136**. Chinese pages lead with **WeChat okf2680okf**. Both have the quote form.

## SEO & AI-SEO
* Unique title/description per page, canonical URLs, `hreflang` (en-CA / zh-Hans / x-default), Open Graph + Twitter cards.
* schema.org JSON-LD on every page: `GeneralContractor` (areas served, contact, sameAs), `WebSite`, `WebPage`, `BreadcrumbList`, `Service` on service pages, `FAQPage` wherever there are FAQs.
* `sitemap.xml` (per language), `robots.txt` that explicitly allows search and AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended …).
* **`/llms.txt`** and **`/llms-full.txt`** (+ `/zh/…`): plain-text summaries for AI assistants.
* **`/knowledge.json`** (+ `/zh/knowledge.json`): structured facts, services, process, FAQ and support guidelines.

## Future AI customer support
The site already publishes everything a support bot needs (`/knowledge.json`, `/llms-full.txt`).
To add a chat widget, paste the vendor snippet into `hugo.toml`:

```toml
[params.chat]
  enable = true
  embed = '''<script src="https://…your-chat-vendor…"></script>'''
```

Point the bot at `https://onehomeconstruction.com/knowledge.json` (EN) and `/zh/knowledge.json` (ZH) as its knowledge source.
Because both are generated from the site content, the bot stays in sync whenever the site changes.

## Social feeds
* **Facebook**: the official Page Plugin shows the latest posts automatically (lazy-loaded).
* **Instagram**: Instagram has no free official feed embed. Create a free feed for `@yijuconstruction` at [behold.so](https://behold.so) and paste the feed ID into `hugo.toml` → `beholdFeedId`. Until then the site shows a photo card linking to the profile.

## Deploying
1. Create a GitHub repo for this folder and push to `main`.
2. Repo → Settings → Pages → Source: **GitHub Actions** (workflow in `.github/workflows/deploy.yml`).
3. Custom domain `onehomeconstruction.com` (`static/CNAME` is already included). DNS at your registrar:
   * `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   * `CNAME` `www` → `<your-github-username>.github.io`
4. Tick **Enforce HTTPS** once the certificate is issued.
5. Submit `https://onehomeconstruction.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

## Moving from onehomerenovation.ca
**Best:** set up a **301 domain forward** at the registrar of onehomerenovation.ca to `https://onehomeconstruction.com` (path forwarding on). A 301 passes your existing Google ranking to the new domain.
**If the old domain must stay on GitHub Pages:** replace the contents of the old `gh-pages` branch with `redirect-old-site/` (index.html, 404.html, CNAME). It redirects every old URL to the same path on the new domain. Pages hosting can't send a true 301, though, so registrar forwarding is better.
Then in Google Search Console, use **Change of Address** from the old property to the new one.

## Checklist before launch
- [ ] In Formspree (form `mgvjenzo`), change the notification email to **onehomeconstruction2020@gmail.com**.
- [ ] Optional: drop a WeChat QR image at `assets/images/wechat-qr.png`. It appears in the WeChat pop-up automatically.
- [ ] Optional: add a GA4 ID in `hugo.toml` (`ga4`). Calls, WeChat opens and form submissions are tracked as events.
- [ ] Update the Instagram bio link from onehomerenovation.ca to onehomeconstruction.com.
- [ ] Update Google Business Profile: name, website, categories (General contractor, Foundation contractor).
