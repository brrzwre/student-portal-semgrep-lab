(function(){
'use strict';

/* ---------- helpers ---------- */
const $ = (s, el=document) => el.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc = new TextEncoder();
const hex = buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
function fallbackHash(str){
  let h1=0xdeadbeef, h2=0x41c6ce57;
  for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (h2>>>0).toString(16).padStart(8,'0')+(h1>>>0).toString(16).padStart(8,'0');
}
async function sha256(data){
  try{
    if(window.crypto && crypto.subtle){
      const b = typeof data === 'string' ? enc.encode(data) : data;
      return hex(await crypto.subtle.digest('SHA-256', b));
    }
  }catch(e){}
  return fallbackHash(typeof data === 'string' ? data : String(data.byteLength));
}
function randHex(n){
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return Array.from(a).map(b => b.toString(16).padStart(2,'0')).join('');
}
function randCode(){
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(a[0] % 1000000).padStart(6,'0');
}
const fmtDT = ts => new Date(ts).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const fmtD = ts => new Date(ts).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
const kb = n => n >= 1048576 ? (n/1048576).toFixed(1)+' MB' : Math.max(1,Math.round(n/1024))+' KB';
const DAY = 86400000;
function maskEmail(e){ const [u,d] = e.split('@'); return u.slice(0,1)+'***@'+d; }

/* ---------- data (in memory, resets on refresh) ---------- */
const COURSES = {
  CT101:{code:'CT101',name:'Web Application Security'},
  CT102:{code:'CT102',name:'System and Network Administration'},
  CT103:{code:'CT103',name:'Secure Software Design'},
  CT104:{code:'CT104',name:'Cloud Computing'}
};
const DB = {users:[],grades:[],att:{},assignments:[],subs:[],msgs:[],mail:[],log:[]};
const SEED_USERS = [
  {id:'s1',username:'student',role:'student',name:'Nur Aisyah Rahman',idNo:'TP0842193',programme:'BSc (Hons) Cybersecurity',email:'nur.aisyah@student.meridian.edu',phone:'012-345 6789',address:'12 Jalan Harmoni, 57000 Kuala Lumpur',emName:'Rahman Ali',emPhone:'013-222 1234',courses:['CT101','CT102','CT103','CT104'],pw:'Student#2026'},
  {id:'s2',username:'daniel',role:'student',name:'Daniel Tan',idNo:'TP0857710',programme:'BSc (Hons) Cybersecurity',email:'daniel.tan@student.meridian.edu',phone:'011-2233 4455',address:'8 Lorong Cempaka, 47500 Subang Jaya',emName:'Tan Mei Ling',emPhone:'012-777 8899',courses:['CT101','CT102'],pw:'Daniel#2026'},
  {id:'l1',username:'lecturer',role:'lecturer',name:'Dr. Farah Hassan',idNo:'L-1021',programme:'School of Computing',email:'farah.hassan@meridian.edu',phone:'03-8000 1021',address:'Block B, Room 4.12',emName:'',emPhone:'',courses:['CT101','CT103'],pw:'Lecturer#2026'},
  {id:'l2',username:'hakim',role:'lecturer',name:'Mr. Hakim Zulkifli',idNo:'L-1034',programme:'School of Computing',email:'hakim.zulkifli@meridian.edu',phone:'03-8000 1034',address:'Block B, Room 4.20',emName:'',emPhone:'',courses:['CT102','CT104'],pw:'Hakim#2026'}
];
async function initData(){
  for(const u of SEED_USERS){
    const salt = randHex(8);
    const o = Object.assign({}, u, {salt, hash: await sha256(salt + u.pw)});
    delete o.pw;
    DB.users.push(o);
  }
  const g = (sid,course,item,weight,score,max,ref) => DB.grades.push({sid,course,item,weight,score,max,ref:ref||null});
  g('s1','CT101','Quiz 1',10,17,20); g('s1','CT101','Lab test',20,74,100); g('s1','CT101','Assignment 1',30,null,100,'A1'); g('s1','CT101','Final exam',40,null,100);
  g('s1','CT102','Quiz',10,14,20); g('s1','CT102','Lab report',20,17,20,'A3'); g('s1','CT102','Test',30,68,100); g('s1','CT102','Final exam',40,null,100);
  g('s1','CT103','Class test',20,31,40); g('s1','CT103','Assignment 1',40,null,100,'A2'); g('s1','CT103','Final project',40,null,100);
  g('s1','CT104','Quiz 1',15,13,15); g('s1','CT104','Architecture diagram',25,null,25,'A4'); g('s1','CT104','Final exam',60,null,100);
  g('s2','CT101','Quiz 1',10,15,20); g('s2','CT101','Lab test',20,61,100); g('s2','CT101','Assignment 1',30,null,100,'A1'); g('s2','CT101','Final exam',40,null,100);
  g('s2','CT102','Quiz',10,12,20); g('s2','CT102','Lab report',20,null,20,'A3'); g('s2','CT102','Test',30,55,100); g('s2','CT102','Final exam',40,null,100);
  DB.att = {
    s1:{CT101:{held:14,attended:13},CT102:{held:14,attended:10},CT103:{held:14,attended:14},CT104:{held:12,attended:11}},
    s2:{CT101:{held:14,attended:12},CT102:{held:14,attended:13}}
  };
  DB.assignments = [
    {id:'A1',course:'CT101',title:'Assignment 1: Threat model report',due:Date.parse('2026-12-05T23:59:00+08:00'),max:100},
    {id:'A2',course:'CT103',title:'Assignment 1: Secure design proposal',due:Date.parse('2026-12-12T23:59:00+08:00'),max:100},
    {id:'A3',course:'CT102',title:'Lab report: server hardening',due:Date.parse('2026-11-10T23:59:00+08:00'),max:20},
    {id:'A4',course:'CT104',title:'Architecture diagram',due:Date.parse('2026-12-20T23:59:00+08:00'),max:25}
  ];
  const seedSub = async (id,aid,sid,name,size,ts,status,mark,feedback) => DB.subs.push({id,aid,sid,name,size,hash:await sha256(name+size),storedAs:'f_'+randHex(4),ts,late:false,scan:'Clean',status,mark:mark==null?null:mark,feedback:feedback||'',versions:1});
  await seedSub('SUB-1001','A3','s1','CT102_lab_report_hardening.pdf',412*1024,Date.parse('2026-11-09T21:14:00+08:00'),'graded',17,'Good hardening steps. Add evidence for the firewall rules next time.');
  await seedSub('SUB-1002','A3','s2','daniel_lab3.pdf',388*1024,Date.parse('2026-11-10T23:30:00+08:00'),'submitted');
  await seedSub('SUB-1003','A1','s2','DT_threat_model_v2.pdf',1204*1024,Date.parse('2026-11-16T10:05:00+08:00'),'submitted');
  const now = Date.now();
  DB.msgs = [
    {id:'M1',from:'l1',to:'s1',course:'CT101',subject:'Assignment 1 clarification',body:'Hi Nur,\n\nPlease include a data flow diagram with trust boundaries in your threat model report. Submit before 5 December.\n\nDr. Farah',ts:now-2*DAY,read:false},
    {id:'M2',from:'s1',to:'l2',course:'CT102',subject:'Lab report feedback',body:'Thank you for the feedback on my lab report. May I see the marking rubric?',ts:now-3*DAY,read:false},
    {id:'M3',from:'l1',to:'s2',course:'CT101',subject:'Welcome to CT101',body:'Welcome to the module. Lecture notes are on the course page.',ts:now-9*DAY,read:true}
  ];
  logEvent('system','Portal started','Demo data loaded');
}

/* ---------- activity log (hash chain) ---------- */
let logChain = Promise.resolve(), lastHash = 'GENESIS';
function logEvent(actor, event, detail, result){
  const e = {ts:Date.now(), actor, event, detail:detail||'', result:result||'ok', hash:''};
  DB.log.push(e);
  logChain = logChain.then(async () => {
    e.hash = (await sha256([lastHash,e.ts,actor,event,e.detail,e.result].join('|'))).slice(0,10);
    lastHash = e.hash;
  });
}
function queueMail(user, subject, body, toAddr){
  DB.mail.unshift({id:randHex(3),to:user.id,toAddr:toAddr||user.email,subject,body,ts:Date.now()});
}

/* ---------- state ---------- */
const state = {
  user:null, token:null, view:'dashboard', lastActive:Date.now(),
  login:{step:'password',fail:0,lockUntil:0,pending:null,challenge:null,msg:'',kind:''},
  ui:{openUpload:null,up:null,reviewing:null,course:null,attOpen:false,msgTab:'inbox',msgOpen:null,compose:null,msgSent:[],profileErr:''}
};
const root = $('#root');
function toast(msg, kind){
  const t = document.createElement('div');
  t.className = 'toast' + (kind === 'bad' ? ' bad' : '');
  t.textContent = msg;
  $('#toast').appendChild(t);
  setTimeout(() => t.remove(), 4800);
}
const note = html => `<div class="note"><b>Design note.</b> ${html}</div>`;

/* ---------- grades and attendance logic ---------- */
function band(p){
  if(p>=80) return ['A',4]; if(p>=75) return ['A-',3.67]; if(p>=70) return ['B+',3.33]; if(p>=65) return ['B',3];
  if(p>=60) return ['B-',2.67]; if(p>=55) return ['C+',2.33]; if(p>=50) return ['C',2]; return ['F',0];
}
function courseResult(sid, code){
  const items = DB.grades.filter(g => g.sid===sid && g.course===code);
  const done = items.filter(g => g.score != null);
  const w = done.reduce((a,g) => a+g.weight, 0);
  if(!w) return {items, pct:null, w:0};
  return {items, pct: done.reduce((a,g) => a + g.score/g.max*g.weight, 0)/w*100, w};
}
function gpaFor(u){
  const rs = u.courses.map(c => courseResult(u.id,c)).filter(r => r.pct != null);
  if(!rs.length) return null;
  return rs.reduce((a,r) => a + band(r.pct)[1], 0)/rs.length;
}
function attPct(sid, code){ const a = (DB.att[sid]||{})[code]; return a && a.held ? a.attended/a.held*100 : null; }
function attAvg(u){
  const v = u.courses.map(c => attPct(u.id,c)).filter(x => x != null);
  return v.length ? v.reduce((a,b) => a+b,0)/v.length : null;
}
const getUser = id => DB.users.find(u => u.id === id);
const getSub = (aid, sid) => DB.subs.find(s => s.aid===aid && s.sid===sid);
const studentsOf = code => DB.users.filter(u => u.role==='student' && u.courses.includes(code));
const unreadCount = u => DB.msgs.filter(m => m.to===u.id && !m.read).length;
function myAssignments(u){ return DB.assignments.filter(a => u.courses.includes(a.course)).sort((a,b) => a.due-b.due); }
function statusOf(a, sid){
  const s = getSub(a.id, sid);
  if(s && s.status==='graded') return {k:'ok',t:'Graded '+s.mark+'/'+a.max};
  if(s) return {k:'info',t:'Submitted, awaiting review'};
  if(a.due < Date.now()) return {k:'bad',t:'Overdue'};
  return {k:'warn',t:'Not submitted'};
}
function dueText(a){
  const d = Math.ceil((a.due-Date.now())/DAY);
  if(d < 0) return 'Closed '+fmtD(a.due);
  return 'Due '+fmtD(a.due)+' · '+(d===0?'today':d+(d===1?' day left':' days left'));
}

/* ---------- login ---------- */
let lockTimer = null;
function latestMailFor(uid){ return DB.mail.find(m => m.to===uid); }
function renderLogin(){
  const L = state.login;
  const locked = Date.now() < L.lockUntil;
  const secs = Math.max(0, Math.ceil((L.lockUntil-Date.now())/1000));
  let card = '';
  if(L.step === 'password'){
    card = `
    <div class="card">
      <h2>Sign in</h2>
      <p class="muted" style="margin-bottom:16px">Use your student or staff account.</p>
      <form data-form="login-pw" novalidate>
        <div class="field"><label class="f" for="lg-user">Username</label><input class="in" id="lg-user" name="u" autocomplete="username" required ${locked?'disabled':''}></div>
        <div class="field"><label class="f" for="lg-pass">Password</label><input class="in" id="lg-pass" name="p" type="password" autocomplete="current-password" required ${locked?'disabled':''}></div>
        <div id="lg-msg" class="${L.kind==='bad'?'err':'hint'}" role="alert">${esc(locked ? 'Too many failed attempts. Try again in '+secs+' seconds.' : L.msg)}</div>
        <button class="btn primary" style="width:100%;margin-top:14px" type="submit" id="lg-btn" ${locked?'disabled':''}>Continue</button>
      </form>
    </div>
    <div class="card">
      <h3>Demo accounts</h3>
      <p class="hint" style="margin-bottom:6px">This is a teaching demo. Nothing is sent over the internet.</p>
      <div class="demo-acc">
        ${[['student','Student#2026','Student: Nur Aisyah'],['daniel','Daniel#2026','Student: Daniel Tan'],['lecturer','Lecturer#2026','Lecturer: Dr. Farah (CT101, CT103)'],['hakim','Hakim#2026','Lecturer: Mr. Hakim (CT102, CT104)']].map(([u,p,l]) => `<div><span><b>${esc(l)}</b><br><span class="muted mono">${esc(u)} / ${esc(p)}</span></span><button class="btn small" type="button" data-act="fill" data-u="${esc(u)}" data-p="${esc(p)}">Use</button></div>`).join('')}
      </div>
    </div>
    ${note('<b>Trust boundary TB1 (users to portal).</b> Wrong logins show one generic message (ASVS 6.3.8). After 3 failed tries the form locks for 30 seconds (6.3.1). Threats covered: Spoofing, Denial of Service.')}`;
  } else {
    const u = getUser(L.pending), m = latestMailFor(L.pending);
    card = `
    <div class="card">
      <h2>Enter your sign-in code</h2>
      <p class="muted" style="margin-bottom:16px">We sent a 6-digit code to ${esc(maskEmail(u.email))}. It expires in 5 minutes and works once.</p>
      <form data-form="login-mfa" novalidate>
        <div class="field"><label class="f" for="lg-code">Sign-in code</label><input class="in mono" id="lg-code" name="c" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required style="font-size:18px;letter-spacing:.25em"></div>
        <div id="lg-msg" class="${L.kind==='bad'?'err':'hint'}" role="alert">${esc(L.msg)}</div>
        <button class="btn primary" style="width:100%;margin-top:14px" type="submit">Verify and sign in</button>
      </form>
      <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">
        <button class="btn small ghost" type="button" data-act="resend">Send a new code</button>
        <button class="btn small ghost" type="button" data-act="mfa-cancel">Back</button>
      </div>
    </div>
    <div class="mailbox">
      <h3>Email gateway (demo outbox)</h3>
      <p class="hint" style="margin-bottom:8px">A real portal would email this. In this demo the message appears here so you can try the step.</p>
      ${m ? `<p><b>To:</b> ${esc(m.toAddr)}<br><b>Subject:</b> ${esc(m.subject)}</p><div class="mail-code" aria-label="Demo code">${esc(m.body)}</div>` : ''}
    </div>
    ${note('<b>Second factor.</b> The code is random, single use and expires in 5 minutes (ASVS 6.5.1, 6.5.5). Three wrong codes cancel it. A new session token is created only after this step (7.2.4).')}`;
  }
  root.innerHTML = `
  <main class="login">
    <section class="hero" aria-label="About the portal">
      <div class="wm"><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="1" y="1" width="32" height="32" rx="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 25V9l9 10 9-10v16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>Meridian University</div>
      <div>
        <p style="letter-spacing:.08em;font-size:13px;opacity:.75;font-weight:600">STUDENT PORTAL</p>
        <h1>Your semester, in one place.</h1>
        <ul>
          <li>See your grades and attendance for every course</li>
          <li>Submit assignments and get a receipt</li>
          <li>Message your lecturers and students</li>
          <li>Keep your contact details up to date</li>
        </ul>
      </div>
      <small>Demo portal for a secure design lab. Data lives in this page only and resets when you refresh.</small>
    </section>
    <section class="login-side">
      <label class="switch" style="align-self:flex-end;font-size:13.5px"><input type="checkbox" id="teach" ${document.body.classList.contains('teach')?'checked':''}> Show design notes</label>
      ${card}
    </section>
  </main>`;
  clearInterval(lockTimer);
  if(locked) lockTimer = setInterval(() => { if(Date.now() >= L.lockUntil){ clearInterval(lockTimer); L.msg=''; L.kind=''; renderLogin(); } else { const el = $('#lg-msg'); if(el) el.textContent = 'Too many failed attempts. Try again in '+Math.ceil((L.lockUntil-Date.now())/1000)+' seconds.'; } }, 500);
}

async function doLoginPw(f){
  const L = state.login;
  if(Date.now() < L.lockUntil) return;
  const uname = f.u.value.trim().toLowerCase(), pw = f.p.value;
  if(!uname || !pw){ L.msg = 'Enter your username and password.'; L.kind = 'bad'; renderLogin(); return; }
  const user = DB.users.find(x => x.username === uname);
  const h = await sha256((user ? user.salt : 'x0x0x0x0') + pw);
  if(user && h === user.hash){
    L.fail = 0; L.msg = ''; L.kind = '';
    const code = randCode();
    L.challenge = {code, exp:Date.now()+5*60000, tries:0, used:false};
    L.pending = user.id; L.step = 'mfa';
    queueMail(user, 'Your Meridian sign-in code', code);
    logEvent(user.username, 'Password accepted', 'Sign-in code sent to '+maskEmail(user.email));
    renderLogin();
    return;
  }
  L.fail++;
  logEvent(uname.slice(0,30) || 'unknown', 'Failed sign-in', 'Wrong username or password', 'blocked');
  if(L.fail >= 3){
    L.fail = 0; L.lockUntil = Date.now()+30000;
    L.msg = ''; L.kind = '';
    logEvent(uname.slice(0,30) || 'unknown', 'Sign-in locked', 'Locked for 30 seconds after 3 failed tries', 'blocked');
  } else {
    L.msg = 'Wrong username or password. '+(3-L.fail)+(3-L.fail===1?' try':' tries')+' left before a 30-second lock.'; L.kind = 'bad';
  }
  renderLogin();
}
function doLoginMfa(f){
  const L = state.login, c = L.challenge, u = getUser(L.pending);
  const entered = f.c.value.trim();
  if(!c || c.used || Date.now() > c.exp){ L.step='password'; L.msg='That code has expired. Sign in again.'; L.kind='bad'; L.challenge=null; renderLogin(); return; }
  c.tries++;
  if(entered === c.code){
    c.used = true;
    state.user = u; state.token = randHex(16); state.view = 'dashboard'; state.lastActive = Date.now();
    state.ui = {openUpload:null,up:null,reviewing:null,course:u.courses[0],attOpen:false,msgTab:'inbox',msgOpen:null,compose:null,profileErr:''};
    L.step='password'; L.pending=null; L.challenge=null; L.msg=''; L.kind='';
    logEvent(u.username, 'Signed in', 'New session '+state.token.slice(0,6)+'…');
    renderApp();
    return;
  }
  logEvent(u.username, 'Wrong sign-in code', 'Attempt '+c.tries+' of 3', 'blocked');
  if(c.tries >= 3){ L.step='password'; L.challenge=null; L.pending=null; L.msg='Too many wrong codes. Sign in again to get a new one.'; L.kind='bad'; }
  else { L.msg = 'That code is not right. '+(3-c.tries)+' tries left.'; L.kind='bad'; }
  renderLogin();
}
function logout(reason){
  if(state.user) logEvent(state.user.username, 'Signed out', reason || 'You signed out');
  state.user = null; state.token = null;
  state.login = {step:'password',fail:0,lockUntil:0,pending:null,challenge:null,msg:reason||'',kind:''};
  renderLogin();
}
setInterval(() => { if(state.user && Date.now()-state.lastActive > 15*60000) logout('You were signed out after 15 minutes of inactivity.'); }, 15000);
['click','keydown'].forEach(ev => document.addEventListener(ev, () => { state.lastActive = Date.now(); }, true));

/* ---------- app shell ---------- */
const NAV = {
  student:[['dashboard','Dashboard'],['grades','Grades and attendance'],['assignments','Assignments'],['messages','Messages'],['profile','My profile'],['activity','Activity log'],['outbox','Demo email outbox']],
  lecturer:[['dashboard','Dashboard'],['grades','Class results'],['assignments','Assignments and marking'],['messages','Messages'],['profile','My profile'],['activity','Activity log'],['outbox','Demo email outbox']]
};
function renderApp(){
  const u = state.user;
  if(!u){ renderLogin(); return; }
  const unread = unreadCount(u);
  root.innerHTML = `
  <header class="top">
    <div class="brand"><svg width="28" height="28" viewBox="0 0 34 34" aria-hidden="true"><rect x="1" y="1" width="32" height="32" rx="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 25V9l9 10 9-10v16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>Meridian University<span class="sub">Student Portal</span></div>
    <div class="top-r">
      <label class="switch"><input type="checkbox" id="teach" ${document.body.classList.contains('teach')?'checked':''}> Design notes</label>
      <span><b>${esc(u.name)}</b> <span class="chip plain" style="color:inherit;background:rgba(255,255,255,.14);border-color:transparent">${u.role==='student'?'Student':'Lecturer'}</span></span>
      <button class="btn small" data-act="logout">Sign out</button>
    </div>
  </header>
  <div class="shell">
    <nav class="side" aria-label="Main">
      ${NAV[u.role].map(([k,l]) => `<button class="navbtn ${k==='outbox'?'sep':''} ${state.view===k?'on':''}" data-act="nav" data-view="${k}" ${state.view===k?'aria-current="page"':''}><span>${esc(l)}</span>${k==='messages'&&unread?`<span class="badge" aria-label="${unread} unread">${unread}</span>`:''}</button>`).join('')}
    </nav>
    <main class="main" id="main" tabindex="-1">${VIEWS[state.view](u)}</main>
  </div>`;
}

/* ---------- views ---------- */
const VIEWS = {};

VIEWS.dashboard = u => {
  if(u.role === 'student'){
    const gpa = gpaFor(u), att = attAvg(u);
    const open = myAssignments(u).filter(a => !getSub(a.id,u.id) && a.due > Date.now());
    const recent = DB.grades.filter(g => g.sid===u.id && g.score!=null).slice(-5).reverse();
    return `
    <div class="page-h"><div><h1>Welcome, ${esc(u.name.split(' ')[0])}</h1><p>${esc(u.programme)} · ${esc(u.idNo)}</p></div></div>
    <div class="tiles">
      <div class="tile"><div class="k">Grade point average</div><div class="v">${gpa==null?'–':gpa.toFixed(2)}</div><div class="s">From graded work so far</div></div>
      <div class="tile"><div class="k">Attendance</div><div class="v">${att==null?'–':Math.round(att)+'%'}</div><div class="s">Average across courses</div></div>
      <div class="tile"><div class="k">Assignments to submit</div><div class="v">${open.length}</div><div class="s">Open and not yet submitted</div></div>
      <div class="tile"><div class="k">Unread messages</div><div class="v">${unreadCount(u)}</div><div class="s">From your lecturers</div></div>
    </div>
    <div class="grid2">
      <section class="card sec"><h2>Upcoming deadlines</h2><div class="list">
        ${open.length ? open.map(a => `<div class="row"><div><b>${esc(a.title)}</b><br><span class="muted">${esc(a.course)} · ${esc(dueText(a))}</span></div><button class="btn small" data-act="goto-upload" data-aid="${a.id}">Submit</button></div>`).join('') : '<p class="muted" style="padding:10px 0">Nothing due. You are all caught up.</p>'}
      </div></section>
      <section class="card sec"><h2>Latest results</h2><div class="list">
        ${recent.map(g => `<div class="row"><div><b>${esc(g.item)}</b><br><span class="muted">${esc(g.course)} · ${esc(COURSES[g.course].name)}</span></div><span class="num"><b>${g.score}</b>/${g.max}</span></div>`).join('')}
      </div></section>
    </div>`;
  }
  const mine = DB.assignments.filter(a => u.courses.includes(a.course));
  const toReview = DB.subs.filter(s => s.status==='submitted' && mine.some(a => a.id===s.aid));
  const low = [];
  u.courses.forEach(c => studentsOf(c).forEach(s => { const p = attPct(s.id,c); if(p!=null && p<80) low.push({s,c,p}); }));
  const enrolled = new Set(); u.courses.forEach(c => studentsOf(c).forEach(s => enrolled.add(s.id)));
  return `
  <div class="page-h"><div><h1>Welcome, ${esc(u.name)}</h1><p>${esc(u.programme)} · ${esc(u.idNo)}</p></div></div>
  <div class="tiles">
    <div class="tile"><div class="k">Courses taught</div><div class="v">${u.courses.length}</div><div class="s">${esc(u.courses.join(', '))}</div></div>
    <div class="tile"><div class="k">Waiting for marking</div><div class="v">${toReview.length}</div><div class="s">Submitted assignments</div></div>
    <div class="tile"><div class="k">Students</div><div class="v">${enrolled.size}</div><div class="s">Across your courses</div></div>
    <div class="tile"><div class="k">Unread messages</div><div class="v">${unreadCount(u)}</div><div class="s">From students</div></div>
  </div>
  <div class="grid2">
    <section class="card sec"><h2>Waiting for marking</h2><div class="list">
      ${toReview.length ? toReview.map(s => { const a = DB.assignments.find(x => x.id===s.aid); return `<div class="row"><div><b>${esc(getUser(s.sid).name)}</b><br><span class="muted">${esc(a.title)} · ${esc(fmtDT(s.ts))}</span></div><button class="btn small" data-act="goto-review" data-sub="${s.id}">Review</button></div>`; }).join('') : '<p class="muted" style="padding:10px 0">Nothing to mark.</p>'}
    </div></section>
    <section class="card sec"><h2>Attendance below 80%</h2><div class="list">
      ${low.length ? low.map(x => `<div class="row"><div><b>${esc(x.s.name)}</b><br><span class="muted">${esc(x.c)} · ${esc(COURSES[x.c].name)}</span></div><span class="chip warn num">${Math.round(x.p)}%</span></div>`).join('') : '<p class="muted" style="padding:10px 0">No students below 80%.</p>'}
    </div></section>
  </div>`;
};

VIEWS.grades = u => {
  if(u.role === 'student'){
    const gpa = gpaFor(u);
    return `
    <div class="page-h"><div><h1>Grades and attendance</h1><p>Results are shown for graded work only. Totals update as lecturers mark.</p></div><div class="tile" style="padding:10px 16px"><div class="k">Grade point average</div><div class="v" style="font-size:26px">${gpa==null?'–':gpa.toFixed(2)}</div></div></div>
    ${note('<b>Authorization.</b> The portal looks up grades by your own account ID, so you can never open another student\'s record (ASVS 8.2.2). Threat covered: Information Disclosure.')}
    <section class="sec"><h2>Grades</h2>
    ${u.courses.map(c => {
      const r = courseResult(u.id,c), b = r.pct==null?null:band(r.pct);
      return `<div class="sub-card"><div class="course-h"><div><h3>${esc(c)} · ${esc(COURSES[c].name)}</h3><span class="muted">${r.pct==null?'No graded work yet':'Based on graded work worth '+r.w+'% of the course'}</span></div><div style="text-align:right"><span class="grade">${b?b[0]:'–'}</span><br><span class="muted num">${r.pct==null?'':r.pct.toFixed(1)+'%'}</span></div></div>
      <div class="tw"><table><thead><tr><th>Assessment</th><th class="r">Weight</th><th class="r">Score</th><th class="r">Percent</th></tr></thead><tbody>
      ${r.items.map(g => `<tr><td>${esc(g.item)}</td><td class="r num">${g.weight}%</td><td class="r num">${g.score==null?'<span class="chip plain">Not graded</span>':g.score+' / '+g.max}</td><td class="r num">${g.score==null?'':(g.score/g.max*100).toFixed(0)+'%'}</td></tr>`).join('')}
      </tbody></table></div></div>`;
    }).join('')}
    </section>
    <section class="sec"><h2>Attendance</h2><div class="sub-card"><div class="tw"><table><thead><tr><th>Course</th><th class="r">Attended</th><th>Progress</th><th>Status</th></tr></thead><tbody>
    ${u.courses.map(c => { const a = DB.att[u.id][c], p = attPct(u.id,c); return `<tr><td><b>${esc(c)}</b><br><span class="muted">${esc(COURSES[c].name)}</span></td><td class="r num">${a.attended} / ${a.held}</td><td><div class="bar ${p<80?'warn':''}" role="img" aria-label="${Math.round(p)} percent"><i style="width:${p}%"></i></div></td><td>${p<80?'<span class="chip warn">Below 80% · '+Math.round(p)+'%</span>':'<span class="chip ok">'+Math.round(p)+'%</span>'}</td></tr>`; }).join('')}
    </tbody></table></div></div></section>`;
  }
  const c = state.ui.course && u.courses.includes(state.ui.course) ? state.ui.course : u.courses[0];
  const studs = studentsOf(c);
  return `
  <div class="page-h"><div><h1>Class results</h1><p>See marks and attendance for students on your courses.</p></div></div>
  <div class="tabs" role="tablist">${u.courses.map(x => `<button class="tab ${x===c?'on':''}" role="tab" aria-selected="${x===c}" data-act="course" data-course="${x}">${esc(x)} · ${esc(COURSES[x].name)}</button>`).join('')}</div>
  <div class="sub-card"><div class="course-h"><h3>${esc(c)} class list (${studs.length} students)</h3><button class="btn primary small" data-act="att-open">Record today's class</button></div>
  ${state.ui.attOpen ? `<form data-form="att-save" data-course="${c}" novalidate class="card" style="background:var(--surface-2);margin-bottom:14px"><h3>Attendance for ${esc(fmtD(Date.now()))}</h3><p class="hint" style="margin-bottom:8px">Tick the students who were present.</p>${studs.map(s => `<label class="switch" style="display:flex;margin:6px 0"><input type="checkbox" name="p_${s.id}" checked> ${esc(s.name)} <span class="muted">(${esc(s.idNo)})</span></label>`).join('')}<div style="display:flex;gap:10px;margin-top:12px"><button class="btn primary small" type="submit">Save attendance</button><button class="btn small" type="button" data-act="att-close">Cancel</button></div></form>` : ''}
  <div class="tw"><table><thead><tr><th>Student</th><th class="r">Course total</th><th class="r">Grade</th><th class="r">Attendance</th><th>Status</th></tr></thead><tbody>
  ${studs.map(s => { const r = courseResult(s.id,c), p = attPct(s.id,c), a = DB.att[s.id][c]; return `<tr><td><b>${esc(s.name)}</b><br><span class="muted">${esc(s.idNo)}</span></td><td class="r num">${r.pct==null?'–':r.pct.toFixed(1)+'%'}</td><td class="r"><b>${r.pct==null?'–':band(r.pct)[0]}</b></td><td class="r num">${a.attended} / ${a.held} (${Math.round(p)}%)</td><td>${p<80?'<span class="chip warn">Low attendance</span>':'<span class="chip ok">On track</span>'}</td></tr>`; }).join('')}
  </tbody></table></div></div>
  ${note('<b>Role-based access.</b> Lecturers only see students on courses they teach, and the server checks this on every request (ASVS 8.2.1, 8.2.2). Threat covered: Elevation of Privilege.')}`;
};

function upSteps(up, aid){
  if(!up || up.aid !== aid) return '';
  return `<ul class="steps" aria-label="Upload checks">${up.steps.map(s => `<li class="${s.state}"><span><b>${esc(s.label)}</b>${s.detail?' · '+esc(s.detail):''}</span></li>`).join('')}</ul>
  ${up.ok ? `<div class="fb" role="status"><b>Submission received.</b><br>Receipt <span class="mono">${esc(up.receipt.id)}</span> · ${esc(fmtDT(up.receipt.ts))}${up.receipt.late?' · <b>Late</b>':''}<br>File fingerprint (SHA-256): <span class="mono">${esc(up.receipt.hash.slice(0,32))}…</span></div>` : (up.steps.some(s => s.state==='bad') ? '<p class="err" role="alert">The file was not accepted. Fix the problem and try again.</p>' : '')}`;
}
VIEWS.assignments = u => {
  if(u.role === 'student'){
    return `
    <div class="page-h"><div><h1>Assignments</h1><p>Submit your work before the deadline. Late files are accepted and marked as late.</p></div></div>
    ${note('<b>Trust boundaries TB1, TB2 and TB4.</b> Every file passes five checks before it is stored: allowed type (ASVS 5.1.1), size limit (5.2.1), content matches type (5.2.2), antivirus scan (5.4.3) and a safe stored name (5.4.1, 5.3.1). Threats covered: Tampering, Denial of Service, Elevation of Privilege.')}
    ${myAssignments(u).map(a => {
      const st = statusOf(a,u.id), s = getSub(a.id,u.id), open = state.ui.openUpload === a.id && !(s && s.status==='graded');
      return `<div class="sub-card" id="as-${a.id}">
        <div class="course-h"><div><span class="chip plain">${esc(a.course)}</span> <h3 style="display:inline;margin-left:6px">${esc(a.title)}</h3><br><span class="muted">${esc(dueText(a))} · ${a.max} marks</span></div><span class="chip ${st.k}">${esc(st.t)}</span></div>
        ${s ? `<p class="muted">Your file: <b>${esc(s.name)}</b> (${esc(kb(s.size))}) · sent ${esc(fmtDT(s.ts))}${s.late?' · late':''}${s.versions>1?' · version '+s.versions:''}<br>Receipt <span class="mono">${esc(s.id)}</span> · Scan: ${esc(s.scan)}</p>` : ''}
        ${s && s.status==='graded' ? `<div class="fb"><b>Mark: ${s.mark} / ${a.max}</b><br>${esc(s.feedback||'No comment.')}</div>` : `<div style="margin-top:10px"><button class="btn ${s?'':'primary'} small" data-act="upload-toggle" data-aid="${a.id}">${open?'Close':(s?'Replace file':'Submit assignment')}</button></div>`}
        ${open ? `<div style="margin-top:14px">
          <label class="drop" id="drop-${a.id}" for="file-${a.id}"><b>Choose a file</b> or drop it here<br><span class="muted">PDF, DOCX or ZIP · up to 5 MB</span><input type="file" id="file-${a.id}" data-aid="${a.id}" accept=".pdf,.docx,.zip"></label>
          <div class="demo-files"><span class="hint">No file handy? Try a test file:</span>
            <button class="btn small" data-act="demo-file" data-aid="${a.id}" data-kind="good">Valid PDF</button>
            <button class="btn small" data-act="demo-file" data-aid="${a.id}" data-kind="fake">Fake PDF</button>
            <button class="btn small" data-act="demo-file" data-aid="${a.id}" data-kind="virus">Virus test file</button>
            <button class="btn small" data-act="demo-file" data-aid="${a.id}" data-kind="big">6 MB file</button>
            <button class="btn small" data-act="demo-file" data-aid="${a.id}" data-kind="exe">.exe file</button>
          </div>
          ${upSteps(state.ui.up, a.id)}</div>` : ''}
      </div>`;
    }).join('')}`;
  }
  const mine = DB.assignments.filter(a => u.courses.includes(a.course)).sort((a,b) => a.due-b.due);
  return `
  <div class="page-h"><div><h1>Assignments and marking</h1><p>Review what your students submitted and enter marks with feedback.</p></div></div>
  ${note('<b>Ownership check.</b> A lecturer can open and mark only the assignments of their own courses (ASVS 8.2.1, 8.2.2). Files are shown by details only here: the demo cannot open stored files.')}
  ${mine.map(a => {
    const studs = studentsOf(a.course), subs = studs.map(s => getSub(a.id,s.id)).filter(Boolean);
    return `<div class="sub-card"><div class="course-h"><div><span class="chip plain">${esc(a.course)}</span> <h3 style="display:inline;margin-left:6px">${esc(a.title)}</h3><br><span class="muted">${esc(dueText(a))} · ${a.max} marks</span></div><span class="chip info">${subs.length} of ${studs.length} submitted · ${subs.filter(s => s.status==='graded').length} marked</span></div>
    <div class="tw"><table><thead><tr><th>Student</th><th>Status</th><th>File</th><th></th></tr></thead><tbody>
    ${studs.map(s => { const sub = getSub(a.id,s.id), st = statusOf(a,s.id);
      let rows = `<tr><td><b>${esc(s.name)}</b><br><span class="muted">${esc(s.idNo)}</span></td><td><span class="chip ${st.k}">${esc(st.t)}</span></td><td>${sub ? `${esc(sub.name)}<br><span class="muted">${esc(kb(sub.size))} · ${esc(fmtDT(sub.ts))}${sub.late?' · <b>late</b>':''} · Scan: ${esc(sub.scan)}</span><br><span class="mono muted">${esc(sub.hash.slice(0,20))}…</span>` : '<span class="muted">No file</span>'}</td><td class="r">${sub ? `<button class="btn small" data-act="review-open" data-sub="${sub.id}">${sub.status==='graded'?'Edit mark':'Review'}</button>` : ''}</td></tr>`;
      if(sub && state.ui.reviewing === sub.id){
        rows += `<tr><td colspan="4" style="background:var(--surface-2)"><form data-form="review-save" data-sub="${sub.id}" novalidate><div class="form-grid"><div class="field"><label class="f" for="mk-${sub.id}">Mark (out of ${a.max})</label><input class="in num" id="mk-${sub.id}" name="mark" type="number" min="0" max="${a.max}" step="0.5" value="${sub.mark==null?'':sub.mark}" required></div><div class="field" style="grid-column:1/-1"><label class="f" for="fb-${sub.id}">Feedback for the student</label><textarea class="in" id="fb-${sub.id}" name="fb" maxlength="500" style="min-height:90px">${esc(sub.feedback)}</textarea></div></div><div id="rv-err" class="err" role="alert"></div><div style="display:flex;gap:10px"><button class="btn primary small" type="submit">Save mark</button><button class="btn small" type="button" data-act="review-close">Cancel</button></div></form></td></tr>`;
      }
      return rows; }).join('')}
    </tbody></table></div></div>`;
  }).join('')}`;
};

function msgPeople(u){
  if(u.role === 'student') return DB.users.filter(x => x.role==='lecturer' && x.courses.some(c => u.courses.includes(c)));
  return DB.users.filter(x => x.role==='student' && x.courses.some(c => u.courses.includes(c)));
}
function sharedCourses(a,b){ return a.courses.filter(c => b.courses.includes(c)); }
VIEWS.messages = u => {
  const ui = state.ui, tab = ui.msgTab;
  const list = DB.msgs.filter(m => tab==='inbox' ? m.to===u.id : m.from===u.id).sort((a,b) => b.ts-a.ts);
  const open = ui.msgOpen && DB.msgs.find(m => m.id===ui.msgOpen && (m.to===u.id || m.from===u.id));
  let pane;
  if(ui.compose){
    const c = ui.compose, people = msgPeople(u);
    pane = `<form data-form="msg-send" novalidate><h2 style="margin-bottom:14px">New message</h2>
      <div class="field"><label class="f" for="m-to">To</label><select class="in" id="m-to" name="to" required>${people.map(p => `<option value="${p.id}" ${c.to===p.id?'selected':''}>${esc(p.name)} (${esc(sharedCourses(u,p).join(', '))})</option>`).join('')}</select><div class="hint">You can only message people on your own courses.</div></div>
      <div class="field"><label class="f" for="m-sub">Subject</label><input class="in" id="m-sub" name="subject" maxlength="80" value="${esc(c.subject||'')}" required></div>
      <div class="field"><label class="f" for="m-body">Message</label><textarea class="in" id="m-body" name="body" maxlength="1000" required></textarea><div class="hint"><span id="m-count">0</span> / 1000 characters</div></div>
      <div id="m-err" class="err" role="alert"></div>
      <div style="display:flex;gap:10px"><button class="btn primary" type="submit">Send message</button><button class="btn" type="button" data-act="msg-cancel">Cancel</button></div></form>`;
  } else if(open){
    const from = getUser(open.from), to = getUser(open.to);
    pane = `<h2>${esc(open.subject)}</h2><p class="muted" style="margin-top:6px"><b>From:</b> ${esc(from.name)} · <b>To:</b> ${esc(to.name)} · ${esc(fmtDT(open.ts))} · <span class="chip plain">${esc(open.course)}</span></p><div class="body-txt">${esc(open.body)}</div>${open.to===u.id?`<div style="margin-top:18px"><button class="btn primary small" data-act="msg-reply" data-id="${open.id}">Reply</button></div>`:''}`;
  } else {
    pane = `<p class="muted">Select a message, or write a new one.</p>`;
  }
  return `
  <div class="page-h"><div><h1>Messages</h1><p>${u.role==='student'?'Talk to your lecturers.':'Talk to your students.'}</p></div><button class="btn primary" data-act="msg-new">New message</button></div>
  ${note('<b>Output encoding.</b> Message text is always shown as plain text, so pasted HTML or script cannot run (ASVS 1.2.1). Try sending <code>&lt;b&gt;bold&lt;/b&gt;</code>. Recipients are limited to your own courses (8.2.2). Threats covered: Spoofing, Information Disclosure.')}
  <div class="tabs"><button class="tab ${tab==='inbox'?'on':''}" data-act="msg-tab" data-tab="inbox">Inbox</button><button class="tab ${tab==='sent'?'on':''}" data-act="msg-tab" data-tab="sent">Sent</button></div>
  <div class="msg-wrap">
    <div class="msg-list">${list.length ? list.map(m => { const other = getUser(tab==='inbox'?m.from:m.to); return `<button class="msg-item ${m.id===ui.msgOpen?'on':''} ${tab==='inbox'&&!m.read?'unread':''}" data-act="msg-open" data-id="${m.id}"><div class="t"><span>${esc(tab==='inbox'?'From ':'To ')+other.name}</span><span>${esc(fmtD(m.ts))}</span></div><div class="s">${esc(m.subject)}</div></button>`; }).join('') : '<p class="muted" style="padding:16px">No messages here yet.</p>'}</div>
    <div class="msg-pane">${pane}</div>
  </div>`;
};

VIEWS.profile = u => {
  const st = u.role === 'student';
  return `
  <div class="page-h"><div><h1>My profile</h1><p>Keep your contact details accurate.</p></div></div>
  ${note('<b>Sensitive changes.</b> Changing your email or phone asks for your password again (ASVS 7.5.1). Name, ID and programme are locked: only the registry can change them (8.2.3). Your old email gets an alert (6.3.7). Threats covered: Spoofing, Tampering, Elevation of Privilege.')}
  <div class="grid2">
    <section class="card"><h2 style="margin-bottom:12px">Locked details</h2><dl class="kv">
      <dt>Name</dt><dd>${esc(u.name)}</dd><dt>${st?'Student ID':'Staff ID'}</dt><dd>${esc(u.idNo)}</dd><dt>${st?'Programme':'School'}</dt><dd>${esc(u.programme)}</dd><dt>Courses</dt><dd>${esc(u.courses.map(c => c+' '+COURSES[c].name).join(', '))}</dd></dl>
      <p class="hint" style="margin-top:12px">Contact the registry if any of these are wrong.</p></section>
    <section class="card"><h2 style="margin-bottom:12px">Contact details</h2>
      <form data-form="profile-save" novalidate>
        <div class="field"><label class="f" for="p-email">Email</label><input class="in" id="p-email" name="email" type="email" maxlength="80" value="${esc(u.email)}" autocomplete="email"></div>
        <div class="field"><label class="f" for="p-phone">Phone</label><input class="in" id="p-phone" name="phone" maxlength="20" value="${esc(u.phone)}" autocomplete="tel"></div>
        <div class="field"><label class="f" for="p-addr">${st?'Home address':'Office'}</label><input class="in" id="p-addr" name="address" maxlength="120" value="${esc(u.address)}"></div>
        ${st ? `<div class="form-grid"><div class="field"><label class="f" for="p-emn">Emergency contact</label><input class="in" id="p-emn" name="emName" maxlength="60" value="${esc(u.emName)}"></div><div class="field"><label class="f" for="p-emp">Emergency phone</label><input class="in" id="p-emp" name="emPhone" maxlength="20" value="${esc(u.emPhone)}"></div></div>` : ''}
        <div class="field"><label class="f" for="p-pw">Current password</label><input class="in" id="p-pw" name="pw" type="password" autocomplete="current-password"><div class="hint">Needed only when you change your email or phone.</div></div>
        <div id="p-err" class="err" role="alert">${esc(state.ui.profileErr)}</div>
        <button class="btn primary" type="submit" style="margin-top:8px">Save changes</button>
      </form></section>
  </div>`;
};

VIEWS.activity = u => {
  const mine = DB.log.filter(e => e.actor===u.username).slice().reverse().slice(0,100);
  return `
  <div class="page-h"><div><h1>Activity log</h1><p>A record of sign-ins and changes on your account. Entries cannot be edited or deleted.</p></div></div>
  ${note('<b>Repudiation.</b> Every important action is logged (ASVS 16.3.1). Each entry carries a fingerprint that includes the one before it, so changing an old entry would break the chain (16.4.2). Failed sign-ins on your username appear here too.')}
  <div class="sub-card"><div class="tw"><table><thead><tr><th>Time</th><th>Event</th><th>Detail</th><th>Result</th><th>Chain fingerprint</th></tr></thead><tbody>
  ${mine.map(e => `<tr><td class="num">${esc(fmtDT(e.ts))}</td><td><b>${esc(e.event)}</b></td><td>${esc(e.detail)}</td><td><span class="chip ${e.result==='ok'?'ok':'bad'}">${e.result==='ok'?'Allowed':'Blocked'}</span></td><td class="mono">${esc(e.hash||'…')}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No activity yet.</td></tr>'}
  </tbody></table></div></div>`;
};

VIEWS.outbox = u => {
  const mails = DB.mail.filter(m => m.to===u.id);
  return `
  <div class="page-h"><div><h1>Demo email outbox</h1><p>This stands in for the email gateway. A real portal would deliver these to your inbox.</p></div></div>
  ${note('<b>Trust boundary TB3 (portal to email gateway).</b> Emails carry only what is needed: a code, or a short alert. They never include message text or grades.')}
  ${mails.length ? mails.map(m => `<div class="sub-card"><div class="course-h"><h3>${esc(m.subject)}</h3><span class="muted">${esc(fmtDT(m.ts))}</span></div><p class="muted">To: ${esc(m.toAddr)}</p><p style="margin-top:8px;white-space:pre-wrap">${esc(m.body)}</p></div>`).join('') : '<p class="muted">No emails have been sent to you yet.</p>'}`;
};

/* ---------- upload pipeline ---------- */
const ALLOWED = ['pdf','docx','zip'];
const MAX_BYTES = 5*1024*1024;
function cleanName(n){ return String(n).split(/[\\/]/).pop().replace(/[^A-Za-z0-9._ ()-]/g,'_').slice(0,80); }
async function runUpload(file, aid){
  const u = state.user, a = DB.assignments.find(x => x.id===aid);
  const steps = [
    {label:'File type is allowed',state:'',detail:''},
    {label:'File size is within 5 MB',state:'',detail:''},
    {label:'File content matches its type',state:'',detail:''},
    {label:'Antivirus scan is clean',state:'',detail:''},
    {label:'Saved with a safe name',state:'',detail:''}
  ];
  const up = {aid, steps, ok:false, receipt:null};
  state.ui.up = up;
  const fail = (i, d) => { steps[i].state='bad'; steps[i].detail=d; logEvent(u.username,'Upload rejected',cleanName(file.name)+': '+d,'blocked'); renderApp(); };
  if(!a || !u.courses.includes(a.course)){ steps[0].state='bad'; steps[0].detail='You are not enrolled in this course'; renderApp(); return; }
  const name = cleanName(file.name), ext = (name.split('.').pop()||'').toLowerCase();
  if(!ALLOWED.includes(ext)) return fail(0, '.'+ext+' files are not allowed. Use PDF, DOCX or ZIP');
  steps[0].state='ok'; steps[0].detail='.'+ext;
  if(file.size > MAX_BYTES) return fail(1, kb(file.size)+' is over the 5 MB limit');
  steps[1].state='ok'; steps[1].detail=kb(file.size);
  const buf = await file.arrayBuffer(), bytes = new Uint8Array(buf);
  const head = Array.from(bytes.slice(0,5));
  const isPdf = head[0]===0x25 && head[1]===0x50 && head[2]===0x44 && head[3]===0x46 && head[4]===0x2D;
  const isZip = head[0]===0x50 && head[1]===0x4B && head[2]===0x03 && head[3]===0x04;
  if((ext==='pdf' && !isPdf) || ((ext==='docx'||ext==='zip') && !isZip)) return fail(2, 'The content does not look like a real .'+ext+' file');
  steps[2].state='ok'; steps[2].detail='Starts like a real .'+ext;
  let text = ''; for(let i=0;i<bytes.length;i+=8192) text += String.fromCharCode.apply(null, bytes.subarray(i,i+8192));
  if(text.indexOf('DEMO-MALWARE-TEST-SIGNATURE') !== -1) return fail(3, 'Test virus signature found. The file was deleted');
  steps[3].state='ok'; steps[3].detail='No threats found';
  const hash = await sha256(buf), now = Date.now(), prev = getSub(aid,u.id);
  const rec = prev || {id:'SUB-'+(1004+DB.subs.length),aid,sid:u.id,versions:0};
  Object.assign(rec,{name,size:file.size,hash,storedAs:'f_'+randHex(4),ts:now,late:now>a.due,scan:'Clean',status:'submitted',mark:null,feedback:''});
  rec.versions++;
  if(!prev) DB.subs.push(rec);
  steps[4].state='ok'; steps[4].detail='Stored as '+rec.storedAs+', not as "'+name+'"';
  up.ok = true; up.receipt = {id:rec.id,ts:now,hash,late:rec.late};
  logEvent(u.username,'Assignment submitted',a.title+' · '+name+' · '+rec.id);
  queueMail(u, 'Submission receipt '+rec.id, 'We received '+name+' for '+a.title+' at '+fmtDT(now)+'.');
  const lec = DB.users.find(x => x.role==='lecturer' && x.courses.includes(a.course));
  if(lec) queueMail(lec, 'New submission for '+a.title, getUser(u.id).name+' submitted work for '+a.course+'.');
  renderApp();
}
function demoFile(kind){
  if(kind==='good') return new File(['%PDF-1.4\n% Demo assignment\n1 0 obj << /Type /Catalog >> endobj\n%%EOF'],'Threat_Model_Report.pdf',{type:'application/pdf'});
  if(kind==='fake') return new File(['This is plain text pretending to be a PDF.'],'report.pdf',{type:'application/pdf'});
  if(kind==='virus') return new File([new Uint8Array([0x50,0x4B,0x03,0x04]),'DEMO-MALWARE-TEST-SIGNATURE harmless test text'],'project_files.zip',{type:'application/zip'});
  if(kind==='big') return new File([new Uint8Array(6*1024*1024)],'huge_report.pdf',{type:'application/pdf'});
  return new File(['MZ demo'],'run_me.exe',{type:'application/octet-stream'});
}

/* ---------- events ---------- */
const FORMS = {
  'login-pw': f => doLoginPw(f),
  'login-mfa': f => doLoginMfa(f),
  'review-save': f => {
    const u = state.user, sub = DB.subs.find(s => s.id===f.dataset.sub), a = sub && DB.assignments.find(x => x.id===sub.aid), err = $('#rv-err');
    if(!sub || !a || u.role!=='lecturer' || !u.courses.includes(a.course)){ err.textContent = 'You cannot mark this work.'; logEvent(u.username,'Marking blocked','Not your course','blocked'); return; }
    const mark = parseFloat(f.mark.value), fb = f.fb.value.trim();
    if(!(mark >= 0 && mark <= a.max)){ err.textContent = 'Enter a mark from 0 to '+a.max+'.'; return; }
    if(fb.length > 500){ err.textContent = 'Feedback is limited to 500 characters.'; return; }
    sub.mark = mark; sub.feedback = fb; sub.status = 'graded';
    const gi = DB.grades.find(g => g.sid===sub.sid && g.ref===a.id); if(gi) gi.score = mark;
    state.ui.reviewing = null;
    logEvent(u.username,'Marked assignment',a.title+' · '+getUser(sub.sid).name+' · '+mark+'/'+a.max);
    queueMail(getUser(sub.sid), 'Your mark for '+a.title, 'Your work has been marked. Sign in to the portal to see the result.');
    toast('Mark saved. The student can see it now.'); renderApp();
  },
  'att-save': f => {
    const u = state.user, c = f.dataset.course;
    if(u.role!=='lecturer' || !u.courses.includes(c)) return;
    let n = 0; studentsOf(c).forEach(s => { const a = DB.att[s.id][c]; a.held++; if(f['p_'+s.id] && f['p_'+s.id].checked){ a.attended++; n++; } });
    state.ui.attOpen = false;
    logEvent(u.username,'Attendance recorded',c+' · '+n+' present');
    toast('Attendance saved for '+c+'.'); renderApp();
  },
  'msg-send': f => {
    const u = state.user, err = $('#m-err');
    const to = getUser(f.to.value), subject = f.subject.value.trim(), body = f.body.value.trim();
    if(!to || !msgPeople(u).some(p => p.id===to.id)){ err.textContent = 'You can only message people on your own courses.'; logEvent(u.username,'Message blocked','Recipient not on your courses','blocked'); return; }
    if(!subject){ err.textContent = 'Add a subject.'; return; }
    if(!body){ err.textContent = 'Write a message.'; return; }
    if(body.length > 1000 || subject.length > 80){ err.textContent = 'Your message is too long.'; return; }
    const recent = DB.msgs.filter(m => m.from===u.id && Date.now()-m.ts < 60000).length;
    if(recent >= 5){ err.textContent = 'You are sending messages too fast. Wait a minute and try again.'; logEvent(u.username,'Message blocked','Sending too fast','blocked'); return; }
    const m = {id:'M'+(DB.msgs.length+1)+randHex(2),from:u.id,to:to.id,course:sharedCourses(u,to)[0],subject,body,ts:Date.now(),read:false};
    DB.msgs.unshift(m);
    state.ui.compose = null; state.ui.msgTab = 'sent'; state.ui.msgOpen = m.id;
    logEvent(u.username,'Message sent','To '+to.name+' · '+subject);
    queueMail(to, 'New message from '+u.name, 'You have a new message about '+m.course+'. Sign in to read it.');
    toast('Message sent. A notification email was queued.'); renderApp();
  },
  'profile-save': async f => {
    const u = state.user, err = $('#p-err');
    const v = {email:f.email.value.trim(), phone:f.phone.value.trim(), address:f.address.value.trim(), emName:f.emName?f.emName.value.trim():u.emName, emPhone:f.emPhone?f.emPhone.value.trim():u.emPhone};
    const bad = m => { state.ui.profileErr = m; err.textContent = m; };
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email) || v.email.length > 80) return bad('Enter a valid email address.');
    if(!/^\+?[0-9][0-9 \-]{6,18}$/.test(v.phone)) return bad('Enter a valid phone number, for example 012-345 6789.');
    if(!v.address || v.address.length > 120) return bad('Enter an address of up to 120 characters.');
    if(u.role==='student' && v.emPhone && !/^\+?[0-9][0-9 \-]{6,18}$/.test(v.emPhone)) return bad('Enter a valid emergency phone number.');
    const sens = v.email !== u.email || v.phone !== u.phone;
    if(sens){
      const h = await sha256(u.salt + f.pw.value);
      if(!f.pw.value || h !== u.hash){ logEvent(u.username,'Profile change blocked','Password check failed','blocked'); return bad('Enter your current password to change your email or phone.'); }
    }
    const oldEmail = u.email, emailChanged = v.email !== u.email;
    Object.assign(u, v);
    state.ui.profileErr = '';
    logEvent(u.username,'Profile updated', sens ? 'Email or phone changed after password check' : 'Contact details changed');
    if(emailChanged) queueMail(u, 'Your email address was changed', 'The email on your portal account was changed. If this was not you, contact the registry.', oldEmail);
    toast('Profile saved.'); renderApp();
  }
};

document.addEventListener('submit', e => {
  const name = e.target.dataset && e.target.dataset.form;
  if(!name) return;
  e.preventDefault();
  if(FORMS[name]) FORMS[name](e.target);
});
document.addEventListener('input', e => {
  if(e.target.id === 'm-body'){ const c = $('#m-count'); if(c) c.textContent = e.target.value.length; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if(t.id === 'teach'){ document.body.classList.toggle('teach', t.checked); return; }
  if(t.type === 'file' && t.dataset.aid && t.files[0]) runUpload(t.files[0], t.dataset.aid);
});
['dragover','dragleave','drop'].forEach(ev => document.addEventListener(ev, e => {
  const d = e.target.closest && e.target.closest('.drop');
  if(!d) return;
  e.preventDefault();
  d.classList.toggle('over', ev === 'dragover');
  if(ev === 'drop' && e.dataTransfer.files[0]) runUpload(e.dataTransfer.files[0], d.id.replace('drop-',''));
}));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if(!b) return;
  const act = b.dataset.act, u = state.user, ui = state.ui;
  switch(act){
    case 'fill': { const a = $('#lg-user'), p = $('#lg-pass'); if(a && p){ a.value = b.dataset.u; p.value = b.dataset.p; p.focus(); } break; }
    case 'resend': { const L = state.login, usr = getUser(L.pending); L.challenge = {code:randCode(),exp:Date.now()+5*60000,tries:0,used:false}; queueMail(usr,'Your Meridian sign-in code',L.challenge.code); logEvent(usr.username,'Sign-in code resent','Earlier code is no longer valid'); L.msg='A new code was sent. The old one no longer works.'; L.kind=''; renderLogin(); break; }
    case 'mfa-cancel': { const L = state.login; L.step='password'; L.pending=null; L.challenge=null; L.msg=''; renderLogin(); break; }
    case 'logout': logout(); break;
    case 'nav': ui.msgOpen = null; ui.compose = null; ui.reviewing = null; ui.attOpen = false; state.view = b.dataset.view; renderApp(); $('#main').focus(); break;
    case 'goto-upload': state.view = 'assignments'; ui.openUpload = b.dataset.aid; ui.up = null; renderApp(); break;
    case 'goto-review': state.view = 'assignments'; ui.reviewing = b.dataset.sub; renderApp(); break;
    case 'upload-toggle': ui.openUpload = ui.openUpload === b.dataset.aid ? null : b.dataset.aid; ui.up = null; renderApp(); break;
    case 'demo-file': runUpload(demoFile(b.dataset.kind), b.dataset.aid); break;
    case 'review-open': ui.reviewing = b.dataset.sub; renderApp(); break;
    case 'review-close': ui.reviewing = null; renderApp(); break;
    case 'course': ui.course = b.dataset.course; ui.attOpen = false; renderApp(); break;
    case 'att-open': ui.attOpen = true; renderApp(); break;
    case 'att-close': ui.attOpen = false; renderApp(); break;
    case 'msg-tab': ui.msgTab = b.dataset.tab; ui.msgOpen = null; ui.compose = null; renderApp(); break;
    case 'msg-open': { const m = DB.msgs.find(x => x.id===b.dataset.id); if(m && (m.to===u.id || m.from===u.id)){ ui.msgOpen = m.id; ui.compose = null; if(m.to===u.id) m.read = true; renderApp(); } break; }
    case 'msg-new': ui.compose = {to:null,subject:''}; ui.msgOpen = null; renderApp(); break;
    case 'msg-cancel': ui.compose = null; renderApp(); break;
    case 'msg-reply': { const m = DB.msgs.find(x => x.id===b.dataset.id); if(m && m.to===u.id){ ui.compose = {to:m.from,subject:/^Re: /.test(m.subject)?m.subject:'Re: '+m.subject}; renderApp(); } break; }
  }
});

initData().then(renderLogin);
})();
