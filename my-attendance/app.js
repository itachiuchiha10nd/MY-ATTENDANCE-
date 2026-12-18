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
function seed(){const subjects=CODES.map(([code,type],i)=>({id:'s'+i,code,name:code,type,hours:type==='P'?3:1,target:null}));
 const slots=TT.split('\n').map((l,i)=>{const[d,st,en,code,fac,label]=l.split('|'),s=subjects.find(x=>x.code===code);
  return{id:'t'+i,d:+d,st,en,sid:s?s.id:null,lib:!s,fac,label:label||''}});
 return{v:1,subjects,slots,profile:{},records:{},set:{target:75,policy:'exclude',notify:false},nid:100}}
let S,tab='dash',date=ymd(new Date()),cm=new Date();cm.setDate(1);
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const fmt=t=>{const[h,m]=t.split(':');return(h%12||12)+':'+m+(h<12?' AM':' PM')},dow=d=>new Date(d+'T12:00').getDay();
const sub=id=>S.subjects.find(s=>s.id===id),slotsOf=d=>S.slots.filter(s=>s.d===dow(d)).sort((a,b)=>a.st.localeCompare(b.st));
const recs=f=>Object.values(S.records).filter(f||(()=>true)),st=f=>C.stats(recs(f),S.set.policy),P=x=>x.pct==null?'—':x.pct.toFixed(1)+'%';
// ---- storage (single key => atomic writes) ----
const idb=()=>new Promise((ok,no)=>{const q=indexedDB.open('myattendance',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
async function kv(k,v){const db=await idb();return new Promise((ok,no)=>{const t=db.transaction('kv',v===undefined?'readonly':'readwrite'),s=t.objectStore('kv'),q=v===undefined?s.get(k):s.put(v,k);t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}
const save=async()=>{try{await kv('state',S)}catch(e){alert('Could not save: '+e.message+'. Export a backup from Settings.')}};
const dl=(txt,name,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;a.click()};
// ---- attendance ----
async function mark(d,sid,x){const s=S.slots.find(z=>z.id===sid),b=sub(s.sid);S.records[d+'|'+sid]={date:d,slotId:sid,subjectId:s.sid,status:x,hours:b.hours,time:s.st+'-'+s.en,fac:s.fac};await save();render()}
const row=(s,d)=>{if(s.lib)return`<div class=c><b>${fmt(s.st)} – ${fmt(s.en)}</b> <span class=m>Library (not counted)</span></div>`;
 const b=sub(s.sid),r=S.records[d+'|'+s.id];
 return`<div class="c ${b.type}"><div class=r><b>${fmt(s.st)} – ${fmt(s.en)}</b><span class=b>${b.type==='P'?'Practical':'Theory'} · ${b.hours}h</span></div><div>${esc(s.label||b.code)} <span class=m>· ${esc(s.fac)}</span></div>
 <div class=bt>${Object.keys(LBL).map(x=>`<button class="${x} ${r&&r.status===x?'on':''}" data-a=m data-d="${d}" data-s="${s.id}" data-x=${x}>${LBL[x]}</button>`).join('')}${r?`<button data-a=x data-k="${d}|${s.id}" aria-label="Delete entry">✕</button>`:''}</div></div>`};
const eff=sb=>sb.target??S.set.target;
function predictTxt(sb,a,c){const t=eff(sb),p=C.predict(a,c,t);
 if(p.state==='nodata')return'<span class=m>No classes yet</span>';
 if(p.state==='ok')return`<span class=m>Can miss ${p.canMiss}h and stay ≥ ${t}%</span>`;
 if(p.state==='impossible')return`<span class=warn>${t}% is impossible: past absences can never be recovered</span>`;
 return`<span class=warn>Attend ${p.need}h more in a row to reach ${t}%${sb.hours>1?' ('+Math.ceil(p.need/sb.hours)+' sessions)':''}</span>`}
function subCard(sb){const x=st(r=>r.subjectId===sb.id),low=x.pct!=null&&x.pct<eff(sb);
 return`<div class=c><div class=r><b>${esc(sb.code)}</b><b class="${low?'warn':''}">${P(x)}</b></div><div class=m>${x.att}/${x.cond} h · ${sb.type==='P'?'Practical':'Theory'}</div><div class="bar ${low?'low':''}"><i style="width:${x.pct||0}%"></i></div><div class=m>${predictTxt(sb,x.att,x.cond)}</div></div>`}
// ---- views ----
const V={
dash(){const o=st(),t=st(r=>sub(r.subjectId).type==='T'),p=st(r=>sub(r.subjectId).type==='P'),tg=S.set.target,pr=C.predict(o.att,o.cond,tg),now=new Date(),td=ymd(now),hm=now.toTimeString().slice(0,5),
 sl=slotsOf(td),nx=sl.find(s=>s.st>hm);
 return`${S.profile.name?`<h2 style="font-size:20px">Hello, ${esc(S.profile.name)}</h2>`:''}<div class="c"><div class=r><div><div class=n>${P(o)}</div><div class=m>Overall · target ${tg}%</div></div><div class=m style="text-align:right">Attended ${o.att} h<br>Conducted ${o.cond} h<br>Missed ${o.cond-o.att} h</div></div>
 <div class="bar ${o.pct!=null&&o.pct<tg?'low':''}"><i style="width:${o.pct||0}%"></i></div><div class=m style="margin-top:6px">${pr.state==='need'?`<span class=warn>Remaining hours needed for ${tg}%: ${pr.need}</span>`:pr.state==='impossible'?`<span class=warn>Target impossible</span>`:pr.state==='ok'?'Target met. Can miss '+pr.canMiss+' h':'Mark attendance to begin'}</div></div>
 <div class=g><div class=c><div class=n>${P(t)}</div><div class=m>Theory</div></div><div class=c><div class=n>${P(p)}</div><div class=m>Practical</div></div></div>
 <div class=tiles><button class=tile data-a=tab data-t=att><span>✅</span>Mark</button><button class=tile data-a=tab data-t=subj><span>📚</span>Subjects</button><button class="tile wide" data-a=tab data-t=tt><span>🗓️</span>Timetable<small>Open full weekly timetable</small></button></div>
 <h2>Today ${nx?`<span class=m>Next: ${esc(nx.label||(sub(nx.sid)||{code:'Library'}).code)} at ${fmt(nx.st)}</span>`:''}</h2>${sl.length?sl.map(s=>row(s,td)).join(''):'<div class="c m">No classes today.</div>'}
 <h2>Subjects</h2>${S.subjects.map(subCard).join('')}`},
att(){return`<h2>Attendance</h2><input type=date id=dt value="${date}"><h2>${DAYS[dow(date)]}</h2>${slotsOf(date).map(s=>row(s,date)).join('')||'<div class="c m">No classes on this day.</div>'}`},
tt(){const td=new Date().getDay(),opts=S.subjects.map(s=>`<option value=${s.id}>${esc(s.code)}</option>`).join('')+'<option value=lib>Library</option>';
 return'<h2>Weekly timetable</h2>'+[1,2,3,4,5].map(d=>`<div class="c ${d===td?'today':''}"><b>${['','Monday','Tuesday','Wednesday','Thursday','Friday'][d]}${d===td?' (today)':''}</b>`+
 S.slots.filter(s=>s.d===d).sort((a,b)=>a.st.localeCompare(b.st)).map(s=>{const b=sub(s.sid);return`<div class=r style="padding:6px 0;border-top:1px solid var(--l)"><div>${fmt(s.st)}–${fmt(s.en)}<br><b>${esc(s.lib?'LIB':s.label||b.code)}</b> <span class=m>${esc(s.fac)}</span> ${s.lib?'<span class=m>Library</span>':b.type==='P'?'<span class=b>Practical</span>':''}</div><div><button data-a=es data-s=${s.id}>Edit</button> <button data-a=ds data-s=${s.id}>Delete</button></div></div>`}).join('')+'</div>').join('')+
 `<div class=c><b>Add class</b><div class=bt><select id=nd>${[1,2,3,4,5].map(d=>`<option value=${d}>${DAYS[d]}</option>`).join('')}</select><select id=ns>${opts}</select><input id=n1 type=time value="10:00"><input id=n2 type=time value="11:00"><input id=nf placeholder="Faculty initials" size=8><button data-a=as>Add</button></div></div>`},
subj(){return'<h2>Subjects</h2>'+S.subjects.map(sb=>subCard(sb)+`<div class=bt><button data-a=eb data-s=${sb.id}>Edit ${esc(sb.code)}: name, code, hours, target</button></div><div class=m>${esc(sb.name)} · ${sb.hours}h per class · target ${eff(sb)}%</div>`).join('')},
cal(){const y=cm.getFullYear(),m=cm.getMonth(),n=new Date(y,m+1,0).getDate(),lead=(new Date(y,m,1).getDay()+6)%7;let h=`<div class=r><button data-a=cm data-n=-1>‹</button><b>${cm.toLocaleString('en',{month:'long',year:'numeric'})}</b><button data-a=cm data-n=1>›</button></div><div class=cal style="margin-top:8px">`+['M','T','W','T','F','S','S'].map(x=>`<span class=m style="text-align:center">${x}</span>`).join('')+'<span></span>'.repeat(lead);
 for(let i=1;i<=n;i++){const d=ymd(new Date(y,m,i)),rs=recs(r=>r.date===d);h+=`<button data-a=day data-d=${d} ${d===date?'class=on style="background:var(--a)"':''}>${i}<br>${[...new Set(rs.map(r=>r.status))].map(x=>`<i class="d ${x}"></i>`).join('')}</button>`}
 return h+`</div><div class=m style="margin-top:8px"><i class="d present"></i>Present <i class="d absent"></i>Absent <i class="d college"></i>College absent <i class="d cancelled"></i>Cancelled</div><h2>${date}</h2>${slotsOf(date).map(s=>row(s,date)).join('')||'<div class="c m">No classes.</div>'}`},
rep(){const o=st();return`<h2>Reports and calculator</h2><div class=c>Target <input id=tg type=number min=1 max=100 value=${S.set.target} style="width:80px">%<div class=m>Overall ${P(o)} (${o.att}/${o.cond} h)</div></div>`+S.subjects.map(subCard).join('')+
 `<div class=c><b>Export CSV</b><div class=bt><input type=month id=cm2><button data-a=csv>Download</button></div><div class=m>Leave the month empty to export everything.</div></div>`},
set(){const p=S.profile,f=(id,l,v)=>`<label class=m>${l}<input class=f id=${id} value="${esc(v)}"></label>`;return`<h2>Settings</h2><div class=c><b>Profile</b>${f('pn','Name',p.name)}${f('pe','Enrollment number',p.enroll)}${f('pb','Branch',p.branch)}<label class=m>Batch<input class=f value="Batch A" disabled></label>${f('pc','College name',p.college)}<label class=m>Year<select class=f id=py>${['','1st year','2nd year','3rd year','4th year'].map(y=>`<option value="${y}" ${p.year===y?'selected':''}>${y||'Select year'}</option>`).join('')}</select></label><button class=big data-a=pf>Save profile</button></div><div class=c><label>College Absent counts as<br><select id=pol>${[['exclude','Excluded (neither helps nor hurts)'],['present','Present'],['absent','Absent']].map(([v,l])=>`<option value=${v} ${S.set.policy===v?'selected':''}>${l}</option>`).join('')}</select></label></div>
 <div class=c><b>Backup</b><div class=bt><button data-a=bk>Export JSON backup</button><label><button onclick="$('#imp').click()">Import backup</button><input id=imp type=file accept=.json hidden></label></div><div class=m>Importing replaces current data. A copy of the current data is kept first.</div></div>
 <div class=c class=m>Data stays on this device. Version 1.0 · Batch A</div>`}};
const TABS=[['dash','Home','🏠'],['att','Mark','✅'],['tt','Timetable','🗓️'],['subj','Subjects','📚'],['cal','Calendar','📆'],['rep','Reports','📊'],['set','Settings','⚙️']];
function render(){$('#v').innerHTML=V[tab]();$('#nav').innerHTML=TABS.map(([k,l,i])=>`<button data-a=tab data-t=${k} class="${k===tab?'on':''}"><span>${i}</span>${l}</button>`).join('');
 const dk=document.documentElement.dataset.theme==='dark';$('#th').textContent=dk?'☀️ Day':'🌙 Night'}
// ---- events ----
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const d=b.dataset,a=d.a;
 if(a==='tab'){tab=d.t;render()}
 else if(a==='m')mark(d.d,d.s,d.x)
 else if(a==='x'){if(confirm('Delete this attendance entry?')){delete S.records[d.k];await save();render()}}
 else if(a==='day'){date=d.d;render()}
 else if(a==='cm'){cm.setMonth(cm.getMonth()+ +d.n);render()}
 else if(a==='ds'){if(confirm('Delete this timetable slot? Past attendance is kept.')){S.slots=S.slots.filter(s=>s.id!==d.s);await save();render()}}
 else if(a==='es'){const s=S.slots.find(z=>z.id===d.s),v=prompt('Start-End (24h, e.g. 10:00-13:00)',s.st+'-'+s.en);if(!v)return;const m=v.match(/^(\d\d:\d\d)-(\d\d:\d\d)$/);if(!m||m[1]>=m[2])return alert('Use HH:MM-HH:MM with end after start.');s.st=m[1];s.en=m[2];s.fac=prompt('Faculty initials',s.fac)??s.fac;await save();render()}
 else if(a==='as'){const lib=$('#ns').value==='lib',st1=$('#n1').value,en=$('#n2').value;if(!st1||!en||st1>=en)return alert('Enter a valid start and end time.');S.slots.push({id:'t'+S.nid++,d:+$('#nd').value,st:st1,en,sid:lib?null:$('#ns').value,lib,fac:lib?'Library':$('#nf').value.trim(),label:''});await save();render()}
 else if(a==='eb'){const s=sub(d.s),nm=prompt('Subject name',s.name);if(nm===null)return;const cd=prompt('Subject code',s.code),h=+prompt('Hours per class',s.hours),tg=prompt('Target % (blank = global)',s.target??'');
  if(!cd||!(h>0)||(tg&&!(+tg>0&&+tg<=100)))return alert('Check the values: hours must be above 0 and target 1–100.');s.name=nm;s.code=cd;s.hours=h;s.target=tg?+tg:null;await save();render()}
 else if(a==='csv'){const mo=$('#cm2').value,rs=recs(r=>!mo||r.date.startsWith(mo)).sort((x,y)=>x.date.localeCompare(y.date)),q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const rows=[['Date','Time','Subject','Faculty','Status','Hours','Attended h','Conducted h']].concat(rs.map(r=>{const[a1,c1]=C.counts(r,S.set.policy);return[r.date,r.time,sub(r.subjectId).code,r.fac,LBL[r.status],r.hours,a1,c1]}));
  dl('\uFEFF'+rows.map(r=>r.map(q).join(',')).join('\n'),'attendance'+(mo?'-'+mo:'')+'.csv','text/csv')}
 else if(a==='pf'){S.profile={name:$('#pn').value.trim(),enroll:$('#pe').value.trim(),branch:$('#pb').value.trim(),college:$('#pc').value.trim(),year:$('#py').value};await save();alert('Profile saved.');render()}
 else if(a==='bk')dl(JSON.stringify(S,null,1),'my-attendance-backup-'+ymd(new Date())+'.json','application/json')});
document.addEventListener('change',async e=>{const i=e.target;
 if(i.id==='dt'){date=i.value;render()}
 else if(i.id==='tg'){const v=+i.value;if(v>=1&&v<=100){S.set.target=v;await save();render()}}
 else if(i.id==='pol'){S.set.policy=i.value;await save();render()}
 else if(i.id==='imp'&&i.files[0]){try{const o=JSON.parse(await i.files[0].text());
  if(o.v!==1||!Array.isArray(o.subjects)||!Array.isArray(o.slots)||typeof o.records!=='object'||!o.set||!o.subjects.every(s=>s.id&&s.code&&s.hours>0)||!Object.values(o.records).every(r=>r.date&&r.subjectId&&LBL[r.status]&&r.hours>0&&o.subjects.some(s=>s.id===r.subjectId)))throw Error('Not a valid MY ATTENDANCE backup (version 1).');
  if(!confirm('Replace ALL current data with this backup? Current data is saved as a restore point first.'))return;
  await kv('prev',S);S=o;S.profile=S.profile||{};S.nid=S.nid||1000;await save();alert('Backup restored.');render()}catch(x){alert('Import failed: '+x.message)}i.value=''}});
$('#th').onclick=()=>{const r=document.documentElement,n=r.dataset.theme==='dark'?'light':'dark';r.dataset.theme=n;try{localStorage.theme=n}catch(e){}render()};
(async()=>{try{S=await kv('state')}catch(e){alert('Database error: '+e.message+'. The app will run without saving.')}
 if(!S){S=seed();await save()}S.profile=S.profile||{};render();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})})();
