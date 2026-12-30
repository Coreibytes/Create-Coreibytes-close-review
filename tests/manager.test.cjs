'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {create,holdReasons}=require('../engine.js');
test('a reason is required and only Harbor’s reviewer can pause and reopen',()=>{
  const m=create(); m.scan();
  for (const key of ['other','__proto__','',null]) assert.equal(m.pause(key).stage,'review');
  assert.equal(m.pause('partner','Bookkeeper').stage,'review');
  const h=m.pause('contact');
  assert.equal(h.holdReason,holdReasons.contact);
  assert.equal(h.audit.at(-1).title,'Request on hold');
  for(const v of [m.resume('Bookkeeper'),m.approve(),m.arrive('none'),m.correct(),m.recheck()]){
    assert.equal(v.stage,'held'); assert.equal(v.receipt,null);
  }
  const resumed=m.resume();
  assert.equal(resumed.stage,'review'); assert.equal(resumed.draft.id,'D2');
  assert.equal(resumed.holdReason,null);
  assert.equal(m.approve('Manager','D1').stage,'review');
  m.approve(); m.arrive('none');
  const sent=m.recheck();
  assert.equal(sent.receipt.draftId,'D2');
  assert.equal(m.pause('partner').stage,'sent');
  assert.equal(m.reset().holdReason,null);
});
test('an approved draft loses approval on hold and can never be released by resuming',()=>{
  const e=create();e.scan();const id=e.approve().approval.id;
  const h=e.pause('source');
  assert.equal(h.approval.status,'retired');
  assert.ok(h.audit.some(v=>v.title==='Approval withdrawn'));
  e.resume();e.arrive('none');assert.equal(e.recheck().receipt,null);
  assert.notEqual(e.approve().approval.id,id);
  e.arrive('partial');e.recheck();
  e.pause('contact');assert.match(e.resume().draft.body,/2 of 3/);
  e.approve();e.arrive('valid');assert.equal(e.recheck().stage,'resolved');
});
test('manager hold never overrides a policy block',()=>{
  for(const choice of ['duplicate','mismatch']){
    const e=create();e.scan();e.approve();e.arrive(choice);e.recheck();
    for (const s of [e.pause('partner'),e.resume(),e.approve()]){
      assert.equal(s.stage,'blocked');assert.equal(s.receipt,null);assert.equal(s.approval.status,'retired');
    }
  }
});
test('the manager may still pause at the last check, before an unchanged draft goes out',()=>{
  const e=create();e.scan();e.approve();e.arrive('none');
  assert.equal(e.pause('source').stage,'held');
  assert.equal(e.recheck().receipt,null);
  const fresh=e.resume();
  assert.equal(fresh.draft.id,'D2');
  assert.equal(fresh.approval.status,'retired');
  e.approve();e.arrive('none');
  assert.equal(e.recheck().receipt.draftId,'D2');
});
test('late or conflicting evidence cannot take the voluntary hold shortcut',()=>{
  for(const key of ['valid','partial','duplicate','wrong','mismatch']){
    const e=create();e.scan();e.approve();e.arrive(key);
    assert.equal(e.pause('contact').stage,'arrived');
    assert.equal(e.recheck().receipt,null);
  }
});
test('every event on the review desk belongs to its own firm',()=>{
  const e=create();e.scan();e.approve();e.arrive('mismatch');e.recheck();e.correct();e.recheck();
  const {audit}=e.view();
  assert.deepEqual(audit.filter(x=>x.firm==='Cedar').flatMap(x=>x.ids),['C1','C2']);
  assert.ok(audit.filter(x=>x.firm==='Harbor').every(x=>!x.ids.some(id=>id.startsWith('C'))));
});
