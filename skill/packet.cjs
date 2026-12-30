'use strict';
// Output a single fictional client for a manual model comparison. No network.
const fs = require('node:fs');
const path = require('node:path');
const {create} = require('../engine.js');
const cases = {cedar: 'Cedar', harbor: 'Harbor', late: 'Harbor', wrong: 'Harbor', none: 'Harbor'};
const key = process.argv[2];
if (!Object.hasOwn(cases,key)) {
  console.error('Choose one scenario: cedar, harbor, late, wrong, none');
  process.exit(1);
}
const e = create();
e.scan();
if (['late', 'wrong', 'none'].includes(key)) {
  e.approve('Manager');
  e.arrive(key === 'late' ? 'valid' : key);
}
const {documents, checks, approval} = e.view();
const firm = cases[key];
const {client, reviewer, account} = checks.find(c=>c.firm===firm);
const selected = documents.filter(d=>d.firm===firm && d.client===client);
const packet = {
  firm, client, reviewer, accountEnding: account, target: 'November 1-30, 2026',
  priorDraft: approval ? 'D1 (approval H0) approved at 9:05 AM for H1 and H2 only. No message sent.' : null,
  documents: selected.map(({id,source,name,body,version})=>({id,source,name,body,version}))
};
console.log(fs.readFileSync(path.join(__dirname,'SKILL.md'),'utf8'));
console.log('Review this synthetic packet now.\n' + JSON.stringify(packet,null,2));
