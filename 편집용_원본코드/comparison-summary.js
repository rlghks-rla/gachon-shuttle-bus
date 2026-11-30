function comparisonSummary(a,b){
 if(!a||!b)return{ready:false,message:'시뮬레이터를 준비하고 있습니다.'};
 if(!a.hasDemand||!b.hasDemand||a.demand!==b.demand||a.start!==b.start||a.end!==b.end)return{ready:false,message:'동일 수요·시작 및 종료 설정으로 맞춘 뒤 비교하세요. 직접 입력 수요 모드는 효과 비교에서 제외합니다.'};
 if(!a.done||!b.done)return{ready:false,message:'하루 전체 결과 계산 후 개선 효과를 표시합니다.'};
 const delta=a.avg-b.avg, waitText=!a.n||!b.n?'탑승 완료 승객 없음':Math.abs(delta)<1e-8?'변화 없음':a.avg===0?'기준 대기시간 0분 · 감소율 계산 불가':`${(Math.abs(delta)/a.avg*100).toFixed(1)}% ${delta>0?'감소':'증가'}`;
 const rateDelta=b.missRate-a.missRate;
 return{ready:true,waitText,waitDetail:`${a.avg.toFixed(1)}분 → ${b.avg.toFixed(1)}분`,waitTone:!a.n||!b.n?'neutral':delta>1e-8?'good':delta< -1e-8?'bad':'neutral',rateText:`${a.missRate.toFixed(1)}% → ${b.missRate.toFixed(1)}%`,rateDetail:Math.abs(rateDelta)<1e-8?'변화 없음':`${Math.abs(rateDelta).toFixed(1)}%p ${rateDelta<0?'감소':'증가'}`,rateTone:rateDelta< -1e-8?'good':rateDelta>1e-8?'bad':'neutral',fleetText:`${a.fleet}대 → ${b.fleet}대`,hoursText:`${a.vehicleHours.toFixed(1)}시간 → ${b.vehicleHours.toFixed(1)}시간`,remaining:`하루 종료 미탑승: 현황 ${a.waiting}명 / 시나리오 ${b.waiting}명`};
}
function renderComparisonSummary(ss){document.getElementById('summaryCards').innerHTML=[1,2].map(i=>{const r=comparisonSummary(ss[0],ss[i]);return `<article class="summary-scenario"><h3>${names[i]} <small>현황 대비</small></h3>${r.ready?`<div class="summary-stat ${r.waitTone}"><span>평균 대기시간</span><strong>${r.waitText}</strong><p>${r.waitDetail}</p></div><div class="summary-stat ${r.rateTone}"><span>만차 미탑승률</span><strong>${r.rateText}</strong><p>${r.rateDetail}</p></div><div class="summary-stat"><span>운영 투입</span><strong>${r.fleetText}</strong><p>차량 가동시간 ${r.hoursText}</p></div><p class="hint">${r.remaining}</p>`:`<div class="summary-empty">${r.message}</div>`}</article>`}).join('')}

function renderSummaryQueueChart(ss){
 const svg=document.getElementById('summaryQueueChart'),legend=document.getElementById('summaryQueueLegend'),status=document.getElementById('summaryQueueStatus');
 const histories=ids.map(id=>api(id)?.queueHistory?.());
 if(histories.some(h=>!h)){svg.innerHTML='';legend.textContent='시뮬레이터 준비 중';return;}
 const colors=['#a6b6cc','#f2ad50','#51d6bd'];
 const start=Math.min(...histories.map(h=>h.start)),end=Math.max(...histories.map(h=>h.end));
 const peak=histories.reduce((m,h)=>h.points.reduce((v,p)=>Math.max(v,p[1]),m),0),step=Math.max(1,Math.ceil(peak/4)),top=step*4;
 const x=t=>64+910*(t-start)/Math.max(1,end-start),y=n=>280-250*n/top;
 const timeText=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
 let markup='<title>시간대별 전체 대기인원 — 현재 진행 시각까지</title><desc>세 시나리오의 전체 정류장 대기 인원을 같은 시간 축으로 비교합니다. 선 끝의 점이 각 시나리오의 현재 시각입니다.</desc>';
 for(let i=0;i<=4;i++){const n=step*i;markup+=`<path d="M64 ${y(n)}H974" stroke="#293c54"/><text x="52" y="${y(n)+5}" fill="#a5b7d0" text-anchor="end" font-size="14">${n}</text>`;}
 markup+='<text x="24" y="18" fill="#a5b7d0" font-size="13">명</text>';
 for(let i=0;i<=4;i++){const t=start+(end-start)*i/4;markup+=`<text x="${x(t)}" y="315" text-anchor="${i===0?'start':i===4?'end':'middle'}" fill="#a5b7d0" font-size="14">${timeText(t)}</text>`;}
 histories.forEach((h,i)=>{let d='';h.points.forEach(([t,n],j)=>d+=(j?'H':'M')+x(t).toFixed(2)+(j?'V':' ')+y(n).toFixed(2));markup+=`<path data-scenario="${ids[i]}" d="${d}" fill="none" stroke="${colors[i]}" stroke-width="2" stroke-linejoin="round" opacity=".9"/><circle cx="${x(h.time)}" cy="${y(h.count)}" r="4" fill="${colors[i]}"><title>${names[i]} · ${timeText(h.time)} · ${h.count}명</title></circle>`;});
 svg.innerHTML=markup;
 legend.innerHTML=histories.map((h,i)=>`<span><i style="background:${colors[i]}"></i><b>${names[i]}</b> ${h.count}명 <small>${timeText(h.time)}${ss[i]?.done?' · 완료':''}</small></span>`).join('');
 const same=ss.every(s=>s&&s.hasDemand&&s.demand===ss[0].demand&&s.start===ss[0].start&&s.end===ss[0].end);
 status.textContent=(!same?'수요·운영 시간 범위가 달라 효과를 직접 비교할 수 없습니다. · ':'')+(ss.every(s=>s?.done)?'하루 전체 결과 · 각 시나리오의 마지막 운행 종료까지 표시했습니다.':'실시간 진행 중 · 미래 시각의 값은 표시하지 않습니다. 선 끝의 점은 각 시나리오의 진행 위치입니다.');
}
