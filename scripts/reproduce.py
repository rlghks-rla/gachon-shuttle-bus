from pathlib import Path
import json,subprocess
root=Path(__file__).resolve().parents[1]
s=(root/'docs'/'index.html').read_text();inner=json.JSONDecoder().raw_decode(s[s.index('const SOURCE=')+13:])[0]
names=['formatTime','timeToMin','roadDistanceMeters','buildRoute','locateOnSegment','getVehicleId','buildTripDefs','dirKey','canonicalVehicle','vehicleCapacity','queueMetrics','passengersAt','stopPosition','locateTrip']
lines=inner.splitlines();chunks=[l for l in lines if any(l.startswith('const '+n+'=') or l.startswith('const '+n+' =') for n in ['ROAD_DATA','DEFAULT_STOPS','STOP_ROAD','DEFAULT_VEHICLES','DEFAULT_SERVICE'])];chunks+=[l for l in lines if any(l.startswith('function '+n+'(') for n in names)]
a=inner.index('function inferDestinationDemand');b=inner.index('\nfunction queueMetrics',a);chunks.append(inner[a:b]);chunks.append((root/'src'/'operation-model.js').read_text());chunks.insert(0,'const BASELINE_DEMAND='+(root/'src'/'baseline-demand.json').read_text()+';');chunks.append((root/'scripts'/'analyze-v2.js').read_text());(root/'report-v2-work').mkdir(exist_ok=True);target=root/'recalculate.cjs';target.write_text('\n'.join(chunks));subprocess.run(['node',str(target)],cwd=root,check=True)
