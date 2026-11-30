// Minimum fleet uses the agreed 10-minute round-trip/ready-time assumption.
function headwayFleetLimits(headway,availableSmall=5){const valid=Number.isInteger(headway)&&headway>=1&&headway<=15;const requiredTotal=valid?Math.ceil(10/headway):Infinity;const minSmall=Math.max(3,requiredTotal-1),maxSmall=Math.min(5,availableSmall);return{valid,requiredTotal,minSmall,maxSmall,possible:valid&&minSmall<=maxSmall};}
// Pure schedule transformation: demand is deliberately not an input.
function makeOperatingPlan(baseDefs,baseVehicles,config){
 config={...config,from:720,to:780};
 const defs=JSON.parse(JSON.stringify(baseDefs)),fleet=JSON.parse(JSON.stringify(baseVehicles)),groups={};
 for(const t of defs)(groups[t.vehicleId] ||= []).push(t);
 const cycles=[];for(const list of Object.values(groups)){list.sort((a,b)=>a.scheduledStart-b.scheduledStart);for(let i=0;i<list.length;i++){const d=list[i];if(d.direction!=='하행')continue;const up=list[i+1]?.direction==='상행'?list[i+1]:null;cycles.push({down:d,up})}}
 const inWindow=t=>t>=config.from&&t<config.to;
 if(config.kind==='headway'){
  const limits=headwayFleetLimits(config.headway,fleet.filter(v=>Number(v.passenger_capacity)<=22).length);if(!limits.possible||!Number.isInteger(config.smallCount)||config.smallCount<limits.minSmall||config.smallCount>limits.maxSmall)throw Error('선택한 배차 간격에 필요한 최소 무당이 대수를 충족하지 못합니다.');
  const removed=new Set();for(const c of cycles)if(inWindow(c.down.scheduledStart)){removed.add(c.down.id);if(c.up)removed.add(c.up.id)}
  const kept=defs.filter(t=>!removed.has(t.id)),small=fleet.filter(v=>Number(v.passenger_capacity)<=22).sort((a,b)=>(b.vehicle_id==='BUS_05')-(a.vehicle_id==='BUS_05')).slice(0,config.smallCount);
  if(!small.length)throw Error('배차 단축에 사용할 22인승 차량이 없습니다.');
  const white=fleet.find(v=>v.vehicle_id==='BUS_06'&&Number(v.passenger_capacity)===38);if(!white)throw Error('순환 운행에는 흰 버스 BUS06(38인승) 1대가 필요합니다.');
  const rotation=[small[0],white,...small.slice(1)];
  const downTemplate=defs.find(t=>t.direction==='하행'),upTemplate=defs.find(t=>t.direction==='상행');
  if(!downTemplate||!upTemplate)throw Error('상행·하행 시간표가 모두 필요합니다.');
  const shift=(template,time,id,vehicleId,isReturn)=>{const offset=time-timeToMin(template.rows[0].departure_time);return{...template,id,vehicleId,scheduledStart:time,offset:0,returnTrip:isReturn,rows:template.rows.map(r=>({...r,trip_id:id,arrival_time:formatTime(timeToMin(r.arrival_time)+offset),departure_time:formatTime(timeToMin(r.departure_time)+offset)}))}};
  let i=0;for(let t=config.from;t<config.to-1e-8;t+=config.headway){const id=rotation[i%rotation.length].vehicle_id;kept.push({...shift(downTemplate,t,`PARAM_DOWN_${i}`,id,false),dispatchOrder:i,dispatchHeadway:config.headway},shift(upTemplate,t+5,`PARAM_UP_${i}`,id,true));i++}
  return{defs:kept.sort((a,b)=>a.scheduledStart-b.scheduledStart),fleet};
 }
 // Fixed lunch replacement: use one existing 38-seat bus, with no added vehicles.
 const large=fleet.find(v=>v.vehicle_id==='BUS_06'&&Number(v.passenger_capacity)===38)||fleet.find(v=>Number(v.passenger_capacity)===38);
 if(!large)throw Error('점심 고정 대안에는 기존 38인승 차량 1대가 필요합니다.');
 for(const c of cycles)if(c.down.scheduledStart>=720&&c.down.scheduledStart<780){c.down.vehicleId=large.vehicle_id;if(c.up)c.up.vehicleId=large.vehicle_id}
 return{defs:defs.sort((a,b)=>a.scheduledStart-b.scheduledStart),fleet};
}
// Build an empty repositioning route on the existing directed campus road loop.
function transferSegment(from,to,route){
 if(from===to)return null;const ring=['S04','S05','S06','S07','S08','S01','S02','S03'];let at=ring.indexOf(from);if(at<0||!ring.includes(to))throw Error('회송 경로가 없는 정류장입니다: '+from+' → '+to);
 const parts=[];while(ring[at]!==to){const next=(at+1)%ring.length,seg=route.find(r=>r.feature.properties.road_id===(ring[at]==='S08'&&ring[next]==='S01'?'R08':STOP_ROAD[ring[at]+'>'+ring[next]]));if(!seg)throw Error('회송 도로가 없습니다.');parts.push(seg);at=next;if(parts.length>8)throw Error('회송 경로 오류');}
 const coords=parts.flatMap((p,i)=>i?p.coords.slice(1):p.coords),cumulative=[0];let meters=0;for(let i=1;i<coords.length;i++){meters+=roadDistanceMeters(coords[i-1],coords[i]);cumulative.push(meters)}
 return{coords,cumulative,meters,minutes:parts.reduce((n,p)=>n+p.minutes,0),feature:{properties:{road_id:'TRANSFER',direction:'deadhead'}}};
}
