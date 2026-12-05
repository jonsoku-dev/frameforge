const repository = 'https://github.com/jonsoku-dev/frameforge';

/** @type {import('@docusaurus/types').Config} */
export default {
  title: 'Frameforge',
  url: 'https://jonsoku-dev.github.io',
  baseUrl: '/frameforge/',
  organizationName: 'jonsoku-dev',
  projectName: 'frameforge',
  trailingSlash: true,
  onBrokenLinks: 'throw',
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ko', 'ja'],
  },
  presets: [
    ['classic', {
      docs: {
        routeBasePath: '/',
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
        {type: 'docSidebar', sidebarId: 'guide', label: 'Guide'},
        {type: 'localeDropdown', position: 'right'},
        {href: repository, label: 'GitHub', position: 'right'},
      ],
    },
  },
};
