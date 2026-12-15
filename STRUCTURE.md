# Applied AI Agent

The repository root is the single copy of the website. GitHub Pages builds the root of `main` and serves it at [appliedaiagent.ai](https://appliedaiagent.ai/). There is no build or copy step to run locally.

## Pages and assets

- `index.html` contains the homepage and short meeting request form.
- `contact/index.html` serves the standalone form at `/contact/`.
- `contact.html` and `work.html` redirect old bookmarks.
- `style.css` and `main.js` handle the shared layout, navigation and meeting request.
- `assets/daylight.js` paints the fluted glass on both pages. The reflections respond to the pointer and scrolling, and stay still when reduced motion is enabled.
- `assets/` contains fonts, artwork and the interactive scenes. `balloon.js` renders the floating hot air balloon and its three designs. Browsers without WebGL use the matching `balloon*.webp` images. `passage.js` draws the 15 TVs and handles steering. The whale stays inside the glass. The static image and lightweight poses are in `passage.webp` and `whale-poses.webp`.
- `trackrecord-pilot.html` is a separate standalone page. Keep its existing address.
- `CNAME` configures the custom domain.

## Local checks

From the repository root, run the following commands.

```sh
node --check main.js
node --check assets/daylight.js
node --check assets/balloon.js
node --check assets/passage.js
python3 -m http.server 8181 --bind 127.0.0.1
```

Test `/`, `/contact/`, and the legacy links. Move the mouse up on the opening screen or tap the balloon. Check that the burner lights before the balloon rises. Test rotation, design changes, pause and reduced motion. Check mouse, keyboard and touch steering for the whale. Verify that the meeting dialog opens and closes. Mock Formspree when testing submissions to avoid sending a real request.

## Publishing

When `style.css`, `assets/daylight.js` or `assets/share.png` changes, update its `?v=` value on both pages to the first eight characters of the new file’s SHA-256 hash. This keeps the browser from mixing new markup with cached styles or artwork.

Push reviewed changes to `main` and check the GitHub Pages deployment. The build excludes the product and documentation directories via `_config.yml`. Anyone can read the repository history, including files excluded from Pages. Store outreach records, backups and credentials outside the repository. Start with a fresh clone before publishing changes from a checkout that predates the cleanup.

Both meeting forms use the same Formspree endpoint. Manage submission notifications in Formspree and domain email forwarding in ImprovMX. Verify delivery to the intended inbox before adding an email link.
