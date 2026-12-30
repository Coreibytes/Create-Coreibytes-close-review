'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { create } = require('../engine.js');

function approved() {
  const engine = create();
  engine.scan();
  engine.approve();
  return engine;
}

test('a 3 of 3 upload with pages 1, 2, 2 holds the request and retires D1 and H0', () => {
  const engine = approved();
  const arrival = engine.arrive('duplicate');
  assert.equal(arrival.stale, true);
  assert.equal(arrival.approval.status, 'active');
  const doc = engine.inspect('H3');
  assert.equal(doc.pages, '3 of 3');
  assert.deepEqual(doc.pageNumbers, [1, 2, 2]);
  assert.equal(doc.pageIssue, 'Page 2 is repeated. Page 3 is missing.');
  assert.equal(doc.redacted, false);
  assert.equal(doc.hold, true);
  assert.equal(doc.valid, false);
  assert.equal(engine.correct().stage, 'arrived');
  const held = engine.recheck();
  assert.equal(held.stage, 'blocked');
  assert.equal(held.checks[1].status, 'hold');
  assert.equal(held.checks[1].reason, 'H3 · ' + doc.reason);
  assert.equal(held.audit.at(-1).versions.H3, 1);
  assert.equal(held.draft.status, 'retired');
  assert.equal(held.approval.status, 'retired');
  assert.deepEqual(held.history.map(d => d.id), ['D1']);
  assert.equal(engine.approve().stage, 'blocked');
  assert.equal(engine.recheck().receipt, null);
});

test('only a manager can supply a fresh copy and the original page evidence survives recheck', () => {
  const engine = approved();
  engine.arrive('duplicate');
  engine.recheck();
  for (const role of ['Client', 'Bookkeeper', 'manager', null]) {
    assert.equal(engine.correct(role).stage, 'blocked');
    assert.equal(engine.inspect('H3').version, 1);
  }
  const corrected = engine.correct('Manager');
  assert.equal(corrected.stage, 'arrived');
  assert.equal(corrected.approval.status, 'retired');
  assert.equal(corrected.correction, true);
  assert.equal(corrected.receipt, null);
  assert.deepEqual(engine.inspectVersion('H3', 2).pageNumbers, [1, 2, 3]);
  assert.equal(engine.inspectVersion('H3', 2).pageIssue, null);
  const result = engine.recheck();
  assert.equal(result.stage, 'resolved');
  assert.equal(result.receipt, null);
  assert.equal(result.approval.status, 'retired');
  assert.equal(result.history.length, 1);
  assert.deepEqual(engine.inspectVersion('H3', 1).pageNumbers, [1, 2, 2]);
  assert.equal(result.audit.filter(event => event.title === 'Simulated release').length, 0);
  assert.equal(engine.recheck().receipt, null);
});

test('the content controls the hold even after a manager supplies a new copy', () => {
  const engine = approved();
  engine.arrive('valid');
  const original = engine.inspect('H3').body;
  engine.replace('H3', original + '\nPage numbers: 1,3');
  assert.match(engine.recheck().checks[1].reason, /Page 2 is missing/);
  engine.correct();
  engine.replace('H3', original + '\nPage numbers: 1, 2, 4');
  const final = engine.recheck();
  assert.equal(final.stage, 'blocked');
  assert.match(final.checks[1].reason, /Page 4 exceeds.*Page 3 is missing/);
  assert.equal(final.receipt, null);
  assert.equal(final.history.length, 1);
});

test('page metadata is optional, exact and independent of the displayed count', () => {
  const engine = create();
  const prior = engine.view();
  assert.equal(engine.test().decision, 'skip');
  assert.equal(engine.test({ pageNumbers: [1, 2, 3] }).decision, 'skip');
  assert.equal(engine.test({ pageNumbers: [1], pages: 1, total: 1 }).decision, 'skip');
  assert.equal(engine.test({ pageNumbers: [1, 3], pages: 2 }).decision, 'draft');
  for (const [pageNumbers, expected] of [
    [[1, 1, 3], /Page 1 is repeated.*Page 2 is missing/],
    [[1, 2], /Page 3 is missing/],
    [[1, 3, 2], /out of order/],
    [[1, 2, 4], /exceeds the stated total/]
  ]) {
    const sample = engine.test({ pageNumbers });
    assert.equal(sample.decision, 'hold');
    assert.equal(sample.fields.pages, 'fail');
    assert.match(sample.reason, expected);
  }
  assert.equal(engine.test({ pages: 2, pageNumbers: [1, 2, 3] }).decision, 'hold');
  assert.deepEqual(engine.view(), prior);
});

test('malformed and contradictory page lists fail closed', () => {
  const engine = create();
  for (const pageNumbers of [[], null, {}, '1,2,3', [1, 2, '3'], [1, 2, 3.1], [0, 2, 3],
    [1, , 3], [NaN, 2, 3], [1, 2, '<script>'], [1, 2, Infinity]]) {
    const sample = engine.test({ pageNumbers });
    assert.equal(sample.decision, 'hold');
    assert.equal(sample.fields.pages, 'fail');
    assert.doesNotMatch(sample.body, /script/);
  }
  const body = engine.test().body;
  for (const suffix of ['1,,3', '1,2,03', '1,2,3\nPage numbers: 1,2,3', '1,2,3\nExtra line']) {
    assert.equal(engine.inspect('H1', body + '\nPage numbers: ' + suffix).hold, true);
  }
});

test('mismatched accounts with numbered pages are withheld before page analysis and ranking', () => {
  const engine = approved();
  const sample = engine.test({ match: false, pageNumbers: [1, 2, 2] });
  assert.equal(sample.fields.pages, 'unknown');
  assert.equal(sample.redacted, true);
  assert.equal(sample.pageNumbers, null);
  assert.equal(sample.pageIssue, null);
  engine.arrive('none');
  const body = engine.test({ pageNumbers: [1, 2, 2] }).body.replace('4821', '9614');
  const arrival = engine.replace('H1', body);
  const held = engine.recheck();
  assert.equal(held.checks[1].status, 'hold');
  assert.equal(held.receipt, null);
  assert.equal(engine.search('Harbor').some(doc => doc.id === 'H1'), false);
  const inspected = engine.inspectVersion('H1', 2);
  assert.equal(inspected.redacted, true);
  assert.doesNotMatch(JSON.stringify([sample, arrival, held, inspected]), /9614|Page numbers|repeated|1,2,2/);
});
