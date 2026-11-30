const assert=require('node:assert/strict');
const document={getElementById:id=>({value:id==='end'?'18:30':'08:20'})};
let gtfs=DEFAULT_SERVICE,vehicleData=DEFAULT_VEHICLES,stops=DEFAULT_STOPS,speeds={};
const model={rows:BASELINE_DEMAND,manual:{},capacity:{up:22,down:22},serviceStart:500};
const route=buildRoute(),defs=buildTripDefs(gtfs.stop_times,gtfs.trips,0),od=inferDestinationDemand(BASELINE_DEMAND);
assert.equal(od.length,4195);assert.deepEqual(od,inferDestinationDemand(BASELINE_DEMAND));
const totals=rs=>rs.reduce((o,r)=>(o[r.destination_id]=(o[r.destination_id]||0)+r.boardings,o),{});
assert.deepEqual(totals(od),{S04:1857,S08:1900,S02:218,S03:163,S07:57});
function verify(sim){
 const end=Math.max(...sim.map(t=>t.end)),m=queueMetrics(sim,end);assert.equal(m.n+m.waiting,4195);
 const seen=new Set(),exited=new Set(),dest=new Map(od.map(r=>[r.passenger_id,r.destination_id]));
 for(const b of sim.boarded){assert(!seen.has(b.passengerId));seen.add(b.passengerId);assert.equal(b.destination,dest.get(b.passengerId));}
 for(const b of sim.alighted){assert(!exited.has(b.passengerId));exited.add(b.passengerId);assert.equal(b.stop,dest.get(b.passengerId));assert(seen.has(b.passengerId));}
 assert.equal(exited.size,seen.size);
 for(const t of sim){assert.equal(passengersAt(t,t.end),0);for(const e of t.stopEvents){assert(passengersAt(t,e.time)>=0&&passengersAt(t,e.time)<=t.capacity);}}
 for(const now of [500,600,720,750,780,end]){const q=queueMetrics(sim,now),arr=sim.arrivals.filter(a=>a.time<=now).reduce((n,a)=>n+a.count,0);assert.equal(q.n+q.waiting,arr)}
 if(!m.waiting)assert.equal(sim.alighted.filter(a=>['S02','S03','S07'].includes(a.stop)).reduce((n,a)=>n+a.count,0),438);
 return {boarded:m.n,waiting:m.waiting,avg:m.avg,mid:sim.alighted.filter(a=>['S02','S03','S07'].includes(a.stop)).reduce((n,a)=>n+a.count,0)};
}
console.log('baseline',verify(buildVehicleSchedules(defs,route,model)));
let count=0;
for(let h=1;h<=15;h++)for(let n=3;n<=5;n++){const lim=headwayFleetLimits(h,5);if(!lim.possible||n<lim.minSmall)continue;const plan=makeOperatingPlan(defs,DEFAULT_VEHICLES,{kind:'headway',headway:h,smallCount:n});vehicleData=plan.fleet;const result=verify(buildVehicleSchedules(plan.defs,route,model));count++;if(h<=3)console.log(h,n,result);}
const p=makeOperatingPlan(defs,DEFAULT_VEHICLES,{kind:'capacity'});vehicleData=p.fleet;console.log('scenario2',verify(buildVehicleSchedules(p.defs,route,model)));
assert.equal(count,41);console.log('PASS: 43 runs; 4,195 shared passengers, destination matching, unique boarding/alighting, queue conservation, capacity, 438 intermediate alightings when served');
