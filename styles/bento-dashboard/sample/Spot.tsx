import {Audio, useCurrentFrame, useVideoConfig} from 'frameforge';
import {BentoBars, BentoCard, BentoShares, ReportHeader, StyleCanvas, bento, bentoCue} from 'frameforge/styles/bento-dashboard/kit';

const week = [
  {label: '월', value: 1840}, {label: '화', value: 2110}, {label: '수', value: 2190},
  {label: '목', value: 2560}, {label: '금', value: 2320}, {label: '토', value: 2790, highlight: true}, {label: '일', value: 2672},
];
const total = week.reduce((sum, day) => sum + day.value, 0);
const lateCount = 231;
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
  const onTime = cue(34);
  const late = cue(52);
  const sitesCue = cue(74);

  return <>
    <StyleCanvas>
      <ReportHeader title="주간 운영 리포트" subtitle="물류 운영팀 · 예시 데이터" period="6월 8일 – 14일" />
      <div style={{display: 'grid', gridTemplateColumns: '1.43fr 1fr', gap: 22, height: 690}}>
        <BentoCard title="주간 출고량" tone="hero" style={{padding: '36px 43px'}}>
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
          <div style={{borderTop: '1px solid #426458', marginTop: 20, paddingTop: 18, color: '#c2dacf', fontSize: 38, opacity: cue(125).enter}}>
            주말 출고가 전체의 {weekendShare}%를 차지했습니다.
          </div>
        </BentoCard>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1.3fr', gap: 22}}>
          <BentoCard title="정시 출고율" progress={onTime.enter} offset={onTime.offset}>
            <div style={{fontSize: 61, fontWeight: 700, marginTop: 27, letterSpacing: '-.052em', lineHeight: 1.12}}>
              {(onTimeRate * onTime.fill).toFixed(1)}<span style={{fontSize: 38, marginLeft: 3}}>%</span>
            </div>
            <div style={{height: 12, borderRadius: 6, background: '#e1e9da', marginTop: 26, overflow: 'hidden'}} aria-hidden>
              <div style={{height: '100%', width: (onTimeRate * onTime.fill) + '%', borderRadius: 6, background: bento.green}} />
            </div>
            <div style={{fontSize: 38, color: bento.muted, marginTop: 18, opacity: cue(101).enter}}>전주 +{onTimeChange}%p</div>
          </BentoCard>
          <BentoCard title="지연 주문" tone="sage" progress={late.enter} offset={late.offset}>
            <div style={{fontSize: 61, fontWeight: 700, marginTop: 27, letterSpacing: '-.052em', lineHeight: 1.12}}>
              {number(lateCount * late.fill)}<span style={{fontSize: 38, marginLeft: 9}}>건</span>
            </div>
            <div style={{fontSize: 38, color: bento.muted, marginTop: 55, opacity: cue(111).enter}}>전주 −{prior.late - lateCount}건</div>
          </BentoCard>
          <BentoCard title="거점별 출고 비중" progress={sitesCue.enter} offset={sitesCue.offset}
            style={{gridColumn: '1 / -1', padding: '32px 34px'}}>
            <BentoShares items={sites} progress={sites.map((_, i) => cue(86 + i * 7).fill)} />
          </BentoCard>
        </div>
      </div>
    </StyleCanvas>
    <Audio src="/audio/generated/style-bento-dashboard/music.wav" volume={0.9} />
  </>;
}
