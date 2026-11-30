from collections import defaultdict
import heapq, itertools, json, math, sys, xml.etree.ElementTree as ET
from pathlib import Path

base=json.loads(Path(sys.argv[2]).read_text())['inputs']
root=ET.parse(sys.argv[1]).getroot()
assert root.tag=="osm" and root.findall("node")
lon_ref,lat_ref=127.131,37.453
def xy(lon,lat):
    return (lon-lon_ref)*111195*math.cos(math.radians(lat_ref)),(lat-lat_ref)*111195
nodes={n.get("id"):xy(float(n.get("lon")),float(n.get("lat"))) for n in root.findall("node")}
allowed={"motorway","motorway_link","trunk","trunk_link","primary","primary_link","secondary","secondary_link",
         "tertiary","tertiary_link","unclassified","residential","service","living_street","road"}
adj=defaultdict(list)
edges=[]
for way in root.findall("way"):
    tags={t.get("k"):t.get("v") for t in way.findall("tag")}
    if tags.get("highway") not in allowed:
        continue
    access=next((tags[k] for k in ("bus","psv","motor_vehicle","vehicle","access") if k in tags),"")
    if access=="no":
        continue
    oneway=tags.get("oneway","yes" if tags.get("junction")=="roundabout" else "no")
    refs=[n.get("ref") for n in way.findall("nd")]
    for a,b in itertools.pairwise(refs):
        if a not in nodes or b not in nodes: 
            continue
        coords=[nodes[a],nodes[b]]
        length=math.dist(*coords)
        if oneway!="-1":
            adj[a].append((b,length,coords,tags.get("name","")))
            edges.append((a,b,coords))
        if oneway not in ("yes","true","1"):
            adj[b].append((a,length,coords[::-1],tags.get("name","")))
            if oneway=="-1": edges.append((b,a,coords[::-1]))
connected=set(adj)|{v for _,v,_ in edges}
stops={s['stop_id']:xy(s['stop_lon'],s['stop_lat']) for s in base['stops']}
snaps={sid:min(sorted(connected),key=lambda n:math.dist(p,nodes[n])) for sid,p in stops.items()}
def shortest(start,target):
    pending=[(0,start)]
    cost={start:0}
    back={}
    while pending:
        dist,u=heapq.heappop(pending)
        if dist > cost[u]: continue
        if u==target: break
        for v,length,coords,name in adj[u]:
            cand=dist+length
            if cand<cost.get(v,math.inf):
                cost[v]=cand
                back[v]=(u,coords,name)
                heapq.heappush(pending,(cand,v))
    path=[]
    v=target
    while v!=start:
        u,coords,name=back[v]
        path.append((coords,name))
        v=u
    return cost[target],path[::-1]

def point_segment(p,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1]
    if dx==dy==0: return math.dist(p,a)
    k=min(1,max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)))
    return math.dist(p,(a[0]+k*dx,a[1]+k*dy))

order=[('S01','S02'),('S02','S03'),('S03','S04'),('S04','S05'),('S05','S06'),('S06','S07'),('S07','S08'),('S08','S01')]
out=[]
for feature,(a,b) in zip(base['roads']['features'],order,strict=True):
    line=[xy(*p) for p in feature['geometry']['coordinates']]
    length=sum(math.dist(u,v) for u,v in itertools.pairwise(line))
    dist,path=shortest(snaps[a],snaps[b])
    matches=0
    for coords,_ in path:
        for p,q in itertools.pairwise(coords):
            d=math.dist(p,q)
            n=max(1,math.ceil(d/5))
            for i in range(n):
                t=(i+0.5)/n
                sample=(p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]))
                if min(point_segment(sample,u,v) for u,v in itertools.pairwise(line)) <= 10:
                    matches+=d/n
    out.append(dict(leg=f'{a}–{b}',a=a,b=b,link=feature['properties']['road_id'],length=length,osm=dist,
                    snapA=math.dist(stops[a],nodes[snaps[a]]),snapB=math.dist(stops[b],nodes[snaps[b]]),overlap=100*matches/dist if dist else None,
                    line=line,path=path))
for r in out:
    print(r['leg'],*[round(r[x],1) if r[x] is not None else None for x in ['length','osm','snapA','snapB','overlap']], [n for _,n in r['path']])
print('nodes',len(nodes),len(connected),'edges',len(edges),'license',root.get('license'))
Path(sys.argv[3]).write_text(json.dumps(out,ensure_ascii=False))

