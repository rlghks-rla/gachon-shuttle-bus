from pathlib import Path
import json,re
root=Path(__file__).resolve().parent
s=(root.parent/'docs'/'index.html').read_text();inner=json.JSONDecoder().raw_decode(s[s.index('const SOURCE=')+13:])[0]
lines=inner.splitlines();names=['formatTime','timeToMin','roadDistanceMeters','buildRoute','locateOnSegment','getVehicleId','buildTripDefs','dirKey','canonicalVehicle','vehicleCapacity','queueMetrics','passengersAt','stopPosition','locateTrip']
chunks=[l for l in lines if any(l.startswith('const '+n+'=') or l.startswith('const '+n+' =') for n in ['ROAD_DATA','DEFAULT_STOPS','STOP_ROAD','DEFAULT_VEHICLES','DEFAULT_SERVICE'])]
chunks+=[l for l in lines if any(l.startswith('function '+n+'(') for n in names)]
a=inner.index('function buildVehicleSchedules(defs,');b=inner.index('\nfunction queueMetrics',a);chunks.append(inner[a:b])
chunks.append((root.parent/'src'/'operation-model.js').read_text())
chunks.append('''
const assert=require('node:assert/strict');
const document={getElementById:id=>({value:id==='end'?'18:30':'08:20'})};
let gtfs=DEFAULT_SERVICE, vehicleData=DEFAULT_VEHICLES, stops=DEFAULT_STOPS, speeds={};
const rows=BASELINE_DEMAND,model={rows,manual:{},capacity:{up:22,down:22},serviceStart:500};
const route=buildRoute(),defs=buildTripDefs(gtfs.stop_times,gtfs.trips,0),schedules=buildVehicleSchedules(defs,route,model),end=Math.max(...schedules.map(t=>t.end));
const full=queueMetrics(schedules,end);const totalDemand=rows.reduce((n,r)=>n+r.boardings,0);assert.equal(full.n+full.waiting,totalDemand);assert.equal(schedules.arrivals.reduce((n,r)=>n+r.count,0),totalDemand);assert.equal(schedules.length,209);
for(const t of schedules){assert.equal(passengersAt(t,t.end),0);for(const e of t.stopEvents){const n=passengersAt(t,e.time);assert(n>=0&&n<=t.capacity)}for(const l of t.legs){assert(l.departAfter>=l.moveEnd);if(l.dwell>0){const state=locateTrip(t,(l.moveEnd+l.departAfter)/2);assert.equal(state.moving,false);assert.equal(state.stopId,l.to.stop_id)}if(l.segment&&l.moveEnd>l.depart){const a=locateTrip(t,l.depart+(l.moveEnd-l.depart)*.3),b=locateTrip(t,l.depart+(l.moveEnd-l.depart)*.31);assert(a.moving&&b.moving);assert.notDeepEqual(a.position,b.position)}}}
for(let now=500;now<=end;now+=1){const m=queueMetrics(schedules,now),arr=schedules.arrivals.filter(a=>a.time<=now).reduce((n,a)=>n+a.count,0);assert.equal(m.waiting+m.n,arr);assert(m.waiting>=0)}
assert.equal(schedules.missed.reduce((n,x)=>n+x.count,0)<=totalDemand,true);
// Unique denial: 60 arrivals, two capacity-22 departures => 38 people miss, not 54.
const synthetic={...model,rows:[{time:'08:20',stop_id:'S04',direction:'하행',boardings:60,alightings:0}]};
const short=buildVehicleSchedules(defs.filter(t=>t.vehicleId==='BUS_01'&&t.direction==='하행').slice(0,2),route,synthetic);
assert.equal(short.missed.reduce((n,x)=>n+x.count,0),38);assert.equal(short.boarded.reduce((n,x)=>n+x.count,0),44);
const repeat=buildVehicleSchedules(defs,route,model);assert.deepEqual(queueMetrics(repeat,end),full);
console.log(JSON.stringify({trips:schedules.length,boarded:full.n,waiting:full.waiting,avg:full.avg,max:full.max,uniqueMissed:schedules.missed.reduce((n,x)=>n+x.count,0),checked:'capacity, conservation, dwell, continuous interpolation, repeatability, unique denial'}));
''')
chunks.append((root/'operation-tests.js').read_text())
chunks.insert(0,'const BASELINE_DEMAND='+(root.parent/'src'/'baseline-demand.json').read_text()+';')
Path('/tmp/verify-mudang.cjs').write_text('\n'.join(chunks))
