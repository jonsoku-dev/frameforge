import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../styles/', import.meta.url));

const kitExports = {
  'bento-dashboard': {
    bento: '대시보드 팔레트와 글꼴 설정.',
    StyleCanvas: '벤토 보고서의 배경과 기본 글꼴.',
    ReportHeader: '제목, 부제, 기간을 배치하는 헤더.',
    BentoCard: '등장 진행도와 테두리 강조를 받는 카드.',
    bentoCue: '프레임과 지연값으로 카드 등장, 이동, 채움의 진행도를 계산.',
    BentoBars: '실제 수치와 단위를 표시하는 막대 차트.',
    BentoShares: '항목별 비중을 가로 막대로 표시.',
    bentoFocus: '지정한 프레임 구간의 카드 강조 정도를 계산.',
    BentoSparkline: '숫자 옆에 두는 작은 추이선.',
    BentoLine: '축과 눈금이 있는 꺾은선 차트.',
    BentoRing: '단일 달성률을 표시하는 고리.',
    BentoDonut: '부채꼴과 범례로 구성비를 표시.',
    BentoRank: '항목과 수치를 순위 목록으로 표시.',
  },
  'glow-sketch': {
    neon: '먹빛, 청록, 보라, 호박색 네온 팔레트.',
    StyleCanvas: '짙은 남색 배경을 가진 1440×810 SVG 캔버스.',
    StarField: '프레임에 따라 천천히 반짝이는 별밭.',
    NeonStroke: 'SVG 경로에 발광 테두리와 밝은 중심선을 그림.',
    NeonPulse: 'SVG 경로를 따라 움직이는 짧은 빛.',
    NeonDot: '지정 좌표에 작은 광점과 후광을 그림.',
    neonDraw: '프레임과 지연값을 선을 그리는 진행도로 변환.',
    NeonTrace: '지정 프레임부터 SVG 경로를 스프링으로 그림.',
    NeonHaze: '수평선 부근에 퍼지는 색 안개.',
    NeonContours: '깊이에 따라 이동하는 원경 윤곽선.',
    neonJourney: '마지막 1초 전에 끝나는 여정 진행도와 도착 프레임을 계산.',
    NeonArrival: '도착 좌표를 밝히는 타원형 빛과 고리.',
    NeonGrid: '지평선을 기준으로 흐르는 원근 격자.',
    NeonOrbit: '기울어진 타원 궤도와 그려지는 궤도선.',
  },
  'paper-cutout': {
    paper: '종이 풍경과 피사체의 기본 팔레트.',
    StyleCanvas: '노을과 종이 섬유를 합성하는 1440×810 SVG 캔버스.',
    PaperSun: '지정한 위치와 크기로 태양을 그림.',
    PaperPiece: 'SVG 경로에 색지 단면과 두께를 더함.',
    CloudBank: '크기와 방향을 바꿀 수 있는 겹친 종이 구름.',
    PaperWake: '바람이나 물의 흐름을 나타내는 종이 곡선.',
    paperDrift: '프레임을 안착, 이동, 흔들림 값으로 변환.',
    PaperLayer: '깊이에 비례하는 시차 이동을 자식 SVG 요소에 적용.',
    PaperTerrain: '단면이 보이는 언덕, 물결, 모래 언덕 레이어.',
  },
};

export function listStyles(query = '') {
  const term = query.trim().normalize('NFC').toLowerCase();
  return readdirSync(root, {withFileTypes: true})
    .filter(entry => entry.isDirectory() && /^[a-z]+(?:-[a-z]+)*$/.test(entry.name))
    .map(({name}) => JSON.parse(readFileSync(join(root, name, 'style.json'), 'utf8')))
    .filter(style => JSON.stringify(style).normalize('NFC').toLowerCase().includes(term))
    .sort((a, b) => a.number - b.number)
    .map(({id, number, name, pack, summary}) => ({id, number, name, pack, summary}));
}

export function getStyle(key) {
  const match = listStyles().find(style => key === style.id || (/^\d+$/.test(key) && Number(key) === style.number));
  if (!match) throw new Error(`스타일을 찾을 수 없습니다: ${key}`);
  const {id} = match;
  const folder = join(root, id);
  const importPath = `frameforge/styles/${id}/kit`;
  return {
    style: JSON.parse(readFileSync(join(folder, 'style.json'), 'utf8')),
    guide: readFileSync(join(folder, 'STYLE.md'), 'utf8'),
    kit: {
      importPath,
      example: `import {StyleCanvas} from '${importPath}';\n\nexport const Scene = () => <StyleCanvas />;`,
      exports: kitExports[id],
    },
    sample: {entry: `styles/${id}/sample/entry.tsx`, poster: `styles/${id}/sample.png`},
  };
}
