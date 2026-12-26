/* MY ATTENDANCE (Batch A). UI + storage. All maths lives in core.js. State is one object saved atomically to IndexedDB. */
const C=window.Core,$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],LBL={present:'Present',absent:'Absent',college:'College Absent',cancelled:'Cancelled'};
const TT=`1|10:00|13:00|BP-305|PG
1|13:30|14:30|BP-304T|JT
1|14:30|15:30|BP-304T|JT
1|15:30|16:30|BP-303T|RP
2|10:00|11:00|BP-303T|RP
2|11:00|12:00|BP-302T|NV
2|12:00|13:00|BP-304T|JT|BP-304
2|13:30|14:30|BP-304T|JT|BP-304
2|14:30|15:30|BP-303T|RP
2|15:30|16:30|BP-301T|PG
3|10:00|13:00|BP-308P|JT
3|13:30|14:30|BP-302T|NV
3|14:30|15:30|BP-301T|PG
3|15:30|16:30|LIB|Library
4|10:00|13:00|BP-307|RP
4|13:30|14:30|LIB|Library
4|14:30|15:30|BP-301T|PG
4|15:30|16:30|BP-302T|NV
5|10:00|11:00|BP-301T|PG
5|11:00|12:00|BP-303T|RP
5|12:00|13:00|BP-302T|NV
5|13:30|16:30|BP-306P|NV`;
const CODES=[['BP-301T','T'],['BP-302T','T'],['BP-303T','T'],['BP-304T','T'],['BP-305','P'],['BP-306P','P'],['BP-307','P'],['BP-308P','P']];
const defHol=()=>[['2026-12-25','Christmas'],['2027-01-26','Republic Day'],['2027-08-15','Independence Day'],['2027-10-02','Gandhi Jayanti']].map(([d,n],i)=>({id:'h'+i,from:d,to:d,name:n}));
function seed(){const subjects=CODES.map(([code,type],i)=>({id:'s'+i,code,name:code,type,hours:type==='P'?3:1,target:null}));
 const slots=TT.split('\n').map((l,i)=>{const[d,st,en,code,fac,label]=l.split('|'),s=subjects.find(x=>x.code===code);
  return{id:'t'+i,d:+d,st,en,sid:s?s.id:null,lib:!s,fac,label:label||''}});
 return{v:1,subjects,slots,profile:{},holidays:defHol(),records:{},set:{target:75,policy:'exclude',notify:false},nid:100}}
let edId=null,rp='week',ro=0,S,tab='dash',date=ymd(new Date()),cm=new Date();cm.setDate(1);
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const fmt=t=>{const[h,m]=t.split(':');return(h%12||12)+':'+m+(h<12?' AM':' PM')},dow=d=>new Date(d+'T12:00').getDay();
const holiday=d=>(S.holidays||[]).find(h=>d>=h.from&&d<=h.to),sub=id=>S.subjects.find(s=>s.id===id),slotsOf=d=>S.slots.filter(s=>s.d===dow(d)).sort((a,b)=>a.st.localeCompare(b.st));
const recs=f=>Object.values(S.records).filter(f||(()=>true)),st=f=>C.stats(recs(f),S.set.policy),ss=f=>C.sessions(recs(f),S.set.policy),P=x=>x.pct==null?'—':x.pct.toFixed(1)+'%';
// ---- storage (single key => atomic writes) ----
const idb=()=>new Promise((ok,no)=>{const q=indexedDB.open('myattendance',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
async function kv(k,v){const db=await idb();return new Promise((ok,no)=>{const t=db.transaction('kv',v===undefined?'readonly':'readwrite'),s=t.objectStore('kv'),q=v===undefined?s.get(k):s.put(v,k);t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}
const save=async()=>{try{await kv('state',S)}catch(e){alert('Could not save: '+e.message+'. Export a backup from Settings.')}};
const dl=(txt,name,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;a.click()};
// ---- attendance ----
async function mark(d,sid,x){const s=S.slots.find(z=>z.id===sid),b=sub(s.sid);if(expired(d,s.st))return alert(DL);S.records[d+'|'+sid]={date:d,slotId:sid,subjectId:s.sid,status:x,hours:b.hours,time:s.st+'-'+s.en,fac:s.fac};edId=null;await save();render()}
/** Mark every still-unmarked class of day d with status x (skips library, holidays, locked classes, existing entries). */
async function markDay(d,x){const h=holiday(d);if(h)return alert('Holiday: '+h.name);let n=0;
 for(const s of slotsOf(d)){if(s.lib||S.records[d+'|'+s.id]||expired(d,s.st))continue;const b=sub(s.sid);
  S.records[d+'|'+s.id]={date:d,slotId:s.id,subjectId:s.sid,status:x,hours:b.hours,time:s.st+'-'+s.en,fac:s.fac};n++}
 if(!n)return alert('Nothing to mark: every class is already marked or locked.');await save();render()}
const fixBar=()=>S.set.fix?'<div class=c style="border-left:4px solid var(--o)"><b>Fix mode is ON</b><div class=m>The 24-hour lock and auto-absent are paused so you can enter previous attendance. Turn it off in Settings when you are done.</div></div>':'';
const DL='Attendance deadline expired! You cannot add or modify attendance after 24 hours.';
const expired=(d,t)=>!S.set.fix&&Date.now()>new Date(d+'T'+t+':00').getTime()+864e5; // 24 h after class START time
/** Auto-absent: any class (on/after set.autoFrom) with no entry 24 h after its start time becomes Absent. Never overwrites an existing record. */
async function autoAbsent(){if(S.set.auto===false||S.set.fix)return false;let ch=false;
 if(!S.set.autoFrom){S.set.autoFrom=ymd(new Date(Date.now()-864e5));ch=true}
 for(const d=new Date(S.set.autoFrom+'T12:00');d.getTime()<=Date.now();d.setDate(d.getDate()+1)){const ds=ymd(d);if(holiday(ds))continue;
  for(const s of slotsOf(ds)){if(s.lib||(s.since&&ds<s.since))continue;const k=ds+'|'+s.id,b=sub(s.sid);
   if(!b||S.records[k]||!expired(ds,s.st))continue;
   S.records[k]={date:ds,slotId:s.id,subjectId:s.sid,status:'absent',hours:b.hours,time:s.st+'-'+s.en,fac:s.fac,auto:true};ch=true}}
 if(ch)await save();return ch}
const row=(s,d)=>{if(s.lib)return`<div class=c><b>${fmt(s.st)} – ${fmt(s.en)}</b> <span class=m>Library (not counted)</span></div>`;
 const b=sub(s.sid),r=S.records[d+'|'+s.id],lk=expired(d,r&&r.time?r.time.split('-')[0]:s.st),hd=holiday(d),act=hd?'hol':lk?'lock':'m';
 return`<div class="c ${b.type} ${lk||hd?'locked':''}"><div class=r><b>${fmt(s.st)} – ${fmt(s.en)}</b><span class=b>${b.type==='P'?'Practical':'Theory'} · ${b.hours}h</span></div><div>${esc(s.label||b.code)} <span class=m>· ${esc(s.fac)}</span></div>
 <div class=bt>${Object.keys(LBL).map(x=>`<button class="${x} ${r&&r.status===x?'on':''}" data-a=${act} data-d="${d}" data-s="${s.id}" data-x=${x}>${LBL[x]}</button>`).join('')}${r?`<button data-a=${hd?'hol':lk?'lock':'x'} data-d="${d}" data-k="${d}|${s.id}" aria-label="Delete entry">✕</button>`:''}</div>${lk?`<div class=m>🔒 Deadline expired (24 h after class time)${r&&r.auto?' · Auto-marked Absent (not marked in time)':''}</div>`:''}</div>`};
const hb=d=>{const h=holiday(d);return h?`<div class=c style="border-left:4px solid var(--o)">🎉 <b>Holiday: ${esc(h.name)}</b><div class=m>No attendance needed. Auto-absent is off for this day.</div></div>`:''};
const holMgr=()=>'<h2>Holidays</h2>'+S.holidays.slice().sort((x,y)=>x.from.localeCompare(y.from)).map(h=>`<div class="c r"><div>🎉 <b>${esc(h.name)}</b><div class=m>${h.from}${h.to!==h.from?' to '+h.to:''}</div></div><button data-a=dh data-h=${h.id}>Delete</button></div>`).join('')+`<div class=c><b>Add holiday</b><input class=f id=hn placeholder="Name (e.g. Diwali vacation)"><div class=bt><input type=date id=hf><input type=date id=ht></div><div class=m>The second date is optional (use it for a vacation range).</div><button class=big data-a=ah>Add holiday</button></div>`;
/** One class on the Today timeline: slim card when finished/locked/holiday, full card with status buttons otherwise. */
const tlItem=(s,d,nid)=>{if(s.lib)return`<div class=ti><i class=dot style="background:var(--s)"></i><div class="c m">${fmt(s.st)} – ${fmt(s.en)} · Library (not counted)</div></div>`;
 const b=sub(s.sid),r=S.records[d+'|'+s.id],lk=expired(d,r&&r.time?r.time.split('-')[0]:s.st),hd=holiday(d),
 col=r?{present:'var(--g)',absent:'var(--r)',college:'var(--o)',cancelled:'var(--s)'}[r.status]:'var(--a)',
 head=`<div class=m>${fmt(s.st)} – ${fmt(s.en)} · ${b.type==='P'?'Practical':'Theory'}${r&&r.auto?' · auto':''}</div><div class=sn>${esc(s.label||b.code)} <span class=m>· ${esc(s.fac)}</span></div>`;
 if(hd||lk){const c2=hd?'var(--o)':col;return`<div class=ti><i class=dot style="background:${c2}"></i><div class="c r"><div>${head}</div><b style="color:${c2};font-size:13px">${hd?'Holiday':r?LBL[r.status]:'Not marked'}</b></div></div>`}
 if(r&&edId!==d+'|'+s.id)return`<div class=ti><i class=dot style="background:${col}"></i><div class="c r"><div>${head}</div><div style="text-align:right"><b style="color:${col};font-size:13px">${LBL[r.status]}</b><br><button data-a=ed data-k="${d}|${s.id}" style="margin-top:4px;min-height:36px">Change</button></div></div></div>`;
 return`<div class=ti><i class=dot style="background:${col}"></i><div class="c ${s.id===nid?'nx':''}"><div class=r><div>${head}</div>${r?`<button data-a=x data-k="${d}|${s.id}" aria-label="Delete entry">✕</button>`:''}</div><div class=g4>${Object.keys(LBL).map(x=>`<button class="${x} ${r&&r.status===x?'on':''}" data-a=m data-d="${d}" data-s="${s.id}" data-x=${x}>${LBL[x]}</button>`).join('')}</div></div></div>`};
const eff=sb=>sb.target??S.set.target;
function predictTxt(sb,a,c){const t=eff(sb),p=C.predict(a,c,t);
 if(p.state==='nodata')return'<span class=m>No classes yet</span>';
 if(p.state==='ok')return`<span class=m>Can miss ${p.canMiss}h and stay ≥ ${t}%</span>`;
 if(p.state==='impossible')return`<span class=warn>${t}% is impossible: past absences can never be recovered</span>`;
 return`<span class=warn>Attend ${p.need}h more in a row to reach ${t}%${sb.hours>1?' ('+Math.ceil(p.need/sb.hours)+' sessions)':''}</span>`}
function subCard(sb){const x=st(r=>r.subjectId===sb.id),q=ss(r=>r.subjectId===sb.id),low=x.pct!=null&&x.pct<eff(sb);
 return`<div class=c><div class=r><b>${esc(sb.code)}</b><b class="${low?'warn':''}">${P(x)}</b></div><div class=m>${q.att}/${q.cond} classes · ${x.att}/${x.cond} h · ${sb.type==='P'?'Practical':'Theory'}${q.college||q.cancelled?` · Absent ${q.absent}, College Absent ${q.college}, Cancelled ${q.cancelled}`:''}</div><div class="bar ${low?'low':''}"><i style="width:${x.pct||0}%"></i></div><div class=m>${predictTxt(sb,x.att,x.cond)}</div></div>`}
/** Date range [from,to,label] of the selected report period (week Mon-Sun or calendar month). */
function range(){const n=new Date();
 if(rp==='week'){const d=new Date(n.getFullYear(),n.getMonth(),n.getDate()+ro*7),m=new Date(d);m.setDate(d.getDate()-((d.getDay()+6)%7));const e=new Date(m);e.setDate(m.getDate()+6);return[ymd(m),ymd(e),ymd(m)+' to '+ymd(e)]}
 const m=new Date(n.getFullYear(),n.getMonth()+ro,1),e=new Date(m.getFullYear(),m.getMonth()+1,0);return[ymd(m),ymd(e),m.toLocaleString('en',{month:'long',year:'numeric'})]}
// ---- views ----
const V={
dash(){const o=st(),t=st(r=>sub(r.subjectId).type==='T'),p=st(r=>sub(r.subjectId).type==='P'),tq=ss(r=>sub(r.subjectId).type==='T'),pq=ss(r=>sub(r.subjectId).type==='P'),tg=S.set.target,pr=C.predict(o.att,o.cond,tg),td=ymd(new Date()),sl=slotsOf(td),
 nxs=sl.find(s=>!s.lib&&!S.records[td+'|'+s.id]&&!expired(td,s.st)&&!holiday(td)),
 stt=pr.state==='need'?`<span class=warn>${pr.need} h more needed</span>`:pr.state==='impossible'?'<span class=warn>target impossible</span>':pr.state==='ok'?'target met':'mark attendance to begin',
 wd=new Date().toLocaleDateString('en',{weekday:'long'}).toUpperCase();
 return`${fixBar()}<div class=m style="font-weight:600;margin-top:12px">${wd}${S.profile.name?' · '+esc(S.profile.name):''}</div><h2 style="font-size:26px;margin:0">Today</h2>
 <div class=hero><div class=ringw><svg width=96 height=96 viewBox="0 0 120 120" role=img aria-label="Overall attendance ${P(o)}"><circle cx=60 cy=60 r=50 fill=none style="stroke:var(--l)" stroke-width=13></circle><circle cx=60 cy=60 r=50 fill=none style="stroke:var(--a)" stroke-width=13 stroke-linecap=round stroke-dasharray="${((o.pct||0)*3.14).toFixed(1)} 314" transform="rotate(-90 60 60)"></circle></svg><div class=rc><b>${o.pct==null?'—':Math.round(o.pct)+'%'}</b><span>overall</span></div></div>
 <div class=chips><div class=chip>Theory<b>${P(t)}</b><small>${tq.att}/${tq.cond} classes</small></div><div class=chip>Practical<b>${P(p)}</b><small>${pq.att}/${pq.cond} classes</small></div><div class=hs>Attended ${o.att} h · Conducted ${o.cond} h · Missed ${o.cond-o.att} h<br>Target ${tg}% · ${stt}</div></div></div>
 ${hb(td)}<div class=lab>TODAY'S CLASSES</div>${sl.length?`<div class=tl>${sl.map(s=>tlItem(s,td,nxs&&nxs.id)).join('')}</div>`:'<div class="c m">No classes today.</div>'}
 <div class=tiles><button class=tile data-a=tab data-t=att><span>✅</span>Mark</button><button class=tile data-a=tab data-t=subj><span>📚</span>Subjects</button><button class="tile wide" data-a=tab data-t=tt><span>🗓️</span>Timetable<small>Open full weekly timetable</small></button></div>
 <h2>Subjects</h2>${S.subjects.map(subCard).join('')}`},
att(){return`<h2>Attendance</h2>${fixBar()}<input type=date id=dt value="${date}"><h2>${DAYS[dow(date)]}</h2><div class=c><b>Mark all unmarked classes of this day</b><div class=bt>${Object.keys(LBL).map(x=>`<button class="${x}" data-a=md data-d="${date}" data-x=${x}>${LBL[x]}</button>`).join('')}</div></div>${hb(date)}${slotsOf(date).map(s=>row(s,date)).join('')||'<div class="c m">No classes on this day.</div>'}`},
tt(){const td=new Date().getDay(),opts=S.subjects.map(s=>`<option value=${s.id}>${esc(s.code)}</option>`).join('')+'<option value=lib>Library</option>';
 return'<h2>Weekly timetable</h2>'+[1,2,3,4,5].map(d=>`<div class="c ${d===td?'today':''}"><b>${['','Monday','Tuesday','Wednesday','Thursday','Friday'][d]}${d===td?' (today)':''}</b>`+
 S.slots.filter(s=>s.d===d).sort((a,b)=>a.st.localeCompare(b.st)).map(s=>{const b=sub(s.sid);return`<div class=r style="padding:6px 0;border-top:1px solid var(--l)"><div>${fmt(s.st)}–${fmt(s.en)}<br><b>${esc(s.lib?'LIB':s.label||b.code)}</b> <span class=m>${esc(s.fac)}</span> ${s.lib?'<span class=m>Library</span>':b.type==='P'?'<span class=b>Practical</span>':''}</div><div><button data-a=es data-s=${s.id}>Edit</button> <button data-a=ds data-s=${s.id}>Delete</button></div></div>`}).join('')+'</div>').join('')+
 `<div class=c><b>Add class</b><div class=bt><select id=nd>${[1,2,3,4,5].map(d=>`<option value=${d}>${DAYS[d]}</option>`).join('')}</select><select id=ns>${opts}</select><input id=n1 type=time value="10:00"><input id=n2 type=time value="11:00"><input id=nf placeholder="Faculty initials" size=8><button data-a=as>Add</button></div></div>`},
subj(){return'<h2>Subjects</h2>'+S.subjects.map(sb=>subCard(sb)+`<div class=bt><button data-a=eb data-s=${sb.id}>Edit ${esc(sb.code)}: name, code, hours, target</button></div><div class=m>${esc(sb.name)} · ${sb.hours}h per class · target ${eff(sb)}%</div>`).join('')},
cal(){const y=cm.getFullYear(),m=cm.getMonth(),n=new Date(y,m+1,0).getDate(),lead=(new Date(y,m,1).getDay()+6)%7;let h=`<div class=r><button data-a=cm data-n=-1>‹</button><b>${cm.toLocaleString('en',{month:'long',year:'numeric'})}</b><button data-a=cm data-n=1>›</button></div><div class=cal style="margin-top:8px">`+['M','T','W','T','F','S','S'].map(x=>`<span class=m style="text-align:center">${x}</span>`).join('')+'<span></span>'.repeat(lead);
 for(let i=1;i<=n;i++){const d=ymd(new Date(y,m,i)),rs=recs(r=>r.date===d);h+=`<button data-a=day data-d=${d} ${d===date?'class=on style="background:var(--a)"':''}>${i}${holiday(d)?'🎉':''}<br>${[...new Set(rs.map(r=>r.status))].map(x=>`<i class="d ${x}"></i>`).join('')}</button>`}
 return h+`</div><div class=m style="margin-top:8px"><i class="d present"></i>Present <i class="d absent"></i>Absent <i class="d college"></i>College absent <i class="d cancelled"></i>Cancelled</div><h2>${date}</h2>${hb(date)}${slotsOf(date).map(s=>row(s,date)).join('')||'<div class="c m">No classes.</div>'}${holMgr()}`},
rep(){const[a,b,l]=range(),inP=r=>r.date>=a&&r.date<=b,T=r=>sub(r.subjectId).type==='T',Pr=r=>sub(r.subjectId).type==='P',
 sum=(t,f)=>{const x=st(f),q=ss(f);return`<div class=c><div class=r><b>${t}</b><b class=n style="font-size:22px">${P(x)}</b></div><div class=m>Conducted ${q.cond} · Attended ${q.att} · Missed ${q.missed} classes<br>${x.att}/${x.cond} hours<br>Absent ${q.absent} · College Absent ${q.college} · Cancelled ${q.cancelled} (all count as absent)</div></div>`},
 seg=(k,t)=>`<button data-a=rpt data-p=${k} style="${rp===k?'background:var(--a);color:var(--bg)':''}">${t}</button>`;
 return`<h2>Reports</h2><div class=bt>${seg('week','Weekly')}${seg('month','Monthly')}</div><div class=r style="margin-top:8px"><button data-a=ro data-n=-1>‹</button><b>${l}</b><button data-a=ro data-n=1>›</button></div>`+
 sum('Overall',inP)+sum('Theory',r=>inP(r)&&T(r))+sum('Practical',r=>inP(r)&&Pr(r))+'<h2>All time</h2>'+sum('Overall',()=>true)+sum('Theory',T)+sum('Practical',Pr)+
 `<h2>Subject-wise</h2><div class=c>Target <input id=tg type=number min=1 max=100 value=${S.set.target} style="width:80px">%</div>`+S.subjects.map(subCard).join('')+
 `<div class=c><b>Export CSV</b><div class=bt><input type=month id=cm2><button data-a=csv>Download</button></div><div class=m>Leave the month empty to export everything.</div></div>`},
set(){const p=S.profile,f=(id,l,v)=>`<label class=m>${l}<input class=f id=${id} value="${esc(v)}"></label>`;return`<h2>Settings</h2><div class=c><b>Profile</b>${f('pn','Name',p.name)}${f('pe','Enrollment number',p.enroll)}${f('pb','Branch',p.branch)}<label class=m>Batch<input class=f value="Batch A" disabled></label>${f('pc','College name',p.college)}<label class=m>Year<select class=f id=py>${['','1st year','2nd year','3rd year','4th year'].map(y=>`<option value="${y}" ${p.year===y?'selected':''}>${y||'Select year'}</option>`).join('')}</select></label><button class=big data-a=pf>Save profile</button></div><div class=c><label><input type=checkbox id=aut ${S.set.auto!==false?'checked':''}> Auto-mark Absent if not marked within 24 h</label></div>
 <div class=c><b>Fix previous attendance</b><div class=m>${S.set.fix?'Fix mode is ON: the 24-hour lock and auto-absent are paused.':'Turn this on to enter or correct old attendance. Turn it off afterwards to restart the 24-hour lock.'}</div><div class=bt><button data-a=fix>${S.set.fix?'Finish fixing and start 24-hour lock':'Start fix mode'}</button></div></div>
 <div class=c><b>Data check</b><div class=m>${recs(r=>r.auto).length} entries were marked Absent automatically. If they look wrong, remove them (entries you marked yourself are kept; auto-marking restarts from today).</div><div class=bt><button data-a=rau>Remove auto-marked absences</button></div></div>
 <div class=c><b>Backup</b><div class=bt><button data-a=bk>Export JSON backup</button><label><button onclick="$('#imp').click()">Import backup</button><input id=imp type=file accept=.json hidden></label></div><div class=m>Importing replaces current data. A copy of the current data is kept first.</div></div>
 <div class=c class=m>Data stays on this device. Version 1.0 · Batch A</div>`}};
const TABS=[['dash','Home','🏠'],['att','Mark','✅'],['tt','Timetable','🗓️'],['subj','Subjects','📚'],['cal','Calendar','📆'],['rep','Reports','📊'],['set','Settings','⚙️']];
function render(){$('#v').innerHTML=V[tab]();$('#nav').innerHTML=TABS.map(([k,l,i])=>`<button data-a=tab data-t=${k} class="${k===tab?'on':''}"><span>${i}</span>${l}</button>`).join('');
 const dk=document.documentElement.dataset.theme==='dark';$('#th').textContent=dk?'☀️ Day':'🌙 Night'}
// ---- events ----
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const d=b.dataset,a=d.a;
 if(a==='tab'){tab=d.t;render()}
 else if(a==='m')mark(d.d,d.s,d.x)
 else if(a==='hol'){const h=holiday(d.d);alert('Holiday: '+(h?h.name:'')+'. No attendance is needed on this day.')}
 else if(a==='ah'){const n=$('#hn').value.trim(),f=$('#hf').value,t=$('#ht').value||f;if(!n||!f||t<f)return alert('Enter a name and a valid date (the end date cannot be before the start date).');S.holidays.push({id:'h'+S.nid++,from:f,to:t,name:n});for(const k of Object.keys(S.records)){const r=S.records[k];if(r.auto&&r.date>=f&&r.date<=t)delete S.records[k]}await save();render()}
 else if(a==='dh'){if(confirm('Delete this holiday?')){S.holidays=S.holidays.filter(h=>h.id!==d.h);await save();render()}}
 else if(a==='rau'){const n=recs(r=>r.auto).length;if(!n)return alert('There are no auto-marked entries.');if(!confirm('Remove '+n+' auto-marked Absent entries? Your own entries are kept. A restore point is saved first.'))return;await kv('prev',S);for(const k of Object.keys(S.records))if(S.records[k].auto)delete S.records[k];S.set.autoFrom=ymd(new Date());await save();render()}
 else if(a==='md'){if(confirm('Mark all unmarked classes on '+d.d+' as '+LBL[d.x]+'?'))markDay(d.d,d.x)}
 else if(a==='fix'){if(!S.set.fix){if(!confirm('Start fix mode? The 24-hour lock and auto-absent are paused so you can enter previous attendance.'))return;S.set.fix=true}else{if(!confirm('Finish fixing? The 24-hour lock and auto-absent start again. Entries older than 24 hours become read-only.'))return;S.set.fix=false;S.set.autoFrom=ymd(new Date())}await save();render()}
 else if(a==='ed'){edId=d.k;render()}
 else if(a==='lock')alert(DL)
 else if(a==='rpt'){rp=d.p;ro=0;render()}
 else if(a==='ro'){ro+=+d.n;render()}
 else if(a==='x'){const r0=S.records[d.k];if(r0&&expired(r0.date,(r0.time||'00:00').split('-')[0]))return alert(DL);if(confirm('Delete this attendance entry?')){delete S.records[d.k];edId=null;await save();render()}}
 else if(a==='day'){date=d.d;render()}
 else if(a==='cm'){cm.setMonth(cm.getMonth()+ +d.n);render()}
 else if(a==='ds'){if(confirm('Delete this timetable slot? Past attendance is kept.')){S.slots=S.slots.filter(s=>s.id!==d.s);await save();render()}}
 else if(a==='es'){const s=S.slots.find(z=>z.id===d.s),v=prompt('Start-End (24h, e.g. 10:00-13:00)',s.st+'-'+s.en);if(!v)return;const m=v.match(/^(\d\d:\d\d)-(\d\d:\d\d)$/);if(!m||m[1]>=m[2])return alert('Use HH:MM-HH:MM with end after start.');s.st=m[1];s.en=m[2];s.fac=prompt('Faculty initials',s.fac)??s.fac;await save();render()}
 else if(a==='as'){const lib=$('#ns').value==='lib',st1=$('#n1').value,en=$('#n2').value;if(!st1||!en||st1>=en)return alert('Enter a valid start and end time.');S.slots.push({id:'t'+S.nid++,d:+$('#nd').value,st:st1,en,sid:lib?null:$('#ns').value,lib,fac:lib?'Library':$('#nf').value.trim(),label:'',since:ymd(new Date())});await save();render()}
 else if(a==='eb'){const s=sub(d.s),nm=prompt('Subject name',s.name);if(nm===null)return;const cd=prompt('Subject code',s.code),h=+prompt('Hours per class',s.hours),tg=prompt('Target % (blank = global)',s.target??'');
  if(!cd||!(h>0)||(tg&&!(+tg>0&&+tg<=100)))return alert('Check the values: hours must be above 0 and target 1–100.');s.name=nm;s.code=cd;s.hours=h;s.target=tg?+tg:null;await save();render()}
 else if(a==='csv'){const mo=$('#cm2').value,rs=recs(r=>!mo||r.date.startsWith(mo)).sort((x,y)=>x.date.localeCompare(y.date)),q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const rows=[['Date','Time','Subject','Faculty','Status','Hours','Attended h','Conducted h','Auto-marked']].concat(rs.map(r=>{const[a1,c1]=C.counts(r,S.set.policy);return[r.date,r.time,sub(r.subjectId).code,r.fac,LBL[r.status],r.hours,a1,c1,r.auto?'Yes':'']}));
  dl('\uFEFF'+rows.map(r=>r.map(q).join(',')).join('\n'),'attendance'+(mo?'-'+mo:'')+'.csv','text/csv')}
 else if(a==='pf'){S.profile={name:$('#pn').value.trim(),enroll:$('#pe').value.trim(),branch:$('#pb').value.trim(),college:$('#pc').value.trim(),year:$('#py').value};await save();alert('Profile saved.');render()}
 else if(a==='bk')dl(JSON.stringify(S,null,1),'my-attendance-backup-'+ymd(new Date())+'.json','application/json')});
document.addEventListener('change',async e=>{const i=e.target;
 if(i.id==='dt'){date=i.value;render()}
 else if(i.id==='tg'){const v=+i.value;if(v>=1&&v<=100){S.set.target=v;await save();render()}}
 else if(i.id==='aut'){S.set.auto=i.checked;if(i.checked)S.set.autoFrom=ymd(new Date(Date.now()-864e5));await save();await autoAbsent();render()}
 else if(i.id==='pol'){S.set.policy=i.value;await save();render()}
 else if(i.id==='imp'&&i.files[0]){try{const o=JSON.parse(await i.files[0].text());
  if(o.v!==1||!Array.isArray(o.subjects)||!Array.isArray(o.slots)||typeof o.records!=='object'||!o.set||!o.subjects.every(s=>s.id&&s.code&&s.hours>0)||!Object.values(o.records).every(r=>r.date&&r.subjectId&&LBL[r.status]&&r.hours>0&&o.subjects.some(s=>s.id===r.subjectId)))throw Error('Not a valid MY ATTENDANCE backup (version 1).');
  if(!confirm('Replace ALL current data with this backup? Current data is saved as a restore point first.'))return;
  await kv('prev',S);S=o;S.profile=S.profile||{};S.holidays=S.holidays||defHol();S.nid=S.nid||1000;await save();await autoAbsent();alert('Backup restored.');render()}catch(x){alert('Import failed: '+x.message)}i.value=''}});
$('#th').onclick=()=>{const r=document.documentElement,n=r.dataset.theme==='dark'?'light':'dark';r.dataset.theme=n;try{localStorage.theme=n}catch(e){}render()};
(async()=>{try{S=await kv('state')}catch(e){alert('Database error: '+e.message+'. The app will run without saving.')}
 if(!S){S=seed();await save()}S.profile=S.profile||{};S.holidays=S.holidays||defHol();await autoAbsent();render();setInterval(async()=>{if(await autoAbsent())render()},60000);document.addEventListener('visibilitychange',async()=>{if(!document.hidden&&await autoAbsent())render()});if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})})();
