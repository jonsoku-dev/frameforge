import {Audio, useCurrentFrame, useVideoConfig} from 'frameforge';
import {CloudBank, PaperLayer, PaperPiece, PaperTerrain, PaperWake, StyleCanvas, paper, paperDrift} from 'frameforge/styles/paper-cutout/kit';

const spine = 'M324 408C425 381 456 294 592 256C697 227 809 209 933 231C1030 248 1061 287 1071 326C1078 360 1031 396 968 420C858 463 730 468 604 446C503 428 441 450 342 455Q314 445 324 408Z';
const belly = 'M353 440C517 421 550 398 664 388C800 378 958 413 1070 336C1070 371 1026 402 968 423C850 466 725 468 604 447C503 427 442 451 343 455Z';

const buildings = [
  [63, 58, 52], [119, 44, 83], [172, 72, 59], [252, 32, 90], [291, 62, 119], [359, 37, 73],
  [405, 104, 55], [530, 45, 96], [586, 35, 136], [627, 58, 99], [704, 87, 67], [812, 72, 103],
  [902, 58, 79], [968, 36, 126], [1014, 76, 100], [1095, 41, 151], [1141, 58, 118],
  [1204, 32, 81], [1242, 80, 107], [1327, 52, 72], [1386, 61, 51],
];

function City({shift}: {shift: number}) {
  return <g transform={'translate(' + shift + ' 0)'}>
    <path d="M-50 626Q144 533 354 568T718 591Q889 520 1098 562T1487 533V810H-50Z" fill="#b97a93" />
    <path d="M-40 663Q117 590 252 611T536 603Q747 585 868 623Q1089 556 1242 605T1482 575V810H-40Z" fill="#8c5c83" />
    <path d="M-50 683Q135 615 332 628T701 666Q900 589 1097 636T1488 607V810H-50Z" fill="#695076" />
    <path d="M876 658V574H887V545H898V514H906V492H909V470H912V492H919V514H927V545H939V574H951V658Z" fill="#614462" />
    <path d="M908 519v121M922 553v86M893 573v67" stroke="#eca789" strokeWidth="3" strokeDasharray="6 9" opacity=".6" />
    {buildings.map(([x, w, height], i) => {
      const y = 658 - height;
      const fill = i % 3 === 0 ? '#614462' : '#775575';
      return <g key={x}>
        <path d={['M', x, 672, 'V', y + 8, 'h', w * .24, 'v-8h', w * .55, 'v8h', w * .21, 'v', 672 - y - 8, 'Z'].join(' ')} fill={fill} />
        <path d={['M', x + w, y + 8, 'l13 9V672h-13Z'].join(' ')} fill="#523a5f" />
        {i % 5 === 1 && <path d={['M', x + w * .6, y, 'v-19'].join(' ')} stroke="#66436b" strokeWidth="3" />}
        {[0, 1, 2].map(row => <path key={row} d={['M', x + 9, y + 23 + row * 13, 'h', w - 18].join(' ')}
          strokeDasharray="5 8" stroke={i % 2 ? '#f1ad92' : '#b783a0'} strokeWidth="4" opacity=".64" />)}
      </g>;
    })}
  </g>;
}

function Rider({bob}: {bob: number}) {
  return <g transform="translate(745 229) rotate(-9) scale(1.48)">
    <path d={'M3 -50Q-28 ' + (-65 + bob * 7) + ' -70 -54Q-107 -43 -122 -65Q-109 -35 -66 -43Q-24 -45 0 -42Z'} fill="#dc594f" />
    <path d="M-29 -23Q-3 -25 12 -21L23 -4L19 15Q27 20 27 24L14 25L9 16L10 0L-13 -5L-25 3L-41 2Z" fill="#2d2948" />
    <path d="M-24 -21Q-23 -35 -13 -49L4 -50Q18 -37 16 -20Q-1 -12 -24 -21Z" fill="#e58955" />
    <path d="M-21 -34Q-13 -48 0 -43L5 -19L-29 -17Z" fill="#f4af68" />
    <path d="M3 -43L17 -26L42 -23" fill="none" stroke="#c66552" strokeWidth="8" strokeLinecap="round" />
    <circle cx="42" cy="-23" r="4" fill="#ffcc8e" />
    <path d="M-7 -66Q-3 -75 10 -71L20 -61L17 -51Q9 -43 0 -49L-7 -54Z" fill="#f1b78e" />
    <path d="M-10 -56Q-16 -70 -5 -77Q7 -81 14 -74L25 -66L12 -63L1 -68L-1 -55Z" fill="#3c304c" />
    <path d="M10 -60l3 1m-3 6q4 1 6 -2" fill="none" stroke="#5a3e57" strokeWidth="1.25" strokeLinecap="round" />
    <path d="M-6 -49Q8 -47 17 -51L16 -45Q3 -41 -8 -43Z" fill="#ca493f" />
  </g>;
}

function Whale({time, bob}: {time: number; bob: number}) {
  const tail = Math.sin(time * 2.1 - 0.4) * 14;
  return <>
    <g transform={'rotate(' + tail + ' 360 425)'}>
      <PaperPiece d="M383 442C319 440 276 440 240 415C195 386 168 335 169 279C207 310 248 277 280 313C303 337 295 370 323 392C342 410 376 404 388 412Z" fill="#265c85" edge="#173a62" />
      <path d="M174 288C216 335 245 304 275 331C291 345 292 376 304 389C261 376 239 366 219 343Q190 317 174 288Z" fill="#5b95ac" />
      <PaperPiece d="M325 413C291 376 293 339 304 316C321 285 353 281 388 274C372 298 379 318 368 347C356 374 336 377 344 406Z" fill="#24698f" edge="#183a61" />
      <path d="M310 381C311 324 336 308 377 288C355 317 340 349 310 381Z" fill="#4a90a8" />
    </g>
    <PaperPiece d={spine} fill={paper.blue} edge="#133e64" depth={7} />
    <path d="M341 417C433 396 482 306 597 266C720 222 851 220 947 243C987 252 1015 270 1037 291C938 254 871 261 787 269C610 280 545 359 462 397C412 421 362 429 341 417Z" fill="#5899ad" />
    <path d="M522 302Q702 207 880 225Q922 229 943 235" fill="none" stroke="#a2b6b3" opacity=".63" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M406 395C554 290 618 248 768 241C636 263 567 307 491 361Q447 389 406 395Z" fill="#91bdc0" opacity=".68" />
    <PaperPiece d={belly} fill="#a6cbc7" edge="#558e9d" depth={3} />
    <path d="M550 429C647 413 704 418 782 432Q916 456 1025 380M589 439C692 428 728 432 807 445Q895 460 970 419M658 446Q775 450 837 456" fill="none" stroke="#5c929e" strokeWidth="3" opacity=".8" strokeLinecap="round" />
    <path d="M850 374C933 383 997 366 1059 334" fill="none" stroke="#214d71" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M940 332Q954 314 974 328" fill="none" stroke="#34728d" strokeWidth="4" strokeLinecap="round" />
    <Rider bob={bob} />
    <ellipse cx="959" cy="331" rx="9" ry="7.8" fill="#22304e" />
    <circle cx="961" cy="328" r="2.8" fill="#ffedc1" />
    {[0, 1, 2, 3, 4, 5, 6].map(i => <circle key={i} cx={1005 + i * 6.5} cy={317 - Math.sin(i * .65) * 6} r={i % 3 === 0 ? 2.3 : 1.3} fill="#80b1bc" />)}
    <g transform={'rotate(' + (bob * 9 + 5) + ' 692 375)'}>
      <PaperPiece d="M760 371C754 413 697 485 590 507C558 513 552 500 579 478C610 454 627 405 659 386C687 371 724 362 760 371Z" fill="#23618a" edge="#133c66" />
      <path d="M737 379C692 382 663 402 639 436C625 455 602 479 579 491C643 469 672 410 737 379Z" fill="#69a2b4" opacity=".86" />
      <path d="M647 466Q694 447 733 407M633 479Q672 466 695 449" fill="none" stroke="#417f9d" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  </>;
}

export function PaperCutout() {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const arrival = durationInFrames - fps;
  const settle = Math.max(0, Math.min(1, (frame - arrival + fps) / fps));
  const motionFrame = Math.min(frame, arrival) + fps * settle ** 2 * (1 - settle);
  const {rise, travel, bob} = paperDrift({frame: motionFrame, fps, duration: arrival / fps, intensity: 1});
  const time = motionFrame / fps;
  const crossing = travel * travel * (3 - 2 * travel);
  const x = -178 + 374 * crossing + 50 * rise;
  const y = 167 - 159 * crossing - 52 * rise + 15 * bob;
  const scale = .84 + .24 * rise - .08 * crossing;
  return <>
    <StyleCanvas sun={[288 - 56 * crossing, 222]} sunRadius={120}>
      <PaperLayer depth={.25} travel={crossing}>
        <PaperWake x={63} y={180} fill="#f6bba1" scale={1.34} />
        <PaperWake x={1002} y={141} fill="#f6bba1" scale={1.62} />
        <PaperTerrain y={434} fill="#c18597" edge="#8e5988" height={.93} />
      </PaperLayer>
      <City shift={24 - 106 * crossing} />
      <PaperLayer depth={.84} travel={crossing} rise={rise} lift={106}>
        <CloudBank x={-125} y={384} scale={1.48} />
        <CloudBank x={333} y={481} scale={1.26} flip />
        <CloudBank x={1097} y={394} scale={1.48} />
      </PaperLayer>
      <g transform={`translate(${x * .81} ${y * .87})`}>
        <PaperWake x={57} y={465} fill="#ffcb9c" scale={1.28} />
      </g>
      <g data-subject="Whale and rider" transform={`translate(${x} ${y}) rotate(${-10 + 10 * crossing + bob * 2} 660 358) scale(${scale})`}>
        <Whale time={time} bob={bob} />
      </g>
      <PaperLayer depth={1.45} travel={crossing} rise={rise} sweep={370} lift={-39}>
        <CloudBank x={-160} y={492 + 72 * rise} scale={1.93} />
        <CloudBank x={598} y={596} scale={1.58} />
        <CloudBank x={1230} y={446 + 61 * rise} scale={1.59} flip />
        <CloudBank x={1550} y={658} scale={1.46} />
        <PaperTerrain y={718} form="wave" fill="#a46791" edge="#704b7d" depth={12} height={.62} />
      </PaperLayer>
    </StyleCanvas>
    <Audio src="/audio/generated/style-paper-cutout/music.wav" volume={0.9} />
  </>;
}
