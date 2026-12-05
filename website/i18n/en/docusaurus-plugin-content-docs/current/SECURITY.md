# security {#보안}

Frameforge is a development tool that runs only on the user's computer. The Studio and Render Server are not operational services and are not open to the Internet.

## Supported version {#지원-버전}

| version | security fix |
| --- | --- |
| 0.1.x | Received |

## Protective devices by design {#설계상-보호-장치}

- **Local dedicated server.** Studio (`npm run dev`, 4317) and Render Server (4318, changed to `FRAMEFORGE_PORT`) only bind to `127.0.0.1` (`vite.config.ts`, `src/studio/server/jobs.ts`). The renderer rejects `serveUrl`, which is not a loopback (`scripts/render.mjs`).
- **Studio API inspection.** `/api` request must pass all three (`src/studio/server/paths.ts`, `studioApi.ts`). The connection address must be loopback (`127.0.0.1`, `::1`), the `Host` header must be the loopback name (prevent DNS rebinding), and the POST must be the body of `Origin` and `application/json` from the same source. If even one thing is violated, it will be 403.
- **Check file path.** The files that Studio opens must be relative paths within the project root. Reject absolute paths, `..`, `node_modules`, `.git`, and paths starting with a dot (except `.scratch`), and recheck by resolving symbolic links with realpath. It also limits extension and size.
- Remote addresses of **Remote media is https only.**, `<Video>`, `<AnimatedImage>`, and `getVideoMetadata` will only receive `https://`, and the download will stop if the redirect leaves https (`scripts/video-frames.mjs`). Place the downloaded file in `.cache/remote/<sha256>`.
- **SVG cleanup.** `art.py` clears scripts, `foreignObject` external namespaces, event properties, and external references from received or generated SVG and rejects files larger than 3 MB.
- **Hiding secret values.** `art.py` changes the values of environment variables with names `KEY`, `TOKEN`, `SECRET`, and `PASSWORD` to `<redacted>` when recording an image command.

## Risks you should be aware of {#사용자가-알아야-할-위험}

- `FRAMEFORGE_IMAGE_COMMAND` runs as a shell. Enter only trusted commands. Strips shell metacharacters from the prompt string, but executes the template itself.
- `art.py` executes `pip install --user vtracer==0.6.15` if vtracer is not present. If you do not want this behavior, either pre-install it or do not use `FRAMEFORGE_IMAGE_COMMAND`.
- The piece's code (`Spot.tsx`) is plain JavaScript that runs inside Chrome. The work given by someone else is rendered after reading the code.
- If you change the binding to `npm run dev -- --host 0.0.0.0`, the studio screen and Vite development server will be exposed to the network. The studio API is still clogged with loopback checks, but the Vite development server itself is not intended for production use.
- Secret values such as tokens used in image commands are passed only to environment variables. Do not write to storage files, `audio.json`, `assets.json`.

## Report Vulnerability {#취약점-신고}

We do not post vulnerability details in public issues. Report a vulnerability as "Report a vulnerability" (private security advisory) in tab **Security** of GitHub repository <https://github.com/jonsoku-dev/frameforge> . If this feature is turned off, please open an issue with the title "Security Report Contact Request" without details. Your administrator will provide you with private contact information.

Please include it in your report.

- Affected versions or files
- Reproduction steps, expected behavior, and actual behavior
- Scope of impact, if possible (e.g. reading local files, forging remote requests)

The administrator will respond as soon as it is confirmed and publish it along with the corrected version. No deadline is promised for response. This is a personally managed project.
