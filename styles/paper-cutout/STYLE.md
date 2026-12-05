# 페이퍼 컷아웃

하늘과 풍경에 색지를 겹쳐 만든 장면이다. 큰 실루엣과 눌린 그림자, 색지 단면이 한눈에 읽혀야 한다. 좌표계는 1440×810이다.

기본 8초 장면은 등장 → 이동이나 변화 → 도착과 맺음을 보여 준다. 움직이는 도중에 끝내지 말고 마지막 1초에는 끝 구도를 유지한다.

1. **배경부터 세 층을 쌓는다.** `StyleCanvas`의 `skyPalette`는 `sunset`(기본), `day`, `night`, `snow`를 받는다. `sun`과 `sunRadius`로 해나 달을 배치한다. `snow`는 흐린 하늘만 그린다. `PaperTerrain`을 먼 언덕, 중간 지형, 가까운 바닥 순으로 겹친다. `form="wave"`는 물결에, `form="dune"`은 비대칭 모래 언덕에 쓴다. `height`를 낮추거나 `flip`을 주어 모서리 모양이 반복되지 않게 한다. `CloudBank`의 높이·크기·`flip` 방향을 달리해 하늘과 지평선을 연결한다.
2. **주 피사체를 큰 색지 세 장으로 잡는다.** `PaperPiece`에 몸통 면, 빛을 받는 옆면, 가까운 조각의 SVG 경로를 각각 넣는다. 얇은 색지의 `depth`는 2–4, 전경의 두꺼운 조각은 7–12부터 확인한다. 앞쪽일수록 밝은 단면과 긴 그림자가 보인다. 사람의 얼굴과 손은 축소 프레임에서 알아볼 수 있는 크기로 그리고, 그림자가 눈과 턱을 덮는지 확인한다.
3. **이음새와 공기를 그린다.** `StyleCanvas`의 섬유는 모든 층 위에 겹친다. 큰 면에는 색지 이음새나 가는 곡선 두세 개를 얹는다. `PaperWake`를 바람과 물살의 방향에 맞춰 둔다. 빈 하단에는 어두운 전경 조각을, 주 피사체 반대편에는 작고 밝은 태양 또는 구름을 둔다.
4. **구도를 바꾼다.** `paperDrift`에서 초반 안착값 `rise`, 전체 진행 `travel`, 호흡값 `bob`을 얻는다. `PaperLayer`의 `depth`를 먼 층 .25, 사이 층 .8, 전경 1.4로 주면 가까울수록 가로와 세로로 많이 움직인다. 세로 시차를 끄려면 `verticalTravel={0}`으로 두고 `lift`는 생략한다. 시작에는 전경 뒤에 주 피사체 일부를 숨긴다. 중반에 가림을 풀고 큰 호를 그리며 화면을 건넌다. 끝에는 시작과 다른 쪽에 전신을 놓고 작은 흔들림을 남긴다. `intensity`는 `bob`의 진폭에 곱한다. 0이면 이 흔들림이 멈추고 층과 주 피사체의 큰 이동은 유지된다.

```tsx
const {rise, travel, bob} = paperDrift({frame, fps, duration: durationInFrames / fps, intensity: 1});
return <StyleCanvas sun={[970, 270]} sunRadius={115}>
  <PaperLayer depth={.3} travel={travel}>
    <PaperTerrain y={410} fill="#bc8292" edge="#8e5988" />
  </PaperLayer>
  <PaperLayer depth={.8} travel={travel} rise={rise} lift={65}>
    <PaperTerrain y={520} fill={paper.rose} edge={paper.plum} flip />
  </PaperLayer>
  <g transform={`translate(${travel * 380} ${12 * bob})`}>
    <PaperPiece d={outline} fill={paper.blue} depth={7} />
  </g>
  <PaperLayer depth={1.4} travel={travel}>
    <PaperTerrain y={652} form="wave" fill={paper.plum} edge={paper.rose} />
  </PaperLayer>
</StyleCanvas>;
```
