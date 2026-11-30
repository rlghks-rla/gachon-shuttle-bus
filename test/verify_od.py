from pathlib import Path
import json
root=Path(__file__).resolve().parent
s=(root.parent/'docs'/'index.html').read_text();inner=json.JSONDecoder().raw_decode(s[s.index('const SOURCE=')+13:])[0]
names=['formatTime','timeToMin','roadDistanceMeters','buildRoute','locateOnSegment','getVehicleId','buildTripDefs','dirKey','canonicalVehicle','vehicleCapacity','queueMetrics','passengersAt','stopPosition','locateTrip']
lines=inner.splitlines();chunks=[l for l in lines if any(l.startswith('const '+n+'=') or l.startswith('const '+n+' =') for n in ['ROAD_DATA','DEFAULT_STOPS','STOP_ROAD','DEFAULT_VEHICLES','DEFAULT_SERVICE'])];chunks+=[l for l in lines if any(l.startswith('function '+n+'(') for n in names)]
a=inner.index('function inferDestinationDemand');b=inner.index('\nfunction queueMetrics',a);chunks.append(inner[a:b]);chunks.append((root.parent/'src'/'operation-model.js').read_text());chunks.insert(0,'const BASELINE_DEMAND='+(root.parent/'src'/'baseline-demand.json').read_text()+';');chunks.append((root/'od-tests.js').read_text());Path('/tmp/verify-mudang-v2.cjs').write_text('\n'.join(chunks))
# Syntax-check both scripts independently.
Path('/tmp/mudang-v2-inner.js').write_text(inner[inner.rindex('<script>')+8:inner.rindex('</script>')]);Path('/tmp/mudang-v2-outer.js').write_text(s[s.index('<script>')+8:s.rindex('</script>')])
