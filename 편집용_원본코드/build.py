from pathlib import Path
import json,re
root=Path(__file__).resolve().parent
inner=(root/'engine-base.html').read_text()

# Offline SVG fallback retains mutable vehicle icons.
a=inner.index('marker(latlng){');b=inner.index('}}}}})();}',a)
inner=inner[:a]+(root/'fallback-marker.js').read_text().strip()+inner[b+3:]
inner=inner.replace('latLngToLayerPoint(ll){return project(ll[0],ll[1])}', 'latLngToLayerPoint(ll){const p=project(ll[0],ll[1]);return window.L.point(p.x,p.y)}')

# Record each stranded passenger once, not every missed vehicle.
inner=inner.replace('arrivals=[],boarded=[],slots=', 'arrivals=[],boarded=[],missed=[],slots=')
inner=inner.replace('if(!a.count)q.shift()}return n}', 'if(!a.count)q.shift()}if(space===0)for(const a of q)if(!a.missed){missed.push({time:t,count:a.count});a.missed=true}return n}')
inner=inner.replace('out.arrivals=arrivals;out.boarded=boarded;', 'out.arrivals=arrivals;out.boarded=boarded;out.missed=missed;')
inner=inner.replace("document.getElementById('f_demand').addEventListener('change',loadGTFS);","")
# Mid-stop boardings also require dwell. Existing alighting timings remain intact.
inner=inner.replace('const dw=terminal?10/60:a*3/60;', 'const dw=terminal?10/60:(a*3+(n>0?10:0))/60;')
# Apply physical repositioning between arbitrary assigned trips.
inner=inner.replace("if(s==='S08'){const segment=route.find(x=>x.feature.properties.road_id==='R08');deadheadBefore={start:ready,end:ready+(segment?.minutes||0),segment};ready=deadheadBefore.end}","if(b.remaining?.length){const segment=transferSegment(s,b.remaining[0].firstStop,route);if(segment){deadheadBefore={start:ready,end:ready+segment.minutes,segment};ready=deadheadBefore.end}}")
inner=inner.replace("t.scheduledStart<=end+1e-8||(dirKey", "t.scheduledStart<=end+1e-8||t.returnTrip||(dirKey")
# Preserve the requested departure rotation when earlier vehicles are delayed.
inner=inner.replace("const t=e.trip,d=dirKey(t.direction),capacity=", "if(e.trip.dispatchOrder>0){const prev=out.find(t=>t.dispatchOrder===e.trip.dispatchOrder-1);const ready=prev?prev.start+e.trip.dispatchHeadway:Math.min(...pending.map(x=>x.t));if(!prev||e.t<ready-1e-8){if(!Number.isFinite(ready))throw Error('순환 차량의 이전 출발을 찾을 수 없습니다.');push(Math.max(e.t+1/60,ready),'start',{trip:e.trip,remaining:e.remaining});continue}} const t=e.trip,d=dirKey(t.direction),capacity=")
exec((root/'od-build.py').read_text())
inner=inner.replace('</head>','<style>'+(root/'dashboard.css').read_text()+'</style></head>')
addon='\nconst BASELINE_DEMAND='+ (root/'baseline-demand.json').read_text()+';\n'+(root/'dashboard.js').read_text()+'\n'+(root/'operation-model.js').read_text()+'\n'+(root/'operations.js').read_text()+'\n'+(root/'fixed-lunch-ui.js').read_text()+'\n'+(root/'comparison-layout.js').read_text()+'\n'+(root/'fleet-limits-ui.js').read_text()+'\n'+(root/'upload-fold.js').read_text()+'\n'+(root/'od-ui.js').read_text()
addon+='\nnew ResizeObserver(()=>{if(window.frameElement)window.frameElement.style.height=(document.querySelector("main").offsetHeight+24)+"px"}).observe(document.querySelector("main"));\n'
inner=inner.replace('</script></body>',addon+'</script></body>')
inner=inner.replace('개선안','시나리오').replace('현실안','현황')
inner=inner.replace('무당이 셔틀 시뮬레이션','무당이 셔틀 시뮬레이션 v2')
shell=(root/'shell.html').read_text().replace('__SUMMARY_SCRIPT__',(root/'comparison-summary.js').read_text()).replace('__SOURCE__',json.dumps(inner,ensure_ascii=False).replace('</','<\\/'))
shell=shell.replace('무당이 운영 시나리오 실험실','무당이 운영 시나리오 실험실 v2')
target = root.parent / 'docs' / 'index.html'
target.write_text(shell, encoding='utf-8')
print(target, len(shell))
