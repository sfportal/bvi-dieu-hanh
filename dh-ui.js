// Trang Điều hành (#dieu-hanh, nhóm Đơn vị): Tuần này, Việc lớn, Mã vùng trồng, Sales, Quy định. Logic ở dh-core.js.
// Việc lớn: docs col "goals"; việc gắn vào: col "goal_links" (id = mã việc); tiền đã thu: claims.paid. Team, quy định, số ngày dự báo: sales_settings key "teams", "rules", "mvt_days" (owner ghi).
// Dữ liệu: mvt_state, mvt_logs (supabase/tien-do-ma.sql), job_tasks, docs col "claims" (thêm stage, nextOn, nextAct, value, src, hist), docs col "daily".
(function(){
"use strict";
const CSS=`.dx h2{font-size:18px;margin:22px 0 8px}.dx h3{font-size:15px;margin:0 0 3px}.dx p{margin:0 0 6px}.dx .xc{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:8px 0;min-width:0;overflow-wrap:anywhere}
.dx .xr{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.dx .xs{justify-content:space-between}.dx .x2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.dx .x2 .xc{margin:0}
.dx .xt{display:flex;gap:4px;overflow-x:auto;border-bottom:1px solid var(--line);margin-bottom:6px}.dx .xt button{flex:none;border:0;background:none;color:var(--muted);font:inherit;font-weight:600;padding:10px 12px;min-height:44px;border-bottom:3px solid transparent;cursor:pointer}.dx .xt button[aria-selected=true]{color:var(--brand);border-color:var(--brand)}
.dx .xb{border:1px solid var(--line);background:var(--surface);color:inherit;border-radius:9px;min-height:42px;padding:7px 12px;font:inherit;font-weight:600;cursor:pointer;text-align:left}.dx .xb.pri,.dx .xb[aria-pressed=true]{background:var(--brand);border-color:var(--brand);color:var(--brand-ink)}.dx .xb:disabled{opacity:.5;cursor:default}
.dx .xg{display:inline-block;border-radius:6px;padding:1px 7px;font-size:12px;font-weight:600;background:var(--chip);white-space:nowrap}.dx .xg.r{color:var(--bad)}.dx .xg.y{color:var(--warn)}.dx .xg.g{color:var(--good)}
.dx .x6{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}.dx .x6 .xb{font-weight:500;font-size:13px;min-height:78px;padding:9px;overflow-wrap:anywhere}.dx .x6 b{display:block;font-size:24px;line-height:1.15}
.dx .pp{display:grid;grid-template-columns:minmax(0,1.3fr) repeat(5,minmax(0,1fr));gap:8px;padding:8px 0;border-top:1px solid var(--line);font-size:14px;align-items:center}.dx .pp.ph{border:0;color:var(--muted);font-size:12px}.dx .pp b{font-size:16px}.dx .pd{margin:0;border:0;padding:0}.dx .pd>summary{list-style:none;cursor:pointer}.dx .pd>summary::-webkit-details-marker{display:none}.dx .pd>summary{color:inherit;font-weight:400;line-height:inherit}.dx .pd>summary>:first-child{color:var(--brand);font-weight:600}.dx .pd>summary>:first-child:after{content:" ▾";font-size:12px}.dx .pd[open]>summary>:first-child:after{content:" ▴"}.dx .pb{padding:2px 0 12px}.dx .pb p{margin:4px 0;font-size:14px}.dx .pb a{color:inherit;text-decoration:none}
.dx .xw{display:grid;grid-template-columns:86px repeat(7,minmax(0,1fr));gap:5px}.dx .xw>div{background:var(--surface);border:1px solid var(--line);border-radius:9px;padding:7px;font-size:13px;min-width:0;overflow-wrap:anywhere}.dx .xw .xw-h{background:none;border:0;padding:2px 7px;color:var(--muted);font-weight:600}.dx .xw .xw-n{font-weight:700}.dx .xw .xw-e{background:none;border-style:dashed}.dx .xw .xw-t{border-color:var(--brand)}.dx .xw .xw-mo{display:none}.dx .xw a{color:inherit;text-decoration:none}.dx .xw a:hover{text-decoration:underline}
.dx .u{display:grid;grid-template-columns:minmax(0,2.1fr) minmax(0,1.4fr) minmax(0,1.7fr) minmax(0,1.3fr);gap:10px;width:100%;text-align:left;border:0;border-top:1px solid var(--line);background:none;color:inherit;font:inherit;font-size:14px;padding:10px 0;cursor:pointer;overflow-wrap:anywhere}.dx .u:first-child{border:0}
.dx .sb{display:flex;gap:3px;margin:4px 0 8px}.dx .sb i{flex:1;height:7px;border-radius:3px;background:var(--line)}.dx .sb i.d{background:var(--brand)}.dx .sb i.n{background:var(--warn)}
.dx input:not([type=file]):not([type=checkbox]),.dx select{font:inherit;font-size:16px;min-height:42px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:inherit;padding:6px 9px;max-width:100%}.dx summary{cursor:pointer;color:var(--brand);font-weight:600;min-height:30px;line-height:30px}
.dx .fl{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;gap:3px;font-size:13px;color:var(--muted)}
.dxt{position:fixed;left:50%;bottom:86px;transform:translateX(-50%);background:#17201a;color:#fff;border-radius:12px;padding:8px 16px;display:flex;gap:12px;align-items:center;width:max-content;max-width:92vw;font-size:14px;z-index:60}.dxt button{background:none;border:0;color:#9be0b9;font:inherit;font-weight:700;min-height:40px;cursor:pointer}
.dx .bar{height:9px;border-radius:5px;background:var(--line);overflow:hidden;margin:6px 0}.dx .bar i{display:block;height:100%;background:var(--brand)}.dx .fm{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;align-items:end}.dx .fm .w{grid-column:1/-1}.dx .fm input:not([type=checkbox]),.dx .fm select,.dx textarea{width:100%}.dx textarea{font:inherit;font-size:16px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:inherit;padding:8px 9px}.dx .tm{display:grid;grid-template-columns:minmax(0,1.4fr) repeat(5,minmax(0,1fr));gap:8px;padding:8px 0;border-top:1px solid var(--line);font-size:14px}.dx .tm:first-child{border:0;color:var(--muted);font-size:12px}.dx .xt .s{display:none}
@media(max-width:820px){.dx .xt{gap:0;justify-content:space-between}.dx .xt button{padding:10px 5px;font-size:14px}.dx .xt .l{display:none}.dx .xt .s{display:inline}.dx .x6{grid-template-columns:repeat(3,minmax(0,1fr))}.dx .x2{grid-template-columns:minmax(0,1fr)}.dx .xw{display:block}.dx .xw .xw-h,.dx .xw .xw-e{display:none}.dx .xw>div{margin-bottom:5px}.dx .xw .xw-n{background:none;border:0;padding:12px 2px 2px;font-size:16px}.dx .xw .xw-mo{display:block;margin:0 2px 6px}.dx .xw [data-d]::before{content:attr(data-d);font-weight:700;color:var(--muted);display:block}
.dx .u{grid-template-columns:minmax(0,1fr);gap:2px}.dx .pp{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.dx .pp>:first-child{grid-column:1/-1;font-weight:700}.dx .pp.ph{font-size:11px}.dx .pp.ph>:first-child{display:none}}`;
const D=window.DH, esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const WD=["T2","T3","T4","T5","T6","T7","CN"], TABS=[["tuan","Tuần này","Tuần"],["viec","Việc lớn","Việc lớn"],["mvt","Mã vùng trồng","Mã"],["sales","Sales","Sales"]];
const TKEY={tuan:1,viec:1,mvt:1,sales:1};
const RULES="1. Xong việc nào ghi việc đó trong ngày, ở trang Công việc đơn vị.\n2. Mã vùng trồng, khách hàng luôn có ngày cho bước kế tiếp. Chưa hẹn được thì chọn Chưa hẹn được.\n3. Mỗi việc có hạn và kết quả cần đạt. Việc dài hơn 2 ngày thì chia việc con.\n4. Việc phục vụ mục tiêu chung thì gắn vào Việc lớn của công ty.\n5. Vướng thì chọn đúng chỗ vướng ngay hôm đó. Cần quản lý quyết thì quản lý trả lời trong ngày làm việc kế tiếp.\n6. Đi thực địa phải có ảnh và vị trí. Không ghi số điện thoại, CCCD của nông hộ.\n7. Thu tiền thì ghi số tiền trong ngày thu.\n8. Thêm khách mới thì ghi luôn nguồn khách.\n9. Thứ Hai hằng tuần xem lại mục Tuần này: việc trễ, mã đứng yên, việc lớn có nguy cơ trễ.";
let O=null, SB=null, ME=null, MGR=false, ROOT=null, LOADED=false, LOADING=false, ERR="", AT="";
let T=[], ST={}, LG=[], FU=[], U=[], PF={}, PIDS={}, DAYS=D.DAYS, TD=D.vnDay();
let CT={}, CTL=false, fo="", foS="", LQ=null;
let TEAMS=[], RU={}, team="", fm=null, openG;
let tab="", wk=0, fs=null, own="", open=null, q={}, sending=false;
const Q0=()=>({mode:"u",u:"",c:"",r:"",v:"",d:"",act:"",note:"",files:[],gps:null,amt:"",full:"1"});
const nm=id=>(PF[id]||{}).name||"", pidOf=p=>PIDS[p]||null;
const claims=()=>Object.entries(O.claims()||{}).map(([id,c])=>({...c,id}));
// mau: dữ liệu mẫu, chỉ owner và quản lý thấy
const goals=()=>Object.entries(O.goals()||{}).map(([id,g])=>({...g,id})).filter(g=>MGR||!g.mau).sort((a,b)=>(a.closed?1:0)-(b.closed?1:0)||(a.due||"9").localeCompare(b.due||"9"));
const inT=pid=>{ if(!team) return true; const t=TEAMS.find(x=>x.id===team); return !t||t.m.includes(pid); };
const staff=()=>Object.values(PF).filter(p=>p.active!==false&&["manager","staff"].includes(p.role)).sort((a,b)=>String(a.name).localeCompare(String(b.name),"vi"));
// ai phải báo cáo: chỉ những người này vào bảng thống kê; chưa chọn ai thì tính mọi nhân sự
const reps=()=>(O.reps&&O.reps())||[], isRep=id=>!reps().length||reps().includes(id);
const errT=e=>{ const m=String((e&&e.message)||e||""); return /mvt_|schema cache/i.test(m)?"Máy chủ chưa bật phần tiến độ mã (cần chạy supabase/tien-do-ma.sql).":/fetch|network/i.test(m)?"Mất mạng, thử lại.":m||"Lỗi mạng"; };
const money=n=>n?(+n).toLocaleString("vi-VN")+" triệu":"";

// Liên hệ của khách: SĐT, Zalo, email ở bảng crm_contacts (supabase/khach-lien-he.sql), máy chủ chỉ trả cho người giữ khách và quản lý.
// Chưa có bảng (bản xem thử) thì lưu trong trình duyệt của máy này, không gửi lên máy chủ.
const CTK=()=>"dhCrm_"+ME.id;
async function loadCt(){ CT={}; const r=await SB.from("crm_contacts").select("claim_id,phone,zalo,email"); CTL=!!r.error; if(CTL){ if(!/crm_contacts|schema cache|does not exist/i.test(r.error.message||"")) return; try{ CT=JSON.parse(localStorage.getItem(CTK())||"{}"); }catch(e){} } else (r.data||[]).forEach(x=>CT[x.claim_id]=x); }
async function saveCt(id,v){ if(O.ro){ tst(O.ro); return false; } if(CTL){ CT[id]=v; localStorage.setItem(CTK(),JSON.stringify(CT)); return true; } const r=await SB.from("crm_contacts").upsert({claim_id:id,...v,updated_at:new Date().toISOString()}); if(r.error){ tst("Chưa lưu được liên hệ: "+errT(r.error)); return false; } CT[id]={claim_id:id,...v}; return true; }
// ---------- đọc ----------
async function all(t,cols,f){ const o=[]; for(let i=0;;i+=1000){ let x=SB.from(t).select(cols); if(f) x=f(x); const {data,error}=await x.order("id").range(i,i+999); if(error) throw error; o.push(...data); if(data.length<1000) return o; } }
async function units(){
 if(MGR){ const {data}=await SB.auth.getSession(); const r=await fetch(O.url+"/functions/v1/api/fb",{method:"POST",headers:{"Content-Type":"application/json",apikey:O.key,Authorization:"Bearer "+(data.session?.access_token||"")},body:"{}"}).then(r=>r.json()).catch(()=>null);
  if(r&&!r.error&&r.units) return r.units.map(u=>({id:u.id,name:u.name||u.id,code:u.code||"",k:String(u.vendor||"").replace(/^Công ty /,""),ha:(u.areaM2||0)/1e4,note:((r.notes||{})[u.id]||{}).note||""})); }
 const r=await SB.rpc("job_fb_units"); if(r.error) throw r.error; return (r.data||[]).map(u=>({id:u.id,name:u.name||u.id,code:u.code||"",k:"",ha:0,note:""})); }
async function load(){
 const [ppl,tasks,st,lg,fu,days,prof]=await Promise.all([SB.rpc("job_people"),all("job_tasks","*"),SB.from("mvt_state").select("*"),all("mvt_logs","id,unit_id,by,at,kind,result,block,note,next_on,next_act,photos,patch,from_stage,to_stage",x=>x.gte("at",D.add(D.vnDay(),-180)+"T00:00:00Z")),units(),SB.from("sales_settings").select("key,value").in("key",["mvt_days","teams","rules"]),SB.from("profiles").select("id,name,role,active,person_id")]);
 if(ppl.error) throw ppl.error; if(st.error) throw st.error;
 PF={}; (prof.data||[]).forEach(p=>PF[p.id]={...p}); (ppl.data||[]).forEach(p=>PF[p.id]={active:true,...PF[p.id],id:p.id,name:p.name,role:p.role});
 PIDS={}; Object.values(PF).forEach(p=>{ if(p.person_id) PIDS[p.person_id]=p.id; });
 // nhân viên không đọc được tài khoản người khác: ghép theo tên nhân sự
 Object.entries(O.people()||{}).forEach(([k,p])=>{ if(!PIDS[k]){ const x=Object.values(PF).find(y=>y.active!==false&&D.norm(y.name)===D.norm(p.name)); if(x) PIDS[k]=x.id; } });
 T=tasks; ST={}; (st.data||[]).forEach(s=>ST[s.unit_id]=s); LG=lg; FU=fu; const sv={}; (days.data||[]).forEach(r=>sv[r.key]=r.value||{}); if(Array.isArray(sv.mvt_days?.d)) DAYS=sv.mvt_days.d; TEAMS=Array.isArray(sv.teams?.l)?sv.teams.l:[]; RU=sv.rules||{}; if(!TEAMS.some(t=>t.id===team)) team="";
 await loadCt();
 TD=D.vnDay(); AT=new Date(Date.now()+7*36e5).toISOString().slice(11,16); mk(); }
function mk(){ const by=D.linkTasks(T,FU);
 U=FU.map(f=>{ const s=ST[f.id]||{}, j=by[f.id]||[], ev=[], code=f.code, stg=D.stageOf(code,s.stage);
  if(s.last_on) ev.push([s.last_on,s.last_note||"Có ghi nhận"]);
  LG.filter(l=>l.unit_id===f.id&&l.kind==="report").forEach(l=>{ if(D.vnDay(l.at)!==s.last_on||l.note!==s.last_note) ev.push([D.vnDay(l.at),D.lab(D.RES,l.result)+(l.note?". "+l.note:"")]); });
  j.forEach(t=>{ if(t.status==="done"&&t.done_at) ev.push([D.vnDay(t.done_at),"Xong: "+t.title]); else if(t.last_report_at&&t.status!=="cancel") ev.push([D.vnDay(t.last_report_at),"Có báo cáo: "+t.title]); });
  ev.sort((a,b)=>b[0].localeCompare(a[0]));
  // chưa đặt ngày ở đây thì lấy hạn của việc đang mở gắn với vùng
  const o=j.filter(D.live).sort((a,b)=>(a.due_on||"9").localeCompare(b.due_on||"9"))[0], jn=!s.next_on&&o;
  return {...f,s:stg,ok:!!s.confirmed||stg>=5,neu:!ST[f.id],since:s.stage_since,owner:s.owner_id||(o?o.assignee_id:null),job:!!jn,next:s.next_on||(jn?o.due_on:null)||"",act:s.next_act||(jn?o.title:"")||"",block:s.block||"",last:ev[0]?ev[0][0]:"",ev}; }); }
const slow=u=>u.s<5&&(D.idle(u.last,TD)===null||D.idle(u.last,TD)>=D.SLOW)&&!(u.next&&u.next>=TD);
const data=()=>({today:TD,tasks:T,units:U,logs:LG,claims:claims(),links:O.links()||{},days:DAYS,pidOf,daily:Object.values(O.daily()||{}).map(x=>({pid:pidOf(x.person),date:x.date||""}))});
const opps=()=>claims().filter(c=>D.oppOpen(c,TD));
const oppN=c=>{ const n=D.mask(c.name).replace(/\s*\(số đã che\)/g,"").trim()||"Khách chưa có tên"; return n.length>70?n.slice(0,n.lastIndexOf(" ",70)>20?n.lastIndexOf(" ",70):70)+"…":n; };
const due=(d,t)=>(d?'<span class="xg '+(d<TD?'r':d===TD?'y':'g')+'">'+(d<TD?'Trễ, hẹn ':d===TD?'Hôm nay ':'')+D.dm(d)+'</span>':'<span class="xg r">Chưa có ngày</span>')+(t?' '+esc(D.mask(t)):'');

// ---------- vẽ ----------
const V={
tuan(){ const st=D.add(D.monday(TD),wk*7), dt=data(), W=D.week(st,dt), UT=U.filter(u=>inT(u.owner)), TT=T.filter(t=>inT(t.assignee_id)), act=UT.filter(u=>u.s<5), nod=act.filter(u=>!u.next), sl=UT.filter(slow), op=opps().filter(c=>inT(pidOf(c.person))), od=op.filter(c=>!c.nextOn||c.nextOn<TD), qq=UT.filter(u=>u.s<6&&u.block==="quyet"), GR=goals().filter(g=>!g.closed&&!g.mau).map(g=>[g,D.goal(g,dt)]).filter(([g,r])=>r.st==="late"||r.st==="risk");
 const late=TT.filter(t=>!t.parent_id&&D.live(t)&&t.due_on&&t.due_on<TD), auto=TT.filter(t=>t.auto_cancel&&t.status==="cancel"&&!t.parent_id&&t.due_on&&t.due_on>=TD), over=UT.filter(u=>!u.job&&u.s<6&&u.next&&u.next<TD);
 const all0=MGR&&reps().length?staff().filter(p=>isRep(p.id)).map(p=>p.id):MGR?staff().map(p=>p.id).concat(W[ME.id]&&!staff().some(p=>p.id===ME.id)?[ME.id]:[]):[ME.id], ids=all0.filter(inT), card=(h,s,b)=>'<div class="xc"><h3>'+h+'</h3><div class="sub">'+s+'</div>'+(b?'<div style="margin-top:8px">'+b+'</div>':'')+'</div>';
 const taskL=(L,l,c)=>L.map(t=>'<p><span class="xg '+c+'">'+l+' '+D.dm(t.due_on)+'</span> <a href="#viec-fb" data-job="'+esc(t.id)+'">'+esc(D.mask(t.title))+'</a> <span class="sub">'+esc(nm(t.assignee_id))+'</span></p>').join("");
 let h='';
 if(MGR){ h+='<h2>Cần xử lý</h2><div class="x2">'
  +(qq.length?card(qq.length+' mã đang chờ quản lý quyết',qq.slice(0,4).map(u=>esc(D.short(u.name))).join(", ")+'.','<button class="xb pri" data-fs="quyet">Xem và quyết</button>'):'')
  +(GR.length?card(GR.length+' việc lớn có nguy cơ trễ',GR.slice(0,3).map(([g])=>esc(g.name)).join(", ")+'.','<button class="xb" data-tab="viec">Xem việc lớn</button>'):'')
  +card(nod.length+' mã chưa có ngày cho bước kế tiếp','Trên '+act.length+' mã chưa có mã nội địa. Không có ngày thì dự báo chỉ là tạm tính.','<button class="xb'+(qq.length?'':' pri')+'" data-fs="nod">Xem và đặt ngày</button>')
  +card(sl.length+' mã đứng yên từ '+D.SLOW+' ngày',sl.length?'Lâu nhất: '+esc([...sl].sort((a,b)=>(a.last||"").localeCompare(b.last||"")).slice(0,3).map(u=>D.short(u.name)).join(", "))+'.':'Không có mã nào.',sl.length?'<button class="xb" data-fs="slow">Lọc mã đứng yên</button>':'')
  +card(od.length+' cơ hội bán hàng chưa có ngày hoặc trễ hẹn','Trên '+op.length+' cơ hội đang theo.','<button class="xb" data-tab="sales">Xem sales</button>')
  +card((late.length+over.length)+' việc, mã trễ hẹn'+(auto.length?', '+auto.length+' việc bị tự hủy':''),'','<details><summary>Xem danh sách</summary>'+over.map(u=>'<p><span class="xg r">Trễ '+D.dm(u.next)+'</span> '+esc(D.short(u.name))+' <span class="sub">'+esc(nm(u.owner)||"chưa giao")+'</span></p>').join("")+taskL(late,"Trễ","r")+taskL(auto,"Tự hủy, hạn","y")+'</details>')+'</div>'; }
 h+='<div class="xr xs"><h2>Tuần '+D.dm(st)+' đến '+D.dm(D.add(st,6))+(wk===0?' (tuần này)':'')+'</h2><div class="xr"><button class="xb" data-wk="-1">Tuần trước</button>'+(wk?'<button class="xb" data-wk="0">Tuần này</button>':'')+'<button class="xb" data-wk="1">Tuần sau</button></div></div>';
 if(MGR&&TEAMS.length&&!team) h+=teamSum(st,dt,W);
 h+='<div class="xc"><div class="pp ph"><span>Người</span><span>Lên bước</span><span>Việc xong</span><span>Đúng hạn</span><span>Đang trễ</span><span>Báo cáo ngày</span></div>'+D.people(ids,st,dt,W).map(p=>'<details class="pd"><summary class="pp"><span>'+esc(nm(p.id))+'</span><b>'+p.up+'</b><span>'+p.done+'</span><span>'+(p.due?p.on+'/'+p.due:'–')+'</span><span>'+(p.late?'<span class="xg r">'+p.late+'</span>':0)+'</span><span>'+repTx(p.rep,st)+'</span></summary>'+pRes(p.id,W[p.id]||{},st)+'</details>').join("")+'</div>'
  +outBox(st,dt,W)
  +'<details><summary>Cách đọc bảng này</summary><p class="sub">Lên bước: số lần đưa mã hoặc khách sang bước mới trong tuần, là số quan trọng nhất. Đúng hạn chỉ tính việc có hạn. Đang trễ là tình trạng hôm nay. Báo cáo ngày: số ngày đã gửi Báo cáo nhanh trên số ngày làm việc đã qua (thứ 2 đến thứ 7, hôm nay chỉ tính khi đã gửi). Bấm vào tên để xem từng kết quả. Không so người theo số việc, vì có việc nhỏ và việc lớn.</p></details>';
 h+='<div class="xw" style="margin-top:8px"><div class="xw-h"></div>'+WD.map((w,i)=>'<div class="xw-h">'+w+' '+D.dm(D.add(st,i))+'</div>').join("")+ids.map(p=>'<div class="xw-n">'+esc(nm(p)||"Người khác")+'</div>'+(W[p]?'':'<p class="sub xw-mo">Chưa có ghi nhận trong tuần.</p>')+WD.map((w,i)=>{ const d=D.add(st,i), L=(W[p]||{})[d]; return '<div class="'+(L?'':'xw-e')+(d===TD?' xw-t':'')+'" data-d="'+w+' '+D.dm(d)+'">'+(L?cell(L):'')+'</div>'; }).join("")).join("")+'</div>'+etaBox()+(ME.role==="owner"?teamBox():'');
 return h; },
viec(){ return vGoals(); },
quy(){ return vRules(); },
mvt(){ const F={slow,nod:u=>u.s<5&&!u.next,quyet:u=>u.s<6&&u.block==="quyet",cf:u=>!u.ok&&u.s<5}, FL={slow:"đứng yên",nod:"chưa có ngày",quyet:"chờ quản lý quyết",cf:"chưa xác nhận bước"};
 const U=UALL().filter(u=>inT(u.owner)); let X=U.filter(u=>(fs===null||(F[fs]?F[fs](u):u.s===fs))&&(!own||(own==="-"?!u.owner:u.owner===own))).sort((a,b)=>a.s-b.s||String(a.last).localeCompare(String(b.last))); const ncf=U.filter(F.cf).length, ha=Math.round(U.reduce((a,u)=>a+u.ha,0));
 const who=[...new Set(U.map(u=>u.owner).filter(Boolean))];
 return '<h2>'+U.length+' mã'+(ha?', '+ha.toLocaleString("vi-VN")+' ha':'')+' đang ở đâu</h2><div class="x6">'+[0,1,2,3,4,5].map(i=>'<button class="xb" data-fs="'+i+'" aria-pressed="'+(fs===i)+'"><b>'+U.filter(u=>u.s===i).length+'</b>'+D.ST[i]+'</button>').join("")+'</div>'
  +'<div class="xr" style="margin:10px 0"><button class="xb" data-fs="6" aria-pressed="'+(fs===6)+'">Đã có mã ('+U.filter(u=>u.s===6).length+')</button>'+(MGR&&ncf?'<button class="xb" data-fs="cf" aria-pressed="'+(fs==="cf")+'">Chưa xác nhận bước ('+ncf+')</button>':'')+'<select data-own aria-label="Lọc theo người phụ trách"><option value="">Mọi người phụ trách</option><option value="-"'+(own==="-"?' selected':'')+'>Chưa giao</option>'+who.map(i=>'<option value="'+i+'"'+(own===i?' selected':'')+'>'+esc(nm(i))+'</option>').join("")+'</select>'+(fs!==null||own?'<button class="xb" data-fs="x">Bỏ lọc</button><span class="sub">'+X.length+' mã'+(FL[fs]?' '+FL[fs]:'')+'</span>':'')+'</div>'
  +(MGR&&fs==="cf"?'<p class="sub">Bước của các mã này được xếp từ ghi chú ngày 27/12. Mở từng mã, chọn lại nếu sai rồi bấm Đúng bước này.</p>':'')
  +'<div class="xc">'+(X.map(u=>'<button class="u" data-u="'+esc(u.id)+'" aria-expanded="'+(open===u.id)+'"><span><b>'+esc(D.short(u.name))+'</b>'+(u.neu?' <span class="xg y">Mới</span>':!u.ok&&u.s<5?' <span class="xg y">Chưa xác nhận</span>':'')+(u.block&&u.s<6?' <span class="xg r">'+esc(D.lab(D.BLOCK,u.block))+'</span>':'')+'<br><span class="sub">'+esc([u.k,u.ha?u.ha.toFixed(1).replace(".",",")+" ha":"",nm(u.owner)||(u.s<6?"Chưa giao":"")].filter(Boolean).join(" · "))+'</span></span><span>'+D.ST[u.s]+(D.WAIT[u.s]?'<br><span class="sub">Đang chờ: '+D.WAIT[u.s]+'</span>':'')+'</span><span>'+(u.s<6?due(u.next,u.act):'')+'</span><span>'+fcT(u)+'<br><span class="sub">'+lastT(u)+'</span></span></button>'+(open===u.id?det(u):'')).join("")||'<div class="sub">Không có mã nào khớp.</div>')+'</div>'
  +'<details><summary>Cách dự báo ngày có mã nội địa</summary><p class="sub">Cộng số ngày nhanh và chậm của các bước còn lại, tính từ hôm nay. Đây là số tạm đặt, chưa phải số đo thật. Khoảng ngày đi qua kỳ nghỉ Tết 04/02 đến 10/02 được cộng 7 ngày.</p>'+DAYS.map((d,i)=>'<div class="xr xs" style="padding:3px 0"><span style="flex:1 1 140px">'+D.ST[i]+'</span>'+(ME.role==="owner"?'<span class="xr"><input type="number" min="0" max="365" aria-label="'+D.ST[i]+', số ngày nhanh" data-k="'+i+',0" value="'+d[0]+'" style="width:76px"> đến <input type="number" min="0" max="365" aria-label="'+D.ST[i]+', số ngày chậm" data-k="'+i+',1" value="'+d[1]+'" style="width:76px"> ngày</span>':'<span>'+d[0]+' đến '+d[1]+' ngày</span>')+'</div>').join("")+'</details>'; },
sales(){ const claims=()=>CALL().filter(c=>inT(pidOf(c.person))), L=opps().filter(c=>inT(pidOf(c.person))).sort((a,b)=>(a.nextOn||"0").localeCompare(b.nextOn||"0")), end=claims().filter(c=>c.lost||c.stage===4), has=L.filter(c=>c.nextOn&&c.nextOn>=TD).length, qt=L.filter(c=>c.stage===2).length, val=L.reduce((a,c)=>a+(+c.value||0),0), src={}; claims().forEach(c=>{ const k=c.src||"Chưa ghi nguồn"; src[k]=(src[k]||0)+1; });
 const k=(n,t,c)=>'<div class="xb" style="cursor:default"><b'+(c?' style="color:var(--bad)"':'')+'>'+n+'</b>'+t+'</div>';
 return '<h2>Kế hoạch sales</h2><div class="x6">'+k(L.length,"Cơ hội đang theo")+k(has,"Có ngày hẹn")+k(L.length-has,"Chưa có ngày, trễ",L.length-has)+k(qt,"Báo giá đang chờ")+k(val?val.toLocaleString("vi-VN"):"–","Giá trị dự kiến (triệu)")+k(D.paidAll(claims(),TD.slice(0,7)+"-01").toLocaleString("vi-VN"),"Đã thu tháng này (triệu)")+'</div>'
  +'<div class="xr xs" style="margin-top:12px"><h2 style="margin:0">Cơ hội đang theo</h2><button class="xb pri" data-newc>+ Thêm khách</button></div>'
  +'<div class="xr" style="margin:10px 0">'+FO.map(([v,l,f])=>{ const n=L.filter(f).length; return '<button class="xb" data-fo="'+v+'" aria-pressed="'+(fo===v)+'">'+l+' ('+n+')</button>'; }).join("")+(L.length>8?'<input type="search" data-fos aria-label="Tìm khách" placeholder="Tìm khách" value="'+esc(foS)+'">':'')+'</div>'
  +(L.filter(c=>(FO.find(x=>x[0]===fo)||FO[0])[2](c)&&(!foS||D.norm([c.name,c.org,c.cname].join(" ")).includes(D.norm(foS)))).map(c=>{ const mine=MGR||pidOf(c.person)===ME.id; return '<div class="xc" data-c="'+esc(c.id)+'"><div class="xr xs"><h3>'+esc(oppN(c))+'</h3><span class="xg">'+D.SS[c.stage||0]+'</span></div><div class="sb">'+[0,1,2,3,4].map(i=>'<i class="'+(i<(c.stage||0)?'d':i===(c.stage||0)?'n':'')+'"></i>').join("")+'</div><div>'+due(c.nextOn,c.nextAct)+'</div>'
    +ctLine(c,mine)+lastNote(c)+'<div class="sub">'+esc([nm(pidOf(c.person))||"Chưa rõ người theo",c.svc&&D.mask(c.svc),c.value&&"Dự kiến "+money(c.value),D.paid(c)&&"Đã thu "+money(D.paid(c)),c.src&&"Nguồn: "+c.src,"Giữ đến "+D.dm(c.until)].filter(Boolean).join(" · "))+'</div>'
    +'<div class="xr" style="margin-top:8px">'+(mine?'<button class="xb pri" data-gc="'+esc(c.id)+'" aria-expanded="'+(q.c===c.id&&!!q.inl)+'">'+(q.c===c.id&&q.inl?'Đóng':'Ghi liên hệ')+'</button>':'')+'<button class="xb" data-a="nt" data-id="'+esc(c.id)+'" aria-expanded="'+(openN===c.id)+'">Ghi chú, lịch sử ('+(notes(c.id).length+(c.hist||[]).length+(c.note?1:0))+')</button>'+(mine?'<button class="xb" data-a="ce" data-id="'+esc(c.id)+'">Thông tin</button>':'')+'</div>'
    +(mine&&q.c===c.id&&q.inl?'<div style="margin-top:8px">'+cForm()+sendBtn()+'</div>':'')+(fm&&fm.k==="ct"&&fm.id===c.id?ctForm():'')+(openN===c.id?noteBox(c):'')+'</div>'; }).join("")||'<div class="xc sub">'+(L.length?'Không có khách nào khớp.':'Chưa có cơ hội nào. Bấm Thêm khách để ghi khách đầu tiên.')+'</div>')
  +paidBox(claims())
  +(MGR?'<h2>Nguồn khách</h2><div class="xc">'+(Object.entries(src).sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<div class="xr xs" style="padding:2px 0"><span>'+esc(k)+'</span><b>'+n+'</b></div>').join("")||'<span class="sub">Chưa có khách.</span>')+'</div>':'')
  +(end.length?'<details><summary>Đã thu tiền hoặc dừng ('+end.length+')</summary>'+end.map(c=>'<p>'+esc(oppN(c))+' <span class="xg '+(c.lost?'':'g')+'">'+(c.lost?'Dừng':'Đã thu '+(money(D.paid(c))||'tiền'))+'</span></p>').join("")+'</details>':''); }};
// ghi kết quả một mã vùng trồng: mở ngay dưới mã đó, hoặc trong khung ở trang Công việc đơn vị
function uForm(u){ const ok=okQ();
 return '<h3>Kết quả</h3>'+bq("r",D.RES.map(x=>x[0]==="done"?[x[0],"Xong "+D.ST[u.s].toLowerCase()]:x))+'<h3 style="margin-top:12px">Vướng ở đâu</h3>'+bq("v",D.BLOCK.map(x=>[x[0]||"-",x[1]]))+(endQ()?'':dayBox())
  +'<label class="fl" style="margin-top:12px">Ghi thêm nếu cần<input type="text" maxlength="300" data-qn value="'+esc(q.note)+'" placeholder="Không ghi số điện thoại, CCCD"></label>'+(O.org==="bvi"?'<div class="xr" style="margin-top:8px"><label class="xb" style="display:inline-flex;align-items:center">'+(q.files.length?q.files.length+' ảnh đã chọn':'Chụp ảnh')+'<input type="file" accept="image/*" capture="environment" multiple data-qf hidden></label><button class="xb" data-gps aria-pressed="'+!!q.gps+'">'+(q.gps?'Đã lấy vị trí':'Lấy vị trí')+'</button></div>':'')
  +'<div style="margin-top:12px"><button class="xb pri" data-send style="min-width:160px;text-align:center"'+(ok&&!sending?'':' disabled')+'>'+(sending?'Đang gửi…':'Gửi')+'</button>'+(ok?'':' <span class="sub">Chọn đủ kết quả, vướng ở đâu, lần tới.</span>')+'</div>'; }
const fcT=u=>{ const f=D.forecast(u.s,TD,u.next,DAYS); return f?(u.next&&u.next>=TD?'<b>'+D.dm(f[0])+' đến '+D.dm(f[1])+'</b>':D.dm(f[0])+' đến '+D.dm(f[1])+' <span class="sub">(tạm tính)</span>'):u.s===5?'Chưa dự báo được':'<b>'+esc(u.code||"Đã có mã")+'</b>'; };
const lastT=u=>{ const n=D.idle(u.last,TD); return n===null?'Chưa có cập nhật':n===0?'Cập nhật hôm nay':'Cập nhật '+n+' ngày trước'; };
const TAG={late:["r","Trễ"],plan:["y","Hẹn"],auto:["r","Bị tự hủy"],rep:["","Báo cáo"],lead:["g","Khách mới"],up:["g","Lên bước"],part:["","Một phần"],log:["","Đã ghi"]};
function item(x){ const g=TAG[x.k], un=x.u?D.short(x.u):"", t=esc(D.mask(x.t))+(un&&!D.norm(x.t).includes(D.norm(un))?' <span class="sub">('+esc(un)+')</span>':'');
 return '<p>'+(g?'<span class="xg '+g[0]+'">'+g[1]+'</span> ':'')+(x.id?'<a href="#viec-fb" data-job="'+esc(x.id)+'">'+t+'</a>':x.unit?'<a href="#dieu-hanh" data-gu="'+esc(x.unit)+'">'+t+'</a>':t)+(x.late?' <span class="xg y">sau hạn</span>':'')+(x.n?'<br><span class="sub">'+esc(x.n)+'</span>':'')+'</p>'+(x.sub.length?'<details><summary>'+x.sub.length+' việc con</summary>'+x.sub.map(s=>'<p class="sub">'+esc(D.mask(s))+'</p>').join("")+'</details>':''); }
const cell=L=>{ const w={up:0,late:1,auto:1}, A=[...L].sort((a,b)=>(w[a.k]??2)-(w[b.k]??2)); return A.slice(0,3).map(item).join("")+(A.length>3?'<details><summary>Thêm '+(A.length-3)+' mục</summary>'+A.slice(3).map(item).join("")+'</details>':''); };
const idleC=c=>{ const h=(c.hist||[]).slice(-1)[0], a=[h&&h.at,...notes(c.id).map(n=>n.at),c.at].filter(Boolean).sort().pop(); return a?D.diff(D.vnDay(a),TD):99; };
const FO=[["","Tất cả",()=>true],["call","Cần gọi",c=>!c.nextOn||c.nextOn<=TD],["idle","7 ngày chưa liên hệ",c=>idleC(c)>=7],["noct","Thiếu thông tin",c=>!c.cname||!phOf(c)]];
let openN=null;
const notes=id=>Object.entries(O.notes()||{}).map(([k,n])=>({...n,id:k})).filter(n=>n.c===id&&!n.del).sort((a,b)=>(b.at||"").localeCompare(a.at||""));
const phIn=c=>{ const m=[c.name,c.note,c.svc].map(t=>String(t||"").replace(/[\u202a-\u202e]/g,"").match(/\+?\d(?:[\s.-]?\d){8,}/)).find(Boolean); return m?m[0]:""; };
const phOf=c=>CT[c.id]?.phone||phIn(c);
const tel=p=>String(p||"").replace(/[^\d+]/g,"");
function ctLine(c,mine){ const x={...CT[c.id],phone:phOf(c)}, a=[c.cname&&c.cname+(c.ctitle?", "+c.ctitle:""),c.org,c.addr].filter(Boolean).map(s=>esc(D.mask(s))).join(" · ");
 return (a?'<div style="margin-top:4px">'+a+'</div>':'')+(mine&&(x.phone||x.zalo||x.email)?'<div class="xr" style="margin-top:6px">'+(tel(x.phone)?'<a class="xb" style="text-decoration:none;display:inline-flex;align-items:center" href="tel:'+esc(tel(x.phone))+'">Gọi '+esc(x.phone)+'</a>':'')+(tel(x.zalo||x.phone)?'<a class="xb" style="text-decoration:none;display:inline-flex;align-items:center" href="https://zalo.me/'+esc(tel(x.zalo||x.phone).replace("+",""))+'" target="_blank" rel="noopener noreferrer">Zalo</a>':'')+(x.email?'<a class="xb" style="text-decoration:none;display:inline-flex;align-items:center" href="mailto:'+esc(x.email)+'">Email</a>':'')+'</div>':!mine&&phIn(c)?'<div class="sub">Có số điện thoại, chỉ người giữ khách và quản lý xem được.</div>':''); }
function lastNote(c){ const n=notes(c.id)[0]; return n?'<div style="margin-top:4px">'+esc(D.mask(n.t))+' <span class="sub">'+esc(nm(n.by))+' '+D.dm(D.vnDay(n.at))+'</span></div>':c.note?'<div style="margin-top:4px">'+esc(D.mask(c.note))+'</div>':''; }
function noteBox(c){ const A=[...notes(c.id).map(n=>({at:n.at,by:n.by,t:n.t,id:n.id})),...(c.hist||[]).map(h=>({at:h.at,by:h.by,g:D.lab(D.SRES,h.r)+(h.amt?" "+money(h.amt):""),t:h.n||""})),...(c.note?[{at:c.at||"",by:pidOf(c.byId||c.person),t:c.note}]:[])].sort((a,b)=>(b.at||"").localeCompare(a.at||""));
 const f=fm&&fm.k==="note"&&fm.id===c.id; return '<div style="margin-top:10px">'+(f?'<textarea rows="2" maxlength="600" data-f="t" aria-label="Ghi chú mới" placeholder="Ghi chú mới. Không ghi số điện thoại, CCCD">'+esc(fm.v.t||"")+'</textarea><div class="xr" style="margin:6px 0"><button class="xb pri" data-a="ns">Gửi ghi chú</button></div>':'')
  +(A.slice(0,30).map(x=>'<div style="border-top:1px solid var(--line);padding:7px 0"><span class="sub">'+esc(nm(x.by)||"Nhân sự")+(x.at?', '+D.dm(D.vnDay(x.at))+' '+new Date(new Date(x.at).getTime()+7*36e5).toISOString().slice(11,16):'')+'</span>'+(x.g?' <span class="xg">'+esc(x.g)+'</span>':'')+(x.id&&x.by===ME.id&&Date.now()-new Date(x.at)<6e5?' <button class="xb" style="min-height:30px;padding:2px 8px" data-a="nx" data-id="'+esc(x.id)+'">Xóa</button>':'')+(x.t?'<div style="white-space:pre-line">'+esc(D.mask(x.t))+'</div>':'')+'</div>').join("")||'<p class="sub">Chưa có ghi chú.</p>')+'</div>'; }
function ctForm(){ return '<div class="fm" style="margin-top:10px">'+(O.org==="bvi"?'<label class="fl w">Lấy từ kho lead<span class="xr" style="flex-wrap:nowrap"><input type="text" data-f="lq" value="'+esc(fm.v.lq||"")+'" placeholder="Tên đơn vị"><button class="xb" data-a="lq">Tìm</button></span></label>'+(LQ?'<div class="w">'+(LQ.map((l,i)=>'<button class="xb" style="margin:0 6px 6px 0" data-a="lp" data-id="'+i+'">'+esc(l.name)+(l.province?' <span class="sub">'+esc(l.province)+'</span>':'')+'</button>').join("")||'<span class="sub">Không tìm thấy.</span>')+'</div>':''):'')
  +fI("Người liên hệ","cname")+fI("Chức vụ","ctitle",{m:80})+fI("Tổ chức","org")+fI("Số điện thoại","phone",{t:"tel",m:30})+fI("Zalo (trống: dùng số điện thoại)","zalo",{t:"tel",m:30})+fI("Email","email",{t:"email",m:120})+fI("Địa chỉ","addr",{m:200})+fI("Giá trị dự kiến (triệu đồng)","value",{t:"number"})+fS("Nguồn khách","src",[["","Chưa ghi"],...D.SRC.map(z=>[z,z])])
  +'<div class="sub w">'+(CTL?'Bản xem thử: số điện thoại, Zalo, email chỉ lưu trên trình duyệt này.':'Số điện thoại, Zalo, email chỉ người giữ khách và quản lý xem được.')+'</div>'+btns("cs","Lưu thông tin")+'<div class="xr w"><button class="xb" data-ce="'+esc(fm.id)+'">Sửa tên, dịch vụ, người giữ</button></div></div>'; }
const bq=(k,L)=>'<div class="xr">'+L.map(([v,l])=>'<button class="xb" data-q="'+k+'" data-v="'+esc(v)+'" aria-pressed="'+(q[k]===v)+'">'+esc(l)+'</button>').join("")+'</div>';
const dayBox=()=>'<h3 style="margin-top:12px">Lần tới khi nào</h3><div class="xr">'+bq("d",[1,3,7,14].map(n=>[D.add(TD,n),n===1?"Mai":n===7?"1 tuần":n===14?"2 tuần":n+" ngày"]).concat([["?","Chưa hẹn được"]]))+'<input type="date" data-qd aria-label="Ngày khác" title="Ngày khác" min="'+TD+'" value="'+(q.d&&q.d!=="?"?q.d:'')+'" style="width:170px"></div>'+(q.d==="?"?'<div class="sub" style="margin-top:6px">Hệ thống đặt nhắc hỏi lại vào '+D.dm(D.add(TD,7))+'.</div>':'');
const payBox=()=>q.r==="paid"?'<label class="fl" style="margin-top:10px">Số tiền đã thu lần này (triệu đồng)<input type="number" inputmode="decimal" min="0" step="0.1" data-qa value="'+esc(q.amt)+'"></label><div style="margin-top:8px">'+bq("full",[["1","Đã thu đủ"],["0","Còn thu tiếp"]])+'</div>':'';
const cForm=()=>'<h3>Kết quả</h3>'+bq("r",D.SRES)+payBox()+(endQ()?'':dayBox())+'<div class="x2" style="margin:12px 0">'+(endQ()||q.d==="?"?'':'<label class="fl">Lần tới làm gì<input type="text" maxlength="200" data-qx value="'+esc(q.act)+'" placeholder="Ví dụ: gửi báo giá"></label>')+'<label class="fl">Ghi chú<input type="text" maxlength="300" data-qn value="'+esc(q.note)+'" placeholder="Không ghi số điện thoại, CCCD"></label></div>';
const sendBtn=()=>'<button class="xb pri" data-send style="min-width:160px;text-align:center"'+(okQ()&&!sending?'':' disabled')+'>'+(sending?'Đang gửi…':q.r||!okQ()?'Gửi':'Chỉ đặt lịch hẹn')+'</button>'+(okQ()?'':' <span class="sub">Chọn kết quả và lần tới. Chỉ đổi lịch thì chọn ngày là đủ.</span>');
const UALL=()=>U, CALL=()=>claims();
const endQ=()=>{ const u=U.find(x=>x.id===q.u); return q.mode==="u"?(q.r==="done"&&!!u&&u.s>=5):q.r==="lost"||(q.r==="paid"&&q.full!=="0"); };
const okQ=()=>{ const uS=q.mode==="u"; return !!((uS?U.find(x=>x.id===q.u):claims().find(x=>x.id===q.c))&&(q.r||(!uS&&q.d&&q.d!=="?"))&&(!uS||q.v!=="")&&(uS||q.r!=="paid"||+q.amt>0)&&(endQ()||q.d)); };
// ---------- form chung: giá trị đang nhập nằm ở fm.v nên vẽ lại không mất ----------
const fset=t=>{ if(fm) fm.v[t.dataset.f]=t.type==="checkbox"?t.checked:t.value; };
const fI=(l,n,x)=>'<label class="fl'+(x&&x.w?' w':'')+'">'+l+'<input type="'+((x&&x.t)||"text")+'" data-f="'+n+'" value="'+esc(fm.v[n]??"")+'" maxlength="'+((x&&x.m)||160)+'"'+(x&&x.ph?' placeholder="'+esc(x.ph)+'"':'')+(x&&x.t==="number"?' min="0" step="any" inputmode="decimal"':'')+'></label>';
const fS=(l,n,L,r)=>'<label class="fl">'+l+'<select data-f="'+n+'"'+(r?' data-r':'')+'>'+L.map(([v,t])=>'<option value="'+esc(v)+'"'+(String(fm.v[n]??"")===String(v)?' selected':'')+'>'+esc(t)+'</option>').join("")+'</select></label>';
const who=()=>{ const L=Object.values(PF).filter(p=>p.active!==false&&["owner","manager","staff"].includes(p.role)).sort((a,b)=>String(a.name).localeCompare(String(b.name),"vi")); return L.map(p=>[p.id,p.name]); };
const btns=(a,l)=>'<div class="xr w"><button class="xb pri" data-a="'+a+'">'+l+'</button><button class="xb" data-a="fx">Đóng</button></div>';
const num=n=>(Math.round((+n||0)*10)/10).toLocaleString("vi-VN");
const nid=()=>TD+"_"+Math.random().toString(36).slice(2,9);
// ---------- việc lớn ----------
const GST={ok:["g","Đã đạt"],on:["g","Kịp hạn"],may:["y","Có thể trễ"],risk:["r","Nguy cơ trễ"],late:["r","Đã quá hạn"],unk:["","Chưa dự báo được"]};
const etaS=e=>e?(e[0]===e[1]?D.dm(e[0]):D.dm(e[0])+' đến '+D.dm(e[1])):"";
const gCan=g=>MGR||g.pid===ME.id;
const guide=(open,L)=>'<details class="xc"'+(open?' open':'')+'><summary>Bắt đầu từ đâu</summary>'+L.map((t,i)=>'<p><b>'+(i+1)+'.</b> '+t+'</p>').join("")+'</details>';
// dữ liệu mẫu: việc trong bước mẫu (g.ex) chỉ để xem, không tạo việc thật
const mauD=(g,dt)=>g.mau&&g.ex?{...dt,tasks:g.ex.map((x,i)=>({id:"mau"+i,title:g.steps[x.i],assignee_id:x.pid,due_on:x.due,status:x.done?"done":"doing",done_at:x.done?x.done+"T03:00:00Z":null})),links:Object.fromEntries(g.ex.map((x,i)=>["mau"+i,{goal:g.id,step:g.steps[x.i]}]))}:dt;
function mauSet(){ const top=L=>{ const n={}; L.filter(Boolean).forEach(p=>n[p]=(n[p]||0)+1); return Object.entries(n).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).find(p=>who().some(w=>w[0]===p)); };
 const mv=top(U.map(u=>u.owner))||ME.id, sl=top(claims().map(c=>pidOf(c.person)))||mv, mk0=(who().find(w=>PF[w[0]]&&PF[w[0]].role==="manager")||[ME.id])[0], a=n=>D.add(TD,n), n0=new Date(TD+"T00:00:00Z"), end=new Date(Date.UTC(n0.getUTCFullYear(),n0.getUTCMonth()+2,0)).toISOString().slice(0,10), thg="tháng "+(+end.slice(5,7));
 const G=(i,name,pid,due,ex,o)=>({name,kind:D.GT[i].kind,target:D.GT[i].target,unit:"",from:a(-7),due,pid,note:"",scope:"",steps:D.GT[i].s,ex:ex.map(([i,pid,d,done])=>({i,pid,due:a(d),...(done!==undefined?{done:a(done)}:{})})),...o});
 return [G(0,"Có 15 mã nội địa trước "+D.dm(end),mv,end,[[0,mv,5],[1,sl,9]]),
   G(1,"Có 10 khách mới trong "+thg,sl,end,[[0,sl,-1,-2],[1,sl,6]]),
   G(2,"Thu 100 triệu trong "+thg,sl,end,[[0,sl,3]]),
   G(4,"Hoàn tất bộ tài liệu bán hàng",mk0,a(12),[[0,mk0,-2,-2],[1,mk0,4]]),
   G(3,"Hội thảo mã vùng trồng với HTX",mk0,a(40),[[0,mk0,-1]])]; }
const mauBar=()=>MGR&&goals().some(x=>x.mau)?'<div class="xc xr xs"><span class="sub">Đang có dữ liệu mẫu, chỉ owner và quản lý thấy. Muốn dùng thật: bấm Sửa rồi Lưu.</span><button class="xb" data-a="dm">Xóa hết dữ liệu mẫu</button></div>':ME.role==="owner"&&!goals().length?'<div class="xc xr xs"><span class="sub">Chưa có dữ liệu. Nạp vài mẫu để xem cách dùng, xóa lúc nào cũng được.</span><button class="xb" data-a="dn">Nạp dữ liệu mẫu</button></div>':'';
const mauT=x=>x.mau?' <span class="xg y">Mẫu</span>':'';
const tplBar=(L,a)=>'<div class="w"><div class="fl" style="margin-bottom:4px">Chọn mẫu gần nhất, sửa lại cho đúng</div><div class="xr">'+L.map((t,i)=>'<button class="xb" data-a="'+a+'" data-id="'+i+'" aria-pressed="'+(fm.v.tpl===i)+'">'+t.l+'</button>').join("")+'</div></div>';
const gUnit=g=>g.kind==="tien"?" triệu":g.kind==="ma"?" mã":g.kind==="khach"?" khách":g.kind==="viec"?" việc":g.unit?" "+g.unit:"";
function vGoals(){ const dt=data(); dt.lags=D.lags(T,TD); const L=goals().filter(g=>inT(g.pid)||!g.pid), on=L.filter(g=>!g.closed), end=L.filter(g=>g.closed), real=on.filter(g=>!g.mau), R=on.map(g=>[g,D.goal(g,mauD(g,dt))]);
 if(openG===undefined&&on.length) openG=on[0].id;
 // bước của tôi và bước chưa ai nhận: chỗ bắt đầu của nhân sự
 const mine=R.filter(([g])=>!g.mau).flatMap(([g,r])=>r.rows.filter(x=>D.live(x.t)&&x.t.assignee_id===ME.id).map(x=>[g,x])).sort((a,b)=>(a[1].t.due_on||"9").localeCompare(b[1].t.due_on||"9")), free=R.filter(([g])=>!g.mau).reduce((n,[g,r])=>n+r.steps.filter(s=>!s.row).length,0);
 return '<div class="xr xs"><h2>Việc lớn của công ty</h2>'+(MGR?'<button class="xb pri" data-a="gn">+ Thêm việc lớn</button>':'')+'</div>'+mauBar()
  +(MGR?guide(!real.length,["Bấm <b>Thêm việc lớn</b>, chọn mẫu gần nhất. Mẫu đã có sẵn các bước.","Sửa số cần đạt, hạn, người phụ trách rồi <b>Lưu</b>.","Ở từng bước bấm <b>Giao việc</b>, hoặc để nhân sự tự bấm <b>Nhận làm</b>.","Mỗi tuần nhìn nhãn màu: <b>Nguy cơ trễ</b> thì giao thêm người hoặc lùi hạn."])
   :guide(!mine.length,["Tìm bước ghi <b>Chưa có người nhận</b> mà anh chị làm được, bấm <b>Nhận làm</b>.","Chọn hạn, bấm <b>Tạo việc</b>. Việc tự vào Công việc đơn vị.","Làm xong bấm <b>Xong</b> ngay tại bước đó."]))
  +(mine.length?'<div class="xc"><h3>Phần của tôi</h3>'+mine.map(([g,x])=>rowT(x.t.title,x,'<span class="sub">'+esc(g.name)+'</span>')).join("")+'</div>':'')
  +(free?'<p class="sub" style="margin-top:8px">Còn <b>'+free+' bước</b> chưa có người nhận.</p>':'')
  +(fm&&fm.k==="goal"&&!fm.id?goalForm():'')
  +(R.map(([g,r])=>goalCard(g,r)).join("")||(fm?'':'<div class="xc sub">Chưa có việc lớn nào.'+(MGR?'':' Quản lý thêm xong sẽ hiện ở đây.')+'</div>'))
  +(end.length?'<details><summary>Đã đóng ('+end.length+')</summary>'+end.map(g=>'<div class="xc xr xs"><span>'+esc(g.name)+'</span>'+(MGR?'<button class="xb" data-a="go" data-id="'+esc(g.id)+'">Mở lại</button>':'')+'</div>').join("")+'</details>':'')
  +'<details><summary>Cách dự kiến ngày xong</summary><p class="sub">'+(MGR?'':'Số tính theo phần dữ liệu anh chị được xem. ')+'Mã vùng trồng: cộng số ngày của các bước còn lại. Việc: lấy việc xong muộn nhất, mỗi việc bằng hạn cộng số ngày người đó thường trễ, hoặc theo tốc độ việc con. Khách, tiền, số tự nhập: theo tốc độ từ ngày bắt đầu đến nay.</p></details>'; }
function goalCard(g,r){ const op=openG===g.id, s=GST[r.st], nx=r.steps.find(x=>!x.row), dn=r.steps.filter(x=>x.row&&!D.live(x.row.t)).length;
 return '<div class="xc"><div class="xr xs"><h3>'+esc(g.name)+mauT(g)+'</h3><span class="xg '+s[0]+'">'+s[1]+'</span></div><div class="bar" role="img" aria-label="'+r.pct+' phần trăm"><i style="width:'+r.pct+'%"></i></div>'
  +'<div class="xr" style="gap:4px 14px;font-size:14px"><b>'+num(r.have)+' / '+num(r.target)+esc(gUnit(g))+'</b><span>'+(g.due?'Hạn '+D.dm(g.due):'Chưa có hạn')+'</span><span>'+(r.st==="ok"?'':r.eta?'Dự kiến xong <b>'+etaS(r.eta)+'</b>':esc(r.why))+'</span></div>'
  +'<div class="sub">'+esc(["Phụ trách: "+(nm(g.pid)||"chưa giao"),g.scope,g.note].filter(Boolean).join(" · "))+'</div>'
  +(!op&&nx?'<div style="margin-top:4px">Tiếp theo: <b>'+esc(nx.t)+'</b></div>':'')
  +'<div class="xr" style="margin-top:8px"><button class="xb" data-a="gt" data-id="'+esc(g.id)+'" aria-expanded="'+op+'">'+(op?'Thu gọn':r.steps.length?'Xem '+r.steps.length+' bước'+(dn?', xong '+dn:''):'Xem việc ('+r.rows.length+')')+'</button>'+(gCan(g)&&g.kind==="so"?'<button class="xb" data-a="gv" data-id="'+esc(g.id)+'">Cập nhật số</button>':'')+(MGR?'<button class="xb" data-a="ge" data-id="'+esc(g.id)+'">Sửa</button>':'')+'</div>'
  +(fm&&fm.id===g.id?(fm.k==="goal"?goalForm():fm.k==="val"?'<div class="fm" style="margin-top:10px">'+fI("Đã đạt đến nay","val",{t:"number"})+btns("gvs","Lưu số")+'</div>':''):'')
  +(op?goalTasks(g,r):'')+'</div>'; }
const etaT=x=>x?'dự kiến '+D.dm(x.d)+(x.by==="sub"?' (theo việc con '+x.dn+'/'+x.n+')':x.lag?' (thường trễ '+x.lag+' ngày)':''):'chưa có hạn, không rõ khi nào xong';
const mark=x=>'<span aria-hidden="true" style="flex:none;width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;margin-top:1px;'+(x&&!D.live(x.t)?'background:var(--brand);color:var(--brand-ink)">✓':x?'border:2px solid var(--brand)">':'border:2px dashed var(--line)">')+'</span>';
function rowT(title,x,sub,act){ const mau=x&&/^mau/.test(x.t.id), own=x&&!mau&&(MGR||x.t.assignee_id===ME.id), bad=x&&D.live(x.t)&&x.t.due_on&&x.t.due_on<TD;
 return '<div class="xr" style="flex-wrap:nowrap;align-items:flex-start;border-top:1px solid var(--line);padding:9px 0">'+mark(x)+'<div style="flex:1;min-width:0"><div>'+(x&&!mau?'<a href="#viec-fb" data-job="'+esc(x.t.id)+'">'+esc(D.mask(title))+'</a>':esc(title))+'</div>'+(x?'<div class="sub">'+esc(nm(x.t.assignee_id))+' · '+(D.live(x.t)?(bad?'<span class="xg r">Trễ '+D.dm(x.t.due_on)+'</span> ':x.t.due_on?'hạn '+D.dm(x.t.due_on)+', ':'')+etaT(x.eta):'xong '+D.dm(D.vnDay(x.t.done_at)))+'</div>':'')+(sub||'')
  +(own||act?'<div class="xr" style="margin-top:6px">'+(own&&D.live(x.t)?'<button class="xb" data-a="td" data-id="'+esc(x.t.id)+'">Xong</button>':'')+(act||'')+'</div>':'')+'</div></div>'; }
function goalTasks(g,r){ const LK=O.links()||{}, GS=O.goals()||{}, free=T.filter(t=>!t.parent_id&&D.live(t)&&!(LK[t.id]&&GS[LK[t.id].goal])&&(MGR||t.assignee_id===ME.id||t.creator_id===ME.id)), tf=fm&&fm.k==="task"&&fm.id===g.id, ul=t=>MGR||t.assignee_id===ME.id?'<button class="xb" data-a="ul" data-id="'+esc(t.id)+'">Bỏ khỏi đây</button>':'';
 return '<div style="margin-top:10px">'+r.steps.map((s,i)=>s.row?rowT(s.t,s.row):rowT(s.t,null,'<div class="sub">Chưa có người nhận, nên xong trước '+D.dm(s.by)+'</div>',tf&&fm.v.step===s.t?'':'<button class="xb pri" data-a="tn" data-id="'+esc(g.id)+'" data-i="'+i+'">'+(MGR?'Giao việc':'Nhận làm')+'</button>')+(tf&&fm.v.step===s.t?taskForm():'')).join("")
  +(r.other.length?(r.steps.length?'<h3 style="margin-top:10px">Việc khác</h3>':'')+r.other.map(x=>rowT(x.t.title,x,'',ul(x.t))).join(""):'')
  +(tf&&!fm.v.step?taskForm():'<div class="xr" style="margin-top:8px"><button class="xb" data-a="tn" data-id="'+esc(g.id)+'">+ Việc khác</button></div>')
  +(free.length&&!g.mau?'<label class="fl" style="margin-top:8px">Hoặc gắn việc đang có<select style="width:100%" data-lk="'+esc(g.id)+'"><option value="">Chọn việc</option>'+free.map(t=>'<option value="'+esc(t.id)+'">'+esc((D.mask(t.title)+" · "+nm(t.assignee_id)).slice(0,110))+'</option>').join("")+'</select></label>':'')+'</div>'; }
function goalForm(){ const ks=[...new Set(U.map(u=>u.k).filter(Boolean))].sort(), k=fm.v.kind; return '<div class="'+(fm.id?'':'xc ')+'fm" style="margin-top:10px">'+(fm.id?'':tplBar(D.GT,"gp"))+fI("Tên việc lớn, ghi rõ kết quả","name",{w:1,ph:"Ví dụ: Có 15 mã nội địa"})+fS("Đo bằng","kind",D.GK,1)
  +fI(k==="viec"?"Số việc (trống: đếm theo các bước)":k==="ma"?"Tổng số mã cần có (trống: tất cả)":k==="tien"?"Số tiền cần thu (triệu đồng)":k==="khach"?"Số khách cần có":"Số cần đạt","target",{t:"number"})+(k==="so"?fI("Đơn vị tính","unit",{m:20,ph:"hộ, ha, bài"}):'')
  +(k==="ma"&&ks.length?fS("Tính trên mã của","scope",[["","Tất cả mã"],...ks.map(k=>[k,k])]):'')+fI("Tính từ ngày","from",{t:"date"})+fI("Hạn","due",{t:"date"})+fS("Người phụ trách","pid",[["","Chưa giao"],...who()])
  +'<label class="fl w">Các bước, mỗi dòng một bước<textarea rows="6" data-f="steps" placeholder="Nhân sự sẽ nhận từng bước">'+esc(fm.v.steps||"")+'</textarea></label>'+fI("Ghi chú","note",{w:1,m:300})
  +btns("gs","Lưu")+(fm.id?'<div class="xr w"><button class="xb" data-a="gc" data-id="'+esc(fm.id)+'">Đóng việc lớn này</button><button class="xb" data-a="gd" data-id="'+esc(fm.id)+'">Xóa</button></div>':'')+'</div>'; }
function taskForm(){ return '<div class="fm" style="margin:4px 0 12px">'+fI("Làm gì","title",{w:1,m:300})+fS("Người làm","who",who())+fI("Hạn","due",{t:"date"})+'<label class="fl w">Chia nhỏ nếu cần, mỗi dòng một việc con<textarea rows="3" data-f="subs">'+esc(fm.v.subs||"")+'</textarea></label>'+btns("ts","Tạo việc")+'</div>'; }
// ---------- tiền đã thu ----------
function paidBox(C){ const M={}; C.forEach(c=>(c.paid||[]).forEach(x=>{ const m=x.on.slice(0,7); (M[m]=M[m]||{})[c.person]=(M[m][c.person]||0)+(+x.amt||0); })); const K=Object.keys(M).sort().reverse(); if(!K.length) return '';
 return '<h2>Tiền đã thu</h2><div class="xc">'+K.slice(0,6).map(m=>'<div class="xr xs" style="padding:4px 0"><span>Tháng '+(+m.slice(5))+'/'+m.slice(0,4)+' <span class="sub">'+Object.entries(M[m]).map(([p,n])=>esc(nm(pidOf(p))||"Chưa rõ")+' '+num(n)).join(", ")+'</span></span><b>'+num(Object.values(M[m]).reduce((a,b)=>a+b,0))+' triệu</b></div>').join("")+'</div>'; }
// ---------- dự kiến việc đang mở, team ----------
function etaBox(){ const LG=D.lags(T,TD), X=T.filter(t=>!t.parent_id&&D.live(t)&&inT(t.assignee_id)&&(MGR||t.assignee_id===ME.id)).map(t=>({t,e:D.taskEta(t,T.filter(x=>x.parent_id===t.id),TD,LG)})).sort((a,b)=>(a.e?a.e.d:"0").localeCompare(b.e?b.e.d:"0")); if(!X.length) return '';
 const no=X.filter(x=>!x.e).length; return '<details style="margin-top:10px"'+(X.length<=6?' open':'')+'><summary>Dự kiến ngày xong của '+X.length+' việc đang mở'+(no?', '+no+' việc không rõ':'')+'</summary><div class="xc">'+X.map(({t,e})=>'<p>'+(!e?'<span class="xg r">Không rõ</span>':t.due_on&&e.d>t.due_on?'<span class="xg r">'+D.dm(e.d)+', trễ '+D.diff(t.due_on,e.d)+' ngày</span>':'<span class="xg g">'+D.dm(e.d)+'</span>')+' <a href="#viec-fb" data-job="'+esc(t.id)+'">'+esc(D.mask(t.title))+'</a> <span class="sub">'+esc(nm(t.assignee_id))+(t.due_on?', hạn '+D.dm(t.due_on):'')+(e&&e.n?', việc con '+e.dn+'/'+e.n:'')+'</span></p>').join("")+'</div></details>'; }
// số ngày đã gửi báo cáo / số ngày làm việc đã qua trong tuần
const repTx=(n,st)=>{ const m=[0,1,2,3,4,5].filter(i=>D.add(st,i)<TD).length, x=Math.max(m,n); return x?(n<m?'<span class="xg '+(n?'y':'r')+'">'+n+'/'+x+'</span>':n+'/'+x):'–'; };
// kết quả của một người trong tuần, mới nhất trước, rồi các việc đang trễ
function pRes(id,w,st){ const R=Object.keys(w).sort().reverse().map(d=>[d,w[d].filter(x=>!["plan","late","auto"].includes(x.k))]).filter(x=>x[1].length), L=T.filter(t=>t.assignee_id===id&&!t.parent_id&&D.live(t)&&t.due_on&&t.due_on<TD).sort((a,b)=>a.due_on.localeCompare(b.due_on));
 return '<div class="pb">'+(R.length?R.map(([d,X])=>'<p><b>'+WD[D.diff(st,d)]+' '+D.dm(d)+'</b></p>'+X.map(item).join("")).join(""):'<p class="sub">Tuần này chưa có kết quả nào được ghi.</p>')
  +(L.length?'<p style="margin-top:8px"><b>Đang trễ '+L.length+' việc</b></p>'+L.map(t=>'<p><span class="xg r">Trễ '+D.diff(t.due_on,TD)+' ngày</span> <a href="#viec-fb" data-job="'+esc(t.id)+'">'+esc(D.mask(t.title))+'</a></p>').join(""):'')+'</div>'; }
// người không phải báo cáo: chỉ nhắc một dòng, để việc trễ của họ không bị khuất
function outBox(st,dt,W){ if(!MGR) return ''; const X=reps().length?staff().filter(p=>!isRep(p.id)&&inT(p.id)):[], P=D.people(X.map(p=>p.id),st,dt,W);
 return (X.length?'<p class="sub" style="margin:8px 0">Không tính vào bảng: '+P.map(p=>esc(nm(p.id))+(p.late?' (<b>'+p.late+' việc đang trễ</b>)':'')).join(", ")+'.</p>':'')
  +(ME.role==="owner"?'<p class="sub" style="margin:8px 0"><a href="#tai-khoan">Chọn ai phải báo cáo</a> ở trang Tài khoản.</p>':''); }
function teamSum(st,dt,W){ const C=claims(), P=D.people(staff().map(p=>p.id),st,dt,W); return '<div class="xc"><div class="tm"><span>Team</span><span>Lên bước</span><span>Việc xong</span><span>Đang trễ</span><span>Mã giữ</span><span>Thu (triệu)</span></div>'+TEAMS.map(t=>{ const L=P.filter(p=>t.m.includes(p.id)), s=k=>L.reduce((n,p)=>n+p[k],0); return '<div class="tm"><b>'+esc(t.n)+'</b><b>'+s("up")+'</b><span>'+s("done")+'</span><span>'+(s("late")?'<span class="xg r">'+s("late")+'</span>':0)+'</span><span>'+U.filter(u=>u.s<6&&t.m.includes(u.owner)).length+'</span><span>'+num(D.paidAll(C.filter(c=>t.m.includes(pidOf(c.person))),st,D.add(st,6)))+'</span></div>'; }).join("")+'</div>'; }
function teamBox(){ return '<details style="margin-top:10px"'+(fm&&fm.k==="team"?' open':'')+'><summary>Chia team'+(TEAMS.length?' ('+TEAMS.length+')':'')+'</summary><div class="xc">'
  +(TEAMS.length?staff().map(p=>'<div class="xr xs" style="padding:4px 0"><span>'+esc(p.name)+'</span><select data-tm="'+esc(p.id)+'" aria-label="Team của '+esc(p.name)+'"><option value="">Chưa có team</option>'+TEAMS.map(t=>'<option value="'+esc(t.id)+'"'+(t.m.includes(p.id)?' selected':'')+'>'+esc(t.n)+'</option>').join("")+'</select></div>').join("")+'<div class="xr" style="margin-top:8px">'+TEAMS.map(t=>'<button class="xb" data-a="tx" data-id="'+esc(t.id)+'">Xóa '+esc(t.n)+'</button>').join("")+'</div>':'<p class="sub">Tạo team rồi chọn người. Có team thì lọc được mọi mục theo team.</p>')
  +(fm&&fm.k==="team"?'<div class="fm" style="margin-top:8px">'+fI("Tên team mới","name",{m:40})+btns("tms","Thêm team")+'</div>':'<button class="xb" data-a="tmn" style="margin-top:8px">+ Thêm team</button>')+'</div></details>'; }
async function setKey(key,value,msg){ const r=await SB.from("sales_settings").upsert({key,value,updated_at:new Date().toISOString(),updated_by:ME.id}); if(r.error){ tst("Chưa lưu được: "+errT(r.error)); return false; } tst(msg); return true; }
async function saveTeams(L,msg){ if(await setKey("teams",{l:L},msg)){ TEAMS=L; if(!L.some(t=>t.id===team)) team=""; } draw(); }
const setTeam=(pid,id)=>saveTeams(TEAMS.map(t=>({...t,m:t.m.filter(x=>x!==pid).concat(t.id===id?[pid]:[])})),"Đã lưu team");
// ---------- quy định ----------
function vRules(){ const ow=ME.role==="owner", t=RU.t||RULES; return '<div class="xr xs"><h2>Quy định làm việc</h2><span class="xg '+(RU.on?'g':'y')+'">'+(RU.on?'Áp dụng từ '+D.dm(RU.on):'Bản nháp, nhân sự chưa thấy')+'</span></div>'
  +(fm&&fm.k==="rule"?'<div class="xc fm"><label class="fl w">Nội dung<textarea rows="16" maxlength="6000" data-f="t">'+esc(fm.v.t)+'</textarea></label>'+btns("rs","Lưu")+'</div>'
  :'<div class="xc">'+t.split("\n").filter(x=>x.trim()).map(x=>'<p>'+esc(x)+'</p>').join("")+'</div>'+(ow?'<div class="xr"><button class="xb" data-a="re">Sửa nội dung</button><button class="xb'+(RU.on?'':' pri')+'" data-a="ro">'+(RU.on?'Chuyển về bản nháp':'Ban hành')+'</button></div>':'')); }
const lines=(t,n)=>[...new Set(String(t||"").split("\n").map(x=>D.mask(x.trim()).slice(0,160)).filter(Boolean))].slice(0,n);
const useT=i=>{ const t=D.GT[i]; Object.assign(fm.v,{tpl:i,name:t.name,kind:t.kind,target:t.target,from:TD,due:D.add(TD,t.days),steps:t.s.join("\n")}); };
async function act2(d,b){ const a=d.a, id=d.id, v=fm?fm.v:{}, s=k=>D.mask(String(v[k]??"").trim()), now=new Date().toISOString(), G=id&&(O.goals()||{})[id];
 const need=(c,m)=>{ if(!c) tst(m); return !!c; }, once=()=>{ if(b.dataset.ok) return true; b.dataset.ok="1"; b.textContent="Bấm lần nữa để xác nhận"; return false; };
 if(a==="fx") fm=null;
 else if(a==="nt"){ openN=openN===id?null:id; if(q.inl) q=Q0(); fm=openN?{k:"note",id,v:{t:""}}:null; }
 else if(a==="ns"){ const t=D.mask(String(v.t||"").trim()).slice(0,600); if(!need(t,"Nhập ghi chú")) return; const cid=fm.id; b.disabled=true; if(await O.put("opp_notes",nid(),{c:cid,t,by:ME.id,at:now,title:"Ghi chú khách"})){ fm={k:"note",id:cid,v:{t:""}}; tst("Đã thêm ghi chú"); } }
 else if(a==="nx"){ if(await O.upd("opp_notes",id,{del:true})) tst("Đã xóa ghi chú"); }
 else if(a==="ce"){ const c=(O.claims()||{})[id]||{}, x=CT[id]||{}; LQ=null; if(q.inl) q=Q0(); openN=null; fm=fm&&fm.k==="ct"&&fm.id===id?null:{k:"ct",id,v:{cname:c.cname||"",ctitle:c.ctitle||"",org:c.org||"",addr:c.addr||"",phone:x.phone||phIn(c),zalo:x.zalo||"",email:x.email||"",value:c.value||"",src:c.src||""}}; }
 else if(a==="lq"){ const t=String(v.lq||"").replace(/[%_,()\\*]/g," ").trim(); if(!need(t.length>1,"Nhập tên đơn vị")) return; b.disabled=true; const r=await SB.from("sales_leads").select("id,name,province,address,contact_name,contact_title,contact_phone,contact_zalo,contact_email,org_phone,rep_name,rep_title").ilike("name","%"+t+"%").limit(8); if(r.error){ tst(errT(r.error)); LQ=null; } else LQ=r.data||[]; }
 else if(a==="lp"){ const l=LQ[+id]; Object.assign(fm.v,{org:l.name||"",cname:l.contact_name||l.rep_name||"",ctitle:l.contact_name?l.contact_title||"":l.rep_title||"",phone:l.contact_phone||l.org_phone||"",zalo:l.contact_zalo||"",email:l.contact_email||"",addr:l.address||l.province||"",lead:l.id}); LQ=null; }
 else if(a==="cs"){ const cid=fm.id, z=k=>String(v[k]||"").trim(), ph=z("phone"); if(!need(!ph||/^\+?\d{8,12}$/.test(ph.replace(/[\s.-]/g,"")),"Số điện thoại chưa đúng")) return; b.disabled=true;
  const p={cname:s("cname"),ctitle:s("ctitle"),org:s("org"),addr:s("addr"),value:Math.max(0,Math.round(+v.value||0)),src:v.src||""}; if(!CTL&&ph){ const c=(O.claims()||{})[cid]||{}; if(phIn(c)) p.name=oppN(c); } if(v.lead) p.lead=v.lead; if(await saveCt(cid,{phone:ph,zalo:z("zalo"),email:z("email")})&&await O.upd("claims",cid,p)){ fm=null; tst("Đã lưu thông tin"); } }
 else if(a==="gn") { fm={k:"goal",v:{pid:""}}; useT(0); }
 else if(a==="ge") fm={k:"goal",id,v:{...G,steps:(G.steps||[]).join("\n")}};
 else if(a==="gv") fm={k:"val",id,v:{val:G.val??""}};
 else if(a==="gt") openG=openG===id?null:id;
 else if(a==="tn"&&G.mau) tst("Đây là việc lớn mẫu. Bấm Sửa rồi Lưu để dùng thật, sau đó giao việc.");
 else if(a==="tn") { const st=d.i!==undefined?(G.steps||[])[+d.i]:"", by=st?D.goal({...G,id},{...data(),lags:{}}).steps[+d.i].by:""; openG=id; fm={k:"task",id,v:{who:MGR?G.pid||ME.id:ME.id,title:st||"",step:st||"",due:by}}; }
 else if(a==="gs"){ const tg=Math.max(0,+v.target||0); if(!need(s("name"),"Nhập tên việc lớn")||!need(v.due,"Chọn hạn")||!need(["viec","ma"].includes(v.kind)||tg>0,"Nhập số cần đạt")||!need(!v.from||v.from<=v.due,"Hạn phải sau ngày bắt đầu")) return;
  const g={...(fm.id?(O.goals()||{})[fm.id]:{by:ME.id,at:now}),name:s("name"),kind:v.kind,target:tg||"",unit:v.kind==="so"?s("unit"):"",from:v.from||TD,due:v.due,pid:v.pid||"",note:s("note"),scope:v.kind==="ma"?v.scope||"":"",steps:lines(v.steps,20)}; if(g.scope){ const x=U.filter(u=>u.k===g.scope).map(u=>u.id); if(x.length) g.units=x; } else delete g.units;
  b.disabled=true; delete g.tpl; delete g.mau; delete g.ex; const gid=fm.id||nid(); if(await O.put("goals",gid,g)){ openG=gid; fm=null; tst("Đã lưu việc lớn"); } }
 else if(a==="gp") useT(+id);
 else if(a==="gd"){ if(!once()) return; if(await O.del("goals",id)){ for(const [k,l] of Object.entries(O.links()||{})) if(l.goal===id) await O.del("goal_links",k); fm=null; tst("Đã xóa việc lớn"); } }
 else if(a==="dm"){ if(!once()) return; b.disabled=true; let ok=true; const gi=goals().filter(g=>g.mau).map(g=>g.id); for(const [k,l] of Object.entries(O.links()||{})) if(gi.includes(l.goal)) ok=await O.del("goal_links",k)&&ok; for(const g of gi) ok=await O.del("goals",g)&&ok; fm=null; openG=undefined; if(ok) tst("Đã xóa hết dữ liệu mẫu"); }
 else if(a==="dn"){ b.disabled=true; let ok=true; for(const x of mauSet()) ok=await O.put("goals",nid(),{...x,mau:true,by:ME.id,at:now})&&ok; openG=undefined; if(ok) tst("Đã nạp dữ liệu mẫu"); }
 else if(a==="td"){ const t=T.find(x=>x.id===id), sub=T.filter(x=>x.parent_id===id&&D.live(x)).length; if(sub&&!b.dataset.ok){ b.dataset.ok="1"; b.textContent="Còn "+sub+" việc con, bấm lần nữa"; return; } b.disabled=true; const r=await SB.from("job_tasks").update({status:"done"}).eq("id",id); if(r.error){ tst("Chưa lưu được: "+errT(r.error)); return draw(); } t.status="done"; t.done_at=now; mk(); tst("Đã xong"); }
 else if(a==="gvs"){ if(!need(v.val!==""&&+v.val>=0,"Nhập số")) return; b.disabled=true; if(await O.upd("goals",fm.id,{val:+v.val,valAt:TD})){ fm=null; tst("Đã cập nhật số"); } }
 else if(a==="gc"){ if(!once()) return; if(await O.upd("goals",id,{closed:TD})){ fm=null; tst("Đã đóng việc lớn"); } }
 else if(a==="go"){ if(await O.upd("goals",id,{closed:""})) tst("Đã mở lại"); }
 else if(a==="ul"){ if(await O.upd("goal_links",id,{goal:""})) tst("Đã bỏ khỏi việc lớn"); }
 else if(a==="ts"){ if(!need(s("title"),"Ghi làm gì")||!need(v.due&&v.due>=TD,"Chọn hạn từ hôm nay trở đi")) return; b.disabled=true;
  const t={id:crypto.randomUUID(),title:s("title").slice(0,300),note:null,grp:"khac",assignee_id:v.who||ME.id,due_on:v.due,status:(v.who||ME.id)===ME.id?"doing":"new"}, gid=fm.id, st0=v.step||"", r=await SB.from("job_tasks").insert(t); if(r.error){ tst("Chưa tạo được: "+errT(r.error)); return draw(); }
  const L=String(v.subs||"").split("\n").map(x=>D.mask(x.trim()).slice(0,300)).filter(Boolean).slice(0,50); let bad=""; if(L.length){ const q2=await SB.from("job_tasks").insert(L.map((x,i)=>({id:crypto.randomUUID(),title:x,parent_id:t.id,assignee_id:t.assignee_id,grp:"khac",sort:i}))); if(q2.error) bad="Đã tạo việc nhưng chưa thêm được việc con: "+errT(q2.error); }
  const lk=await O.put("goal_links",t.id,{goal:gid,at:now,by:ME.id,...(st0?{step:st0}:{})}); const o1=fin(true); fm=null; openG=gid; if(!o1) await refresh(); tst(bad||(lk?"Đã tạo việc":"Đã tạo việc nhưng chưa gắn được vào việc lớn")); return; }
 else if(a==="tmn") fm={k:"team",v:{name:""}};
 else if(a==="tms"){ if(!need(s("name"),"Nhập tên team")) return; b.disabled=true; const L=TEAMS.concat({id:nid(),n:s("name").slice(0,40),m:[]}); fm=null; return saveTeams(L,"Đã thêm team"); }
 else if(a==="tx"){ if(!once()) return; return saveTeams(TEAMS.filter(t=>t.id!==id),"Đã xóa team"); }
 else if(a==="re") fm={k:"rule",v:{t:RU.t||RULES}};
 else if(a==="rs"){ const n={...RU,t:D.mask(v.t).slice(0,6000)}; b.disabled=true; if(await setKey("rules",n,"Đã lưu quy định")){ RU=n; fm=null; } }
 else if(a==="ro"){ if(!once()) return; const n={t:RU.t||RULES,on:RU.on?"":TD}; if(await setKey("rules",n,RU.on?"Đã chuyển về bản nháp":"Đã ban hành")) RU=n; }
 draw(); }
function det(u){ const ph=LG.filter(l=>l.unit_id===u.id&&(l.photos||[]).length);
 return '<div style="padding:2px 0 14px"><div class="sb">'+[0,1,2,3,4,5].map(i=>'<i class="'+(i<u.s?'d':i===u.s?'n':'')+'"></i>').join("")+'</div>'+(u.code?'<p>Mã: <b>'+esc(u.code)+'</b></p>':'')+(u.since?'<p class="sub">Vào bước này từ '+D.dm(u.since)+', '+D.diff(u.since,TD)+' ngày.</p>':'')
  +u.ev.slice(0,6).map(e=>'<p class="sub">'+D.dm(e[0])+': '+esc(D.mask(e[1]))+'</p>').join("")+(ph.length?'<p>'+ph.map(l=>l.photos.map((p,i)=>'<button class="xb" data-ph="'+esc(p)+'">Ảnh '+D.dm(D.vnDay(l.at))+(i?' ('+(i+1)+')':'')+'</button>').join(" ")).join(" ")+'</p>':'')+(u.note?'<details><summary>Ghi chú của vùng</summary><p style="white-space:pre-line">'+esc(D.mask(u.note))+'</p></details>':'')
  +(u.s<6?'<div class="xr" style="margin-top:8px"><button class="xb pri" data-gu2="'+esc(u.id)+'" aria-expanded="'+(q.u===u.id&&!!q.inl)+'">'+(q.u===u.id&&q.inl?'Đóng':'Ghi kết quả')+'</button>'+(MGR&&!u.ok?'<button class="xb" data-cf="'+esc(u.id)+'">Đúng bước này</button>':'')+'</div>'+(q.u===u.id&&q.inl?'<div style="margin-top:12px">'+uForm(u)+'</div>':''):'')
  +(MGR?'<div class="xr" style="margin-top:10px;align-items:flex-end"><label class="fl">Bước hiện tại<select data-e="stage" data-id="'+esc(u.id)+'">'+D.ST.map((s,i)=>'<option value="'+i+'"'+(i===u.s?' selected':'')+'>'+s+'</option>').join("")+'</select></label><label class="fl">Phụ trách<select data-e="owner_id" data-id="'+esc(u.id)+'"><option value="">Chưa giao</option>'+staff().concat(ME.role==="owner"?[PF[ME.id]]:[]).filter(Boolean).map(p=>'<option value="'+p.id+'"'+((ST[u.id]||{}).owner_id===p.id?' selected':'')+'>'+esc(p.name)+'</option>').join("")+'</select></label><label class="fl">Ngày bước kế tiếp<input type="date" data-e="next_on" data-id="'+esc(u.id)+'" value="'+esc((ST[u.id]||{}).next_on||"")+'"></label><label class="fl" style="flex:1 1 200px">Làm gì<input type="text" maxlength="200" data-e="next_act" data-id="'+esc(u.id)+'" value="'+esc((ST[u.id]||{}).next_act||"")+'" placeholder="Ví dụ: gọi xã chốt lịch kiểm tra"></label>'+(u.block?'<button class="xb" data-ub="'+esc(u.id)+'">Đã gỡ vướng</button>':'')+'</div>':'')+'</div>'; }
const sumK=x=>(x.querySelector("summary")?.textContent||"").replace(/[\d(),]+/g,"").trim().slice(0,24);
// ---------- xử lý một mục trong khung mở từ trang Công việc đơn vị ----------
let one=null, LP=null, lastCb=null; // one: {k: ma|kh|vl, id, i, cb(xong)}
const ensure=f=>{ if(LOADED&&!f) return Promise.resolve(); return LP=LP||load().then(()=>{ LOADED=true; LP=null; },e=>{ LP=null; throw e; }); };
const setO=o=>{ O=o; SB=o.sb; ME=o.me; MGR=["owner","manager"].includes(ME.role); if(!CSS_ON){ const s=document.createElement("style"); s.textContent=CSS; document.head.appendChild(s); CSS_ON=true; } };
const fin=ok=>{ if(!one) return false; const c=lastCb=one.cb; if(ok){ one=null; ROOT=null; q=Q0(); fm=null; } c(!!ok); return true; };
function vOne(){ const {k,id}=one;
 if(k==="vl"){ const g=goals().find(x=>x.id===id); return g?'<h3>'+esc(fm?fm.v.step:"")+'</h3><div class="sub">Việc lớn: '+esc(g.name)+(g.due?', hạn '+D.dm(g.due):'')+'</div>'+(fm?taskForm():(setTimeout(()=>window.closeDrawer&&window.closeDrawer()),'')):'<div class="sub">Việc lớn này đã xóa.</div>'; }
 if(k==="kh"){ const c=claims().find(x=>x.id===id); if(!c) return '<div class="sub">Khách này đã xóa.</div>'; const mine=MGR||pidOf(c.person)===ME.id;
  return '<h3>'+esc(oppN(c))+'</h3><div class="sub">'+esc([D.SS[c.stage||0],nm(pidOf(c.person))].filter(Boolean).join(" · "))+'</div>'+due(c.nextOn||"",c.nextAct||"")+ctLine(c,mine)+lastNote(c)+'<div style="margin-top:12px">'+cForm()+sendBtn()+'</div>'; }
 const u=U.find(x=>x.id===id); if(!u) return '<div class="sub">Không tìm thấy mã này.</div>';
 return '<h3>'+esc(D.short(u.name))+'</h3><div class="sub">Đang ở: <b>'+D.ST[u.s]+'</b>'+(nm(u.owner)?' · '+esc(nm(u.owner)):'')+'</div>'+due(u.next,u.act)+'<div style="margin-top:12px">'+uForm(u)+'</div>'; }
const oneT={ma:"Ghi kết quả mã vùng trồng",kh:"Ghi kết quả với khách",vl:"Nhận việc"};
async function openOne(el,o,x,cb){ setO(o); one={...x,cb}; ROOT=el; el.classList.add("dx"); el.onclick=click; el.onchange=change; el.oninput=input; fm=null; q=Q0(); el.innerHTML='<div class="sub">Đang tải…</div>';
 try{ await ensure(); }catch(e){ el.innerHTML='<div class="alert bad">'+esc(errT(e))+'</div>'; return; } if(!one||ROOT!==el) return;
 if(x.k==="ma") q={...Q0(),u:x.id}; else if(x.k==="kh") q={...Q0(),mode:"c",c:x.id}; else if(x.k==="vl"){ const g=(O.goals()||{})[x.id], st=g&&(g.steps||[])[x.i]; if(g) fm={k:"task",id:x.id,v:{who:MGR?g.pid||ME.id:ME.id,title:st,step:st,due:D.goal({...g,id:x.id},{...data(),lags:{}}).steps[x.i].by}}; }
 draw(); }
// mọi mục ngoài việc giao tay, cho trang Công việc đơn vị. tasks: việc trang đó vừa tải; nhân sự chỉ nhận mục của mình và bước chưa ai nhận
async function agenda(o,tasks,fresh){ setO(o); await ensure(fresh); T=tasks; TD=D.vnDay(); mk(); return D.agenda({...data(),goals:goals()}).filter(x=>MGR||x.src==="vl"||x.pid===ME.id).map(x=>({...x,who:nm(x.pid)})); }
function draw(){ if(!ROOT||!document.body.contains(ROOT)) return;
 if(one){ const at=ROOT.closest(".db")||ROOT, st=at.scrollTop; ROOT.innerHTML=vOne(); at.scrollTop=st; return; } const y=window.scrollY; const was={}; if(ROOT.dataset.t===tab) ROOT.querySelectorAll("details").forEach(x=>{ const k=sumK(x); if(!/^(Thêm|việc con)/.test(k)) was[k]=x.open; }); ROOT.dataset.t=tab;
 ROOT.innerHTML='<div class="xr xs"><h1 style="margin:0">Điều hành</h1><div class="xr"><span class="sub">'+(LOADING?'Đang tải…':AT?'Số liệu lúc '+AT:'')+'</span>'+(MGR||RU.on?'<button class="xb" data-tab="quy" aria-pressed="'+(tab==="quy")+'">Quy định</button>':'')+'<button class="xb" data-rl>Tải lại</button></div></div><div class="xt" role="tablist">'+TABS.map(([k,l,s])=>'<button role="tab" data-tab="'+k+'" aria-selected="'+(tab===k)+'" aria-label="'+l+'"><span class="l">'+l+'</span><span class="s">'+s+'</span></button>').join("")+'</div>'
  +(MGR&&TEAMS.length&&TKEY[tab]?'<div class="xr" style="margin:8px 0"><select data-team aria-label="Xem theo team"><option value="">Mọi team</option>'+TEAMS.map(t=>'<option value="'+esc(t.id)+'"'+(team===t.id?' selected':'')+'>'+esc(t.n)+'</option>').join("")+'</select></div>':'')
  +(ERR?'<div class="alert bad">'+esc(ERR)+'</div>':'')+(LOADED?V[tab]():ERR?'':'<div class="empty">Đang tải dữ liệu…</div>'); ROOT.querySelectorAll("details").forEach(x=>{ const k=sumK(x); if(k in was) x.open=was[k]; }); window.scrollTo(0,y); }
function tst(m,undo){ document.querySelectorAll(".dxt").forEach(x=>x.remove()); const e=document.createElement("div"); e.className="dxt"; e.setAttribute("role","status"); e.innerHTML='<span>'+esc(m)+'</span>'+(undo?'<button type="button">Hoàn tác</button>':''); document.body.appendChild(e); const h=setTimeout(()=>e.remove(),undo?9000:4000); if(undo) e.querySelector("button").onclick=async()=>{ clearTimeout(h); e.remove(); await undo(); }; }

// ---------- ghi ----------
async function refresh(){ if(LOADING) return; LOADING=true; ERR=""; draw(); try{ await load(); LOADED=true; }catch(e){ ERR=errT(e); } LOADING=false; draw(); }
async function addLog(row,msg){ const {data:r,error}=await SB.from("mvt_logs").insert(row).select("id,unit_id,by,at,kind,result,block,note,next_on,next_act,photos,patch,from_stage,to_stage").single(); if(error){ tst(errT(error)); return null; }
 const s=await SB.from("mvt_state").select("*").eq("unit_id",row.unit_id).maybeSingle(); if(s.data) ST[row.unit_id]=s.data; LG.push(r); mk(); draw();
 tst(msg,async()=>{ const u=await SB.rpc("mvt_undo",{p_id:r.id}); if(u.error) return tst(errT(u.error)); await refresh(); lastCb&&lastCb(false); tst("Đã hoàn tác"); }); return r; }
const edit=(id,patch,msg)=>addLog({unit_id:id,kind:"edit",patch},msg);
async function shrink(f){ try{ const b=await createImageBitmap(f,{imageOrientation:"from-image"}), k=Math.min(1,1600/Math.max(b.width,b.height)), c=document.createElement("canvas"); c.width=Math.round(b.width*k); c.height=Math.round(b.height*k); c.getContext("2d").drawImage(b,0,0,c.width,c.height); return await new Promise((r,j)=>c.toBlob(x=>x?r(x):j(new Error("ảnh lỗi")),"image/jpeg",.8)); }catch(e){ throw new Error("Không đọc được ảnh, chọn ảnh khác."); } }
async function send(){ if(sending) return; sending=true; draw(); const ask=q.d==="?", d=ask?D.add(TD,7):q.d; let ok=false;
 try{
  if(q.mode==="u"){ const u=U.find(x=>x.id===q.u), end=q.r==="done"&&u.s>=5, photos=[];
   for(const f of q.files){ const b=await shrink(f), p=ME.id+"/"+TD+"/mvt-"+crypto.randomUUID()+".jpg", r=await SB.storage.from("thuc-dia").upload(p,b,{contentType:"image/jpeg",upsert:false}); if(r.error) throw r.error; photos.push(p); }
   const r=await addLog({unit_id:u.id,kind:"report",result:q.r,block:q.v==="-"?null:q.v,note:q.note.trim()||null,next_on:end?null:d,next_act:end?null:ask?"Hỏi lại ngày hẹn":null,photos,...(q.gps||{})},"Đã ghi cho "+D.short(u.name)); ok=!!r; if(ok){ if(!fin(true)){ q=Q0(); tab="mvt"; fs=null; own=""; open=u.id; } } }
  else { const c=claims().find(x=>x.id===q.c), {id,...c0}=c, p=!q.r?{nextOn:d,nextAct:D.mask(q.act.trim()).slice(0,200),...(q.note.trim()?{hist:[...(c.hist||[]),{at:new Date().toISOString(),by:ME.id,r:"plan",from:c.stage||0,to:c.stage||0,n:D.mask(q.note.trim()).slice(0,300)}].slice(-40)}:{})}:D.oppApply(c,q.r,{today:TD,at:new Date().toISOString(),by:ME.id,note:q.note.trim(),nextOn:d,nextAct:ask?"Hỏi lại ngày hẹn":q.act.trim(),amt:q.amt,part:q.full==="0"}); ok=await O.upd("claims",id,p);
   if(ok){ const back={stage:c0.stage||0,lost:!!c0.lost,nextOn:c0.nextOn||"",nextAct:c0.nextAct||"",hist:c0.hist||[],paid:c0.paid||[]}; if(!fin(true)){ q=Q0(); tab="sales"; } tst("Đã ghi cho "+oppN(c),async()=>{ if(await O.upd("claims",id,back)){ draw(); lastCb&&lastCb(false); tst("Đã hoàn tác"); } }); } }
 }catch(e){ tst(errT(e)); }
 sending=false; draw(); if(ok&&ROOT&&open&&tab==="mvt") ROOT.querySelector('[data-u="'+CSS_.escape(open)+'"]')?.scrollIntoView({block:"center"}); }
const CSS_=window.CSS;
async function click(e){ const b=e.target.closest("button,a[data-job],a[data-gu],a[data-tab]"); if(!b||!ROOT.contains(b)) return; const d=b.dataset;
 if(d.job){ e.preventDefault(); O.openJob(d.job); }
 else if(d.gu){ e.preventDefault(); tab="mvt"; fs=null; own=""; open=d.gu; draw(); ROOT.querySelector('[data-u="'+CSS_.escape(d.gu)+'"]')?.scrollIntoView({block:"center"}); }
 else if(d.a) await act2(d,b);
 else if(d.tab){ e.preventDefault(); fm=null; if(q.inl) q=Q0(); tab=d.tab; if(tab==="mvt"){ fs=null; own=""; } draw(); }
 else if("rl" in d) refresh();
 else if(d.wk){ wk=d.wk==="0"?0:wk+ +d.wk; draw(); }
 else if(d.fs){ const v=/^\d$/.test(d.fs)?+d.fs:d.fs, was=tab; tab="mvt"; if(v==="x"){ fs=null; own=""; } else fs=was==="mvt"&&fs===v?null:v; open=null; draw(); if(was!=="mvt") window.scrollTo(0,0); }
 else if(d.u){ open=open===d.u?null:d.u; if(q.inl) q=Q0(); draw(); }
 else if(d.gu2){ q=q.inl&&q.u===d.gu2?Q0():{...Q0(),u:d.gu2,inl:true}; draw(); }
 else if(d.cf){ const X=U.filter(u=>!u.ok&&u.s<5&&u.id!==d.cf).sort((a,b)=>a.s-b.s||String(a.last).localeCompare(String(b.last))); const nx=fs==="cf"&&X[0]; b.disabled=true; if(await edit(d.cf,{confirm:true},"Đã xác nhận bước")&&nx){ open=nx.id; draw(); } }
 else if(d.ub){ b.disabled=true; await edit(d.ub,{block:""},"Đã gỡ vướng"); }
 else if(d.ph){ const w=window.open("","_blank"), r=await SB.storage.from("thuc-dia").createSignedUrl(d.ph,600); if(r.error||!r.data){ w&&w.close(); tst("Không mở được ảnh, có thể anh chị chưa được quyền xem ảnh thực địa."); } else if(w) w.location=r.data.signedUrl; }
 else if("newc" in d) O.editClaim(null);
 else if(d.ce) O.editClaim(d.ce);
 else if(d.gc){ const same=q.inl&&q.c===d.gc; q=same?Q0():{...Q0(),mode:"c",c:d.gc,inl:true}; if(!same){ openN=null; fm=null; } draw(); }
 else if("fo" in d){ fo=d.fo; draw(); }
 else if(d.q){ q[d.q]=q[d.q]===d.v&&d.q!=="full"?"":d.v; draw(); }
 else if("gps" in d){ if(q.gps){ q.gps=null; return draw(); } b.textContent="Đang lấy…"; navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{ q.gps={lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy}; draw(); },()=>{ tst("Chưa lấy được vị trí. Bật định vị rồi thử lại."); draw(); },{enableHighAccuracy:true,timeout:15000}):tst("Máy này không có định vị."); }
 else if("send" in d) send(); }
async function change(e){ const d=e.target.dataset, v=e.target.value;
 if(d.e){ const u=U.find(x=>x.id===d.id); if(d.e==="next_on"&&v&&v<TD){ tst("Chọn ngày từ hôm nay trở đi"); return draw(); } e.target.disabled=true; if(!await edit(d.id,{[d.e]:d.e==="stage"?+v:v},{stage:"Đã đổi bước",owner_id:"Đã giao phụ trách",next_on:"Đã đặt ngày",next_act:"Đã lưu việc kế tiếp"}[d.e]+": "+D.short(u.name))) draw(); }
 else if("own" in d){ own=v; draw(); }
 else if("fos" in d){ foS=v; draw(); }
 else if("team" in d){ team=v; own=""; draw(); }
 else if(d.tm) await setTeam(d.tm,v);
 else if(d.f){ fset(e.target); if("r" in d) draw(); }
 else if(d.lk){ if(v){ e.target.disabled=true; if(await O.put("goal_links",v,{goal:d.lk,at:new Date().toISOString(),by:ME.id})) tst("Đã gắn việc"); draw(); } }
 else if(d.k){ const [i,k]=d.k.split(","), N=DAYS.map(x=>[...x]); N[i][k]=Math.min(365,Math.max(0,Math.round(+v||0))); const r=await SB.from("sales_settings").upsert({key:"mvt_days",value:{d:N},updated_at:new Date().toISOString(),updated_by:ME.id}); if(r.error) tst("Chưa lưu được: "+errT(r.error)); else { DAYS=N; tst("Đã lưu số ngày dự báo"); } draw(); }
 else if("qd" in d){ q.d=v&&v>=TD?v:""; if(v&&v<TD) tst("Chọn ngày từ hôm nay trở đi"); draw(); }
 else if("qf" in d){ q.files=[...e.target.files].slice(0,6); draw(); } }
function input(e){ const d=e.target.dataset; if("qn" in d) q.note=e.target.value; else if("qx" in d) q.act=e.target.value; else if("qa" in d){ q.amt=e.target.value; const s=ROOT.querySelector("[data-send]"); if(s) s.disabled=!okQ()||sending; } else if(d.f) fset(e.target); }
let CSS_ON=false;
function mount(el,o){ setO(o); lastCb=null; if(one){ one=null; fm=null; q=Q0(); }
 if(!tab) tab="tuan"; if(!q.mode) q=Q0(); ROOT=el; el.classList.add("dx"); el.onclick=click; el.onchange=change; el.oninput=input;
 if(TD!==D.vnDay()) LOADED&&refresh(); draw(); if(!LOADED&&!LOADING&&!ERR) refresh(); }
// tiến độ từng mã cho trang Vùng đơn vị: bước, người phụ trách, ngày và việc kế tiếp
async function progress(o,fresh){ setO(o); await ensure(fresh); TD=D.vnDay(); mk(); return {mgr:MGR,st:D.ST,staff:staff().concat(ME.role==="owner"&&PF[ME.id]?[PF[ME.id]]:[]).map(p=>({id:p.id,name:p.name})),units:Object.fromEntries(U.map(u=>[u.id,{s:u.s,ok:!!u.ok,next:u.next,act:u.act,owner:u.owner,who:nm(u.owner),block:u.block&&u.s<6?D.lab(D.BLOCK,u.block):"",last:u.last}]))}; }
async function setUnit(o,id,patch,msg,cb){ setO(o); await ensure(); lastCb=cb; if(patch.next_on&&patch.next_on<D.vnDay()){ tst("Chọn ngày từ hôm nay trở đi"); return false; } return !!await edit(id,patch,msg); }
window.DhUI={mount,refresh,agenda,progress,setUnit,openOne,oneT,go:t=>{ tab=t; draw(); },reset:()=>{ LOADED=false; ERR=""; T=[]; U=[]; LG=[]; ST={}; FU=[]; tab=""; q={}; open=null; wk=0; fs=null; TEAMS=[]; RU={}; team=""; fm=null; openG=undefined; CT={}; fo=""; foS=""; openN=null; LQ=null; }};
})();
