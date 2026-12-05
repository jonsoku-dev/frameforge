# Original comparison benchmark loop {#원작-비교-벤치마크-루프}

This document explains how to measure how good the Frameforge skill and engine are at creating a video from a simple request, and what changes were made each time. It is not a loop that corrects the video itself. Modify the engine, skills, rules, and templates so that the same model produces better videos from the same request.

## method {#방법}

1. **Request four.** Select four requests from a public collection of code animation viral videos made with the same model. These are cocktail recipes, showreels, explanation videos, and logo animations. The request is written in plain text as written by the original author.
2. **Production.** The agent only looks at the Frameforge skill and creates one video for each request. People don't fix it.
3. **Blind A/B.** For each request, we mix our videos and the original work into A and B without names and submit them for review. The judging looks at frame bands (6 frames each) at 1/15 second intervals.
4. **Judging two.** Two different models (sonnet, opus) are scored separately. The sum of the scores for each item is the total score, and the one with the highest wins.
5. **Conditions for passing.** We must win or draw more than three out of four in both judging, and our average total score in both judging must be above the original average.

## Round 0 results {#0회차-결과}

| request | sonnet us:original | opus us:original work | result |
| --- | --- | --- | --- |
| cocktail recipe | 43:51 | 38:47 | luggage |
| showreel | 41:52 | 43:48 | luggage |
| explanation video | 47:35 | 39:29 | win |
| logo | 53:39 | 45:28 | win |
| average | 46.0:44.25 | 41.25:38.0 | |

In both judging, it was 2 wins and 2 losses. The average total score was higher than the original in both screenings, but it did not pass because it did not meet the win/loss conditions (three or more).

## Weaknesses pointed out in the frame by the two judges {#두-심사가-프레임에서-짚은-약점}

1. **Stopped section.** "The layout stays still for a long time", "The entire band barely moves." The rule allowed up to 4 seconds of nearly still frames and required a final freeze of 2 seconds. The original always maintains secondary movement with slow camera drift, parallax, breathing elements, and living counters.
2. **Letters that appear broken in the middle of exposure.** Letters that come up with the baseline misaligned, half-erased replacement ("LF.. EC"), "Snar", "saved ev\_", scrambled frames. The cause is the long staggered mask rise for each letter and the scramble/typing effect.
3. **There is no cause and effect in the process video.** In the original cocktail, the labeled bottle tilts, the pouring stem is visible, and the water level rises past the oz scale. There was no stem in our footage and the liquid was hidden behind ice.
4. **Looks like a template.** On the one hand, the technique inside is narrow and lacks texture. The original, stronger showreel used photo-like macro hooks, 3D perspective card flythroughs, halftones and grain, and small HUD metadata. Our rules block out the glow, decorative particles, frame borders, secondary gradients, and corner letters widely.
5. **A configuration error outside of a letter missed by the auditor.** In one scene, the main character's glass is cut to the bottom of the screen, and a bottle covers the step label.

## What was changed in the first round and why {#1회차에서-바꾼-것과-이유}

| weakness | What I changed | reason |
| --- | --- | --- |
| 1 | Rules: Secondary movement on all shots, no freezing of any 0.5second window, no end stops 1seconds or less (drift allowed). Engine: `drift(frame, {x, y, scale, period})`, `breathe(frame, period, amount)`. frame-check: 0.5 seconds If the frozen section exceeds 1 seconds compared to the previous frame, fail, output `motion share`, end stop. Default 1 seconds (`--hold`). The old stop indicator only outputs output. The template gives drift to the content layer. | Slow drift cannot be seen in comparison with the immediately preceding frame. On the test screen reduced to 480px, 4px/s is 0.03px per step, so it does not cross any threshold. When measured in a 0.5 second window, movement was captured starting at 1 px/s in the composite video (`tests/tooling.test.tsx` confirms 4 px/s). |
| 2 | `GlyphRise` default is word unit (`by="word"`, `stagger` 1, `rise` 8), `Typewriter` default is word unit (`speed` 4). Rule: Letters do not appear in a broken intermediate state. No scrambling. | No matter what frame you stop at, the words are visible entirely on one baseline. There is no scramble effect on the storage, so the ban is only placed on the rules. |
| 3 | Rules (Creating Skills, `references/motion.md`, `rules.md`): The process displays cause and effect simultaneously on the same screen, the main character is intact, and the quantity label is on the object. Engine: `<Stream from to progress width color wobble frame>`. | Like a swelling stem and a rising water level, the cause and effect must be in the same frame for the process to be read. The width of the stem should change along its length, so it is drawn as a filled band rather than a line. |
| 4 | Relax the rules: If you write your reason in `prompt.md`, use a soft glow or vignette, a grain or halftone, a secondary gradient, purposeful particles, or small HUD text. Showreels require at least four techniques (letters, shapes, camera/3D perspective, color, texture). | Quality prohibitions (main character, icon library, colors outside the palette, clip art, stock gloss, decorative dust) are left in place, and narrow scope prohibitions are replaced with tools with a reason. |
| 5 | Thanks `element_cropped` (`data-subject` element is out of frame more than 2% of its box while visible), `subject_overlaps_text` (main character covers more than 20% of its text box, excluding labels inside the hero). Crafting skills and templates add `data-subject` to the main character. | Until now, I have only seen the text. When displaying the main character, the same render audit catches clipping and occlusion. |

## Existing samples in new frame-check {#새-frame-check에서-기존-샘플}

The newly rendered kit-launch (600 frames) with this iteration code passes under the old standard and fails with `frozen` four sections (49–98 frames) under the new standard (motion share 0.535). All eleven renders (blocks-reel, data-reel, generative-ident, launch-film, map-story, narrated-explainer, seam-reel, seam-reel-late, seam-reel-mid, showcase-spot, turntable-spot) in `renders/samples` all passed under the old standard, and all `frozen` failed under the new standard. This is the expected result, as everything was made using the old rules (allowing a 4-second pause, with a final 2-second pause). The end freeze is reduced to 1 second, so the first 1 second of the last 2 seconds of many videos is captured as a frozen section. The motion share was between 0.27 (seam-reel-mid) and 0.95 (map-story). This render may differ from your current code. The video is not edited in this episode.

## 1st round result {#1회차-결과}

After round 0, the same request net was created again with the changed rules and engine (table above), and blindly compared using the same two screenings as in round 0. The score is the total score of Our: Original.

| request | sonnet screening | opus screening |
| --- | --- | --- |
| cocktail recipe | 48:50 Jim | 48:40 Winning |
| showreel | 46:49 Jim | 44:45 Jim |
| explanation video | 49:25 Winning | 46:29 Winning |
| logo | 48:35 Winning | 45:34 Winning |
| total | 191:159, 2 wins, 2 losses | 183:148, 3 wins, 1 loss |

In the opus judging, the win/loss condition was met with 3 wins and 1 loss, but in the sonnet judging, it was not met with 2 wins and 2 losses. In both screenings, our average total score is higher than the original (sonnet 47.75:39.75, opus 45.75:37.0). The passing condition is that you have to win three or more in both screenings, so you haven't passed yet.

This is what the first change fixed. The cocktail now shows a pouring stem and the water level rises. Cocktail beat the original in the opus judging (time 0 38:47 to 48:40), and in the sonnet judging the difference was reduced from 8 points to 2 points (43:51 to 48:50). After auxiliary movement rules and frozen section checks, motion share is close to 1.0.

There are seven engine defects that the manufacturer encountered as pointed out by the judge.

1. **Showreel hook.** "The first second is a dot on a black screen." The original film opens with a macro image that fills the screen. The hook of the template was that it grew on a black screen.
2. **Korean tags on English works.** Each statistical bar in English works had a `예시` pill attached to it. The rules (“Numbers are examples”) and the default tags for blocks were in Korean.
3. **Customer name for filling.** A name like “Client A” appeared in the showreel.
4. **Density of the showreel.** In requests such as "go crazy," the original work uses new techniques for each beat, photo-like texture, and cuts tailored to each beat. Our showreel lost in both rounds and was less dense than the original.
5. **Quantity of swelling.** There were frames in the cocktail where the water level or number stayed at 0 while the stem was visible.
6. **Truncation of descending characters (engine).** `GlyphRise` and the word mask cut off the bottom of g, j, p, and y, so the render stopped at `Clipped text`. Reproduced with Playfair Display 900, 6–7px was cut off at 140px. The cause is that the mask height (`1.15em`) leaves only 0.05em below the line box below `box-sizing: border-box`.
7. **LogoOutro Alignment (Engine).** Only the brand name deviates from the center of the line and tagline. As a result of the reproduction, the hidden character for alignment in the middle was a single block of text, so kerning was applied and it was narrower than the mask line for each character (about 4% at 120px for "AVA Tova"). The brand strip was attached to the left end of the box, so it was off-center by half the difference in width. Also, if `align` is not given, the entire block is placed on the left, unlike the document's default value (center). The left bias itself, as seen by the creator, could not be reproduced. These are the two causes confirmed in the reproduction.

## What was changed in the second round and why {#2회차에서-바꾼-것과-이유}

| intellectual | What I changed | reason |
| --- | --- | --- |
| 1 | Rule (Creating Skill, `rules.md` Composition Minimum, `references/motion.md`): The first second of every piece is a strong picture or movement that fills the screen. It doesn't start with a small dot or logo on a blank screen. The hook line in template `prompt.md` asks for the same words, and the hook in template `Spot.tsx` was changed to an accent color circle that is wider than the screen shrinking to the size of the main character from frame 0. | The video is judged based on the first scene. If the template starts with a dot, the model also starts with a dot. Frame 0–2 `empty` disappeared from the frame-check of the entire template render. |
| 2 | Engine: `example` of the block is `boolean \| string` and receives `lang`(`'en' \| 'ja' \| 'ko'`). If no letters are given, select `lang`. If not, select Sample, サンプル, example as the character system of the block's own letters (label, unit, data name) (`sampleTag`, `StatCard`, `Counter`, chart five). Rule: Sample figures in the language of the work, small, once (not a tag for each statistic, but a footnote in Park). The English work is "Sample data". | Existing samples using Korean labels appear as examples, and works with English labels produce samples even without doing anything. Placing tags on all statistics was read by judges as “scattered tags.” |
| 3 | Creation Skill, `rules.md`, Template Input: The made-up name is plausible and specific. “Client A” and “Brand X” are not used. | Placeholder names are read as incomplete. |
| 4 | Crafting skills: "go crazy", "go all out", "wow" requests at maximum density. A new technique for each beat (no repetition of the same technique), more than one photo-like texture filling the screen (macro crop, halftone, grain on generative texture), a cut tailored to each beat, and one cinematic camera movement. Letters must be readable (complete words only, headline 1.2 seconds). | With the technique of four or more rules, I ended up using four once. A standard was needed to translate the intensity of requests into density. |
| 5 | One line in the process rules (crafting skills, `rules.md`, `references/motion.md`): From the first frame of the pour, while the stem is visible, the water level and quantity numbers change together. Below the stem, the quantity does not remain at 0. | The rule that cause and effect must be in the same frame has been narrowed down to the starting frame. |
| 6 | Engine: Widened the masks of `blockMask` (shared by GlyphRise, WordCascade, and LowerThird) and template `Glyphs` to a margin of 0.1em above and 0.25em below (`height 1.4em`, `marginBottom -0.25em`, placement heights remain the same). The hidden word waits at `MASK_DROP` (150%) and is completely hidden under the widened mask. Test: Mask margin and waiting position for descending letter words. | When the same reproduction video was rendered with the corrected code, it ended without `Clipped text`. The negative margin offsets the increased height, so the placement of the existing work does not change. |
| 7 | Engine: LogoOutro's hidden text uses character-specific mask lines like GlyphRise. If `align` is not given, the block will be centered. Test: The mask structure of the hidden and brand lines is the same, and the default placement is in the middle. | Since it has the same structure, the width is the same. The difference in the centers of the three elements measured in the studio was less than 0.1px. |

The template itself was also modified. When the HEAD template is rendered to the end, the frame-check fails with `frozen 276-318`, and the render audit catches the callout character at 37.7px (`text_too_small`). I drifted the screen and callout of the screen scene together (without changing their size) and increased `SIZES.label` to `Math.ceil(S * 0.035)` (38px). The modified template is frame-check PASS (motion share 1, audit 0).

Verification: `npx tsc --noEmit`, `npm test` (243 passed), `npm run benchmark` (1554 matches), `npm run build`, `claude plugin validate .` passed. The existing sample re-rendered only five frames (GlyphRise, LowerThird, Counter, StatCard, LogoOutro) of the blocks-reel. The layout was the same, the Korean label showed an example without `lang`, and there were 0 audits. The remaining samples were not re-rendered. The second video and screening are not yet available.

## 2nd round results {#2회차-결과}

After the first round, the same request net was recreated with the changed rules and engine (“Changes made in Round 2” table above) and blindly compared using the same two reviews. The score is the total score of Our: Original.

| request | sonnet screening | opus screening |
| --- | --- | --- |
| cocktail recipe | 45:47 Jim | 45:46 Jim |
| showreel | 45:48 Jim | 44:40 Winning |
| explanation video | 50:33 Winning | 45:29 Winning |
| logo | 52:35 Winning | 48:27 Winning |
| total | 192:163, 2 wins, 2 losses | 182:142, 3 wins, 1 loss |

In both trials, the results were the same as in the first round (2 wins and 2 losses in sonnet, 3 wins and 1 loss in opus). The average total score was higher than the original in both examinations (sonnet 48.0:40.75, opus 45.5:35.5), but did not meet the passing requirements. The identity lies in two parts, Cocktail and Showreel.

2The effect of changing the number of rounds is as follows. The hook now fills the screen. Neither reviewer identified the first 1 seconds as a "dot on a blank screen." Sample representations of English works were presented in English (“Sample data”). The showreel won for the first time in the opus judging (44:45 to 44:40). However, the scores in the sonnet screening are almost the same.

The engine defects encountered by the manufacturer and the comments left by the reviewer are as follows.

1. **Cocktail props.** "Pouring is an abstract jigger icon." The original is tilted to reveal a hand-drawn bottle with a label.
2. **The composition of the cocktail.** "Layout does not change across step frames." At each stage, the same card appears in the same place with new letters.
3. Some of the letters in stage **Cocktail lettering.** were cut off while being revealed.
4. **Showreel texture (sonnet).** "Reads like a clean agency template." The original wins with its iris macro hook, curved camera tunnel, and texture. It is a photo-like drawing made with code (the technical tags in the original collection are shader, webgl, canvas).
5. **Serif descending letters (engine).** GlyphRise in the Playfair-type headline also cut j in the second mask (0.25em below). When reproduced, in Bodoni Moda 900, j was cut off by 14.6px to the left and 8px in italics. Not below, but to the side. The tail of j is bent to the left outside the width of the letter.
6. Stuck with numpy shape error at **Score generator crash (engine).** 90 bpm, `durationSeconds` 18.667 (18.666 worked). The last measure starts 0.4ms before the end, and the pad sounds for 3.3 seconds, but the filter automation curve only lasts until 3 seconds after the end.
7. **The impact of the cut is not heard (engine).** When we measured it, the largest 20ms window of the hit was 0.2–8.2dB (lowest 0.2dB out of 19) larger than the largest window just 1 second before. Light strikes were indistinguishable from regular kicks. The bus compressor and limiter pressed the hits to the tune's level.
8. **Overlapping of 3D cards (engine).** The last two 3D cards in the showreel were shortened to 1.2 seconds due to overlapping letters. When reproduced, the overlap was not on the screen, but only in the audit. The letters on the back card that were completely covered by the front card were counted as `text_overlap` (71%).

The user watched the second video next to the original and said that the review was lenient. The standard is at the level of a viral showreel, and motion graphics must have spectacular effects and uninterrupted animation. The original work has glow of letters, iridescent liquid inside letters, isometric cube fields, protruding 3D letters, CRT scan lines and VHS glitches, light-speed striped tunnels, chromatic aberration, and there is no stopping section like a slide.

## What was changed in the 3rd round and why {#3회차에서-바꾼-것과-이유}

| intellectual | What I changed | reason |
| --- | --- | --- |
| 4, user | Engine: `<Shader frag width height uniforms palette seed>`. Draws one WebGL2 fragment shader per frame. `u_time`, `u_frame`, `u_resolution`, `u_seed` and user uniform (number, array, hexadecimal color), integer hash and fbm helper. Seven presets (`iris`, `tunnel`, `liquid`, `grainField`, `gradientMesh`, `streaks`, `cubeField`). Compilation errors will cause the frame to fail in the GLSL log. Test: Render the seven presets twice at 30 frames in headless Chrome and they are byte-for-byte equivalent. Creation skill: “I use `<Shader>` preset for photo-like textures, and I don’t use stock images.” | The drawings (iris, tunnel, texture) that the original won over were made with shaders. That density was not possible with the Canvas 2D system. `fract(sin())` Hash is different for each GPU, so an integer hash is used. |
| user | Engine: DOM post-processing `<Glow>`, `<ChromaticShift>`, `<Scanlines>`, `<VhsGlitch>`, `<Extrude>`. They all draw children only once and are pure functions of frame and seed. Rules (creation, best practices, `motion.md`, `rules.md`, templates): The basis of motion graphics is flashiness and continuity. Effects in progress every second, camera not stopping, scenes morphing into each other, layers (letters, effects, textured backgrounds), new techniques every beat. Temperance only when requested. The end is a living lockup. New note `references/showreel.md` (15 seconds 120bpm time signature and chords for each technique). | The rules for rounds 1 and 2 were narrowed down to one glow and one texture, and the model created a neat template within them. The default value must be overturned to achieve the original level of density in a single request line. If you wrap it without a copy, your gratitude will not count the letters twice. |
| 1 | Kits: `Bottle` (label, `tilt`, neck position `bottleNeck` to `<Stream from>`) and `Glass` (`fill`, `liquid`, `ice`, `glassLevel`). Rules (`assets.md`, Crafting Skill): The main prop in the process video is not an icon, but a drawn object (silhouette, label or detail, highlight and shadow, one line thickness), and the tool is an image of being used (the bottle is tilted and poured from one's neck). | The swollen stem must come out of the neck of the bottle to be considered the cause. If you give the neck position as a function, the stem will be attached to the neck in every frame of the tilt. |
| 2 | Rules (`motion.md`, `rules.md`, Crafting Skill): The composition of the process video evolves at each stage (the camera refocuses, the progress indicator fills, completed items stack, cards move). | Repeats of the same layout are read as slides. |
| 3, 5 | Engine: `blockMask` margin to 0.4em below and 0.3em to the left and right (placement height and width remain the same), `MASK_DROP` 165%. Template `Glyphs` uses `blockMask`. The `Clipped text` error tells you the block name (`data-block`) and how to fix it. Render errors report component errors before truncated characters. | Playfair, DM Serif, Fraunces, Bodoni Moda, Abril Fatface, and Cormorant reproduced 900 and italics at 140px and all passed. You can narrow it down further by setting the margin with the font index, but in pure renders there is no font index, so it is left at a fixed margin. |
| 6 | score.py: If the pad is longer than the automation curve, increase it to the last value (one place, `subtractive`). `--self-check` makes 90 bpm 18.666 seconds and 18.667 seconds. | The cause is not rounding but the curve length. 18.667 seconds only allows us to start one more last word. |
| 7 | score.py: Adds a layer of transients (3ms crack, 40ms bass) to each hit, lowers the rest of the song by 6–10dB for 90ms before and 300ms after the hit, and mixes the kick, serve, crash, and transients of the hit after the bus compressor. When generating, the loudest 20ms of each hit must be at least 1.5dB louder than the loudest 20ms of the preceding second. `GENERATION` v3. | The lowest price of 19 samples increased from 0.2dB to 2.1dB, with most of them increasing by 2–4dB. The first second has the intended riser and snare roll, so the threshold is set at 1.5dB. All 19 episodes were created as new prosecutors. |
| 8 | Thanks: When two letter boxes overlap, if one letter in the middle of the overlap area has an opaque layer that is not an ancestor of that letter, it is not counted as an overlap. Skip only when there is evidence (`pointer-events: none` elements and motion blur copies are not occluders). We added a pair of 3D-covered cards to the Translucent test video, and the list of expectations remains the same. | Before fixing it, one more `text_overlap 뒤 카드 / 앞 카드` appeared in the same test video. A false positive in the engine cut the piece short. |

Verification: `npx tsc --noEmit`, `npm test` (250 passed), `npm run benchmark` (no difference), `npm run build`, `claude plugin validate .`, `python3 scripts/assets/score.py --self-check`, and `lint:video` of template and shader test videos passed. The third round of video and screening is not yet available. Existing samples were not re-rendered. All 19 sounds were newly created, and we did not check whether the render of existing samples would change due to the changed mask and audit.

## Results from all 4 rounds (s0, showreel level request) {#4회차-전-결과s0-쇼릴급-요청}

In the third round, four new showreel-level requests were selected from the same public collection using the engine and blindly compared using the same two screenings. This evaluation is based on six items (effect, continuity, completeness, composition, surprise, and fulfillment of requests), so the total score range is different from the previous rounds. The score is Uri: Original.

| request | sonnet screening | opus screening |
| --- | --- | --- |
| 20 seconds of retro/futuristic launch (grain, CRT) | 61:65 Jim | 62:68 Jim |
| “Show me whatever you want” show-off | 64:54 win | 64:57 win |
| 15 second showreel for resume (music made with code, cuts to beat) | 56:65 Jim | 56:67 Jim |
| “Who are you?” 10 seconds (no corner letters) | 58:48 Winning | 58:51 Winning |
| total | 2 wins 2 losses | 2 wins 2 losses |

The passing conditions were not met. This is what the screening and framing showed.

1. **Uniform (largest).** Four other requests resulted in almost the same video. Beam stripes, iris close-ups, liquid lettering, card fly-throughs, isometric cube fields and counters, CRT/VHS tunnels, Bezier curves and wavy bars, halftone end cards, and the same red and lavender palette. The person who made it read `references/showreel.md` as a set recipe. One reviewer pointed out that the three videos used the same scene list.
2. **In the original work, the concept comes first.** Each original work has one idea and one world. What happens in one second (Earth and Sun receiving light, light's orbit, counting numbers). A retro launch where 3D heads drawn with horizontal scan lines turn into glossy busts and go with neon tunnels and glitchy titles. Pure kinetic typography where movement acts out meaning (lines looping under “think,” “reading every word” above dense letters, “creating together” in raised letters). Bauhaus geometric tiles, saturated flat colors that change every beat, motion blur whip pans, one word per beat (“EVERY / ON / BEAT.”), toggles that turn on.
3. **A weakness on our side.** Letters on effect backgrounds, word cards like slides, flat rectangles like UI (customer cards, terminal windows), HUD readings on every frame corner (timecode, frame count, scene number, BPM, REC. One request prohibited corner letters by specifying them as AI tees), end lockups that are paused for more than 2 seconds, flat or blurry transition frames (flat orange, dull gray, blank cream), irises that barely move throughout the band.
4. **No blow heard.** The person who created the showreel measured the hitting at 0dB compared to the surroundings (even though GENERATION v3 emphasizes hitting).

## What was changed in the 4th round and why {#4회차에서-바꾼-것과-이유}

| intellectual | What I changed | reason |
| --- | --- | --- |
| 1, 2 | Crafting skills, best practices, `rules.md`, templates `prompt.md`: `Concept:` paragraphs before the Structure table. An idea, a world, a recurring protagonist, a palette from the concept, 3–5 representative techniques for this concept, and how motion acts on the text. Self-examination "If I can paste the scene list verbatim into the footage from another request, I'll start again." `references/showreel.md` from recipe to menu: six series (letter-centered, geometry/Bauhaus, 3D protagonist, space/science, retro/CRT, data), no more than two series in one image, stripes, iris, liquid text, cube field/tunnel only when the concept calls, eight named palettes (Bauhaus flat color, paper and ink, space black and gold, solid color and accent one, CRT fluorescence, signal green, sunset print, ice and steel). The time signature only describes what the lines will do, not the content of the scene. | A set list of scenes resulted in the same video for all requests. What made it beat the original was not the number of techniques, but an idea. |
| 2 | Engine: Four protagonist shader presets. `planet` (day and night boundary, atmospheric border, city lights, clouds, rotation), `sun` (rice grain pattern, corona, flare), `sliced` (SDF raymarching bust, torus knot, lump, gloss, scan line, wireframe, camera orbit `u_orbit`, `u_mix` that sweeps from scan line to gloss), `orbits` (light orbit around a sphere). It uses only integer hashes and is a pure function of the frame. Test: All eleven presets are rendered twice at 30 frames each and are identical byte-for-byte. | The main characters of the original work (the earth receiving light, the head with the scan line) were 3D drawn with code without assets. We only had texture shaders. `sliced` 1080p 30 frames were about 5 seconds. |
| 2 | Engine: Six kinetic letter blocks (`WordBeat`, `Thread`, `TextField`, `WhipPan`, `BauhausMosaic`, `Toggle`) and a new note `references/kinetic-type.md` (how letters act on meaning and how they are used in each block). The dense letters of `TextField` are images, so gratitude is not counted in small letters. `WhipPan` spreads along only one axis, and both scenes are visible in the center frame. Tested: Same frame, same markup, one word per beat, ring shape, whip fan center frame, tile wave, toggle movement. | In the original letter video, movement does what words do. Our block only knew how to reveal letters. |
| 3 | Thanks: `corner_hud`. If characters that make up less than 6% of the short side are within 8% of the two sides (edges), they are counted together with the name of the corner, and are reported only when they are visible in more than half of the rendered frame. Allowed with `data-hud="allow"`. Removed “small HUD timecode” recommendation from rules and templates. Test: I added the time code that changes every frame and the allowed REC to the Translucent test video, and only one more audit is `corner_hud:top-right`. | The time code changed characters every frame, so it was not subject to the existing audit (1/4 second per character). You have to tie it around the corner to catch it. |
| 3 | frame-check: `featureless` (fail if the frame with border pixels is less than 0.1%, i.e., a flat color or completely blurred screen for 3 consecutive frames), `end hold` (fail if the motion share of the last 2 seconds including the end stop in a video longer than 4 seconds is less than 0.5; if `--hold` is given directly, it is considered an intended stop and is skipped). Rule: End lockup arrives in the last 1.5 seconds and moves on. Test: A video with a 6-frame orange screen only fails with `featureless 60-65`, and the stopped end fails with `end hold`. | When I ran the existing sample, I got flat orange, blurred text, and a blank dark blue transition frame for the blocks-reel, seam-reel, launch-film, and turntable-spot (you can see it by eye). The template also had 2-4 frames of blank screen in each cut, so I fixed it. The first appearance of the scene begins a few frames before the cut. The modified template is frame-check PASS and 0 audits. |
| 4 | score.py: The cause was the limiter. The song and the hitting layer passed through one limiter together, so the peak of the hitting and the peak of the following kick were pressed against the same ceiling, and the peak comparison of `score-report.py` (`over_rest_db`) became 0dB. The song is played at the ceiling, the hitting layer is added, and the total is limited above 4dB. A blow at each node does not lower the weight from 0.25 to below 0.4. In the production test, “the loudest 20 ms of the strike was added by 4 dB more than the loudest 20 ms of the preceding 200 ms.” `score-report.py` gives rise to `over_before_db` (compared to the peak of the previous 0.5 seconds) and `transient_db` (compared to the previous 200 ms). A hitting video was added to `--self-check` at every 120bpm measure. `GENERATION` v4. | In a 120bpm test song hitting every bar, the peak contrast went from 0dB to 2.4-4.5dB, and the contrast in the first 200ms went from 7-12dB. All repository samples were generated with new tests, and `over_before_db` was 4.0–8.4 dB and `transient_db` was 6.3–15.4 dB for blocks-reel, seam-reel, launch-film, data-reel, and kit-launch. |

Verification: `npx tsc --noEmit`, `npm test`, `npm run build`, `claude plugin validate .`, `python3 scripts/assets/score.py --self-check` passed. If the creator used the rendered mp4 (music ducked under the sound effect) to measure it, ducking during rendering is a separate cause that score.py cannot fix. This was not measured. The 4th video and screening are not yet available. Existing samples were not re-rendered except as templates. Based on the new frame-check standard, several existing samples also fail with `featureless` and `end hold` (most of them already failed with `frozen`).

## What we changed in Round 5: Intent Preservation Brief {#5회차에서-바꾼-것-의도-보존-브리프}

Instead of pushing the original request into the concept and scene table, first translate it into a brief that fits the engine. At this time, the user's intent is not lost at all.

| What I changed | reason |
| --- | --- |
| Creation skill level 3, best practice, `rules.md`, template `brief.md`: Write `brief.md` before the concept. Request text (as is), intent ledger (one line per clause: quoted clause, must·forbid·taste·implied, engine means, confirmation location), engine translation (concept, world, protagonist, palette, series, representative technique, length·size·fps, sound), gaps (what can't be done and alternatives). Translation only adds specificity and does not defy or subtract from the essentials and prohibitions. The selection of open requests is written as `Decision:`. | The request for "Who are you?" in episode 4 was prohibited by specifying the corner letters, but it is easy for such clauses to be left out during the scene table. If you write down the means and confirmation locations for each verse, you can see the missing verses. |
| `brief-check` (line `brief` of `frameforge brief-check <slug>`, `frameforge check --film`): If the request is empty, has no means or confirmation location on the line, or contains a word in the request's sentence that is not covered by any clause, fail and write that sentence and the missing word. Match the seconds, width x height, and fps in the must clause to `entry.tsx`. Works without `brief.md` (works before this stage) are skipped. | Preservation of intent is not left to the sincerity of the model, but is verified by a machine. Since templates and `frameforge new` always result in `brief.md`, new creations will fail until filled. |
| Final stage of crafting skills: Re-match the ledger with the contact sheet, frame, and inspection results, and write down pass/fail and gaps in each must/forbid clause in the report. | It allows users to read and know whether their requests have been honored just by looking at them. |

Projects created with `frameforge init` before this step do not have `brief.md` in `films/_template`. `frameforge new` then copies `brief.md` from the engine template. A brief was not used in the existing samples. The 5th video and screening are not yet available.

## Round 6: Make it yourself first {#6회차-직접-만들기가-먼저}

### extinction experiment {#소거-실험}

I made two showreel series requests twice using the same model (Opus), same project, and same music generator. A followed Frameforge skills (blocks, shader presets, kits, showreel menu). B told me not to use skills, blocks, or presets, but to write my own rendering code (one WebGL2 fragment shader, 2D canvas layer, raymarching chrome chunk, 9thousand–210,000 6thousand particles, 3D box Tunnel, self-created letter animation). Frameforge was only used as a deterministic renderer, sound, and inspection, and mandated a second pass to recreate the two weakest scenes. Both reviews came to the same conclusion.

| request | A (Skill) vs. Original | B (make it yourself) vs. original |
| --- | --- | --- |
| “Show me whatever you want” show-off | Not measured in this episode | 66:56, 66:57 won |
| 15 second showreel for your resume | 56:65–67 Jim | 66–67:51–53 won |

The original video was also a video in which canvas, shader, and three.js were written directly without a framework. Specific details (recipes, menus, presets, example phrases) written in the skills for each episode were copied directly into all videos. The conclusion is that it was not a lack of parts, but a gap in the framework layer itself.

Remaining weakness in B: System fonts (Helvetica Neue, Futura), so results vary depending on device. Both sides stop at the end. The scene name appears as a screen label. Hidden text under the bright box. Layout audit noted 126 false positives (mostly due to chromatic aberration duplicate letters and letters sticking across margins).

### What I changed {#바꾼-것}

| What I changed | reason |
| --- | --- |
| Creation skills, best practices, `rules.md`: When it comes to motion graphics (showreel, ident, launch, promo, showoff), you have to create them yourself first. The work writes its own rendering code (shader, canvas, three.js, DOM text) and determines camera, easing, particle, and text animation. Blocks, kits, and shader presets have been moved to Appendix `references/utilities.md` (for calm explanations, subtitles, charts, and data videos). | B won the extinction experiment |
| I rewrote `references/showreel.md` to leave only standards and self-inspection. Scene examples, palette tables, code for each technique, and example phrases have all been removed. `kinetic-type.md` also left only the method and contract. A second pass (critique of the contact sheet, redoing the two weakest scenes, and reshooting the sheet) was mandatory. | The specific details of the skill are copied to all videos. |
| Runtime: `<Canvas2D draw>` (erase and redraw every frame, the first picture is after all Google Fonts are downloaded), specify hand-written GLSL in `<Shader>` (compile as is if there is a line `#version`), `<Bloom>` (three's EffectComposer and UnrealBloomPass) in `<ThreeCanvas>`, `rng(seed)` random number sequence. The document is `references/bespoke.md` one page. | Avoid rewriting the base code (GL context, canvas redraw, seed random number) written by B every time. |
| Thanks: Exclude duplicate letters such as `aria-hidden="true"` or `data-fx="ghost"`, and do not count two boxes with identical letters as overlap. The standard for remaining points is increased from 0.25 seconds to 0.3 seconds, and `text_outside_safe` is counted only when it is outside for more than 0.3 seconds at a time. | Causes of 126 false positives |
| Font: The canvas does not redraw the font, so `<Canvas2D>` waits for it. Skill and `rules.md` prohibit system fonts. He wrote that since the auditor cannot see the canvas and shader text, he checks it with a contact sheet. | Results vary by device |
| Template: `_template` is the starting point for creating your own (one WebGL layer, one canvas layer, DOM character layer, beat grid at `audio.json`, seed random number, Google Font, TODO only). The basic tip is a continuously moving lockup, and the poster is a static render that is taken separately. The explanation video pattern (`Glyphs`, `Screen`, `Callout`) of the old template was moved to `examples/samples/explainer-patterns/`. | End stop and scene label |

What we don't have: Ability to raise the canvas to a shader texture (overlapping and mixing layers), the ability to register canvas letters in an audit (check with a contact sheet). Verification: `npx tsc --noEmit`, `npm test`, render a new template and `frameforge check`.

## next time {#다음-회차}

The same four requests are recreated with the same model and measured by the same two tests. The result table and changes are added to this document each round until the passing conditions are met.

## Round 7: Short motion graphics skills (`frameforge-motion`) {#7회차-짧은-모션그래픽-스킬frameforge-motion}

The 6 round was changed to write the code yourself, but both judges gave 2 a win and 2 a loss. The two losing episodes were criticized for being “one word at a time” and “a frozen scene.” The rules read by the production agent, including the reference document, were about 1 million words, and the experimental video made without skills (about 500 words of instructions) beat the original. Therefore, motion graphics requests are only sent with one skill, `frameforge-motion`, which is approximately 550 words. All you read is the skill, the helper document (`bespoke.md`), and the audio format. Intent preservation brief, 2 first amendment, automatic inspection left.

In the same episode, the flash test was modified to measure WCAG relative luminance instead of gray code value. The previous method counted small changes in the dark screen, and production agents would reduce effects to meet the limit. The limit (3 times per second) remains the same.

| work | Sonnet Original: We | Opus Original: Us |
| --- | --- | --- |
| 15 second showreel | 61 : 68 | 66 : 65 |
| Self-introduction | 46 : 65 | 47 : 61 |
| retro launch | 67 : 63 | 60 : 61 |
| Show off your skills | 50 : 67 | 54 : 64 |

Both judges crossed the v2 gate (more than 3 wins out of 4 for each judge, better than the average original) with 3 wins and 1 loss. The average is 56.0 for Sonnet original: 65.8 for us, 56.8 for original Opus: 62.8 for us. The remaining weaknesses are that the showreel repeats the "one word over effect" formula four times, that there is no 3D main character as strong as the original in the retro launch, that the ending lingers for a long time, and that the music generator fades out the last two seconds, missing the ending emphasis sound. The final pass is decided by the user after watching the comparison video.

## Round 8: Three remaining weaknesses {#8회차-남은-약점-세-가지}

After the user passed the 7th round, the three remaining weaknesses were fixed.

- **Missing ending emphasis:** `score.py` faded out the entire mix during the last 2 seconds, causing the emphasis sound in the last scene to be -6.8 dB lower than the previous 1 second, which resulted in a production check. Changed the fade to start after the last emphasis sounds for 0.35 seconds (GENERATION v5). I added the 144 bpm, 15 second, and 13.33 second accent cases to self-check, and the old code fails in this case.
- Only restrictions were added to **Showreel formula repeat, retro protagonist and ending:** and `frameforge-motion`. The main character is a three-dimensional object that receives light rather than a letter, a one-line structure is written for each scene so that the same structure is never used twice (“one word on effect” only once), and the name comes with an emphasis in the last 1.5 seconds and does not stop for more than a second before that. No recipes or examples were included (approximately 720 words).

| work | Sonnet Original: We | Opus Original: Us |
| --- | --- | --- |
| 15 second showreel | 63 : 67 | 60 : 66 |
| Self-introduction | 53 : 62 | 49 : 61 |
| retro launch | 66 : 58 | 61 : 63 |
| Show off your skills | 54 : 68 | 51 : 68 |

Sonnet 3 wins, 1 loss (average original 59.0: us 63.8), Opus 4 wins (original 55.3: us 64.5). In the 7th round, Opus raised the original hand by one point, and both judges raised our hand. Retro launches are different for each judge. In Sonnet, the movement of the starting sphere is small and the loop section is repeated, and the chrome sphere is weaker than the scan line head of the original.
