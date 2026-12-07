# Frameforge documentation site

Run these commands from `website/` with Node.js 24 or later.

```sh
npm ci
npm run build
npm run serve
```

Open `http://localhost:3000/frameforge/` to preview the production build and switch among English, Korean, and Japanese. For live editing, run `npm start -- --locale ko` or replace `ko` with the locale you want to edit.

## Edit documentation

Edit the source Markdown in its repository location. The site reads the tracked documentation directly, including `docs/`, `skills/`, `examples/`, and the top-level project policies. The English overview, quickstart, and Grok Build guide are in `website/docs/`. Localized Markdown mirrors the repository paths under `website/i18n/<locale>/docusaurus-plugin-content-docs/current/`. When you edit a document, update its localized copies and retain its published heading IDs. The translated overview, quickstart, Grok Build guide, and document index stay available in all three languages. When a reference translation falls behind, remove its locale copy so the site serves the current source page. The test checks for missing entry points and orphaned translations.

Use relative Markdown links between repository files. The site resolves links to published documents and links to GitHub for code, license files, and sample directories. Update `repository-docs.mjs` and the sidebar if you add a new documentation directory.

Run `npm test` to check locale coverage and link rewriting. GitHub Actions builds the site on pull requests that change Markdown or the site source. It publishes the production build to GitHub Pages on matching pushes to `main`.
