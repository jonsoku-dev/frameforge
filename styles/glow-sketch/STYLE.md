# 글로우 스케치

짙은 남색 위에 빛의 펜으로 그리고, 선의 밝기와 움직임으로 거리와 사건을 보여 준다. 좌표계는 1440×810이다.

기본 8초 장면은 등장 → 이동이나 변화 → 도착과 맺음을 보여 준다. 움직이는 도중에 끝내지 말고 마지막 1초에는 끝 구도를 유지한다.

1. **배경 층을 놓는다.** `StyleCanvas`의 `glowColor`, `midColor`, `background`로 중앙, 중간, 가장자리 색을 고른다. `StyleCanvas`에 `StarField frame={frame}`과 `NeonHaze`를 넣는다. 하단 1/3에 `NeonGrid`로 깊이를 주거나 `NeonContours`에 지평선, 구름, 암벽의 긴 경로를 준다. 윤곽은 먼 층 `depth={.6}`, 가까운 층 `depth={1.4}` 정도로 두 세트를 겹친다. 빈 쪽에 조연 실루엣을 하나 놓아 좌우 무게를 맞춘다.
2. **주 피사체를 그린다.** 장면 규모에 맞게 피사체 크기와 `NeonStroke`의 `width`를 고른다. 골목이나 항구의 깊이가 중요하면 멀리 있는 작은 피사체와 진행 방향의 여백을 살린다. 내부 면을 채우고, 피사체의 작은 윤곽과 만나는 배경 선은 어둡게 하거나 비켜 놓는다. 내부선과 먼 물체는 `glow={0}`과 낮은 `opacity`로 눌러 초점을 분리한다.
3. **대기와 빛을 넣는다.** 서로 다른 색의 광원을 두 개 이상 배치한다. `NeonLight`로 광원 아래 벽에 번짐을 만들고, 젖은 바닥이나 수면에는 `surface="reflection"`과 넓고 납작한 반경을 준다. 두 색이 각각 광원과 표면에 이어지게 한다. 궤도나 고리 표면은 `NeonOrbit`으로 타원을 그려 깊이와 방향을 준다. 작은 초점은 `NeonDot`으로 만들고 `NeonPulse`로 빛 한 토막이 경로를 따라 이동하게 한다. 화면 아래나 반대쪽 모서리에 안개와 얇은 선이 남는지 확인한다. 글은 필요할 때 여백에 중성색 고딕체로 놓는다.
4. **공간을 건너 도착한다.** 시작 위치와 목적지를 한 화면 안에 놓는다. `neonJourney`의 `travel`로 피사체 좌표를 바꾸고, 같은 값으로 원경과 전경을 서로 다른 거리만큼 이동시킨다. 목적지는 가까워질수록 `NeonArrival`의 `progress`로 밝힌다. `arrival`까지 이동과 주요 몸짓을 끝내고 마지막 1초에는 도착한 자세와 빛을 유지한다. 걷거나 흔들리는 피사체는 진행에 맞춰 높이·기울기를 바꾼 뒤 자세를 정리한다. `NeonTrace`에 `frame`, `fps`, 각 사건의 시작 프레임 `from`을 준다. `intensity`가 1이면 gentle 스프링의 진행을 사용한다. 0에 가까울수록 시작점에서 더 많은 선이 보이고, 1보다 크면 선의 시작이 늦어진다.

```tsx
const {travel} = neonJourney({frame, fps, durationInFrames, from: 16});
<StyleCanvas>
  <StarField frame={frame} shift={-20 * travel} />
  <NeonHaze y={520} />
  <NeonGrid frame={frame} horizon={560} />
  <NeonContours frame={travel * 220} depth={.8} paths={distantPaths} />
  <NeonLight x={310} y={651} rx={175} ry={40} color={neon.cyan} surface="reflection" />
  <NeonLight x={1120} y={651} rx={200} ry={55} color={neon.amber} surface="reflection" />
  <NeonArrival x={1120} y={580} progress={travel ** 3} />
  <g transform={`translate(${260 + travel * 860} 580)`}>
    <path d={silhouette} fill={neon.ink} />
    <NeonTrace d={outline} frame={frame} fps={fps} from={3} width={4} />
  </g>
</StyleCanvas>
```
