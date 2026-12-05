# How to make a product explanation video {#제품-설명-영상-만드는-법}

This is a method of capturing the actual product screen and creating an explanation video that points out the buttons one by one. General rules for colors, fonts, and motion are in `docs/guides/motion-graphics.md`, and basic audio, icon, and capture procedures are in `docs/guides/assets.md`. This document only covers what those two documents do not cover.

Capture is prepared by the user. There is no actual site capture or capture script in the repository. Film directly using Playwright or the CDP script described in Section 2. The standard work that first summarized this method is not distributed using actual site screens. Below, “original work” refers to that work. The codes that can be opened directly from the repository are `Screen` and `Callout` of `examples/samples/explainer-patterns/Spot.tsx`.

## 1. When to use this format {#1-언제-이-형식을-쓰는가}

This format is used when a person needs to know what to press on the actual screen. This includes product tours, introductions to new features, and onboarding help. Because it consists of putting a few callouts on one screen and pushing the camera in, it is not suitable for talking about abstract concepts or numbers. For such topics, the general spot configuration of `docs/guides/motion-graphics.md` is used.

**Actual screen accuracy.** Show the actual screen you have permission to use and do not make up facts on the screen. As in `docs/samples/rules.md`, sources, rights, and user requests are checked, and the following principles are applied to product descriptions.

- Do not redraw the UI. The screen is used as the captured PNG.
- Do not create numbers that are not on the screen. Leave the number of views and likes shown in the capture as is, but do not write new numbers in the label.
- Buttons are explained only through visible actions. The label says one thing the button does, such as "Share. Send to a friend" or "Save. Watch again later." No off-screen claims are made, such as recommendation algorithms or profits.

On the playback page of a video service, people in the content may be enlarged. Confirm the scope of use and explanation purpose of the capture, and configure it so that irrelevant personal information or content is not unnecessarily emphasized. We deal with this again in Section 3.

## 2. Securing the screen {#2-화면-확보}

The five basic procedural steps are in Section `docs/guides/assets.md` 4. Here, we write down the details of what the capture script should do.

Launch headless Chrome with a temporary profile of **Record the video size as is.** and give it `--window-size=1920,1080`, `--force-device-scale-factor=1`, and `--hide-scrollbars`. Next, set 1920×1080 and magnification 1 again with CDP `Emulation.setDeviceMetricsOverride`. If the capture pixel is the same as the composition pixel, the coordinates measured from the DOM can be used in the callout without transformation. If it's a vertical video, the same principle applies if you shoot it at 1080×1920 (inference, I haven't tried vertical capture).

**Language is adjusted in two places.** execution argument `--lang=ko-KR` determines the browser UI language, and `Accept-Language: ko-KR,ko;q=0.9` sent to `Network.setExtraHTTPHeaders` determines the language selected by the site. I use both. Still, regions are played separately. The home capture of the original piece had "JP" stamped next to the logo. The cause appears to be the region of the connected IP (inference). If an area marker doesn't fit the video, cut it out or leave it outside the callout.

**Wait and clear the dialog box.** Waits a fixed time for each page. The original piece spent 6 seconds on the list page and 8 seconds on the playback page. Afterwards, delete the consent pop-up and dialog elements from the DOM. The selector is different for each product. Take a picture, find the remaining pop-up elements on the screen, and add them to the list.

Before capturing **Fix scrolling and video.**, raise it to `window.scrollTo(0,0)` and wait 1.5 seconds. On pages with videos, stop the video with `document.querySelector('video')?.pause()`. If you don't stop, a different frame will be added each time you take a picture. If you need the lower area, wait 2.5 seconds after `scrollIntoView({block: 'start'})` and take the picture.

**Measure the element position in the DOM.** On the same page, measure x, y, width, and height with `getBoundingClientRect()` and write them in `.scratch/<product>/rects.json`. The selector gives multiple candidates separated by commas.

```js
const rects = async (selectors) => evalJs(`JSON.stringify(Object.fromEntries(${JSON.stringify(selectors)}.map(([k, s]) => { const el = document.querySelector(s); if (!el) return [k, null]; const r = el.getBoundingClientRect(); return [k, {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}]; })))`);
```

`null` means that the selector did not find anything, and 0 means that the element it found was not drawn on the screen. In the original work, values ​​such as likes, shares, and channel names were 0. If there is no element, such as an empty feed in the logged out state, `null` appears.

**If the DOM is wrong, it is measured in PNG.** The DOM rectangle may be different from the visible box. The search box in the original work was x 566 and 732 wide in the DOM, but the drawn box was x 642 and 600 wide. The DOM value was the enclosing container. For elements containing 0, the PNG is cut from the beginning and the pixel boundaries are read. In either case, the final value is relative to the drawn box. Write the corrected value and reason in `prompt.md`.

**File location and name.** Scripts and measurements are placed at `.scratch/<product>/`. Place the captures used in the work in the desired folder under `public/` and add that folder to `.gitignore`. Name it according to the page role (`home.png`, `channel.png`, `watch.png`). When copying the file written by the script to `public/`, the image is not modified.

**Leave it at `prompt.md`.** Write down the list of original PNGs, capture date, the fact that this is an unedited capture taken while logged out, and any unused captures. For example, "Unmodified logged-out captures of <site> (Korean UI), 1920x1080, captured <date>. `comments.png` is not used." Product screens change, so without a date, it is impossible to explain why the video and actual screen are different later.

## 3. Personal information and rights {#3-개인정보와-권리}

`docs/guides/assets.md` Read the personal information and trademark items in Section 4 first. Here, the reason and scope are further stated.

**The reason for taking pictures while logged out.** When you log in, the screen becomes yours to take the picture. This includes your personal feed, viewing history, subscription list, avatar, and account name. Logout capture does not have this. There is a login button in the upper right corner instead of an avatar, and there is often a blank information card in place of the feed. If you use a temporary profile (`mkdtempSync`), cookies from your regular browser will not be mixed.

**Still, what remains.** Even if you log out, other people's public content will be recorded. If it is a playback page, the face of the person in the video, the channel name, a recommended thumbnail, the channel name, number of views, and video description are included. These are public, but not the subject of the explainer video. There are three ways to reduce it.

- Select the official channel or official page of the product operator.
- I do not write a comment list. If you need to explain a comment, just point to the header (a line like `댓글 1,125개`), not the list.
- Do not zoom in or point out individual commenters. If someone's name or avatar appears large, move the camera somewhere else or leave that part off the screen.

**Trademark.** The logo and product name in the capture are trademarks of the company. In the explanation video, it is shown only to help people recognize the product, and the owner is listed in `prompt.md`. The sentence is written in the form “\<product\> and its logo are trademarks of \<owner\>, shown for identification in an explainer.” There is a difference between showing the logo as it is in the capture and using a mark that redraws or imitates the logo as branding in the video. It doesn't do the latter. The opening and ending are made with letters and icons without a logo.

**When to ask the product owner.** The following is a judgment standard and is not legal advice. When the video is used for advertising or sales, when showing a login-only screen or a pre-launch screen, when you want to use a separate logo outside of the capture, when customer data is included on the screen, or when the video can look like the company's official material, permission is obtained from the owner. If it is your company's product, get confirmation from the team in charge.

## 4. Callout design {#4-콜아웃-설계}

A callout has four parts. It is a dark covering membrane, a hole in the membrane, an emphasis line around the hole, and a label card. The code is `Callout` of `examples/samples/explainer-patterns/Spot.tsx`. The numbers below were read from that file.

**Perforated membrane.** There is only one SVG path. If you put the entire screen square and the target square in one path and fill it with `fillRule="evenodd"`, only the target spot is empty. The color is ink and the opacity is 0.55. The curtain appears and disappears 8 frames at a time at the beginning and end of the callout section (`span(frame, at, 8) * (1 - span(frame, end - 8, 8))`).

**Emphasis line.** Draws an accent colored square 8px larger than the target (`pad = 8`). The line thickness is 6 and the corner radius is 10. `_template` does not perform magnification correction because all it does is push the entire screen to 1.04 once. If you put a curtain and an emphasis line inside a camera that pushes heavily toward the center of the object (Section 5), the lines will become thicker as the camera pushes. At that time, the line thickness is divided by `6 / k` and the radius is divided by `10 / k` so that it always appears as 6px on the screen. `k` is the camera magnification. The original work used this method.

The **Label card.** card has paper letters on an ink background, `SIZES.label`(38px) Noto Sans KR 500, and an icon on the left. The height is `SIZES.label * 2.4`. There are three placement rules:

- Does not cover target. If there is room to place it below (`y + h + pad + 40 + cardH < H - SIZES.marginY`), it is placed 40px below the target, and if not, it is placed 40px above the target.
- Place it in the safe area. The vertical margin is maintained according to the formula above. The width is maintained by placing the card in the center of the screen, and the code does not separately check the horizontal 96px margin. If the label sentence is long, measure it yourself.
- If the product text on the screen is small, make the label larger than the minimum size. The original work used 56px. When using the camera in Section 5, the label is placed outside the camera container. That way, even if the camera pushes, the font size remains the same.

**One at a time.** Select only one active callout, such as `callouts.findIndex(c => frame >= c.at && frame < c.end)`. Two labels do not appear at the same time.

**75 frame interval.** The callout changes approximately every 75 frames (2.5 seconds). The label `_template` comes in as a 16-frame spring and leaves 6 frames before the end of the section. 75 frames is enough to get in, read, and get out.

**One icon at a time.** Add an icon to each callout. Choose an icon that has the same meaning as the button, such as a magnifying glass for search, a bell for subscription, or an arrow for sharing. If the same icon appears again in the opening and closing, the entire video is tied together. In actual screen callouts, you can use the `lucide-react` marker. The library and license follow Section `docs/guides/assets.md` 2.

**Move between neighboring objects with a spring.** When moving to the next object within the same screen, do not cut off the hole or highlight line and redraw it. The callout squares on the screen are sequentially assigned `lerp`, and the progress value of each step is given `pop(frame, c.at, 18, true)`. The hole then slides to the side button for 18 frames. Since the eyes follow the hole, there is no time to find a new object. The original work did this. The `Callout` in `_template` appears separately for each callout, so it must be rewritten to perform this action.

## 5. Camera {#5-카메라}

The calculation below is the method summarized in `camera()` of the original work. None of the samples in the repository use this calculation.

Place the **Move the center of the object to the center of the screen and enlarge it.** screenshot in `<Img>` with its original size of 1920×1080 and convert the wrapped div. When `transformOrigin: '0 0'`, the transformation to place the object center `(fx, fy)` at the center of the screen is as follows.

```ts
const k = s * B; // B는 카메라 1.0일 때 카드 배율. 원래 작품은 0.82
const tx = W / 2 - k * fx;
const ty = H / 2 - k * fy;
// transform: translate(tx, ty) scale(k)
```

`s` is the camera magnification. In Camera 1.0, the screenshot is card-sized and centered, with a misaligned ink shadow block visible behind it. `Screen` of `_template` is this card. Outside is the stage color.

**When I swipe, the screenshot always covers the screen.** If the stage is visible at the edge of the screen that you pushed in, it looks like a mistake. There are two conditions. First, it must be `k >= 1` when pushing. Second, if you use the center as is, the end of the screenshot will be inside the screen for a target near the edge. So, the center of each frame is cut within `[H / 2 / k, H - H / 2 / k]` (the width is the same). Add this cut to the spring middle frame as well. In return, edge targets are not centered on the screen.

The **The actual upper limit of the multiplier.** button is 1.5–1.7, and large targets like players are `1 / B`. `1 / B` makes `k` exactly 1, so the screenshot fills the screen. When it is `B = 0.82`, camera 1.15 is `k = 0.943`, so a gap appears at the edge. There are two reasons for not increasing it beyond 1.7 (inference). The capture is a raster with a scale of 1, so if you exceed `k = 1.39`, the text becomes blurred. Also, the larger the magnification, the farther the center crop above pushes the object from the center.

The **Easing and holding time.** camera key is mixed into `spring({durationInFrames: 18, config: {overshootClamping: true}})`. There is no overflow, so the screen does not fluctuate. Stack the keys sequentially in a list, and have each key interpolate its value from the previous state. After the push is finished, pause for at least 30 frames until the next key. Where the buttons are gathered in a row, push it once and leave it as is, only moving the hole.

**Returns to 1.0 before changing screen.** Only when the entire card is visible does the viewer know that the screen is changing. It is safer to start the return 15 frames before the screen slides (inference). If the return and slide must start on the same frame, multiply the slide distance by `Math.max(1, k)`. Then, even in the pushed state, the screen that goes out goes all the way out of the screen. The original work did this.

## 6. Scene structure of the 30-second tour {#6-30초-둘러보기의-장면-구조}

Divide the 900 frames as follows. It is a framework that organizes the structure of the original work.

1. **Headline and icon line (0–75).** ink Sentences such as "\<Product\>, just six buttons / you need to know" appear in the background letter by letter, and the icon below pops out like a spring. The first 2.5 seconds promise what the video will tell you and how many things it will teach you.
2. **Two or three screens (75–375).** The first screen card comes up from the bottom (`Screen` of `_template`). Make one or two callouts per screen. The next screen slides in to the side and the previous screen moves out in the opposite direction. Fade is not used.
3. Slide the camera once where the **Button row (375–600).** buttons are gathered in a row and leave it there. Just move the hole to the side button every 75 frames.
4. **Comments or bottom area (600–675).** Turn the camera to 1.0 and point to one header at the bottom of the screen. If the header is at the end of the screen, raise the container so that there is enough space.
5. **Conclusion (675–899).** The screen card falls down, and the opening icon appears again, this time with a word. There is a line at the top that says something like "Try now." Everything stops before 840 and doesn't move for the last 2 seconds.

The sound is `click.wav` at the start of a callout and `whoosh.wav` each time the screen slides. The basic idea is to add `<MotionProbe>` to the hole and screen slide and map the sound to `<MotionSound>`. `Screen` in `_template` already has a `family="card"` probe. The renderer rejects sound effects that are closer than 0.5 seconds or more than 3 in 4 seconds, so callouts spaced at 75 frames will not exceed this criterion (inferred). The sound source is created in `audio.json` for each work, and the method is in section `docs/guides/assets.md` 1.

## 7. Inspection {#7-검사}

The general self-check loop is in section `docs/guides/motion-graphics.md` 8. The product explanation video adds six callout accuracy checks on top of it.

1. **The highlight line fits within 6px of the target.** Keyframe Measures the difference between the inner border of the highlight line and the border of the drawn button in PNG. If it exceeds 6px, fix the rectangle value or camera calculation. The reference is not the DOM value but the drawn box (Section 2).
2. **The label is in a safe area.** Check whether the entire card is within 96px on the left and right and 54px on the top and bottom. The code does not check for width, so check long labels by eye.
3. **There is no gap at the edge of the screen when pushed.** If stage color or shadow blocks are visible at the four corners of the keyframe in the push section, it is a failure. Also look at one or more spring intermediate frames.
4. `findClippedText` of **Passes the character truncation guard.** `src/studio/textGuard.ts` finds the ancestor (element with overflow or `clipPath`, or root) to be cut for each text node, and while temporarily erasing `transform`, it measures whether the letter ink goes out of the ancestor. If the renderer gets caught, it stops with error `Clipped text` (line `src/studio/runtime.tsx` 89). The text in the screenshot is pixel, so the guard cannot see it. Even if the camera cuts off the captured text, no error occurs. If you place a label inside a camera container, the guard measures the position before pushing, so even if the push cuts off the label, it may be missed (inferred). This is why the label is placed outside the container. Do not avoid guards by adding `data-clip="allow"` to the label.
5. **The callout stays frozen for as long as it stays.** After all labels are entered, the camera and hole must remain stationary until the end of the section to be read. For the same reason, most of the screen freezes during the button line section. `frame-check` of `docs/samples/rules.md` is considered a failure if less than 0.2% of changed pixels last for more than 120 frames. Every 75 frames, we directly check whether the moving holes and labels exceed this standard.
6. If **The sound effect is in the callout start frame.** is placed by hand, compare whether the `<Sequence from={n}>` list of `click.wav` is the same as the `at` value of `callouts`. If `MotionSound` is used, compare whether the frame of render log `motionSounds` is the same as the value `at`.

The **Contact sheet.** renderer directly launches its vite server on `127.0.0.1:4318` using the received entry (`strictPort`, `scripts/render.mjs` lines 367–369). So there is no need to turn on the server separately, but if 4318 is used by another process, it will fail. You can change the port with `FRAMEFORGE_PORT`. The studio development server (`npm run dev`) is 4317. Before rendering, a sound source is also created as `audio.json` in the entry folder. If you give `--frames`, only that frame will be drawn and tiles will be 480px wide and up to 4 rows. The guard also turns at this time. The inspection frame is written in `prompt.md`.

```sh
npm run render -- examples/samples/<slug>/entry.tsx <CompositionId> renders/samples/<slug>-sheet.png --frames 40,110,200,270,340,400,480,560,640,760,880
```

After creating **Checking strips and numbers.** MP4, rotate one strip and `frame-check` every 15 frames. The commands are taken from `docs/guides/motion-graphics.md` verses 8 and `docs/samples/rules.md`. However, the number of cells in `tile` must be the same as `durationInFrames / 15`. `tile=8x5` in verse 8 is 40 spaces for 600 frames, so if it is used in a 900 frame work, the last 600 frames will be omitted. Below are 60 spaces for 900 frames.

```sh
ffmpeg -i renders/samples/<slug>.mp4 -vf "select='not(mod(n\,15))',scale=320:-1,tile=10x6" -frames:v 1 renders/samples/<slug>-strip.png
npm run frame-check -- renders/samples/<slug>.mp4
```

## 8. Checklist {#8-체크리스트}

Answer yes or no to each item. For general items, use the checklist in Section `docs/guides/motion-graphics.md` 9.

**Secure the screen**
- [ ] Logged out, taken as a temporary profile.
- [ ] The capture is the same size as the composition and has a scale factor of 1.
- [ ] I got both `--lang` and `Accept-Language` correct, and checked the area display.
- [ ] The pop-up and dialog box have been cleared, and the video has stopped.
- [ ] There is a rectangle for each callout object, and values of 0 or `null` are remeasured in PNG.
- [ ] The capture is in the folder under `public/` without modification, and the folder is in `.gitignore`.
- [ ] In `prompt.md`, there is a list of originals, capture date, the fact that it is a logout original, and unused captures.

**content**
- [ ] There is no redrawn UI.
- [ ] There are no numbers off the screen.
- [ ] The label only describes the visible action of the button.
- [ ] It does not show the list of comments and individual authors.
- [ ] There is no big push for other people's faces or names.
- [ ] The trademark owner and use for identification purposes are at `prompt.md`, and there are no marks imitating the logo.

**Callouts and Cameras**
- [ ] There is one callout at a time, and it changes approximately every 75 frames.
- [ ] Each callout has an icon.
- [ ] The label does not cover the object, is within the safe area, and is clearly larger than the text on the screen.
- [ ] The hole is moved by a spring to the next target on the same screen.
- [ ] When pushed, it is `k >= 1` and there are no gaps at the edges.
- [ ] The button magnification is 1.7 or less, and the larger target is `1 / B`.
- [ ] The camera returns to 1.0 before changing the screen.

**inspection**
- [ ] The highlight line fits within 6px of the drawn object.
- [ ] The contact sheet render ended without `Clipped text`.
- [ ] `click.wav` is in the start frame of every callout.
- [ ] I looked at the strip and the `frame-check` result.
