const lunch = od.filter(row => timeToMin(row.time) >= 720 && timeToMin(row.time) < 780);
const elsewhere = od.filter(row => !lunch.includes(row));
const configurations = [
  ['baseline', 'baseline', null, null],
  ['recommended', 'headway', 3, 3],
  ['capacity', 'capacity', null, null],
  ['shortest', 'headway', 2, 5],
];
function inputs(percent, iteration) {
  let state = 20261122 + iteration;
  const drawSecond = () => {
    state = (16807 * state) % 2147483647;
    return Math.floor(state * 600 / 2147483647);
  };
  const scaledLunch = [];
  for (const direction of ['상행', '하행']) {
    const rows = lunch.filter(row => row.direction === direction).sort((a,b) =>
      timeToMin(a.time) - timeToMin(b.time) ||
      Number(a.passenger_id.split('_')[1]) - Number(b.passenger_id.split('_')[1]) ||
      Number(a.passenger_id.split('_')[2]) - Number(b.passenger_id.split('_')[2])
    );
    const count = Math.round(rows.length * percent / 100);
    for (let i = 0; i < count; i++) {
      const row = rows[Math.floor((i + 0.5) * rows.length / count)];
      const start = Math.floor(timeToMin(row.time) / 10) * 10;
      const time = formatTime(start + drawSecond() / 60);
      scaledLunch.push({...row, time, passenger_id: 'test_' + direction + '_' + i});
    }
  }
  return [...elsewhere, ...scaledLunch];
}
function runOne(rows, kind, headway, smallCount) {
  const plan = kind === 'baseline' ? {defs, fleet: DEFAULT_VEHICLES} :
    makeOperatingPlan(defs, DEFAULT_VEHICLES, {kind, headway, smallCount});
  vehicleData = plan.fleet;
  const s = buildDestinationSchedules(plan.defs, route, {...model, rows});
  const q = queueMetrics(s, Math.max(...s.map(t => t.end)));
  const wait = s.boarded.filter(b => b.dir === 'up' && b.stop === 'S01' &&
    b.arrival >= 720 && b.arrival < 780);
  assert.equal(wait.length, rows.length === 4195 ? 140 : rows.length < 4195 ? 112 : 168);
  assert.equal(q.n + q.waiting, rows.length);
  assert.equal(q.waiting, 0);
  assert.equal(s.alighted.length, rows.length);
  assert.equal(new Set(s.boarded.map(b => b.passengerId)).size, rows.length);
  return {lunch: stats(wait).avg, day: q.avg,
    hours: s.reduce((sum,t) => sum + (t.end - t.activityStart) / 60, 0),
    late: s.filter(t => t.scheduledStart >= 780 && t.delay > 1/60).length};
}
const output = [];
for (const percent of [80,100,120]) {
  for (let iteration = 0; iteration < 30; iteration++) {
    const rows = inputs(percent, iteration);
    const results = Object.fromEntries(configurations.map(([name,...args]) => [name, runOne(rows,...args)]));
    output.push({percent, iteration, results});
  }
}
console.log(JSON.stringify(output));
