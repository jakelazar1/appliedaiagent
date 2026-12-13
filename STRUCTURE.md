# Applied AI Agent

The repository root is the single copy of the website. GitHub Pages builds the root of `main` and serves it at [appliedaiagent.ai](https://appliedaiagent.ai/). There is no build or copy step to run locally.

## Pages and assets

- `index.html` contains the homepage and short meeting request form.
- `contact/index.html` serves the standalone form at `/contact/`.
- `contact.html` and `work.html` redirect old bookmarks.
- `style.css` and `main.js` handle the shared layout, navigation and meeting request.
- `assets/` contains fonts, artwork and the interactive scenes. `sculpture.js` draws the orange sculpture. `passage.js` draws the 15 TVs and handles steering. The whale stays inside the glass. The static image and lightweight poses are in `passage.webp` and `whale-poses.webp`.
- `trackrecord-pilot.html` is a separate standalone page. Keep its existing address.
- `CNAME` configures the custom domain.

## Local checks

From the repository root, run the following commands.

```sh
node --check main.js
node --check assets/sculpture.js
node --check assets/passage.js
python3 -m http.server 8181 --bind 127.0.0.1
```

Test `/`, `/contact/`, and the legacy links. Check mouse, keyboard and touch steering. Verify that the meeting dialog opens and closes. Mock Formspree when testing submissions to avoid sending a real request.

## Publishing

Push reviewed changes to `main` and check the GitHub Pages deployment. The build excludes the product and documentation directories via `_config.yml`. Anyone can read the repository history, including files excluded from Pages. Store outreach records, backups and credentials outside the repository. Start with a fresh clone before publishing changes from a checkout that predates the cleanup.

Both meeting forms use the same Formspree endpoint. Manage submission notifications in Formspree and domain email forwarding in ImprovMX. Verify delivery to the intended inbox before adding an email link.
