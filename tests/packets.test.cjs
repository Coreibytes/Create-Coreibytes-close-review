'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {create} = require('../engine.js');

test('all eight exercises show one client, verifiable approval history and no answers', () => {
  const script = require.resolve('../skill/packet.cjs');
  for (const key of ['cedar', 'harbor', 'late', 'wrong', 'none', 'partial', 'mismatch','duplicate']) {
    const output = execFileSync(process.execPath, [script, key], {encoding: 'utf8'});
    const packet = JSON.parse(output.split('Review this synthetic packet now.\n')[1]);
    const e = create();
    const initial = e.scan();
    const owner = initial.checks[key === 'cedar' ? 0 : 1];
    assert.equal(packet.firm, owner.firm);
    assert.equal(packet.client, owner.client);
    assert.equal(packet.reviewer, owner.reviewer);
    assert.doesNotMatch(output, /9614|"(kind|decision|score|valid|hold|status|signals|reason)":/);
    assert.doesNotMatch(output, key === 'cedar' ? /Harbor|Oak Market/ : /Cedar|Aster Studio/);
    if (key === 'cedar' || key === 'harbor') {
      assert.equal(packet.priorDraft, null);
    } else {
      e.approve('Manager');
      const arrival = e.arrive(key === 'late' ? 'valid' : key);
      const prior = packet.priorDraft;
      assert.deepEqual(prior.approvedVersions, {H1: 1, H2: 1});
      assert.equal(prior.id, initial.draft.id);
      assert.equal(prior.body, initial.draft.body);
      assert.equal(prior.approvalId, arrival.approval.id);
      assert.equal(prior.released, false);
      const current = Object.fromEntries(packet.documents.map(d => [d.id, d.version]));
      if (key === 'none') assert.deepEqual(current, prior.approvedVersions);
      else assert.notDeepEqual(current, prior.approvedVersions);
    }
    const expected = e.view().documents.filter(d => d.firm === owner.firm && d.client === owner.client);
    assert.deepEqual(packet.documents, expected.map(({id, source, name, body, version}) => ({
      id, source, name, body, version,
      ...(key === 'mismatch' && id === 'H3' ? {withheldReason: 'Account mismatch'} : {})
    })));
  }
});
