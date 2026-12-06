import {useCurrentFrame, useVideoConfig} from 'frameforge';
import {NeonArrival, neonJourney, NeonContours, NeonDot, NeonGrid, NeonHaze, NeonLight, NeonOrbit, NeonPulse, NeonStroke, NeonText, NeonTrace, StarField, StyleCanvas, neon, neonDraw} from 'frameforge/styles/glow-sketch/kit';

const ridge = 'M294 471C368 453 399 407 438 364C511 283 595 262 706 240C844 211 975 211 1046 243C1104 269 1118 316 1090 346';
const keel = 'M1090 346C1041 405 949 426 865 441C740 463 624 461 526 452C432 441 391 496 294 492';
const body = ridge + ' ' + keel.replace('M1090 346', '') + 'Q274 484 294 471Z';
const pleats = [
  'M434 455C526 420 582 412 686 420C834 437 961 418 1038 383',
  'M473 457C555 434 610 433 709 437C847 445 934 432 983 413',
  'M547 453C622 446 696 454 747 451Q854 448 907 438',
];
const fin = 'M714 380C663 372 621 392 604 437Q573 500 550 527C613 524 657 489 687 452Q715 419 714 380Z';
const fluke = 'M310 483C242 480 195 446 160 409Q133 375 113 350C156 368 198 337 228 370C252 395 251 415 273 430C257 396 267 366 294 350Q318 333 342 321Q335 346 339 374Q342 406 320 426Q299 446 321 467Z';

const clouds = [
  'M-60 583Q22 527 106 552Q124 511 180 507Q237 507 258 539Q307 514 353 542Q390 535 418 562Q475 548 517 585',
  'M83 658Q134 618 209 630Q241 579 315 592Q354 595 371 623Q430 614 473 642Q523 620 582 657',
  'M951 548Q1000 500 1076 525Q1090 479 1152 472Q1210 467 1242 511Q1276 495 1312 511Q1342 506 1368 526Q1409 513 1490 550',
  'M894 702Q976 663 1034 674Q1076 621 1153 628Q1201 629 1225 653Q1275 615 1334 646Q1397 628 1460 657',
];

const skyline = [
  [20, 62, 54], [90, 43, 77], [141, 73, 107], [223, 53, 64], [283, 66, 44], [374, 62, 73],
  [444, 49, 106], [504, 82, 138], [595, 37, 91], [640, 66, 72], [729, 67, 99], [806, 44, 150],
  [856, 72, 123], [939, 47, 68], [990, 52, 87], [1050, 94, 128], [1153, 41, 102], [1202, 55, 66],
  [1275, 83, 81], [1362, 61, 50],
];

function City({frame}: {frame: number}) {
  return <g transform={'translate(' + (-frame * .085) + ' 0)'}>
    <path d="M-24 744Q198 692 392 728T768 710T1102 726T1464 680V810H-24Z" fill="#11162b" fillOpacity=".91" />
    {skyline.map(([x, w, h], i) => {
      const y = 711 - h;
      const d = ['M', x, 727, 'V', y + 7, 'h', w * .22, 'v-7h', w * .59, 'v7h', w * .19, 'V727'].join(' ');
      return <g key={x}>
        <path d={d + 'Z'} fill={i % 3 ? '#0d1528' : '#11172c'} />
        <path d={d} fill="none" stroke={i % 4 ? '#8d8fdb' : '#c195ed'} strokeWidth="1.65" opacity=".83" />
        {[0, 1, 2, 3].map(row => <path key={row} d={['M', x + 7, y + 23 + row * 13, 'h', w - 14].join(' ')}
          stroke={i % 5 === 0 ? '#ffb476' : '#a39bfd'} opacity={.46 + (i % 3) * .13} strokeWidth="3" strokeDasharray="4 9" />)}
      </g>;
    })}
    <path d="M828 574V523L850 506V471H855V506L879 523V574Z" fill="#0b1322" stroke="#7e7caf" strokeWidth="1.55" />
    <path d="M843 525h21m-17 -7h13m-7 8v27" stroke="#9b83e1" opacity=".4" strokeWidth="1.35" />
    <path d="M828 560V546M555 573V548M1114 582V560" fill="none" stroke="#877ca9" strokeWidth="1.2" />
    <NeonDot x={852.5} y={471} color={neon.amber} radius={2.3} opacity={.75} />
    <path d="M0 735H1428" stroke="#756193" opacity=".32" strokeWidth="1.4" strokeDasharray="7 26" />
  </g>;
}

function Rider({wave, opacity}: {wave: number; opacity: number}) {
  return <g transform="translate(756 228)" opacity={opacity}>
    <path d="M-19 -11Q-21 -33 -14 -50L5 -57L19 -42L28 -19L12 -7Z" fill="#271c2a" />
    <path d="M-9 -55Q-16 -73 -2 -81Q16 -87 25 -71L23 -58Q9 -47 -9 -55Z" fill="#322038" />
    <NeonStroke d="M-19 -11Q-21 -33 -14 -50L5 -57L19 -42L28 -19L12 -7L37 2L34 21L44 27M-9 -55Q-16 -73 -2 -81Q16 -87 25 -71L23 -58Q9 -47 -9 -55ZM8 -45L27 -34L45 -36"
      color={neon.amber} width={3.3} />
    <NeonStroke d={'M-4 -53Q-34 ' + (-41 + wave * 10) + ' -54 -54Q-90 -75 -125 -51'}
      color="#ed8f96" width={3.7} />
    <path d="M-12 -68Q-9 -82 6 -82Q25 -81 30 -69L12 -69L4 -73L-1 -63" fill="none" stroke="#f4c4aa" strokeWidth="1.6" />
    <circle cx="45" cy="-36" r="2.8" fill="#ffdcc1" />
  </g>;
}

export function GlowSketch() {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const {travel, arrival} = neonJourney({frame, fps, durationInFrames, from: 8});
  const time = Math.min(frame, arrival) / fps;
  const stage = travel * arrival;
  const wave = Math.sin(time * 1.45) * (1 - travel);
  const draw = (delay: number) => neonDraw({frame, fps, delay});
  const x = 17 + travel * 493;
  const y = 225 - travel * 130 + wave * 12;
  const crest = 'M366 431C484 301 672 246 837 255Q950 256 1004 280';
  const upperCloud = 'M-130 235Q-28 181 36 200Q73 146 145 168Q190 172 217 199Q263 175 327 205';
  const echo = 'M547 430Q661 389 808 426Q925 444 1038 383';
  const phase = time * .25;
  const wake = Math.sin(Math.PI * Math.max(0, (travel - .08) / .92));
  const wakePath = "M32 479Q97 461 153 474Q201 483 253 483";

  return <>
    <StyleCanvas>
      <StarField shift={-travel * 18} frame={Math.min(frame, arrival)} />
      <NeonHaze y={540} />
      <NeonContours frame={stage} depth={.6} color="#8f80c9" paths={[upperCloud]} />
      <NeonGrid frame={stage} horizon={718} color="#857bdb" />
      <NeonContours paths={clouds.filter((_, i) => i % 2 === 0)} frame={stage} depth={.85} />
      <NeonOrbit x={1267} y={121} rx={77} ry={22} tilt={-26} frame={frame} fps={fps} from={53} color="#8a8fcc" />
      <circle cx="1267" cy="121" r="41" fill="#111a33" stroke="#778bb3" strokeWidth="1.35" opacity=".68" />
      <g fill="none" stroke="#a0c0dc" opacity=".51" strokeLinecap="round">
        <path d="M336 148h12m-6 -6v12M471 85h15m-7.5 -7.5v15M566 139h7m-3.5 -3.5v7" strokeWidth="1.05" />
        <path d="M363 141Q412 103 466 93M489 93Q526 107 559 133" strokeDasharray="2 9" opacity=".46" />
      </g>
      <City frame={stage} />
      <g opacity={draw(12)}>
        <NeonText x={110} y={140} size={78} text="Night Tide" color={neon.pink} fontFamily="Snell Roundhand, Segoe Script, cursive" />
      </g>
      <NeonLight x={209} y={587} rx={146} ry={172} color={neon.cyan} opacity={.28} />
      <NeonLight x={214} y={752} rx={202} ry={49} color={neon.cyan} surface="reflection" opacity={.63} />
      <NeonStroke d="M173 621H240" width={1.8} color={neon.cyan} opacity={.68} />
      <path d="M1230 183L1110 355H1420Z" fill={neon.amber} opacity={.05 + .12 * travel ** 3} />
      <NeonDot x={1230} y={183} color={neon.amber} radius={5} />
      <NeonLight x={1256} y={699} rx={170} ry={81} color={neon.amber} opacity={.17 + .36 * travel ** 3} />
      <NeonArrival x={1258} y={349} rx={178} ry={88} progress={travel ** 3} />
      <NeonTrace d="M175 709V671H209V690H250V710M960 710V685H981V657H1021V710" frame={frame} fps={fps}
        from={111} color={neon.violet} width={1.5} glow={0} opacity={.45} />
      <g opacity={wake} transform={["translate(", x * .75, " ", y + Math.sin(time * 2.25) * 8, ")"].join("")}>
        <NeonStroke d={wakePath} color="#509dbc" width={1.25} glow={0} opacity={.46} />
        <NeonPulse d={wakePath} color="#9fe5f1" phase={phase * .55 + .46} width={2.4} length={.18} opacity={.68} />
        <path d="M56 510Q133 487 204 498M111 448q40 8 70 24" fill="none" stroke="#6387b0" opacity=".42" strokeWidth="1.2" strokeLinecap="round" />
      </g>
      <g data-subject="Whale and rider" transform={`translate(${x} ${y}) scale(.68) rotate(${-7 + wave * 2.1} 660 366)`}>
        <g transform={'rotate(' + Math.sin(time * 2.25) * 16 * (1 - travel) + ' 312 476)'}>
          <path d={fluke} fill="#081723" stroke="#2a6d8c" strokeWidth="1.6" />
          <NeonStroke d={fluke} draw={draw(14)} width={2.7} opacity={.8} />
          <NeonStroke d="M130 360Q197 366 221 385Q245 415 267 438M329 332Q303 380 283 418" draw={draw(29)} width={1.4} opacity={.53} glow={0} />
        </g>
        <path d={body} fill="#081725" fillOpacity=".68" stroke="#315d77" strokeWidth="1.7" />
        <NeonStroke d={ridge} draw={draw(3)} width={3.8} wobble={2.5} frame={frame} />
        <NeonStroke d={keel} draw={draw(12)} color="#6aa9ef" width={3} />
        <NeonStroke d={keel} color={neon.amber} width={3} opacity={travel ** 8} />
        <NeonStroke d="M333 456C445 403 491 318 633 280Q792 237 955 246" draw={draw(24)} width={1.45} glow={0} opacity={.52} />
        <NeonStroke d="M900 375Q992 381 1088 338" draw={draw(31)} width={2} glow={0} opacity={.86} />
        {pleats.map((d, i) => <NeonStroke key={d} d={d} draw={draw(23 + i * 5)} width={1.4} glow={0} color="#7baaf3" opacity={.69 - i * .11} />)}
        <path d="M464 389l11 -13m-3 18 20 -24m-14 29 24 -27m213 35 21 -4m-12 8 21 -4m-12 9 17 -3" fill="none" stroke="#73c9e4" strokeWidth="1.15" strokeLinecap="round" opacity={.28 * draw(33)} />
        <NeonPulse d={ridge} phase={phase} opacity={draw(29) * .75} />
        <NeonPulse d={keel} phase={phase + .43} width={2.4} opacity={draw(39) * .4} color="#b0c9ff" />
        <g transform={'rotate(' + wave * 8 + ' 691 404)'}>
          <path d={fin} fill="#0c2032" stroke="#2a6d8c" strokeWidth="1.5" />
          <NeonStroke d={fin} draw={draw(22)} width={2.55} opacity={.85} />
          <NeonStroke d="M697 391C652 407 640 455 591 492" draw={draw(29)} width={1.35} glow={0} opacity={.61} />
        </g>
        <g opacity={.27 + .73 * draw(30)}>
          <NeonDot x={1004} y={323} radius={4} />
          <path d="M977 314Q994 304 1015 311M1039 302l3 -1m9 1 2 0m8 -1 3 1" fill="none" stroke={neon.cyan} strokeWidth="1.5" strokeLinecap="round" opacity=".7" />
        </g>
        <NeonTrace d={crest} frame={frame} fps={fps} from={73} width={2.25} color={neon.pink} opacity={.68} />
        <NeonTrace d={echo} frame={frame} fps={fps} from={144} width={1.8} color={neon.cyan} opacity={.7} />
        <Rider opacity={.42 + .58 * draw(23)} wave={wave} />
      </g>
      <NeonContours paths={clouds.filter((_, i) => i % 2 === 1)} frame={stage} depth={1.55} color="#b098f0" />
      <NeonContours paths={['M-30 781Q132 726 289 768T663 773', 'M923 806Q1036 737 1195 766T1530 732']} frame={stage} depth={1.8} color="#796ecd" />
    </StyleCanvas>
  </>;
}
