function vehicleCycles(list){const sorted=list.slice().sort((a,b)=>a.start-b.start),cycles=[];let down=null;for(const t of sorted){if(t.direction==='하행'){if(down)cycles.push({down,up:null});down=t}else if(t.direction==='상행'&&down){cycles.push({down,up:t});down=null}else cycles.push({down:null,up:t})}if(down)cycles.push({down,up:null});return cycles}
function completeRoundTripCount(logs){const groups={};logs.forEach(t=>(groups[t.vehicleId] ||= []).push(t));return Object.values(groups).reduce((n,list)=>n+vehicleCycles(list).filter(c=>c.down&&c.up).length,0)}
const assert=require('node:assert/strict'),fs=require('node:fs');
const document={getElementById:id=>({value:id==='end'?'18:30':'08:20'})};
let gtfs=DEFAULT_SERVICE,vehicleData=DEFAULT_VEHICLES,stops=DEFAULT_STOPS,speeds={};
ROAD_DATA.features.forEach(f=>speeds[f.properties.road_id]=Number(f.properties.speed_kmh)||15);
const model={rows:BASELINE_DEMAND,manual:{},capacity:{up:22,down:22},serviceStart:500};
const route=buildRoute(),defs=buildTripDefs(gtfs.stop_times,gtfs.trips,0),od=inferDestinationDemand(BASELINE_DEMAND),results=[];
function stats(bs){const n=bs.reduce((s,b)=>s+b.count,0),sorted=bs.slice().sort((a,b)=>a.wait-b.wait);let k=0,p90=0;for(const b of sorted){k+=b.count;if(k>=Math.ceil(.9*n)){p90=b.wait;break}}return{n,avg:n?bs.reduce((s,b)=>s+b.count*b.wait,0)/n:null,max:n?Math.max(...bs.map(b=>b.wait)):null,p90}}
function run(kind,headway,small,history=false){
 let plan=kind==='baseline'?{defs,fleet:DEFAULT_VEHICLES}:makeOperatingPlan(defs,DEFAULT_VEHICLES,{kind,headway,smallCount:small});vehicleData=plan.fleet;
 const s=buildVehicleSchedules(plan.defs,route,model),end=Math.max(...s.map(t=>t.end)),q=queueMetrics(s,end),endpoints=s.alighted,alightById=new Map(endpoints.map(a=>[a.passengerId,a]));
 const up=s.boarded.filter(b=>b.dir==='up'&&b.arrival>=720&&b.arrival<780),down=s.boarded.filter(b=>b.dir==='down'&&b.arrival>=720&&b.arrival<780);
 const planned=s.filter(t=>t.id.startsWith('PARAM_DOWN')).sort((a,b)=>a.dispatchOrder-b.dispatchOrder),gaps=planned.slice(1).map((t,i)=>t.start-planned[i].start);
 let occupied=0,seats=0;for(const t of s)for(const l of t.legs){occupied+=(l.moveEnd-l.depart)*passengersAt(t,l.depart);seats+=(l.moveEnd-l.depart)*t.capacity;}
 const cohortTrip=bs=>bs.reduce((sum,b)=>sum+(alightById.get(b.passengerId).time-b.arrival)*b.count,0)/bs.reduce((sum,b)=>sum+b.count,0);
 const hourly=[];for(let h=8;h<=18;h++)hourly.push({hour:h,up:stats(s.boarded.filter(b=>b.dir==='up'&&Math.floor(b.arrival/60)===h)),down:stats(s.boarded.filter(b=>b.dir==='down'&&Math.floor(b.arrival/60)===h))});
 const series=[];if(history)for(let t=500;t<=Math.ceil(end);t+=.5){const m=queueMetrics(s,Math.min(t,end));series.push({t:Math.min(t,end),all:m.waiting,up:m.waits['up:S01']||0,down:m.waits['down:S04']||0})}
 const miss=s.missed.reduce((sum,x)=>sum+x.count,0),q13=queueMetrics(s,780);
 const r={kind,headway,small,avg:q.avg,max:q.max,p90:q.p90,boarded:q.n,remaining:q.waiting,missRate:100*miss/4195,occupancy:100*occupied/seats,hours:s.reduce((sum,t)=>sum+(t.end-t.activityStart)/60,0),trips:s.length,roundTrips:completeRoundTripCount(s),lunchUp:stats(up),lunchDown:stats(down),lunch:stats([...up,...down]),lunchUpJourney:cohortTrip(up),waiting13:q13.waiting,upWaiting13:q13.waits['up:S01']||0,downWaiting13:q13.waits['down:S04']||0,actualGap:gaps.length?gaps.reduce((a,b)=>a+b,0)/gaps.length:null,maxGap:gaps.length?Math.max(...gaps):null,lateDepartures:s.filter(t=>t.delay>1/60).length,after13Delayed:s.filter(t=>t.scheduledStart>=780&&t.delay>1/60).length,maxDelay:Math.max(...s.map(t=>t.delay)),end:formatTime(end),midAlight:endpoints.filter(a=>['S02','S03','S05','S06','S07'].includes(a.stop)).reduce((sum,a)=>sum+a.count,0),hourly,series};
 assert.equal(r.boarded+r.remaining,4195);assert.equal(r.midAlight,438);
 if(kind==='baseline'){fs.writeFileSync('report-v2-work/baseline-boarded.json',JSON.stringify(s.boarded));fs.writeFileSync('report-v2-work/baseline-schedules.json',JSON.stringify(s));}
 return r;
}
const main=[run('baseline',null,null,true),run('headway',3,3,true),run('capacity',null,null,true)];
for(let h=1;h<=15;h++)for(let n=3;n<=5;n++){const l=headwayFleetLimits(h,5);if(l.possible&&n>=l.minSmall)results.push(run('headway',h,n));}
fs.writeFileSync('report-v2-work/results.json',JSON.stringify({main,sweep:results,inputs:{stops:DEFAULT_STOPS,gtfs:DEFAULT_SERVICE,vehicles:DEFAULT_VEHICLES,roads:ROAD_DATA,route:route.map(r=>({id:r.feature.properties.road_id,meters:r.meters,speed:r.speed,minutes:r.minutes})),destinations:od.reduce((o,r)=>(o[r.destination_id]=(o[r.destination_id]||0)+r.boardings,o),{})}},null,2));
for(const r of main)console.log(JSON.stringify({...r,hourly:undefined,series:undefined}));console.log('Sweep',results.length);
