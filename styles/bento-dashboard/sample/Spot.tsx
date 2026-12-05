import {Audio, interpolate, useCurrentFrame, useVideoConfig} from 'frameforge';
import {BentoBars, BentoCard, BentoDonut, BentoRing, BentoSparkline, ReportHeader, StyleCanvas, bento, bentoCue, bentoFocus} from 'frameforge/styles/bento-dashboard/kit';

const week = [
  {label: '월', value: 1840}, {label: '화', value: 2110}, {label: '수', value: 2190},
  {label: '목', value: 2560}, {label: '금', value: 2320}, {label: '토', value: 2790, highlight: true}, {label: '일', value: 2672},
];
const total = week.reduce((sum, day) => sum + day.value, 0);
const lateDays = [39, 35, 40, 36, 30, 28, 23];
const lateCount = lateDays.reduce((sum, count) => sum + count, 0);
const prior = {total: 15205, late: 277};
const onTimeRate = 100 * (1 - lateCount / total);
const growth = (100 * (total / prior.total - 1)).toFixed(1);
const onTimeChange = (onTimeRate - 100 * (1 - prior.late / prior.total)).toFixed(1);
const weekendShare = (100 * (week[5].value + week[6].value) / total).toFixed(1);
const sites = [{name: '수도권', share: 52}, {name: '충청권', share: 32}, {name: '영남권', share: 16}];
const number = (value: number) => Math.round(value).toLocaleString('ko-KR');

export function BentoDashboard() {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cue = (delay: number) => bentoCue({frame, fps, delay});
  const onTime = cue(9);
  const late = cue(16);
  const sitesCue = cue(23);
  const reveal = (from: number, to: number) => interpolate(frame, [from, to], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const focus = (from: number, to: number) => bentoFocus({frame, from, to});

  return <>
    <StyleCanvas>
      <ReportHeader title="주간 운영 리포트" subtitle="물류 운영팀 · 예시 데이터" period="6월 8일 – 14일" />
      <div style={{display: 'grid', gridTemplateColumns: '1.43fr 1fr', gap: 22, height: 690}}>
        <BentoCard title="주간 출고량" tone="hero" focus={focus(21, 91)} style={{padding: '36px 43px'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'end', marginTop: 14}}>
            <div>
              <div style={{fontSize: 106, fontWeight: 700, letterSpacing: '-.055em', lineHeight: 1.1}}>
                {frame <= 12 ? '—' : <>
                  {number(total * cue(12).fill)}<span style={{fontSize: 38, marginLeft: 13, letterSpacing: 0}}>건</span>
                </>}
              </div>
            </div>
            <div style={{padding: '10px 14px 8px', borderRadius: 10, color: bento.lime, background: '#275245', fontSize: 38, fontWeight: 700,
              opacity: cue(26).enter}}>전주 대비 +{growth}%</div>
          </div>
          <div style={{marginTop: 30}}>
            <BentoBars bars={week} max={3000} unit="일별 출고 · 건" progress={week.map((_, i) => cue(24 + i * 4).fill)} />
          </div>
          <div style={{borderTop: '1px solid #426458', marginTop: 20, paddingTop: 18, color: '#c2dacf', fontSize: 38, opacity: cue(177).enter}}>
            주말 출고가 전체의 {weekendShare}%를 차지했습니다.
          </div>
        </BentoCard>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1.15fr', gap: 22}}>
          <BentoCard title="정시 출고율" progress={onTime.enter} offset={onTime.offset} focus={focus(81, 133)}>
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, gap: 10}}>
              <div style={{fontSize: 60, fontWeight: 700, letterSpacing: '-.052em', whiteSpace: 'nowrap'}}>
                {frame <= 72 ? '—' : (onTimeRate * cue(72).fill).toFixed(1)}{frame > 72 && <span style={{fontSize: 38}}>%</span>}
              </div>
              <div style={{width: 90, height: 90, flexShrink: 0}}>
                <BentoRing value={onTimeRate} progress={cue(72).fill} label="정시 출고율" />
              </div>
            </div>
            <div style={{fontSize: 38, color: bento.muted, marginTop: 12, opacity: cue(103).enter}}>전주 +{onTimeChange}%p</div>
          </BentoCard>
          <BentoCard title="지연 주문" tone="sage" progress={late.enter} offset={late.offset} focus={focus(124, 175)}>
            <div style={{fontSize: 60, fontWeight: 700, margin: '18px 0 3px', letterSpacing: '-.052em'}}>
              {number(lateCount * late.fill)}<span style={{fontSize: 38, marginLeft: 9}}>건</span>
            </div>
            <BentoSparkline values={lateDays} max={48} progress={reveal(111, 155)} color={bento.warmInk} label="월요일부터 일요일까지의 지연 주문 추이" />
            <div style={{fontSize: 38, color: bento.warmInk, marginTop: 8, opacity: cue(141).enter}}>전주 −{prior.late - lateCount}건</div>
          </BentoCard>
          <BentoCard title="거점별 출고 비중" progress={sitesCue.enter} offset={sitesCue.offset} focus={focus(151, 210)}
            style={{gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '33px 36px'}}>
            <BentoDonut items={sites} progress={reveal(153, 208)} />
          </BentoCard>
        </div>
      </div>
    </StyleCanvas>
    <Audio src="/audio/generated/style-bento-dashboard/music.wav" volume={0.9} />
  </>;
}
