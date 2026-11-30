const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/../src/operations.js','utf8');
const loader=code.slice(code.indexOf('loadGTFS=async function'),code.indexOf("\ndocument.getElementById('loadGtfs').onclick=loadGTFS"));
const service={trips:[{trip_id:'BUS01_DOWN'}],stop_times:[{trip_id:'BUS01_DOWN',stop_id:'S04',arrival_time:'12:00',departure_time:'12:00',stop_sequence:'1'}]};
const elements=new Map(),element=id=>{if(!elements.has(id))elements.set(id,{files:[],value:'',textContent:''});return elements.get(id)};
const common=[{time:'12:00',stop_id:'S04',direction:'하행',boardings:41,alightings:0}];let synced=0;
const context={console,baselineMode:false,FILES:['trips','stop_times'],inheritedService:service,DEFAULT_SERVICE:service,inheritedVehicles:[{vehicle_id:'BUS_01',passenger_capacity:22}],DEFAULT_VEHICLES:[{vehicle_id:'BUS_01',passenger_capacity:22}],DEFAULT_STOPS:[],BASELINE_DEMAND:[],demandRows:common,document:{getElementById:element},parent:{halt(){},syncBaseline(){synced++},document:{getElementById(){return{contentWindow:{scenario:{demand:()=>common}}}}}},parseCSV:JSON.parse,canonicalVehicle:x=>x,timeToMin:s=>s.split(':').reduce((n,v,i)=>n+Number(v)*(i===0?60:i===1?1:1/60),0),readDemandFile:async f=>JSON.parse(await f.text()),normalizeDemandRows:x=>x,stopSimulation(){},clearManualMode(){},drawStops(){},drawDemandTable(){},resetSimulation(){},renderLoadStatus(){},refreshOperationStatus(){}};
vm.createContext(context);vm.runInContext(loader,context);
(async()=>{
await context.loadGTFS();assert.equal(context.customTimetable,false);assert.equal(context.demandRows[0].boardings,41);
element('f_stop_times').files=[{text:async()=>JSON.stringify(service.stop_times.map(r=>({...r,departure_time:'12:03'})))}];await context.loadGTFS();assert.equal(context.customTimetable,true);assert.equal(context.gtfs.stop_times[0].departure_time,'12:03');
// Actual scheduling entrypoint bypasses parameter generation when an uploaded timetable is active.
context.makeSchedule=()=>['uploaded-plan'];context.makeOperatingPlan=()=>{throw Error('Parameters must not override GTFS')};context.buildTripDefs=()=>[];
vm.runInContext(code.slice(code.indexOf('const oldMakeSchedule='),code.indexOf('// Reposition')),context);
assert.equal(context.makeSchedule([],[],0,0,0,[])[0],'uploaded-plan');
element('f_stop_times').files=[];await context.loadGTFS();assert.equal(context.customTimetable,false);
context.baselineMode=true;element('f_demand').files=[{text:async()=>JSON.stringify([{...common[0],boardings:83}])}];await context.loadGTFS();assert.equal(context.demandRows[0].boardings,83);assert.equal(synced,1);
console.log('PASS: uploaded timetable priority, removal fallback, shared scenario demand, baseline demand publish');
})().catch(e=>{console.error(e);process.exitCode=1});
