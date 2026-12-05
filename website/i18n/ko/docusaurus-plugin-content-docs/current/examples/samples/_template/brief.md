# TODO-slug {#todo-slug}

엔진 개요: `prompt.md` 이전에 먼저 작성되었습니다. 사용자의 요청을 하나도 잃지 않고 엔진의 어휘로 변환합니다. `node bin/frameforge.mjs brief-check <slug>`(또는 `npm run brief-check -- examples/samples/<slug>`)는 Concept 및 Structure 테이블 이전에 PASS를 통과해야 합니다. 규칙: `docs/samples/rules.md` 건설.

## 요청 {#request}

<!-- The user's request, verbatim: copy it unchanged, typos included. Never paraphrase here. -->

## 의도 원장 {#intent-ledger}

<!-- One row per clause of the request; together the quoted clauses cover every word of it (brief-check fails on a sentence left over).
kind: must (stated requirement), forbid (stated ban), taste (stated preference; honoured unless it conflicts with a must), implied (what the genre expects but nobody said, e.g. "showreel" -> variety and a name card, "launch video" -> a product reveal; never overrides a stated clause).
means: the concrete engine means (the rendering technique you will write, a seam, an audio.json field, a size/fps/duration value).
verify: where it shows (scene row and frame range) or the check that proves it (frame-check, audit corner_hud, brief duration, ...).
A must clause that states seconds, WxH or fps is compared with entry.tsx. -->

| 조항 | 종류 | 수단 | 확인 |
|---|---|---|---|

## 엔진 번역 {#engine-translation}

<!-- The optimized brief, in engine vocabulary: concept (one idea), world, hero subject, palette derived from the concept (colours by role appropriate to the concept, never a copied default), the rendering layers and techniques you will write (shader, canvas, three.js, DOM type) or, for a calm explainer, the utilities, duration / size / fps, audio direction (bpm, sections, hits). It may add specificity; it never contradicts, weakens or drops a must or forbid row. When the request is open ("you pick"), commit to bold choices and label them "Decision:" so they never read as the user's intent. prompt.md's Concept paragraph and Structure table follow this. -->

## 간격 {#gaps}

<!-- What the engine cannot do or what conflicts (a reference image that was not supplied, a real brand, a paid voice), and the substitute chosen. Never drop silently. Write "None." when there is nothing. Every gap is repeated to the user in the final report. -->
