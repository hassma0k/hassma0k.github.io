# hassma0k.github.io

Short booking links for the Chalets app: `https://hassma0k.github.io/?c=<code>` forwards to `https://hassma0k.github.io/chalets-site/c/<code>`.
Managed from the private Chalets app repo (src/domain/slug.ts). Without a code, the home page lists all apps, because Google takes the name of the whole site from it. Keep the script at the top of `index.html`. The home page and `/guides/` are built by `Marketing campaign 2027-01/_build` on the owner's PC.

## No browser games here (owner decision, 23 Dec 2026)
Only landing, learn, support and legal pages with App Store buttons. Do not publish game builds to `<app>/play/`.
`<app>/play/index.html` is a small "get the app" page: installed apps share `play/?join=CODE` links, so keep that address and the code box.
Exception: `cfo/play/` stays, because Team Pass groups bought in the CFO Game app play in the browser.
Wallwise's free demo (its six free puzzles) is on https://hassma0k.itch.io/wallwise, linked from `wallwise/`; it is not hosted here. itch.io links back with `?from=itch-site`.
The removed builds are saved on the owner's PC in `Claude Code/GitHub Backup 2026-12-23`.

## App Store link tags and sitemaps
`node tools/store-tags.mjs` tags every App Store button with its page (`ct=site-...`) and writes the app folders' sitemaps. Run it after any generator rebuilds pages here, before you commit. For the other site repos: `node tools/store-tags.mjs ../fitt-site`.
Apple counts these links only after `PROVIDER_TOKEN` is filled in at the top of that file.
Posts link to a landing page with `?from=tiktok` (any short word); `from.js` puts that word on the page's App Store buttons.

## Google Search Console

`google60c8c85d76cc07a6.html` proves to Google that the owner controls this site. Do not delete or rename it: Search Console stops working without it.
