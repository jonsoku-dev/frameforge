# Frameforge documentation site

Run these commands from `website/` with Node.js 24 or later.

```sh
npm ci
npm run build
npm run serve
```

Open `http://localhost:3000/frameforge/` to preview the production build and switch among English, Korean, and Japanese. For live editing, run `npm start -- --locale ko` or replace `ko` with the locale you want to edit.

The English pages are in `docs/`. Korean and Japanese pages are in `i18n/<locale>/docusaurus-plugin-content-docs/current/`. Keep their filenames aligned and update the corresponding translations when you change a page.

GitHub Actions builds the site on pull requests that touch `website/` and publishes the production build to GitHub Pages on pushes to `main`. The repository's Pages source is GitHub Actions.
