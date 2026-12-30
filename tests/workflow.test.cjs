'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const flow=require('../workflow');
const {create}=require('../engine');
test('the overview is a read-only what-if, with decisions from the same engine',()=>{
  const active=create(); active.scan(); const original=active.pause('source');
  for(const [key,stage,status] of [
    ['valid','resolved','satisfied'], ['duplicate','blocked','hold'],['partial','blocked','missing'],
    ['mismatch','blocked','hold'],['none','sent','missing']]){
    const {initial,approved,before,after,next}=flow.summary(key);
    assert.equal(initial.checks[0].status,'satisfied');
    assert.equal(approved.time,'9:05 AM');assert.equal(before.time,'9:06 AM');assert.equal(after.time,'9:07 AM');
    assert.equal(after.stage,stage);assert.equal(after.checks[1].status,status);
    assert.equal(after.approval.status,key==='none'?'used':'retired');
    assert.equal(Boolean(after.receipt),key==='none');
    assert.ok(next.every(Boolean));
    assert.deepEqual(active.view(),original);
  }
  assert.throws(()=>flow.summary('__proto__'));
});
