---
name: frameforge-blocks
description: "직접 작성하는 대신 Frameforge 카탈로그에서 준비된 모션 그래픽 블록(제목, 하단 1/3, 카운터, 카드, 티커, 체크리스트, 키네틱 유형, 차트, 코드, 다이어그램)을 선택하여 src/블록에 배치하세요. 영화에 제목, 이름 카드, 번호, 토스트, 채팅, 티커, 차트 또는 다이어그램이 필요할 때 또는 영화가 아마추어처럼 보이고 텍스트와 카드를 카탈로그 블록으로 대체해야 할 때 사용하십시오."
---

# 프레임포지 블록 {#frameforge-blocks}

`src/blocks/` 저장소의 기준(크기, 마스크, 프로브, 종료)을 이미 충족하는 프레임 기능 React 구성 요소를 보유합니다. 제목, 하단 1/3, 카운터, 카드 또는 티커를 손으로 쓰기 전에 카탈로그를 검색하십시오. 손으로 그린 ​​버전은 영화를 아마추어처럼 보이게 만드는 첫 번째 요소입니다. 이 기술은 텍스트, 하단 및 카드 계열을 다룹니다. 차트, 코드 및 다이어그램 계열은 이 파일 옆의 [data.md](data.md)에 나열되어 있으며, 지도 계열(세계 외곽선, 경로, 자연 지구 데이터의 마커)은 [maps.md](maps.md)에 나열되어 있습니다.

```tsx
import {GlyphRise, LowerThird, StatCard} from '@/blocks';
```

한국어로 된 전체 소품과 발췌문: `docs/reference/blocks-text.md`. 사용 중인 모든 블록: `examples/samples/blocks-reel/Spot.tsx` (구성 `BlocksReel`).

## 선택 방법 {#how-to-pick}

1. 작업 이름을 한 문구(제목, 말하는 사람, 하나의 숫자, 제품 순간, 목록, 여러 항목의 스트립)로 지정합니다. 표의 '사용 시기' 열에서 찾으세요.
2. 장면에 블록 외에 프레임을 채우는 객체가 있는지 확인하세요. 하단 1/3, 토스트 및 카운터는 오버레이입니다. 배경에 혼자 있는 프레임은 얇고 뭉쳐진 수표를 통과하지 못합니다.
3. 블록이 맞지 않으면 `examples/samples/explainer-patterns/Spot.tsx`의 모티프 키트(`@/assets`) 또는 설명 패턴(`Glyphs`, `Screen`, `Callout`)을 사용하세요. 절대 아이콘 라이브러리나 페이드 인되는 일회성 애니메이션을 사용하지 마세요.

## 소품 계약 {#the-prop-contract}

모든 블록은 동일한 소품을 사용하므로 장면에서 동일한 소품을 배치할 수 있습니다.

| 소품 | 의미 |
| --- | --- |
| `frame` | 장면에 의해 전달된 현재 프레임(`useCurrentFrame()` 루트에서 한 번) |
| `at` | 항목이 시작되는 절대 프레임입니다. 블록이 렌더링되기 전에 `visibility: hidden`, 마운트 해제되지 않음 |
| `out` 또는 `duration` | 이탈이 시작되는 절대 프레임 또는 `at` 이후의 프레임; 영원히 붙잡는다는 뜻도 아닙니다. 출구는 같은 축의 입구를 반전시킵니다. |
| `fps` | 기본값 30 |
| `palette` | `{ink, paper, accent, soft}`; 잉크 장면 패스 `{...palette, ink: palette.paper, paper: palette.ink}`, 악센트 장면 `{...palette, accent: palette.ink}` |
| `fonts` | `{display, ui}` `googleFont()`의 글꼴 모음 문자열 |
| `size` | 짧은 쪽에서 호출자가 파생한 블록의 기본 글꼴 크기(px) 보조 텍스트는 0.7×(토스트 본문 및 시간, 스레드 이니셜 0.8×)이므로 보조 텍스트가 있는 블록의 경우 짧은 쪽 ≥ 5%를 전달하고 헤드라인 블록의 경우 ≥ 10%를 전달합니다(`docs/samples/rules.md` 최소값: 레이블 ≥ 3.5%, 헤드라인 ≥ 10%). |
| `x`, `y` | px 배치; 그것들이 없으면 `align` (`left`, `center`, `right`) 블록을 수직 중앙의 5% 안전 영역 안에 배치합니다. 하위 3분의 1 및 티커는 기본적으로 하위 8%로 설정됩니다. |
| `id` | 모션 프로브 키, 기본값 `<block>-<at>`; 한 블록의 두 인스턴스가 동일한 프레임에서 시작될 때 설정 |

모든 동작은 `interpolate`, `spring` 또는 `frame` 중 `Easing`입니다. 각 블록은 하나의 `<MotionProbe>`(텍스트 블록의 경우 패밀리 `text`, 하위 1/3 및 카드의 경우 `card`)를 보고하므로 루트에서 `<MotionSound role="move|land|appear" families={['card', 'text']} />`를 선언하면 영화에 파생된 사운드가 제공됩니다. 글리프 마스크는 템플릿(`0.1em` 상단, `0.06em` 측면 허용)을 따르므로 텍스트 클립 가드가 통과됩니다. 티커에는 `data-clip="allow"`이 표시됩니다.

자신의 장면 코드에 대해 `@/blocks`에서 내보낸 도우미: `blockRise(frame, from, dur, easing?)`, `blockSettle(frame, at, dur, fps, settle)`, `blockPhase(props, enter, exit)`, `blockPlace(props, hidden)`, `blockMask`.

## 카탈로그: 텍스트, 하단 1/3, 카드, 키네틱 유형 {#catalogue-text-lower-thirds-cards-kinetic-type}

| 이드 | 블록 | 가족 | 나만의 소품 | 때 사용 |
| --- | --- | --- | --- | --- |
| `glyph-rise` | `GlyphRise` | 텍스트 | `text`, `stagger=1`, `rise=8`, `by='word'\|'glyph'`, `color`, `weight` | 헤드라인이나 이름; 각 단어는 하나의 단위(모든 프레임의 전체 단어)로 마스크에서 나오고 출구에서 해당 단어를 삭제합니다. |
| `word-cascade` | `WordCascade` | 텍스트 | `lines[]`, `stagger=4`, `color`, `weight` | 두세 줄의 사본; 단어는 아래에서 떨어지고, 무거운 단어는 나중에 더 느려집니다. |
| `zoom-swap` | `ZoomSwap` | 텍스트 | `words[]`, `hold=36`, `swap=16` | 하나의 슬롯 사이클링 대안; 흐림을 통한 Z축 교체, 두 개를 읽을 수 없음 |
| `typewriter` | `Typewriter` | 텍스트 | `text`, `speed=4`, `blink=15`, `by='word'\|'glyph'` | 블록 캐럿 뒤에 한 단어씩 쓰여진 문장; 출구가 그것을 삭제합니다 |
| `highlight-sweep` | `HighlightSweep` | 텍스트 | `before`, `word`, `after`, `delay=12`, `sweep=14` | 한 단어를 강조하십시오. 악센트 바가 그 뒤에 스윕되어 종이가 변합니다. |
| `counter` | `Counter` | 텍스트 | `to`, `from=0`, `decimals`, `prefix`, `unit`, `count=40`, `example`, `lang` | 영화 언어로 된 표 형식의 숫자와 샘플 데이터 태그로 계산되는 숫자 |
| `lower-third` | `LowerThird` | lower-third | `variant` (`clean-bar`, `bold-block`, `kicker-name`, `soft-pill`, `mask-reveal`, `side-rule`), `name`, `role`, `side`, `enter=16`, `exit=12` | 화면 속, 달리는 장면 위, 안전 구역 하단 구석에 누구 또는 무엇이 있습니까? |
| `stat-card` | `StatCard` | 카드 | `value`, `label`, `unit`, `prefix`, `decimals`, `example=true`, `width`, `height` | 잉크 오프셋 블록이 있는 카드에 중요한 숫자 하나; 두 개를 나란히 놓고 비교하다 |
| `notification-card` | `NotificationCard` | 카드 | `icon` (`@/assets`의 키트 구성 요소), `title`, `body`, `time`, `from=top｜right`, `width` | 슬라이드 인, 홀드, 슬라이드 아웃이 가능한 OS 중립 토스트로서의 제품 순간 |
| `message-thread` | `MessageThread` | 카드 | `messages[{side, name, text}]`, `step=24`, `typing=10`, `width` | 각 답장 전에 타이핑 비트가 포함된 짧은 대화 |
| `ticker` | `Ticker` | 카드 | `items[]`, `speed=4`, `cell`, `height` | 그려진 점으로 구분되어 끝없이 스크롤되는 많은 짧은 항목 |
| `checklist` | `Checklist` | 카드 | `items[]`, `stagger=14`, `draw=12` | 그려진 체크 경로로 3~5단계가 표시됩니다. |
| `logo-outro` | `LogoOutro` | 카드 | `brand`, `tagline`, `color` | 마지막 장면: 이름, 악센트 규칙, 태그라인, Still Hold |
| `word-beat` | `WordBeat` | 운동 | `words[]`, `size`, `beat=15`, `fields[]`, `punctuation` | 비트당 한 단어씩 문장; 각 비트는 전체 프레임을 다음 평면 색상 필드로 자르고 단어를 삽입합니다. |
| `thread` | `Thread` | 운동 | `points[[x,y]]`, `loops[]`, `curl`, `draw=45`, `words[{text,x,y,size}]`, `stroke`, `color` | 생각하고 연결하고 따라가기: 단어 아래에 선이 그려지고, 고리 모양으로 말려지고, 머리가 도착하면 단어가 올라갑니다. |
| `text-field` | `TextField` | 운동 | `rows=24`, `corpus[]`, `speed`, `background`, `beat`, `children` | 읽기, 지식, 볼륨: 히어로 라인 뒤의 조밀한 작은 텍스트 스크롤(행은 이미지이며 감사에서는 이를 무시합니다) |
| `whip-pan` | `WhipPan` | 운동 | `from`, `to`, `dur=8`, `direction`, `smear=0.2` | 평면적이거나 완전히 흐릿한 프레임이 아닌 1축 모션 블러를 사용하는 카메라 채찍으로 색상 필드 또는 장면 간 컷 |
| `bauhaus-mosaic` | `BauhausMosaic` | 운동 | `colours[]`, `cols=16`, `beat=15`, `wave`, `flip`, `seed` | 기하학적 비트: 모든 비트에서 파도를 뒤집는 프레임을 채우는 바우하우스 타일 그리드 |
| `toggle` | `Toggle` | 운동 | `on`, `size`, `x`, `y`, `align`, `offColour` | 프리미엄 개체로 전환: 광택 트랙, 스프링 노브, 액센트 채우기 |

키네틱 블록은 차분한 영상이나 데이터 영상에서 단어를 연기합니다(`../frameforge-best-practices/references/utilities.md`). 모션 그래픽 영화는 자신만의 유형의 애니메이션을 작성합니다(`../frameforge-best-practices/references/kinetic-type.md`). 풀프레임 프레임(`WordBeat`, `TextField`, `WhipPan`, `BauhausMosaic`)은 상위 항목을 채우고 `frame`, `at`, `palette`을 사용하지만 `size`/`align`은 사용하지 않습니다.

동일한 목록이 `TEXT_BLOCKS`, `LOWER_THIRD_BLOCKS`, `CARD_BLOCKS` 및 `KINETIC_BLOCKS`(`BlockEntry[]`와 `id`, `title`, `family`, `props`, `when` 포함)가 `@/blocks`에서 `CATALOG`로 병합되었으므로 에이전트나 스튜디오는 런타임에 이를 읽을 수 있습니다.

## 장면에 블록 배치하기 {#placing-a-block-in-a-scene}

```tsx
function Stats({frame}: {frame: number}) {
  const size = S * 0.06;
  return <AbsoluteFill style={{background: palette.paper}}>
    <StatCard frame={frame} at={AT.stats + 4} out={AT.next + 2} x={W * 0.1} y={H * 0.3} size={size} palette={palette} fonts={fonts} value={1284} unit="일" label="이어진 날" />
    <LowerThird frame={frame} at={AT.stats + 26} out={AT.next - 10} size={S * 0.06} palette={palette} fonts={fonts} variant="mask-reveal" name="김온결" role="제품 디자이너 · 가상 인물" />
  </AbsoluteFill>;
}
```

`out` 다음 장면의 와이프 내부에 몇 개의 프레임을 제공하여 와이프가 블록을 덮는 동안 블록이 그대로 유지되도록 합니다. 비트당 2~5초, 하나의 지배적인 모션 방향, 주변 드리프트가 허용된 상태에서 최대 1초의 최종 유지를 유지합니다(`LogoOutro`는 `at` 이후 40프레임을 고정합니다. `drift` 레이어로 감싸서 살아있게 유지합니다).

## 수표 {#checks}

블록은 `frameforge-check`의 필름 체크를 대체하지 않습니다. 허용된 방법을 사용하여 승인된 프레임을 검사하고, `npx tsc --noEmit`, `npm test` 및 `npm run lint:video`를 실행하고, `frame-check` 및 `flash-check`로 요청된 렌더링을 확인합니다. 밀착 인화, 스틸 또는 비디오를 렌더링하기 전에 자산 생성, 네트워크 요청 및 기타 범위를 벗어난 효과가 허용되는지 확인하십시오. 프레임 선택만으로는 이를 방지할 수 없습니다. 허용된 적합한 방법이 없는 경우 영향을 받은 관찰 내용을 확인되지 않음으로 보고하십시오. 부분 확인은 전체 영화 상태를 설정하지 않습니다. 블록 단위 테스트는 `npx tsx --test tests/blocks-text.test.tsx`입니다.
