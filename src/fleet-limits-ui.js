if(!baselineMode&&appliedOperation.kind==='headway'){
 const interval=document.getElementById('opHeadway'),count=document.getElementById('opSmallCount'),hint=document.getElementById('fleetLimitHint'),apply=document.getElementById('applyOperations');
 function updateFleetLimits(){
  const available=(uploadedVehicles||inheritedVehicles).filter(v=>Number(v.passenger_capacity)<=22).length;
  for(const option of interval.options){const h=Number(option.value),l=headwayFleetLimits(h,available);option.disabled=!l.possible;option.textContent=h+'분'+(!l.possible?' · 보유 차량 부족':'')}
  const h=Number(interval.value),limits=headwayFleetLimits(h,available);
  for(const option of count.options){const n=Number(option.value);option.disabled=!limits.possible||n<limits.minSmall||n>limits.maxSmall}
  if(limits.possible&&(!count.value||Number(count.value)<limits.minSmall||Number(count.value)>limits.maxSmall))count.value=String(limits.minSmall);
  interval.disabled=customTimetable;count.disabled=customTimetable||!limits.possible;apply.disabled=customTimetable||!limits.possible;
  hint.textContent=customTimetable?'GTFS 시간표 우선 적용 중입니다. 운영 설정 제한은 시간표 해제 후 적용됩니다.':limits.possible?`왕복·출발 준비 10분 기준: ${h}분 배차는 계산상 최소 총 ${limits.requiredTotal}대. 이 시나리오는 무당이 ${limits.minSmall}~${limits.maxSmall}대 + 흰 버스 1대 중 선택합니다. 현재 총 ${Number(count.value)+1}대입니다. 실제 승하차·회송 지연은 운행 결과에서 확인하세요.`:`${h}분 배차는 최소 총 ${limits.requiredTotal}대(무당이 ${limits.requiredTotal-1}대 + 흰 버스 1대)가 필요하지만, 현재 선택 가능한 무당이는 최대 ${limits.maxSmall}대입니다. 다른 간격을 선택하세요.`;
 }
 interval.addEventListener('change',updateFleetLimits);count.addEventListener('change',updateFleetLimits);
 const beforeLimitStatus=refreshOperationStatus;refreshOperationStatus=function(){beforeLimitStatus();updateFleetLimits()};updateFleetLimits();
}
