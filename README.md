# Gachon Shuttle Bus (Moodang)

가천대학교 교내 셔틀 무당이의 운행과 승객 대기시간을 분석하는 시뮬레이션입니다.

## 바로 보기

- [웹 데모](https://rlghks-rla.github.io/gachon-shuttle-bus/)
- [실행용 HTML](docs/index.html)을 내려받아 Chrome이나 Edge에서 열면 설치 없이 실행할 수 있습니다.

## 운행안 비교

대시보드의 **비교 요약**에서 하루 전체 결과를 계산할 수 있습니다.

| 운행안 | 설정 | 모형의 하루 평균 대기시간 |
| --- | --- | ---: |
| 현황 | 기존 시간표 | 7.9분 |
| 시나리오 1 | 점심 3분 배차, 무당이 3대와 38인승 1대 | 6.8분 |
| 시나리오 2 | 기존 배차 시각 유지, 기존 38인승으로 대체 | 7.3분 |

## 결과 재현

Python 3.10 이상과 Node.js 18 이상이 필요합니다. 저장소 루트에서 실행합니다.

```sh
python3 scripts/reproduce.py
python3 scripts/supporting/replay.py
```

첫 번째 명령은 현황, 두 시나리오 및 41개 배차 조합을 `report-v2-work/results.json`에 저장합니다. 두 번째는 OpenStreetMap 경로 비교와 점심 도착 시각 반복 실험을 다시 계산합니다. 기존 계산 결과는 [results](results)에 있습니다.

## 코드와 데이터

- [편집용 원본 코드](src)에는 시뮬레이션 엔진과 대시보드 소스가 있습니다.
- [gtfs](gtfs)에는 운행 시간표가, [data](data)에는 차량 정보, 도로망, 합성 수요가 있습니다.
- 캠퍼스 지도 배경은 OpenStreetMap 벡터 자료를 사용합니다. 버스 운행과 지표는 QGIS 운행 선형과 입력자료를 바탕으로 계산합니다. [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)

보고서 그림은 [report/figures](report/figures)에 있습니다. 기존 제출본, 초안, QGIS 프로젝트 및 백업은 로컬의 `archive/`에 원래 구조대로 보관합니다.
