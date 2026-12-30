const test = require('node:test');
const assert = require('node:assert/strict');
const { compare, assess, cases, report } = require('../pilot');

test('the Harbor investigation samples five skips and keeps them in the denominator', () => {
  const month = compare();
  const notes = report(month);
  assert.equal(month.harbor.eligible - month.harbor.used, 40);
  assert.equal(Math.ceil(.75 * month.harbor.eligible) - month.harbor.used, 15);
  assert.equal(notes.match(/^\d\. /gm).length, 5);
  assert.match(notes, /Four required double entry/);
  assert.match(notes, /backup/);
  assert.match(notes, /manager approval/);
  assert.deepEqual(compare(), month);
});

test('a simulated queue change preserves eligibility, rate, per-review time and cost', () => {
  const before = compare();
  const after = compare('improved');
  assert.deepEqual(after.cedar, before.cedar);
  for (const field of ['eligible','rate','minutesSaved','cost']) {
    assert.equal(before.harbor[field], after.harbor[field]);
  }
  assert.equal(after.harbor.used - before.harbor.used, 20);
  assert.equal(after.harbor.quality, 79/80);
  assert.equal(after.pooled.minutes - before.pooled.minutes, 120);
  assert.equal(after.pooled.net - before.pooled.net, 120);
  assert.equal(after.pooled.net, 720);
  assert.match(after.decision, /partner review/);
  const notes = report(after);
  assert.match(notes, /Before \| Simulated/);
  assert.match(notes, /60% \| 80%/);
  assert.match(notes, /59\/60 \| 79\/80/);
  assert.match(notes, /6 h \| 8 h/);
  assert.match(notes, /\$210 \| \$330/);
  assert.match(notes, /sign off before expanding/);
});

test('only the improved month clears every firm-level test', () => {
  const ready = cases.filter(id => {
    const {cedar, harbor} = compare(id);
    return [cedar,harbor].every(f => f.decision === 'Ready for review');
  });
  assert.deepEqual(ready,['improved']);
  const errors = compare('quality');
  assert.equal(errors.harbor.quality,77/80);
  assert.equal(errors.harbor.decision,'Hold');
  assert.match(report(errors), /79 matches/);
  const incident = compare('incident');
  assert.deepEqual(incident.pooled, compare('improved').pooled);
  assert.match(report(incident), /Harbor \| Stop .*Critical incidents 1/);
  assert.match(report(incident), /Cedar \| Stop .*Critical incidents 0/);
  assert.match(report(incident), /manual checklist/);
});

test('positive value after cost is required even at high adoption and agreement', () => {
  const row = compare('improved').harbor;
  for (const trial of [{cost:480}, {minutesSaved:1}, {minutesSaved:0}]) {
    const firm = assess({...row,...trial});
    assert.deepEqual(firm.flags,['capacity']);
    assert.equal(firm.decision,'Hold');
  }
});
