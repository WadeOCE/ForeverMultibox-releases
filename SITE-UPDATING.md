# Updating the website

The site is the files in `docs/`, served by GitHub Pages at https://forevermultibox.com/ (`docs/CNAME`;
the old https://wadeoce.github.io/ForeverMultibox-releases/ address redirects there). It is the main landing page: link YouTube, Discord,
CurseForge, Wago and other profiles here.

After any change, run the checker from the repo folder:

```
py tools/check_site.py docs
```

It checks every local link and `#anchor`, that each page is well-formed, that `videos.json` and every
JSON-LD block parse, and that the FAQ's JSON-LD matches the visible questions and answers.

It also fails if any file in `docs/assets` is over 300 KB (a muted `.mp4`/`.webm` gameplay loop: 1.6 MB),
or if everything the home page can load from the site (all image sizes counted, the loop apart) is over 2.5 MB.

## Pictures, footage and motion (design E, the slideshow hero, 19 Dec 2026)

- `assets/img/ridge|forge|road|tavern-1080/1920.webp`: Sol's paintings (hero slides, the "Is it allowed?" and
  "Start today" bands, and the top of each inner page). `assets/img/five-windows*.webp`, `leader-window.webp`,
  `follower-*.webp`: our five-druid team. `assets/img/v/<video id>.webp`: sharp posters for the picked videos.
- `assets/footage/`: the best stills from every recording day (picked from `design-explore2/_footage/`, see
  its FOOTAGE.md for sources, crops and alt text), plus one muted loop (`loop-four-windows-gryphons`).
  Copy only files the pages use.
- `assets/art/og.jpg` is the share picture (1200 x 630) used by every page.
- `tools/make_images.py` still writes the old `art/bg-*` slots; the pages no longer use them.
- Gameplay stills: only our own team. No login screen or account email, no chat lines with other players'
  names (crop them out), no Blizzard logos, and never clip 12 (another player's nameplate).
- Motion: the hero slideshow (`assets/home.js`) advances by itself, pauses on hover/focus/off-screen, and
  never auto-advances with "reduce motion". The one gameplay loop shows its poster first, loads and plays
  only while on screen, and never starts by itself with "reduce motion" or Save-Data. Scrolling is plain
  native scrolling everywhere: no snap, no glide, no pinning.
- The top strip on every page ("Actively maintained. Version ... What's new · Report a bug") must show the
  same version and date as the home page's download line.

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

The home page shows the newest long video plus the Shorts listed in `data-picks` on `#videos` in
`index.html` (`data-count` = how many Shorts). A tile plays in the page (youtube-nocookie player, `player.js`).
Videos with a poster in `assets/img/v/` use it; others load their picture from `img.youtube.com`.

## Add Instagram (when the handle is known)

The slot is ready but hidden. Search for `INSTAGRAM SLOT`:

- each page footer (`index`, `guide`, `allowed`, `faq`, `press`), Follow column: replace `<!-- INSTAGRAM SLOT -->` with
  `<a href="https://www.instagram.com/HANDLE/">Instagram</a>`
- optionally add `"https://www.instagram.com/HANDLE/"` to `sameAs` in the JSON-LD of `docs/index.html`.

Not on the site yet (not approved): Ko-fi, TikTok.

## New add-on version

1. `index.html`: both version lines, both Download button texts, and `softwareVersion` / `dateModified` in the
   JSON-LD. Every page: the version and date in the top strip.
2. `faq.html`, `guide.html` (the "Written for" line) and `press.html` (Current version).
3. Check every claim against the add-on's README and CHANGELOG. Never say Blizzard approved it. Keep
   "One key press, one window at a time." (not "= one action": some keys do two things).
4. If you change any FAQ question or answer, rebuild its JSON-LD: `py tools/faq_jsonld.py docs/faq.html`.
5. Update `<lastmod>` in `docs/sitemap.xml` for the pages you changed. Run the checker.

## Moving to forevermultibox.com (done 19 Dec 2026: `docs/CNAME`, canonicals, sitemap and robots point there)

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
