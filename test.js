const C=require('./core.js'),assert=require('assert');
const R=(s,h)=>({status:s,hours:h});
// 3-hour practical weighting
assert.strictEqual(C.stats([R('present',1),R('absent',3)]).pct,25);
// Absent, College Absent and Cancelled all count as an absence
for(const s of['absent','college','cancelled'])assert.deepStrictEqual(C.stats([R('present',1),R(s,1)]),{att:1,cond:2,pct:50},s);
assert.strictEqual(C.stats([]).pct,null);
const q=C.sessions([R('present',1),R('absent',3),R('college',1),R('cancelled',1)]);
assert.deepStrictEqual(q,{cond:4,att:1,missed:3,absent:1,college:1,cancelled:1});
// predictor: 6/10 -> need 6 hours ; 9/10 -> can miss 2
assert.strictEqual(C.predict(6,10,75).need,6);assert.strictEqual(C.project(6,10,6,0),75);
assert.strictEqual(C.predict(9,10,75).canMiss,2);assert.strictEqual(C.project(9,10,0,2),75);
assert.strictEqual(C.predict(9,10,100).state,'impossible');assert.strictEqual(C.predict(10,10,100).state,'ok');
console.log('All core tests passed');
