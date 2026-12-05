# Third Party Notice {#제3자-고지}

Frameforge's independently written code is [MIT License](LICENSE). This document lists the third-party materials that come with the repository, the dependencies that you install, the external services that you use while running, and the licenses for their output. It is not legal advice. The basis for review is in [docs/legal/open-source-audit.md](docs/legal/open-source-audit.md).

Frameforge is an independent implementation not affiliated with Remotion. Remotion code is not included in the repository or dependencies.

## Third Party Materials Contained in the Repository {#저장소에-들어-있는-제3자-자료}

### LINE Seed 글꼴 `public/fonts/line-seed/` {#line-seed-글꼴-publicfontsline-seed}

| item | content |
| --- | --- |
| font | LINE Seed Sans, LINE Seed Sans KR, LINE Seed JP |
| copyright holder | LY Corp. (<https://seed.line.me/>) |
| license | SIL Open Font License 1.1. 전문은 `public/fonts/line-seed/OFL.txt` |
| Where to write | Studio screen font. The composition will not inherit this font. |

According to OFL, font files cannot be sold separately, and modified fonts cannot use that name if it has a reserved font name. This condition does not apply to videos and documents created with this font.

### home-made media {#직접-만든-미디어}

The video and GIF in `public/footage/` were created using FFmpeg test patterns (`testsrc2`, `mandelbrot`). It is not a third party work.

## dependency {#의존성}

This is a direct dependency that `npm ci` installs. Version and license read in `node_modules/<패키지>/package.json` (2026-10-20).

| package | version | license | type |
| --- | --- | --- | --- |
| `@radix-ui/react-scroll-area` | 1.4.0 | MIT | dependencies |
| `@radix-ui/react-separator` | 1.2.0 | MIT | dependencies |
| `@radix-ui/react-slider` | 1.6.1 | MIT | dependencies |
| `@radix-ui/react-slot` | 1.5.0 | MIT | dependencies |
| `class-variance-authority` | 0.7.1 | Apache-2.0 | dependencies |
| `clsx` | 2.1.1 | MIT | dependencies |
| `lucide-react` | 1.59.0 | ISC | dependencies |
| `react` | 19.3.0 | MIT | dependencies |
| `react-dom` | 19.3.0 | MIT | dependencies |
| `tailwind-merge` | 3.7.0 | MIT | dependencies |
| `@react-three/fiber` | 9.8.2 | MIT | devDependencies, an optional package of `<ThreeCanvas>` |
| `@tailwindcss/vite` | 4.3.3 | MIT | devDependencies |
| `@types/node` | 24.19.2 | MIT | devDependencies |
| `@types/react` | 19.3.0 | MIT | devDependencies |
| `@types/react-dom` | 19.3.0 | MIT | devDependencies |
| `@types/katex` | 0.16.7 | MIT | devDependencies |
| `@types/three` | 0.186.0 | MIT | devDependencies |
| `lottie-web` | 5.13.0 | MIT | devDependencies, `<Lottie>` written during execution |
| `tailwindcss` | 4.3.3 | MIT | devDependencies |
| `katex` | 0.18.10 | MIT | devDependencies, a formula renderer for `<Formula>`. Font files are from the KaTeX distribution (SIL OFL 1.1) |
| `three` | 0.186.1 | MIT | devDependencies, an optional package of `<ThreeCanvas>` |
| `tsx` | 4.23.15 | MIT | devDependencies |
| `typescript` | 5.9.3 | Apache-2.0 | devDependencies |
| `vite` | 8.3.4 | MIT | devDependencies |

The license of indirect dependencies follows `package.json` and the LICENSE file of each package in `node_modules`.

The Python side uses numpy (BSD-3-Clause and other bundled components of 0BSD, MIT, Zlib, CC0-1.0). Using `FRAMEFORGE_IMAGE_COMMAND` allows `art.py` to install vtracer 0.6.15 (MIT). Both licenses are read from installed package metadata.

Chrome and FFmpeg are not included in the repository. It just runs the program you installed. The license for each program depends on the distribution you installed it on. FFmpeg is either LGPL or GPL depending on your build settings.

## External services used while running {#실행-중에-쓰는-외부-서비스}

The output of the services below are not committed to the repository. `public/audio/generated/`, `public/assets/generated/`, `.cache/` are in `.gitignore`. It is up to you to check the license before distributing your work.

| service | When to use it | License of Deliverables |
| --- | --- | --- |
| Google Fonts (`fonts.googleapis.com`) | When a work calls `googleFont()` | Each font is different. Most are SIL OFL 1.1 and some are Apache-2.0. Font files are received by the browser during render and are not stored in the storage or output folder. OFL conditions do not apply to text written in the video. |
| Openverse (`api.openverse.org`) | Solve sound effects (`sfx.py`) and solve pictures (`art.py`) without keys. | As for the sound effect, only CC0 is selected by default. If CC BY is allowed with `FRAMEFORGE_SFX_LICENSES=cc0,by`, the creator must use `CREDITS.md` and include the author's attribution when distributing the video. For pictures, I only choose CC0 SVG and look at Wikimedia Commons first. |
| `FRAMEFORGE_IMAGE_COMMAND` | When connecting the host's image tool | Follow the terms and conditions of that tool. |
| Poly Haven (`api.polyhaven.com`) | When `models.py` receives the 3D model and HDRI, without the key | This is CC0. The received files and sources are fixed to `models.lock.json`. |
| Blender (`blender` executable) | When `blender.py` renders the shot of `3d.json` headless | Although Blender is GPL, it only runs as a separate process, so it does not affect the Frameforge code, and the rendered images are yours. |
| macOS `say`, kokoro-onnx | When `voice.py` creates the narration | The voice of `say` follows the macOS usage conditions, and kokoro-onnx follows the Apache-2.0 model weight conditions. Voice files are not committed. |
| https media url | When giving https addresses to `<Video>`, `<AnimatedImage>`, and `getVideoMetadata` | Follow the license of the original file. The file will be downloaded at `.cache/remote/`. |

You can render without using any external services. Music and sound effects are replaced with built-in synthesis, and pictures are replaced with a motif kit.
