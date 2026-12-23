/* MY ATTENDANCE core: pure logic, no DOM/storage. Works in browser (window.Core) and Node. */
(function(g){
/** [attended, conducted] hours one record adds. Present = attended. Absent, College Absent and Cancelled ALL count as an absence
 *  (conducted, not attended); their separate status labels are kept in the record. The policy argument is kept for compatibility and ignored. */
function counts(r){const h=r.hours;return r.status==='present'?[h,h]:[0,h];}
/** Attended/conducted hours and percentage (null when nothing conducted). */
function stats(recs,policy){let att=0,cond=0;for(const r of recs){const[a,c]=counts(r,policy);att+=a;cond+=c}
 return{att,cond,pct:cond?att/cond*100:null};}
/** Target maths in hours. state: nodata|ok(canMiss)|need(need)|impossible */
function predict(att,cond,t){
 if(!cond)return{state:'nodata',pct:null};
 const pct=att/cond*100;
 if(pct>=t)return{state:'ok',pct,canMiss:Math.max(0,Math.floor(att*100/t-cond+1e-9))};
 if(t>=100)return{state:'impossible',pct};
 return{state:'need',pct,need:Math.ceil((t*cond-100*att)/(100-t)-1e-9)};}
/** Attendance after attending/missing future hours. */
function project(att,cond,attend,miss){const c=cond+attend+miss;return c?(att+attend)/c*100:null}
/** Class (session) counts: conducted, attended, missed, plus College Absent and Cancelled tallies. */
function sessions(recs,policy){const q={cond:0,att:0,missed:0,absent:0,college:0,cancelled:0};
 for(const r of recs){if(r.status==='cancelled')q.cancelled++;if(r.status==='college')q.college++;if(r.status==='absent')q.absent++;
  const[a,c]=counts(r,policy);if(c>0){q.cond++;if(a>0)q.att++;else q.missed++}}return q}
const api={counts,stats,predict,project,sessions};
if(typeof module!=='undefined')module.exports=api;else g.Core=api;
})(this);
