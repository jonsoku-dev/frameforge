import {docsInclude, repository, repositoryLinks} from './repository-docs.mjs';

/** @type {import('@docusaurus/types').Config} */
export default {
  title: 'Frameforge',
  url: 'https://jonsoku-dev.github.io',
  baseUrl: '/frameforge/',
  organizationName: 'jonsoku-dev',
  projectName: 'frameforge',
  trailingSlash: true,
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  onDuplicateRoutes: 'throw',
  markdown: {
    format: 'detect',
    hooks: {onBrokenMarkdownLinks: 'throw'},
  },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ko', 'ja'],
  },
  presets: [
    ['classic', {
      docs: {
        path: '..',
        routeBasePath: '/',
        include: docsInclude,
        exclude: [],
        beforeDefaultRemarkPlugins: [repositoryLinks],
        sidebarPath: './sidebars.mjs',
      },
      blog: false,
      pages: false,
      theme: {customCss: './src/css/custom.css'},
    }],
  ],
  themeConfig: {
    navbar: {
      title: 'Frameforge',
      items: [
        {type: 'doc', docId: 'docs/README', label: 'Documentation'},
        {type: 'localeDropdown', position: 'right'},
        {href: repository, label: 'GitHub', position: 'right'},
      ],
    },
  },
};
