# 벤토 대시보드

가장 중요한 수치 하나를 크게 두고, 그 이유를 크기가 다른 카드로 설명한다. 제목과 기간은 첫 프레임부터 읽을 수 있어야 한다.

기본 8초 장면은 등장 → 이동이나 변화 → 도착과 맺음을 보여 준다. 움직이는 도중에 끝내지 말고 마지막 1초에는 끝 구도를 유지한다.

1. **화면을 먼저 나눈다.** 1920×1080에 `StyleCanvas`와 `ReportHeader`를 놓는다. 제목 아래에 폭 55–60%의 주 카드 1개를 두고 나머지 폭에 작은 카드 2개와 넓은 보조 카드 1개를 쌓는다. 더 작은 지표가 많으면 보조 카드를 두 칸으로 나눈다. 20–24px 간격을 유지하고, 작은 카드에도 짧은 제목·큰 숫자·단위를 넣는다. 예시 수치는 제목 아래에 한 번 표시한다.
2. **데이터의 질문에 맞춰 카드를 고른다.** 크기 비교는 `BentoBars`, 시간 추이는 `BentoLine`의 축과 눈금으로 보여 준다. 막대 차트는 카드 폭에 맞춰 그려진다. `viewWidth`, `viewHeight`로 가로세로 비율을 바꾸고 `axisSize`, `legendSize`, `valueSize`로 축·단위, 범례, 강조 수치의 글자 크기를 조절한다. 숫자 옆에 짧은 추이만 필요하면 `BentoSparkline`, 하나의 달성률이면 `BentoRing`을 쓴다. 구성비는 넓은 카드의 `BentoDonut`이나 `BentoShares`, 상위 항목은 `BentoRank`에 순서와 실제 수치를 준다. 꺾은선·막대의 `max`에는 양수 축 최댓값을 넣는다. 도넛의 `share` 합은 100으로 맞춘다. 여러 항목을 차례로 공개하려면 1.5–2초 동안 `progress`를 0에서 1로 올린다. 범례의 값은 해당 부채꼴이 채워질 때 나타난다.
3. **강조를 나눈다.** 짙은 녹색은 주 카드, 회백색과 옅은 세이지는 보조 카드에 쓴다. 연두는 어두운 카드의 기준값, 호박색은 경계와 보조 추이에 쓴다. 값과 단위로도 강조의 이유를 읽을 수 있어야 한다. 빈 칸을 배지로 덮지 말고 제목과 카드의 크기를 지표 수에 맞춘다.
4. **카드 등장 뒤에도 새 정보를 보여 준다.** `bentoCue`의 `enter`·`offset`으로 카드를 먼저 놓고, 다른 지연값의 `fill`로 수치와 도표를 차례로 완성한다. `BentoCard`의 `focus`에 `bentoFocus({frame, from, to})`를 주면 읽는 순서대로 호박색 경계가 이동한다. 마지막 약 1초에 표시값을 고정한다. `intensity`는 카드 등장 중 세로 이동 거리만 바꾼다. 0에서도 등장 투명도와 차트 진행은 유지된다.

```tsx
const enter = bentoCue({frame, fps, delay: 12});
const draw = bentoCue({frame, fps, delay: 45});
<BentoCard title="시간별 주문" progress={enter.enter} offset={enter.offset}
  focus={bentoFocus({frame, from: 45, to: 100})}>
  <BentoLine label="시간대별 주문 건수" labels={times} values={orders}
    max={400} progress={draw.fill} />
</BentoCard>
```
