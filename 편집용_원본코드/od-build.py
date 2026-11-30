a=inner.index('function buildVehicleSchedules(defs,route,model){');b=inner.index('\nfunction queueMetrics',a)
legacy=inner[a:b].replace('function buildVehicleSchedules(', 'function buildLegacyVehicleSchedules(',1)
od=inner[a:b].replace('function buildVehicleSchedules(', 'function buildDestinationSchedules(',1)
def patch(old,new):
 global od
 assert old in od, old
 od=od.replace(old,new)
patch('count:Math.floor(r.boardings)', 'count:Math.floor(r.boardings),destination:r.destination_id,passengerId:r.passenger_id')
patch('push({time:a.time,count:a.count})', 'push({time:a.time,count:a.count,destination:a.destination,passengerId:a.passengerId})')
start=od.index(' function board(');end=od.index('\n function requestAlight',start)
od=od[:start]+''' function board(d,s,t,space,onboard,served){addArrivals(t);const q=queues[key(d,s)] ||= [];let n=0;
 while(space>0){const index=q.findIndex(a=>served.includes(a.destination));if(index<0)break;const a=q[index],take=Math.min(space,a.count);
 boarded.push({time:t,arrival:a.time,count:take,wait:Math.max(0,t-a.time),stop:s,dir:d,destination:a.destination,passengerId:a.passengerId});
 onboard.push({destination:a.destination,count:take,passengerId:a.passengerId});a.count-=take;space-=take;n+=take;if(!a.count)q.splice(index,1);}
 if(space===0)for(const a of q)if(served.includes(a.destination)&&!a.missed){missed.push({time:t,count:a.count});a.missed=true}return n}
''' + od[end:]
start=od.index(' function requestAlight(');end=od.index('\n const dwell=',start)
od=od[:start]+''' function requestAlight(t,s,b){let n=0;for(const p of b.onboardGroups)if(p.destination===s&&p.count){n+=p.count;alighted.push({time:t,stop:s,count:p.count,passengerId:p.passengerId});p.count=0}return n}
'''+od[end:]
patch('arrivals=[],boarded=[],missed=[]', 'arrivals=[],boarded=[],missed=[],alighted=[]')
patch('const n=board(d,t.firstStop,e.t,capacity),b=', 'const onboardGroups=[],n=board(d,t.firstStop,e.t,capacity,onboardGroups,t.rows.slice(1).map(r=>r.stop_id)),b=')
patch('capacity,onboard:n,activityStart', 'capacity,onboard:n,onboardGroups,activityStart')
patch('a=terminal?b.onboard:Math.min(b.onboard,requestAlight(e.t,s,b))', 'a=requestAlight(e.t,s,b)')
patch('board(b.d,s,e.t,b.capacity-b.onboard)', 'board(b.d,s,e.t,b.capacity-b.onboard,b.onboardGroups,b.rows.slice(i+2).map(r=>r.stop_id))')
patch('b.arrival=e.t;b.end=', "if(b.onboard!==0)throw Error('목적지에 도달하지 않은 승객이 차량에 남았습니다.');b.arrival=e.t;b.end=")
patch('out.arrivals=arrivals;', 'out.alighted=alighted;out.arrivals=arrivals;')
wrapper='''
const odDemandCache=new Map();
function buildVehicleSchedules(defs,route,model){
 if(!model.rows.length){
  const reference=buildLegacyVehicleSchedules(defs,route,model);
  const synthetic=reference.arrivals.map(a=>({time:formatTime(a.time),stop_id:a.stop,direction:a.dir==='up'?'상행':'하행',boardings:a.count,alightings:0}));
  for(const t of reference)for(const e of t.stopEvents)if(e.alightings&&e.stopId!==t.lastStop)synthetic.push({time:formatTime(e.time),stop_id:e.stopId,direction:t.direction,boardings:0,alightings:e.alightings});
  return buildDestinationSchedules(defs,route,{...model,rows:inferDestinationDemand(synthetic)});
 }
 const key=JSON.stringify(model.rows);let rows=odDemandCache.get(key);
 if(!rows){rows=inferDestinationDemand(model.rows);if(odDemandCache.size>3)odDemandCache.clear();odDemandCache.set(key,rows)}
 return buildDestinationSchedules(defs,route,{...model,rows});
}
'''
inner=inner[:a]+(root/'od-model.js').read_text()+'\n'+legacy+'\n'+od+'\n'+wrapper+inner[b:]
