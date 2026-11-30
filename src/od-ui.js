// The existing manual synthetic mode remains available and is excluded from comparison.
const odNotice=document.createElement('p');odNotice.className='baseline-note';odNotice.textContent='v2 · 목적지 기반 승하차: 1시간 단위 중간 하차 인원을 참고해 승객 목적지를 추정했습니다(실측 OD 아님). 세 운영안은 동일한 승객 도착 시각·목적지를 사용하며, 만차 미탑승자는 목적지를 유지한 채 다음 차량을 기다립니다.';
content.prepend(odNotice);
const odPriorLayout=scenario.setComparisonLayout;scenario.setComparisonLayout=function(on){odPriorLayout(on);odNotice.hidden=on};
const odPriorSnapshot=scenario.snapshot;scenario.snapshot=function(){const s=odPriorSnapshot();if(!s)return s;const rows=odDemandCache.get(JSON.stringify(demandRows));return {...s,demand:s.demand+'|ODv2:'+JSON.stringify(rows||[])}};

const odHint=document.getElementById('parameterStatus').previousElementSibling;if(odHint?.classList.contains('hint'))odHint.textContent='boardings는 신규 도착 인원입니다. alightings는 1시간 단위 목적지 인원 추정에 사용하며, 원래 하차 시각을 강제하지 않습니다. 같은 시간대에 배정 가능한 승객이 부족하면 가까운 시간대의 승객에 배정합니다. 목적지가 노선에 없는 승객은 대기열에 남습니다.';
