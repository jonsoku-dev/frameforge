# 글로우 스케치

짙은 남색 위에 빛의 펜으로 그리고, 선의 밝기와 움직임으로 거리와 사건을 보여 준다. 좌표계는 1440×810이다.

8초 안에 등장 → 이동이나 변화 → 도착과 맺음을 보여 준다. 움직이는 도중에 끝내지 말고 마지막 1초에는 끝 구도를 유지한다.

1. **배경 층을 놓는다.** `StyleCanvas`에 `StarField frame={frame}`과 `NeonHaze`를 넣는다. 하단 1/3에 `NeonGrid`로 깊이를 주거나 `NeonContours`에 지평선, 구름, 암벽의 긴 경로를 준다. 윤곽은 먼 층 `depth={.6}`, 가까운 층 `depth={1.4}` 정도로 두 세트를 겹친다. 빈 쪽에 조연 실루엣을 하나 놓아 좌우 무게를 맞춘다.
2. **주 피사체를 그린다.** 폭 또는 높이의 절반 이상을 쓰는 큰 윤곽을 먼저 잡는다. 짙은 내부 면으로 뒤의 선을 가린다. 가장 중요한 윤곽에 `NeonStroke`의 청록 몸통과 밝은 심지, 넓은 번짐을 쓴다. 내부선과 먼 물체는 `glow={0}`과 낮은 `opacity`로 눌러 같은 밝기의 선이 반복되는 것을 피한다.
3. **대기와 빛을 넣는다.** 보라색은 공간의 깊이, 청록은 주 피사체, 호박색은 눈·창·접점에 쓴다. 궤도나 고리 표면은 `NeonOrbit`으로 타원을 그려 깊이와 방향을 준다. 작은 초점은 `NeonDot`으로 만들고 `NeonPulse`로 빛 한 토막이 경로를 따라 이동하게 한다. 화면 아래나 반대쪽 모서리에 안개와 얇은 선이 남는지 확인한다. 글은 필요할 때 여백에 중성색 고딕체로 놓는다.
4. **공간을 건너 도착한다.** 시작 위치와 목적지를 한 화면 안에 놓는다. `neonJourney`의 `travel`로 피사체 좌표를 바꾸고, 같은 값으로 원경과 전경을 서로 다른 거리만큼 이동시킨다. 목적지는 가까워질수록 `NeonArrival`의 `progress`로 밝힌다. `arrival`까지 이동과 주요 몸짓을 끝내고 마지막 1초에는 도착한 자세와 빛을 유지한다. `NeonTrace`에 `frame`, `fps`, 각 사건의 시작 프레임 `from`을 준다. `intensity`가 1이면 gentle 스프링의 진행을 사용한다. 0에 가까울수록 시작점에서 더 많은 선이 보이고, 1보다 크면 선의 시작이 늦어진다.

```tsx
const {travel} = neonJourney({frame, fps, durationInFrames, from: 16});
<StyleCanvas>
  <StarField frame={frame} shift={-20 * travel} />
  <NeonHaze y={520} />
  <NeonGrid frame={frame} horizon={560} />
  <NeonContours frame={travel * 220} depth={.8} paths={distantPaths} />
  <NeonArrival x={1120} y={580} progress={travel ** 3} />
  <g transform={`translate(${260 + travel * 860} 580)`}>
    <path d={silhouette} fill={neon.ink} />
    <NeonTrace d={outline} frame={frame} fps={fps} from={3} width={4} />
  </g>
</StyleCanvas>
```
