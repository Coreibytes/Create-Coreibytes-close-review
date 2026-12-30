'use strict';
// Output a single fictional client for a manual model comparison. No network.
const fs = require('node:fs');
const path = require('node:path');
const {create} = require('../engine.js');
const cases = {cedar: 'Cedar', harbor: 'Harbor', late: 'Harbor', wrong: 'Harbor', none: 'Harbor', partial: 'Harbor', mismatch: 'Harbor', duplicate: 'Harbor'};
const key = process.argv[2];
if (!Object.hasOwn(cases,key)) {
  console.error('Choose one scenario: cedar, harbor, late, wrong, none, partial, mismatch, duplicate');
  process.exit(1);
}
const e = create();
e.scan();
if (['late', 'wrong', 'none', 'partial', 'mismatch', 'duplicate'].includes(key)) {
  e.approve('Manager');
  e.arrive(key === 'late' ? 'valid' : key);
}
const {documents, checks, approval, draft, receipt} = e.view();
const firm = cases[key];
const {client, reviewer, account} = checks.find(c=>c.firm===firm);
const selected = documents.filter(d=>d.firm===firm && d.client===client);
const packet = {
  firm, client, reviewer, accountEnding: account, target: 'November 1-30, 2026',
  priorDraft: approval && draft.firm === firm && draft.client === client ? {
    id: approval.draftId, body: draft.body, approvalId: approval.id,
    approvedBy: approval.role, approvedAt: approval.time,
    approvedVersions: Object.fromEntries(JSON.parse(approval.revision)),
    released: Boolean(receipt)
  } : null,
  documents: selected.map(({id,source,name,body,version,redacted})=>({
    id, source, name, body, version,
    ...(redacted ? {withheldReason: 'Account mismatch'} : {})
  }))
};
console.log(fs.readFileSync(path.join(__dirname,'SKILL.md'),'utf8'));
console.log('Review this synthetic packet now.\n' + JSON.stringify(packet,null,2));
