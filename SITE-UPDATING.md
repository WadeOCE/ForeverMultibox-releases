# Updating the website

The site is the files in `docs/`, served by GitHub Pages at
https://wadeoce.github.io/ForeverMultibox-releases/ . It is the main landing page: link YouTube, Discord,
CurseForge, Wago and other profiles here.

After any change, run the checker from the repo folder:

```
py tools/check_site.py docs
```

It checks every local link and `#anchor`, that each page is well-formed, that `videos.json` and every
JSON-LD block parse, and that the FAQ's JSON-LD matches the visible questions and answers.

It also fails if any file in `docs/assets` is over 300 KB, or if everything the home page can load from
the site (all image sizes counted) is over 2.5 MB.

## Pictures and painted backgrounds

Everything in `docs/assets/art` and `docs/assets/img` is made by one script from the sources on the owner's
PC (paintings, brand crest, gameplay clips):

```
py tools/make_images.py
```

- The four painted backgrounds are fixed "slots": `art/bg-ridge.webp` (top of every page), `bg-forge`
  (the "One player. Five windows." story), `bg-road` ("What it does") and `bg-tavern` ("Start today"), each with an
  `-800` phone size. To change a painting, replace the PNG in the source folder named at the top of the
  script and run it again: no page needs editing. If a painting is missing the script builds the slot from
  a blurred gameplay still instead.
- `art/og.jpg` is the share picture (1200 x 630) used by every page.
- Gameplay stills: only our own team. No login screen or account email, no chat lines with other players'
  names (crop them out), no Blizzard logos, and never clip 12 (another player's nameplate).
- The home page motion (hero tilt, the short pinned story on desktop / lit-up step cards on phones, embers)
  is in `assets/home.js`; reveals and the top bar in
  `assets/site.js`. When a mouse-wheel or touch scroll on the home page stops a little short of the next
  section start (or the next story step on desktop), `home.js` glides forward to it, only in the
  direction you scrolled and never back. Do not use CSS scroll-snap here: Chrome's "proximity" snap
  pulled small scrolls back to the section start. Nothing scrolls by itself. With "reduce motion" switched on, or without JavaScript, every page is a plain page
  with the same text in the same order.

## Add a new video (one line)

Open `docs/videos.json` and add one line at the **top** of the `videos` list (newest first):

```
{ "id": "VIDEO_ID", "kind": "short", "date": "2026-12-19", "title": "Short title for the site" },
```

- `id` is the 11 characters after `watch?v=` or `shorts/` in the YouTube link.
- `kind` is `short` or `long`.
- `title` is shown under the picture. Keep it short, and **don't use character or account names** (write
  "the follower" instead).
- Leave out any video that shows a real name, a guild name, or a 1.82 launcher pressing Enter World.

The home page shows the first 9 (change `data-count="9"` in `index.html` to show more). Pictures load as
small images from `img.youtube.com` and link to youtube.com, so the page stays light.

## Add Instagram (when the handle is known)

The slot is ready but hidden. Search for `INSTAGRAM SLOT`:

- `docs/index.html`, the Follow row: replace the whole comment with
  `<a class="btn alt" href="https://www.instagram.com/HANDLE/">Instagram</a>`
- each page footer (`index`, `guide`, `allowed`, `faq`, `press`): replace `<!-- INSTAGRAM SLOT -->` with
  ` · <a href="https://www.instagram.com/HANDLE/">Instagram</a>`
- optionally add `"https://www.instagram.com/HANDLE/"` to `sameAs` in the JSON-LD of `docs/index.html`.

Not on the site yet (not approved): Ko-fi, TikTok.

## New add-on version

1. `index.html`: the version line, the Download button text, and `softwareVersion` / `dateModified` in the
   JSON-LD.
2. `faq.html`, `guide.html` (the "Written for" line) and `press.html` (Current version).
3. Check every claim against the add-on's README and CHANGELOG. Never say Blizzard approved it. Keep
   "one key press = one action in one window, no broadcasting".
4. If you change any FAQ question or answer, rebuild its JSON-LD: `py tools/faq_jsonld.py docs/faq.html`.
5. Update `<lastmod>` in `docs/sitemap.xml` for the pages you changed. Run the checker.

## Moving to forevermultibox.com (prepared, not applied)

Buying the domain is the owner's step. Do these in order; the site keeps working on the github.io address the
whole time, and GitHub redirects the old address to the new one once the domain is live.

**1. Verify the domain on GitHub first** (stops anyone else from using it on GitHub Pages).
GitHub > your profile picture > Settings > Pages > **Add a domain** > `forevermultibox.com`. GitHub shows a
TXT record to add, like:

| Type | Host / name | Value |
|---|---|---|
| TXT | `_github-pages-challenge-WadeOCE` | (the code GitHub shows) |

Add it at the registrar, wait a few minutes, then press **Verify**.

**2. DNS records at the registrar** (delete any other A, AAAA or CNAME records for `@` and `www`, such as the
registrar's parking page; don't use a `*` wildcard record):

| Type | Host / name | Value |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| AAAA | `@` | `2606:50c0:8000::153` |
| AAAA | `@` | `2606:50c0:8001::153` |
| AAAA | `@` | `2606:50c0:8002::153` |
| AAAA | `@` | `2606:50c0:8003::153` |
| CNAME | `www` | `wadeoce.github.io.` |

(Some registrars want the CNAME value without the final dot.)

**3. Tell GitHub Pages.** Repo `WadeOCE/ForeverMultibox-releases` > Settings > Pages > Custom domain:
`forevermultibox.com` > Save. This adds a file `docs/CNAME` containing one line:

```
forevermultibox.com
```

Wait for the DNS check to pass, then tick **Enforce HTTPS** (the certificate can take up to an hour or so).
`www.forevermultibox.com` then redirects to `forevermultibox.com`.

**4. Flip the canonical addresses** (one command, from the repo folder, in Git Bash):

```
sed -i 's#https://wadeoce.github.io/ForeverMultibox-releases/#https://forevermultibox.com/#g' docs/*.html docs/sitemap.xml docs/robots.txt
py tools/check_site.py docs
```

Every canonical, Open Graph and JSON-LD address uses that one prefix, so nothing else needs changing.
Commit and push.

**5. Search engines.** Add `forevermultibox.com` in Google Search Console (and Bing Webmaster Tools) and
submit `https://forevermultibox.com/sitemap.xml`. Until the custom domain is live, `robots.txt` in `docs/`
isn't read by search engines (they only read it at the root of a host, and `wadeoce.github.io/robots.txt`
isn't ours), so submit the sitemap by hand in Search Console for the github.io address if you want it
indexed sooner.

**6. Update the links that point here:** YouTube channel links and descriptions, Discord, CurseForge and
Wago project pages, the GitHub README.
