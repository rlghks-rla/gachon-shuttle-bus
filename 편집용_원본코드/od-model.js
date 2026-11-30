// Inferred OD, not observed OD: preserve hourly intermediate-destination totals.
function inferDestinationDemand(rows){
 const routes={up:['S01','S02','S03','S04'],down:['S04','S05','S06','S07','S08']},people=[],requests=[];
 for(const [i,r] of rows.entries()){
  const dir=dirKey(r.direction)||(r.stop_id==='S01'?'up':r.stop_id==='S04'?'down':''),path=routes[dir];
  if(!path||!path.includes(r.stop_id))throw Error('목적지 추정: 방향과 정류장을 확인하세요 ('+(i+1)+'행).');
  const time=timeToMin(r.time),hour=Math.floor(time/60),originIndex=path.indexOf(r.stop_id);
  if(r.boardings&&originIndex===path.length-1)throw Error('종점 승차의 목적지를 추정할 수 없습니다.');
  for(let j=0;j<r.boardings;j++)people.push({id:`OD_${i}_${j}`,time,dir,stop:r.stop_id,hour,destination:path.at(-1),assigned:false});
  if(r.alightings>0&&originIndex>0&&originIndex<path.length-1)requests.push({hour,dir,destination:r.stop_id,count:r.alightings});
 }
 const grouped=new Map();for(const r of requests){const key=[r.hour,r.dir,r.destination].join(':');const old=grouped.get(key);if(old)old.count+=r.count;else grouped.set(key,{...r})}
 for(const r of grouped.values()){
  const path=routes[r.dir],eligible=p=>!p.assigned&&p.dir===r.dir&&path.indexOf(p.stop)<path.indexOf(r.destination);
  const candidates=people.filter(p=>p.hour===r.hour&&eligible(p));
  // If an hour has too few arrivals, use the nearest other hours explicitly as a fallback.
  if(candidates.length<r.count)candidates.push(...people.filter(p=>p.hour!==r.hour&&eligible(p)).sort((a,b)=>Math.abs(a.hour-r.hour)-Math.abs(b.hour-r.hour)||a.time-b.time));
  if(candidates.length<r.count)throw Error('중간 하차 요청이 배정 가능한 신규 도착 수요보다 많습니다: '+r.destination);
  const pool=candidates.slice(0,Math.max(r.count,people.filter(p=>p.hour===r.hour&&eligible(p)).length));
  for(let j=0;j<r.count;j++){const p=pool[Math.floor((j+.5)*pool.length/r.count)];p.destination=r.destination;p.assigned=true;}
 }
 // Deterministic IDs and order give every scenario the same passenger population.
 return people.map(p=>({time:formatTime(p.time),stop_id:p.stop,direction:p.dir==='up'?'상행':'하행',boardings:1,alightings:0,destination_id:p.destination,passenger_id:p.id}));
}
