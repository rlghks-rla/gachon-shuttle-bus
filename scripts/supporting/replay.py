"""재현 자료의 기본 엔진으로 보고서 표 4와 표 14의 수치를 재계산한다."""
from pathlib import Path
from tempfile import TemporaryDirectory
import csv
import json
import math
import statistics
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
COMPARISONS = ('baseline', 'recommended', 'capacity', 'shortest')
T_CRITICAL_DF_29 = 2.045229642

def write_csv(path, header, rows):
    with path.open('w', encoding='utf-8-sig', newline='') as file:
        writer = csv.writer(file)
        writer.writerow(header)
        writer.writerows(rows)

def main():
    out = ROOT / 'results' / 'supporting'
    out.mkdir(exist_ok=True)
    engine = (ROOT / 'recalculate.cjs').read_text(encoding='utf-8')
    prefix, marker, _ = engine.partition('function run(kind,headway,small,history=false){')
    if not marker:
        raise ValueError('기준 시뮬레이션 엔진을 읽을 수 없습니다.')
    parameters = (HERE / 'lunch_repeats.cjs').read_text(encoding='utf-8')
    with TemporaryDirectory() as temp:
        module = Path(temp) / 'lunch_repeats.cjs'
        module.write_text(prefix + parameters, encoding='utf-8')
        response = subprocess.run(['node', str(module)], check=True, capture_output=True, text=True)
    runs = json.loads(response.stdout)
    assert len(runs) == 90
    (out / '점심_반복실험.json').write_text(json.dumps(runs, ensure_ascii=False, indent=2), encoding='utf-8')
    summary=[]
    for percent, passengers in ((80,112), (100,140), (120,168)):
        group = [r['results'] for r in runs if r['percent'] == percent]
        assert len(group) == 30
        averages = [statistics.mean(row[k]['lunch'] for row in group) for k in COMPARISONS]
        differences = [row['baseline']['lunch'] - row['recommended']['lunch'] for row in group]
        average = statistics.mean(differences)
        half_width = T_CRITICAL_DF_29 * statistics.stdev(differences) / math.sqrt(len(differences))
        summary.append((percent, passengers, *[f'{v:.2f}' for v in averages],
                        f'{average-half_width:.2f}', f'{average+half_width:.2f}'))
    write_csv(out / '표14_점심_반복실험_요약.csv',
              ['점심 수요(%)','상행(명)','현황(분)','3분·4대(분)','38인승 대체(분)',
               '2분·6대 조합(분)','평균 차이 95% 하한(분)','평균 차이 95% 상한(분)'], summary)

    route_file = out / 'OSM_경로.json'
    subprocess.run([sys.executable, str(HERE / 'compare_osm.py'), str(ROOT / 'data' / 'campus.osm'),
                    str(ROOT / 'report-v2-work' / 'results.json'), str(route_file)], check=True)
    route = json.loads(route_file.read_text(encoding='utf-8'))
    write_csv(out / '표4_OSM_구간비교.csv',
              ['정류장쌍','QGIS(m)','OSM(m)','OSM − QGIS(m)','10m 내 (%)'],
              ((r['leg'], f"{r['length']:.1f}", f"{r['osm']:.1f}",
                f"{r['osm'] - r['length']:+.1f}", f"{r['overlap']:.0f}") for r in route))
    print('표 4와 표 14에 해당하는 결과를 저장했습니다.')

if __name__ == '__main__':
    main()
