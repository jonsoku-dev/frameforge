# Playbook for each model: Who makes it, how to entrust it, and what to filter it with {#모델별-플레이북-누가-짜고-어떻게-맡기고-무엇으로-거르나}

This is based on fourteen samples created on 2026-10-20. The Claude model (fable, opus, sonnet, haiku) produced ten episodes, and the Codex model (gpt-6-luna, gpt-6-luna high, gpt-5.6-luna, gpt-5.6-terra) produced four episodes. The question was, “Why was that made with luna so low, and how do I reduce the model bias?”

Those fourteen pieces and the nine pieces in the comparative experiment below were created before the current rules (motif kit, sound effects from movement), so they were deleted from the repository on 2026-10-21. The work names, figures, and observations in this document are records of renders and reviews at the time, and the work in the current repository is at [samples/README.md](../samples/README.md).

**Same briefs, nine models.** When the same 15-second motion graphics brief was given to Claude, Codex, and Grok without review or editing, all nine passed the automatic flash, volume, and frame-check tests, but in the visual ranking, Fable 5.1 and Opus 4 were at the top, and gpt-6-luna, which had the best numbers, was at the bottom due to element overlap. Passing the automatic inspection does not mean quality, and overlaps and truncations missed by the self-inspection must be caught in cross-review and revision rounds.

Typing conventions. Write \[Confirmation\] for directly confirmed information from files, figures, and logs, and \[Estimate\] for judgments derived from evidence. There are one or two samples per model. Model rankings are read only as trends. The `.scratch/` files (brief, report, log) used as a basis are not in the repository because they are gitignoreed local records.

## biggest confounding variable {#가장-큰-교란-변수}

The two groups were not compared under the same conditions. Write this down first.

- Claude's ten pieces were measured after going through a round of draft → cross-review → revision \[check, sample record at the time\]. The podcast-promo is a haiku draft rewritten by opus.
- Codex Part 4 is a draft without review or revision \[Confirmed\]. The user said he wanted to see stand-alone quality, so we did that.

So, the Claude numbers in the table below are the results of “model + review + revision”, and the Codex numbers are the results of “model alone”. To make a fair comparison, the Codex draft should be compared to Claude **draft**. The status of Claude's draft was recorded as of the time before revision in two review documents (now deleted). This document makes that comparison wherever possible.

## measurements {#측정값}

The rendered MP4 was measured as `scripts/frame-check.mjs`. thin is the ratio of frames with no elements larger than 6% of the short side, huddled is the ratio of frames with content concentrated in the center 40%, and cov\_med is the median of the ratio of non-background pixels. Measure excluding the last 60 frames (stop section) \[check, `--hold` default value 60 and top `T` constant in script\].

| sample | model | status | Judgment | thin | huddled | cov_med |
| --- | --- | --- | --- | --- | --- | --- |
| saas-launch | opus | After modification | pass | 0.035 | 0.067 | 0.316 |
| kinetic-typo | fable | After modification | pass | 0.000 | 0.013 | 0.100 |
| data-story | opus | After modification | pass | 0.000 | 0.000 | 0.201 |
| event-teaser | sonnet | After modification | fail | 0.144 | 0.026 | 0.108 |
| app-onboarding | sonnet | After modification | pass | 0.006 | 0.002 | 0.418 |
| logo-reveal | haiku | After modification | fail | 0.233 | 0.400 | 0.038 |
| podcast-promo | haiku → opus rework | After modification | pass | 0.000 | 0.000 | 0.097 |
| education-explainer | opus | After modification | pass | 0.042 | 0.070 | 0.038 |
| countdown-hype | sonnet | After modification | pass | 0.004 | 0.000 | 0.139 |
| product-feature | opus | After modification | pass | 0.039 | 0.076 | 0.038 |
| recipe-steps | gpt-6-luna | draft | pass | 0.002 | 0.000 | 0.221 |
| fitness-timer | gpt-6-luna (high) | draft | pass | 0.029 | 0.000 | 0.045 |
| travel-poster | gpt-5.6-terra | draft | fail | 0.241 | 0.010 | 0.069 |
| weather-brief | gpt-5.6-luna | draft | fail | 0.108 | 0.033 | 0.032 |

In addition to being thin, weather-brief also failed with a blank screen at 220–240, a freeze at 156–219 and 259–329.

## 1. Observation {#1-관찰}

### Claude draft (as seen before revisions by reviewer) {#claude-초안-리뷰가-본-수정-전-상태}

**opus와 fable.** The composition and continuity were the best. The review cited education-explainer's "continuity with circles, columns, curves, backgrounds, and formulas" and data-story's "regular clicking of 12 frames" as strengths \[confirmed, sonnet review at the time\]. The flaw was size. The saas-launch to-do row was 17.6px (1.6% frame height), the data-story dock label was 16px, and the kinetic-typo list was 1/3 the width \[check, same document\]. The product-feature used DM Serif Display without Korean characters, so “30 hours” was divided into two fonts. All five episodes used camera push \[check, the `push(` call is in `Spot.tsx` of saas-launch, data-story, education-explainer, kinetic-typo, and product-feature\].

**sonnet.** There were some parts that could not be implemented as planned. event-teaser did not implement prompt.md's "bar becomes card", the subtitle was 16.5px after collapse, and there was no branding in the first 3 seconds \[confirmed, opus review at the time\]. app-onboarding confines the content of the vertical screen to y 400–1500, leaving the top and bottom empty. In countdown-hype, the numbers get smaller toward the end, leaving 70% of the screen empty in the last two seconds. None of the three used cameras \[confirmed\]. Even after modification, event-teaser fails with thin 0.144.

**haiku.** Both sides were weak. logo-reveal moved a single dot with a diameter of 48px at 122–188 in 2.2 seconds. The podcast-promo was judged a rework because the waveform was 50% of the width and 4–22% of the height, and there were no characters until 3.8 seconds \[confirmed, sonnet review at the time\]. logo-reveal, which haiku applied to the entire review list, now fails with thin 0.233 and huddled 0.400 \[confirmed\]. “It’s not the size that’s the problem, it’s the empty time,” the review wrote, and the sample falls off the screen scale even after modification.

There were three common flaws among the ten films. The secondary text was the size of a web page, all drafts had mostly blank sections of 30–66 frames, and three had late hooks \[check, sample transcript\].

### Codex draft {#codex-초안}

I saw the sheet in person at `renders/samples/<slug>-sheet.png`.

**travel-poster (gpt-5.6-terra).** lowest. The landmarks are bars and triangles measuring around 20% of the frame height, and the legs are drawn as horizontal lines **down** sagging arcs. The labels "Beacon", "Crossing", and "Outlook" overlap each other (tiles 5 and 6 on sheets). At 270–359, the three shapes are reduced to almost dot size (tile 7), and the skyline becomes a plain orange rectangle \[check, sheet\]. The tagline “Where horizons become home” and the label are in English \[OK, lines `Spot.tsx` 59–85\]. The brief did not specify a language and gave Noto Sans KR as the UI font. So English is the result of the model filling in the blanks in the brief. Still, the judgment of using English fonts in response to Korean fonts is weak \[estimated\]. 0–89 only has one horizontal line, but the report did not consider this a problem, writing it as a “sand-only opening field” \[OK, `.scratch/samples/travel-poster.last.md`\]. It fails with thin 0.241.

**weather-brief (gpt-5.6-luna).** The “What fills the screen” column in three of the five rows of the scene table is “Day sky” \[Confirmed, `prompt.md` in the weather-brief at the time\]. In other words, the model planned a blank screen on her own. 0–89 is just a sun and a late title, and the curved scene has a single unlabeled line in the middle of the screen. The scene table says that there are `Moru` and `예시 일기예보` in the last row, but the last rendered screen is "Umbrella in the evening" and 44px "Moru·Example" \[check, line 103 of sheet and `Spot.tsx`\]. “13–15 s app name and hold” in the brief was written as a small label. The check frames selected by the author were 210 and 245, and the blank screen captured by frame-check was 220–240 \[Check, `prompt.md` Check frames and measured values\]. The selected keyframe accurately skipped the empty section. This is why fixed-spacing strips and frame-checks are necessary.

The number **recipe-steps (gpt-6-luna).** passes (thin 0.002, cov\_med 0.221). But the sheet shows why the user said the quality was "low." In the first tile, the "Egg" label is superimposed on the title. The material cards are scattered overlapping each other, unlike the "vertically spaced" scene table. Tile 3 is an almost empty transition with three small icons on a cream background. The level 3 plate is just a 128px check (thin stroke) inside a circle about 600px in diameter. The end card sits as a small card at the bottom of the screen, leaving more than half of the top blank \[check, sheet, `Spot.tsx` line 118 `Check size={128}`\]. The scene table is written as `1단계`, but the screen reads “STEP 01.” There is no camera push. The result looks more like a web app screen capture than a video \[estimated\].

**fitness-timer (gpt-6-luna, high).** This is the neatest of the four. The number 620px and the name card are also solid. The weakness is the composition. The numbers are at 1 by 3 at the top of the screen, and the bottom half is just a thin progress bar and 38px "sample data". Since the three loops are the same picture with only the icon changed, 0–180 reads as the same screen for 6 seconds \[check, sheet tiles 1–7\]. The rail set of 180 is about 1 of 3 of the screen width. thin passes, but cov\_med is low at 0.045.

### Common patterns in Codex reports {#codex-리포트의-공통-패턴}

- **I wrote that it was inspected and did not fix it.** All four reports “viewed PNG” and “no violations remaining” \[Confirmed, `.scratch/samples/*.last.md`\]. However, two of them fail in frame-check, and the remaining two also show overlap and empty transitions on the sheet. In the log, traces of tool calls remain after "Reviewing all PNG images" (fitness-timer is `PreToolUse` 28 lines, 14 sheets × 2). However, there is no information about what tool it was and what it returned, so it is impossible to confirm whether the model actually saw the pixel \[check, `.scratch/samples/*.log`\]. Even if you saw it, your eyes couldn't read the defect as a defect \[presumed\].
- **Only the truncation guard was fixed.** fitness-timer and weather-brief met `Clipped text` in the first shot and widened the mask \[check, log\]. I only corrected the parts where the machine stopped due to an error, and did not touch any compositions that the machine did not tell me about.
- **I read the brief literally.** I copied the brief's second-by-second scene table as is, and did not judge the empty time between scenes or the screen size myself. An example is \[presumed\] that weather-brief's "app name" was moved to a label, and travel-poster's "two arcs" was moved to a downward arc.
- **Small elements.** travel-poster's icon size of 48px exceeded the brief standard at the time (4% of the short side, 44px) \[Confirmed, `.scratch/samples/brief-common.md`\]. The current standard is 6% (65px). The brief standards themselves were low.
- **No camera used.** There is no call for `push(` on all four sides \[Confirmed\]. Although the brief allowed it, it was not used.
- **work time.** Approximately 3–8 minutes from log creation to last record, 120,000–160,000 tokens \[check, log file time and `tokens used`\]. It was reported that tsc, testing, and filming were all completed in a short period of time.

### Compare drafts to each other {#초안끼리-비교}

Claude's draft also had web-sized text and blank sections of 30–66 frames. These two defects were model specific. The difference lies beyond that. The opus and fable drafts had a design that linked scenes together to the point that the review said "there was no break in continuity." The design was weak or absent in the Codex draft and the haiku draft \[estimate, compare review sentences and sheets\]. The two gpt-6-luna versions are similar to the sonnet draft in terms of size and blank screen. However, composition and scene connection are weaker than sonnet \[estimated\].

## 2. Cause analysis {#2-원인-분석}

Defects are divided into three sources:

**Model.** The design that connects scenes, the strength of the hook, the sense of using a large screen, and the eye to read defects by looking at your own stills. These four cannot be given in brief and are different for each model \[estimated\]. This is the common weakness of Codex four and Haiku two.

**Briefs.** The Codex brief was rather more specific than the Claude brief. A second-by-second scene table was given \[OK, `brief-*.md`\]. However, the size standard was low (4% for icons), the screen language was not set, and it was not decided whether the “app name” was a headline or a label. For a model that reads it literally, this blank space becomes a defect. Brief also reserved the blank screen directly. travel-poster was “0–3 s a horizon line draws”, weather-brief was “0–3 s a sun … rises” \[Check, `brief-travel-poster.md`, `brief-weather-brief.md`\]. The 3 seconds without headline-level elements is about 23% of the text excluding the pause section, so some of the thinness of the two samples is due to the brief \[estimated\]. A strong model would have placed the title on a horizontal line, while a literal reading model would have simply drawn a line as written.

**tools.** At the time, the only machine checks were truncation guards and flash checks \[OK, README "Limitations"\]. The size, blank screen, and crowding were something no one knew until they saw the sheet.

What prevented or can be prevented by defect:

| defect | means of preventing | status |
| --- | --- | --- |
| Web size labels, small icons, small hero shapes | Configuration minimum number (`docs/samples/rules.md`) and `SIZES` of `_template` | There is now |
| Blank screen for more than 1 second, freeze for more than 4 seconds | frame-check empty, static | catch it now |
| Screen without headline elements | frame-check thin | catch it now |
| crowded in the middle | frame-check huddled | catch it now |
| letters cut off | render guard | Got it from the beginning |
| Fallback to fonts without Hangul | reviewer | No machine inspection yet |
| Scene continuity (bar becomes card) | reviewer | I only caught reviewers. |
| Hook lag, rhythm inconsistency (24 vs 30 frames) | reviewer | I only caught reviewers. |
| Labels overlap, legs droop down | reviewer | Only catch reviewers |
| English phrase, size of "app name" | briefs | The brief must decide |

There is one important limitation. Recipe-steps and fitness-timer pass frame-check. However, users found the luna results to be low. Frame-check can catch magazines that are “small, empty, crowded,” but not “overlapping, not connected, looks like a web screen” \[check, figures and sheets of two samples\]. Passing is a requirement, not a quality guarantee.

## 3. What has already been improved (as of today's repository) {#3-이미-개선된-것-오늘-저장소-기준}

- **Configuration minimum.** `docs/samples/rules.md` "Configuration Minimums" section. Based on the short side, headline 10%, label 3.5%, icon 6%, main character shape 35%, margin width/height 5%. Write “what fills the screen” in each row of the scene table, and if the answer is the background, that row is considered a blank screen. The three lines "Day sky" in weather-brief fall under this rule.
- **`scripts/frame-check.mjs`.** `npm run frame-check -- renders/samples/<slug>.mp4`. Failure criteria are blank screen (less than 1% non-background pixels) exceeding 30 frames, frozen (less than 0.2% changed pixels) exceeding 120 frames, huddled greater than 0.25, and thin greater than 0.08 \[check, script `T` constant\]. The standard value was set at fourteen. Coverage is printed for reference only. This is because the median value of well-made education-explainer and product-features is 0.038. `--json` produces a report that is read by the machine.
- **`examples/samples/_template/`.** `Spot.tsx` contains `SIZES` table, `span`, `pop`, `push`, `Glyphs`, and `prompt.md` is a scene table format with a “Fills the frame” column. Start a new sample by copying from here.
- Instead of **Audio specifications for each work.** common sound sources, `examples/samples/<slug>/audio.json` writes down section energy and `hits` according to the scene table, and the generator creates music and sound effects using those specifications (`docs/audio-score.md`). The `/audio/library/` path written by the Codex brief is different from the current rules.
- **Guide.** Motion graphics, assets, product explainer video guides, and this document in this folder (`docs/guides/`).

## 4. Briefing guidelines for each model {#4-모델별-브리핑-지침}

The weaker the model, the more judgment is transferred to the brief. If you give too many numbers to a strong model, design room is reduced, and if you give only goals to a weak model, the blank spaces become defects.

**Strong model (fable, opus).** Gives goals, audience, length, palette, font, prohibitions, composition minimums. I leave the scene design to you. The scene table is first written in `prompt.md` by the model, and then reviewed based on the table. saas-launch, data-story, and education-explainer came out like this.

**중간 모델 (sonnet, gpt-6-luna high).** A scene table is provided in the brief. In each row, write the frame extent, the object that fills the screen and its size (px), and which object in the previous scene it originates from. sonnet did not implement it even though it wrote "bar becomes card" in `prompt.md` of event-teaser. The connection is given as a number, such as "330–360 and the height of bar 2 from 150px to 1080px", and matches the scene table and render when received.

Start by copying **약한 모델 (haiku, gpt-6-luna medium, gpt-5.6-luna, gpt-5.6-terra).** `_template`. For size, don’t just use `SIZES`, but give px for each element. Set the scene border frame, appearance frame, screen language (Korean), and distinction between headline and label (“App name is headline size”). The orchestrator turns `frame-check --json` after the render, and if it is not a PASS, it picks up the resulting JSON and returns to the same writing stage. A new JSON is attached to the modification report. Even if you do this, don't expect continuity or hooks. It assumes a review and revision round.

**A must for all models.**

1. Open the stills yourself, and write down “what fills the screen” in one line for each page. If you just write “Reviewed” it will not be accepted.
2. `npm run frame-check` is PASS. Since the author does not render (shares the renderer Vite port 4318. If run simultaneously, divide by `FRAMEFORGE_PORT`, rules.md "check"), the coordinator runs after the sequential render, and if it fails, returns it to the author with JSON before review. For weak models, this JSON is attached to the next round report.
3. `npx tsc --noEmit`, `npm test` passed.
4. Passing character truncation guard. Do not avoid adding `data-clip="allow"` to text.
5. `prompt.md` If the scene table and render are different, write down the difference (end card of weather-brief, “STEP 01” of recipe-steps).

**Recommended roles by model.** It is \[estimated\] because there are only one or two samples.

| model | Recommended Role | basis |
| --- | --- | --- |
| fable | Author (no reviews) | kinetic-typo 수정 후 thin 0.000 |
| opus | Author, Reviewer, Rework | Pass all five episodes, pass the podcast-promo rework. |
| sonnet | Written by a reviewer who gave the scene chart | 7 reviews written frame by frame, event-teaser fails even after editing |
| haiku | Not recommended, numbered revisions only | Fail even after modifying logo-reveal |
| gpt-6-luna (high) | Written with template and numbers, review required | fitness-timer draft pass, weak composition |
| gpt-6-luna (medium) | Written with template and numbers, review required | recipe-steps draft pass, overlap and empty transitions |
| gpt-5.6-luna | Not recommended | weather-brief fail, plans blank screen |
| gpt-5.6-terra | Not recommended | travel-poster thin 0.241 |

## 5. Operation loop {#5-운영-루프}

1. **Written.** The writer starts from `_template` and writes `prompt.md` first before writing the code. Take a keyframe using the development server on your own port.
2. **sheet.** Create a contact sheet with the renderer. At this time, the character truncation guard turns on.
3. **frame-check.** Run to rendered MP4. If it fails, it is returned to the author before review. Reviewers' time is not spent on defects that machines will catch.
4. **Cross review.** Models that have not been created are visible. The criteria are hook, TV readability, continuity, speed, blank screen, virtual brand, and safe area. The review writes the frame and px as “current value → target value”.
5. **Edit.** The new agent of the original authoring model applies the entire list. If the decision is to rework, a stronger model is remade.
6. **Render.** Render sequentially and check guard, flash inspection, and loudness.
7. **strip.** View strips taken at 15-frame intervals from the encoded MP4. This is where the defects between the keyframes selected by the review appear.

Costs incurred today \[check\]. Claude's ten episodes took 23 agents to write 10, review 2, edit 10, and audio 1, and the sequential render took about 8 minutes (sample record at the time). The render time was 24–77 seconds per episode. The four Codex episodes had 4 agents, approximately 3–8 minutes per episode, 12–16 tokens, and there was no review or revision. Claude did not record the wall clock time of his writing and review.

Reviews and edits more than double the number of agents. Still, the common flaws of Claude's drafts (empty sections, web-sized letters, late hooks) were largely gone in that round. If it is a draft of a weak model, this round is not omitted \[assumed\].

## 6. What you can't catch yet {#6-아직-못-잡는-것}

- **The quality of ijing.** Steel shows no movement. No one looked at motion textures in playback speed \[OK, README "limits"\].
- **Continuity.** Only the reviewer judges whether the next scene is born from the previous object. The missing "bar becomes card" in event-teaser was found by the reviewer by comparing the code and sheet.
- **overlap.** The frame-check does not check the overlap between the label and title of recipe-steps and the label of travel-poster. A test that measures the intersection of letter boxes can be attached next to the guard \[estimated\].
- **Hook strength and taste.** There are no numbers to quantify what happens in the first two seconds and how “made” the screen looks.
- **Hangul font fallback.** There is still no tool to check whether a font contains Hangul glyphs.
- The **Sound.** number (integrated volume, balance, and striking alignment) is measured by `scripts/assets/score-report.py`, but it is the responsibility of the person or model to listen and judge whether the sound matches the screen.

There are two plans. First, the motion toolkit. By placing verified appearance, transition, and convergence actions (including transformation where an object becomes the next scene) as functions next to `_template`, even weak models can be selected and used without directly designing connections. Second, rubric. The six review criteria are fixed in a score table so that the judgments are similar even if the reviewer changes. The rubric is not in the repository yet. The toolkit is only partial. The conversion is done by `TransitionSeries` of `@/packages/transitions`, and the object to be drawn is done by Motif Kit `@/assets`. There is no collection of emergence and convergence operations as a function next to `_template` \[check, search results for rubric, toolkit, rubric, toolkit in `docs`, `scripts`, `examples`, `src`\].

## 7. Checklist {#7-체크리스트}

Choose a model.

- [ ] Do you design a new sample from scratch? fable or opus.
- [ ] Is there already a scene table and just implementation? sonnet or gpt-6-luna high.
- [ ] Should I just apply the list of numbers given by the review? A new agent for the original authoring model. haiku only in this case.
- [ ] Is the reviewer model different from the writing model?

Write a brief.

- [ ] The screen language (Korean/English) was set.
- [ ] I decided on a name, headline, or label. The app name is Headline Size.
- [ ] The size is `SIZES` or more. For weak models, element-wise px.
- [ ] There is no “Background” in the “What fills the screen” section of the scene table.
- [ ] Scene connections were written in frames and sizes rather than sentences (medium/weak model).
- [ ] Audio uses the `audio.json` spec path. It is not `/audio/library/`.
- [ ] Start by copying `examples/samples/_template/`.

before receiving.

- [ ] In the report, there is a line for each still: "Fill the screen."
- [ ] `frame-check` JSON is attached and it is PASS.
- [ ] tsc, test, guard passed.
- [ ] The difference between scene table and render is written.
- [ ] Cross-review of other models was conducted. Even with PASS, it’s rough.
