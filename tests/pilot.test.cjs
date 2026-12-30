const test=require('node:test');
const assert=require('node:assert/strict');
const {assess,compare}=require('../pilot');
test('75 percent pooled adoption hides a firm that cannot expand',()=>{
 const {pooled,cedar,harbor}=compare();
 assert.equal(pooled.adoption,.75);
 assert.equal(pooled.net,600);
 assert.equal(pooled.minutes,900);
 assert.equal(pooled.quality,148/150);
 assert.deepEqual(harbor.flags,['adoption']);
 assert.deepEqual(cedar.flags,[]);
});
test('quality and incident take precedence over adoption and value',()=>{
 assert.deepEqual(compare('quality').harbor.flags,['quality']);
 assert.equal(compare('incident').harbor.decision,'Stop');
 assert.equal(compare('incident').cedar.decision,'Stop');
 assert.equal(compare('incident').cedar.net,390);
 assert.match(compare('incident').decision,/both firms/);
 assert.equal(compare('improved').harbor.decision,'Ready for review');
});
test('rates use raw counts and never round into a pass',()=>{
 const row={...compare().cedar,eligible:200,used:150,agreed:147};
 assert.equal(assess(row).decision,'Ready for review');
 assert.ok(assess({...row,used:149}).flags.includes('adoption'));
 assert.ok(assess({...row,eligible:10000,used:10000,agreed:9799}).flags.includes('quality'));
 assert.equal(assess({...row,used:0,agreed:0}).quality,null);
 assert.ok(assess({...row,cost:900}).flags.includes('capacity'));
 assert.ok(assess({...row,minutesSaved:-2}).net<0);
});
test('refuse invalid denominators and faulty counters',()=>{
 for(const p of [{eligible:0},{used:101},{agreed:99},{rate:-1},{cost:NaN},{used:1.3},{incident:'false'}])
  assert.throws(()=>assess({...compare().cedar,...p}));
 assert.throws(()=>compare('__proto__'));
});
