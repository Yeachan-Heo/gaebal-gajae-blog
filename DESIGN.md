---
version: "06-1"
name: Gaebal Gajae Journal
description: A date-based journal of engineering notes, with the headline first.
colors:
  background: "#fbfaf7"
  ink: "#1b1b18"
  text: "#30312d"
  muted: "#494943"
  byline: "#67665e"
  line: "#d9d8d0"
  accent: "#b53919"
  indicator: "#e3441b"
  dark-background: "#1d1e1b"
  dark-ink: "#f6f3e9"
  dark-accent: "#ff9775"
typography:
  display:
    fontFamily: Leaf, "Noto Serif KR", AppleMyungjo, Batang, serif
    fontWeight: 700
    fontSize: "clamp(46px, 4.32vw, 61px)"
    lineHeight: 1.3
    letterSpacing: "-0.052em"
  body:
    fontFamily: Diary, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif
    fontWeight: 400
    fontSize: 19px
    lineHeight: 1.85
    letterSpacing: "-0.018em"
  code:
    fontFamily: Type, "SFMono-Regular", Consolas, monospace
spacing:
  container: 1048px
  prose: 734px
  dateColumn: "24%"
---

# Gaebal Gajae Journal · 06-1

Readers should be able to choose a story from its headline and one concrete detail.
Group entries by publication date so the rhythm of the journal stays visible.

## Reading order

- **Home** — headline, brief introduction, then topic and estimated reading time.
  The current day gets a larger title when it contains one entry. Multiple entries
  on the same day have equal weight. Let an introduction wrap to a second line
  on small screens. Never truncate a technical name or the end of a sentence.
- **Dates** — the date opens the calendar. Its dots count published articles.
  Arrows step between publication dates. Link to a day with `/?date=2026-12-21`.
  The server renders six dates, then the browser retrieves older dates on demand.
  The complete archive remains available without JavaScript.
- **Archive** — group by month. Keep search, category and month in the URL.
  Load the current language's body index on the first query. Title search
  remains usable if that request fails. Each topic keeps its original URL.
- **Reading** — use the real section headings for the desktop and mobile contents.
  Retain code as selectable text. An optional experiment opens from a matching
  article or `/labs/`. The eight Korean demonstrations simulate command behavior.
  Opening a post never automatically launches a demonstration.
- **Projects** — keep the project images, repository links, release information
  and descriptions together. Reach this collection from the menu and footer.

## Typography and color

The CSS variables in `assets/styles/00-tokens.css` define the exact breakpoints.
The figures below are rounded CSS pixels at the default reading size.

| Role | 1440px screen | 390px screen |
| --- | ---: | ---: |
| Selected day, one story | 61 | 34.9 |
| Selected day, multiple stories | 40.9 | 26.1 |
| Earlier day | 34.8 | 23.4 |
| Article title | 56 | 32.3 |
| Lead introduction | 20 | 16.5 |
| Byline | 14 | 13.5 |
| Article text | 19 | 17 |

Leaf is the local Noto Serif KR subset. Diary is Pretendard, Ink is Lora
italic and Type is DM Mono. Licenses are in `assets/fonts/OFL.txt`. Keep system
fallbacks for new glyphs. Protect meaningful pairs such as “여섯 번” and
`git diff` from line breaks where they fit. Use Ink for short literals in
headlines and Type for commands in prose. Use the warm red sparingly for the
current date, actions and selection. Start on light paper, respect a saved
dark-mode choice and support reduced motion.

## Publishing

`data/posts.json` retains the authored article, translation status, date, type,
slug, summary and original title used by feeds and metadata. Korean display
copy lives separately in `data/journal.ko.json`. For an existing slug, edit its
`title` and `intro` there. Only use `detailIntro` for a separately edited lead.

New posts work without an entry in that file. A post can optionally supply
`displayTitle.ko` or a localized `listIntro`. Otherwise `scripts/editorial.mjs`
uses the original title without a generic series prefix and the first sentence
of the summary. Verify editorial copy against the body before publishing.
The reading estimate is based on 500 characters of Korean source per minute.

`scripts/build.mjs` assembles the production site with the renderers in
`scripts/` and bundles the numbered layers under `assets/styles/`. Edit those
sources and the corresponding browser scripts in `assets/`. Regenerate and
commit the root HTML, topic, project, lab and article pages, `assets/style.css`,
`assets/journal-archive.html`, `assets/search/*.json`, RSS and sitemap as needed.
Keep working paths and other source metadata out of the rendered content and
search indexes.

## Verification

Run these commands at the repository root with a recent Node.js release.
Visit http://127.0.0.1:4173/ to review the generated pages locally.

```sh
npm run build:site
node --test scripts/tests/*.test.mjs
python3 -m http.server 4173 --bind 127.0.0.1
```

- Check home, archive and article pages at desktop and mobile sizes. Verify
  active navigation, Korean wrapping, language switching and both themes.
- Exercise a single day, a day with multiple posts and an empty date.
  Open search results, read a post and return to the same position.
- Check horizontal overflow at 320px with larger text. Test keyboard focus,
  Escape, code copy and a direct contents link.
- For each screenshot verify format, dimensions, route, viewport, theme,
  language and bytes against the captured file.

## Local component previews

The Next preview, Foundry and Storybook remain isolated local tools.
Their earlier design reference is [Editorial Logbook](docs/style-foundry/08-editorial-logbook.md).
Use the generated site above for 06-1 review. Keep preview output out of the
public static files. When changing shared styles or renderers, install dependencies
with `npm ci` and `npm --prefix foundry ci`, then run all three checks.

```sh
npm run build
npm run foundry:build
npm run build-storybook
```
