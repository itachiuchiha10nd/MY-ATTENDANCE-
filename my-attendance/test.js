const C=require('./core.js'),assert=require('assert');
const R=(s,h)=>({status:s,hours:h});
// 3-hour practical weighting: 1 theory present + 1 practical absent = 1/4
assert.strictEqual(C.stats([R('present',1),R('absent',3)],'exclude').pct,25);
// cancelled never counts
assert.deepStrictEqual(C.stats([R('cancelled',3),R('present',1)],'exclude'),{att:1,cond:1,pct:100});
// College Absent policies
for(const[p,e]of[['exclude',100],['present',100],['absent',50]])
 assert.strictEqual(C.stats([R('present',1),R('college',1)],p).pct,e,p);
// no data
assert.strictEqual(C.stats([],'exclude').pct,null);
// predictor: 6/10 -> need 6 hours to hit 75% ; 9/10 -> can miss 2
assert.strictEqual(C.predict(6,10,75).need,6);assert.strictEqual(C.project(6,10,6,0),75);
assert.strictEqual(C.predict(9,10,75).canMiss,2);assert.strictEqual(C.project(9,10,0,2),75);
assert.strictEqual(C.predict(9,10,100).state,'impossible');
assert.strictEqual(C.predict(10,10,100).state,'ok');
console.log('All core tests passed');
