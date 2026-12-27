// Trang Điều hành (#dieu-hanh, nhóm Đơn vị): Tuần này, Mã vùng trồng, Sales, Ghi việc. Logic ở dh-core.js.
// Dữ liệu: mvt_state, mvt_logs (supabase/tien-do-ma.sql), job_tasks, docs col "claims" (thêm stage, nextOn, nextAct, value, src, hist), docs col "daily".
(function(){
"use strict";
const CSS=`.dx h2{font-size:18px;margin:22px 0 8px}.dx h3{font-size:15px;margin:0 0 3px}.dx p{margin:0 0 6px}.dx .xc{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:8px 0;min-width:0;overflow-wrap:anywhere}
.dx .xr{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.dx .xs{justify-content:space-between}.dx .x2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.dx .x2 .xc{margin:0}
.dx .xt{display:flex;gap:4px;overflow-x:auto;border-bottom:1px solid var(--line);margin-bottom:6px}.dx .xt button{flex:none;border:0;background:none;color:var(--muted);font:inherit;font-weight:600;padding:10px 12px;min-height:44px;border-bottom:3px solid transparent;cursor:pointer}.dx .xt button[aria-selected=true]{color:var(--brand);border-color:var(--brand)}
.dx .xb{border:1px solid var(--line);background:var(--surface);color:inherit;border-radius:9px;min-height:42px;padding:7px 12px;font:inherit;font-weight:600;cursor:pointer;text-align:left}.dx .xb.pri,.dx .xb[aria-pressed=true]{background:var(--brand);border-color:var(--brand);color:var(--brand-ink)}.dx .xb:disabled{opacity:.5;cursor:default}
.dx .xg{display:inline-block;border-radius:6px;padding:1px 7px;font-size:12px;font-weight:600;background:var(--chip);white-space:nowrap}.dx .xg.r{color:var(--bad)}.dx .xg.y{color:var(--warn)}.dx .xg.g{color:var(--good)}
.dx .x6{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}.dx .x6 .xb{font-weight:500;font-size:13px;min-height:78px;padding:9px;overflow-wrap:anywhere}.dx .x6 b{display:block;font-size:24px;line-height:1.15}
.dx .pp{display:grid;grid-template-columns:minmax(0,1.3fr) repeat(5,minmax(0,1fr));gap:8px;padding:8px 0;border-top:1px solid var(--line);font-size:14px;align-items:center}.dx .pp:first-child{border:0;color:var(--muted);font-size:12px}.dx .pp b{font-size:16px}
.dx .xw{display:grid;grid-template-columns:86px repeat(7,minmax(0,1fr));gap:5px}.dx .xw>div{background:var(--surface);border:1px solid var(--line);border-radius:9px;padding:7px;font-size:13px;min-width:0;overflow-wrap:anywhere}.dx .xw .xw-h{background:none;border:0;padding:2px 7px;color:var(--muted);font-weight:600}.dx .xw .xw-n{font-weight:700}.dx .xw .xw-e{background:none;border-style:dashed}.dx .xw .xw-t{border-color:var(--brand)}.dx .xw .xw-mo{display:none}.dx .xw a{color:inherit;text-decoration:none}.dx .xw a:hover{text-decoration:underline}
.dx .u{display:grid;grid-template-columns:minmax(0,2.1fr) minmax(0,1.4fr) minmax(0,1.7fr) minmax(0,1.3fr);gap:10px;width:100%;text-align:left;border:0;border-top:1px solid var(--line);background:none;color:inherit;font:inherit;font-size:14px;padding:10px 0;cursor:pointer;overflow-wrap:anywhere}.dx .u:first-child{border:0}
.dx .sb{display:flex;gap:3px;margin:4px 0 8px}.dx .sb i{flex:1;height:7px;border-radius:3px;background:var(--line)}.dx .sb i.d{background:var(--brand)}.dx .sb i.n{background:var(--warn)}
.dx input:not([type=file]):not([type=checkbox]),.dx select{font:inherit;font-size:16px;min-height:42px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:inherit;padding:6px 9px;max-width:100%}.dx summary{cursor:pointer;color:var(--brand);font-weight:600;min-height:30px;line-height:30px}
.dx .ph{max-width:460px;margin:0 auto}.dx .ph .xr .xb{flex:0 1 auto}.dx .fl{display:grid;gap:3px;font-size:13px;color:var(--muted)}
.dxt{position:fixed;left:50%;bottom:86px;transform:translateX(-50%);background:#17201a;color:#fff;border-radius:12px;padding:8px 16px;display:flex;gap:12px;align-items:center;width:max-content;max-width:92vw;font-size:14px;z-index:60}.dxt button{background:none;border:0;color:#9be0b9;font:inherit;font-weight:700;min-height:40px;cursor:pointer}
@media(max-width:820px){.dx .xt button{padding:10px 8px;font-size:14px}.dx .x6{grid-template-columns:repeat(3,minmax(0,1fr))}.dx .x2{grid-template-columns:minmax(0,1fr)}.dx .xw{display:block}.dx .xw .xw-h,.dx .xw .xw-e{display:none}.dx .xw>div{margin-bottom:5px}.dx .xw .xw-n{background:none;border:0;padding:12px 2px 2px;font-size:16px}.dx .xw .xw-mo{display:block;margin:0 2px 6px}.dx .xw [data-d]::before{content:attr(data-d);font-weight:700;color:var(--muted);display:block}
.dx .u{grid-template-columns:minmax(0,1fr);gap:2px}.dx .pp{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.dx .pp>:first-child{grid-column:1/-1;font-weight:700}.dx .pp:first-child{font-size:11px}.dx .pp:first-child>:first-child{display:none}}`;
const D=window.DH, esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const WD=["T2","T3","T4","T5","T6","T7","CN"], TABS=[["tuan","Tuần này"],["mvt","Mã vùng trồng"],["sales","Sales"],["ghi","Ghi việc"]];
let O=null, SB=null, ME=null, MGR=false, ROOT=null, LOADED=false, LOADING=false, ERR="", AT="";
let T=[], ST={}, LG=[], FU=[], U=[], PF={}, PIDS={}, LEAD=null, DAYS=D.DAYS, TD=D.vnDay();
let tab="", wk=0, fs=null, own="", open=null, openS=null, q={}, sending=false;
const Q0=()=>({mode:"u",u:"",c:"",r:"",v:"",d:"",act:"",note:"",files:[],gps:null});
const nm=id=>(PF[id]||{}).name||"", pidOf=p=>PIDS[p]||null;
const claims=()=>Object.entries(O.claims()||{}).map(([id,c])=>({...c,id}));
const staff=()=>Object.values(PF).filter(p=>p.active!==false&&["manager","staff"].includes(p.role)).sort((a,b)=>String(a.name).localeCompare(String(b.name),"vi"));
const errT=e=>{ const m=String((e&&e.message)||e||""); return /mvt_|schema cache/i.test(m)?"Máy chủ chưa bật phần tiến độ mã (cần chạy supabase/tien-do-ma.sql).":/fetch|network/i.test(m)?"Mất mạng, thử lại.":m||"Lỗi mạng"; };
const money=n=>n?(+n).toLocaleString("vi-VN")+" triệu":"";

// ---------- đọc ----------
async function all(t,cols,f){ const o=[]; for(let i=0;;i+=1000){ let x=SB.from(t).select(cols); if(f) x=f(x); const {data,error}=await x.order("id").range(i,i+999); if(error) throw error; o.push(...data); if(data.length<1000) return o; } }
async function units(){
 if(MGR){ const {data}=await SB.auth.getSession(); const r=await fetch(O.url+"/functions/v1/api/fb",{method:"POST",headers:{"Content-Type":"application/json",apikey:O.key,Authorization:"Bearer "+(data.session?.access_token||"")},body:"{}"}).then(r=>r.json()).catch(()=>null);
  if(r&&!r.error&&r.units) return r.units.map(u=>({id:u.id,name:u.name||u.id,code:u.code||"",k:String(u.vendor||"").replace(/^Công ty /,""),ha:(u.areaM2||0)/1e4,note:((r.notes||{})[u.id]||{}).note||""})); }
 const r=await SB.rpc("job_fb_units"); if(r.error) throw r.error; return (r.data||[]).map(u=>({id:u.id,name:u.name||u.id,code:u.code||"",k:"",ha:0,note:""})); }
async function load(){
 const [ppl,tasks,st,lg,fu,days,prof]=await Promise.all([SB.rpc("job_people"),all("job_tasks","*"),SB.from("mvt_state").select("*"),all("mvt_logs","id,unit_id,by,at,kind,result,block,note,next_on,next_act,photos,patch,from_stage,to_stage",x=>x.gte("at",D.add(D.vnDay(),-180)+"T00:00:00Z")),units(),SB.from("sales_settings").select("value").eq("key","mvt_days").maybeSingle(),SB.from("profiles").select("id,name,role,active,person_id")]);
 if(ppl.error) throw ppl.error; if(st.error) throw st.error;
 PF={}; (prof.data||[]).forEach(p=>PF[p.id]={...p}); (ppl.data||[]).forEach(p=>PF[p.id]={active:true,...PF[p.id],id:p.id,name:p.name,role:p.role});
 PIDS={}; Object.values(PF).forEach(p=>{ if(p.person_id) PIDS[p.person_id]=p.id; });
 // nhân viên không đọc được tài khoản người khác: ghép theo tên nhân sự
 Object.entries(O.people()||{}).forEach(([k,p])=>{ if(!PIDS[k]){ const x=Object.values(PF).find(y=>y.active!==false&&D.norm(y.name)===D.norm(p.name)); if(x) PIDS[k]=x.id; } });
 T=tasks; ST={}; (st.data||[]).forEach(s=>ST[s.unit_id]=s); LG=lg; FU=fu; if(days.data&&Array.isArray(days.data.value?.d)) DAYS=days.data.value.d;
 if(MGR){ const c=async f=>{ const r=await f(SB.from("sales_leads").select("id",{count:"exact",head:true})); return r.error?0:r.count||0; }, off=Object.values(PF).filter(p=>p.active===false).map(p=>p.id);
  LEAD={n:await c(x=>x),lock:off.length?await c(x=>x.in("owner_id",off)):0,over:await c(x=>x.in("stage",[1,2,3,4,5,8]).lt("next_at",D.vnDay()))}; }
 TD=D.vnDay(); AT=new Date(Date.now()+7*36e5).toISOString().slice(11,16); mk(); }
function mk(){ const by=D.linkTasks(T,FU);
 U=FU.map(f=>{ const s=ST[f.id]||{}, j=by[f.id]||[], ev=[], code=f.code, stg=D.stageOf(code,s.stage);
  if(s.last_on) ev.push([s.last_on,s.last_note||"Có ghi nhận"]);
  LG.filter(l=>l.unit_id===f.id&&l.kind==="report").forEach(l=>{ if(D.vnDay(l.at)!==s.last_on||l.note!==s.last_note) ev.push([D.vnDay(l.at),D.lab(D.RES,l.result)+(l.note?". "+l.note:"")]); });
  j.forEach(t=>{ if(t.status==="done"&&t.done_at) ev.push([D.vnDay(t.done_at),"Xong: "+t.title]); else if(t.last_report_at&&t.status!=="cancel") ev.push([D.vnDay(t.last_report_at),"Có báo cáo: "+t.title]); });
  ev.sort((a,b)=>b[0].localeCompare(a[0]));
  // chưa đặt ngày ở đây thì lấy hạn của việc đang mở gắn với vùng
  const o=j.filter(D.live).sort((a,b)=>(a.due_on||"9").localeCompare(b.due_on||"9"))[0], jn=!s.next_on&&o;
  return {...f,s:stg,ok:!!s.confirmed||stg>=5,neu:!ST[f.id],since:s.stage_since,owner:s.owner_id||(jn?o.assignee_id:null),job:!!jn,next:s.next_on||(jn?o.due_on:null)||"",act:s.next_act||(jn?o.title:"")||"",block:s.block||"",last:ev[0]?ev[0][0]:"",ev}; }); }
const slow=u=>u.s<5&&(D.idle(u.last,TD)===null||D.idle(u.last,TD)>=D.SLOW)&&!(u.next&&u.next>=TD);
const data=()=>({today:TD,tasks:T,units:U,logs:LG,claims:claims(),pidOf,daily:Object.values(O.daily()||{}).map(x=>({pid:pidOf(x.person),date:x.date||""}))});
const opps=()=>claims().filter(c=>D.oppOpen(c,TD));
const oppN=c=>{ const n=D.mask(c.name); return n.length>70?n.slice(0,n.lastIndexOf(" ",70)>20?n.lastIndexOf(" ",70):70)+"…":n; };
const due=(d,t)=>(d?'<span class="xg '+(d<TD?'r':d===TD?'y':'g')+'">'+(d<TD?'Trễ, hẹn ':d===TD?'Hôm nay ':'')+D.dm(d)+'</span>':'<span class="xg r">Chưa có ngày</span>')+(t?' '+esc(D.mask(t)):'');

// ---------- vẽ ----------
const V={
tuan(){ const st=D.add(D.monday(TD),wk*7), dt=data(), W=D.week(st,dt), act=U.filter(u=>u.s<5), nod=act.filter(u=>!u.next), sl=U.filter(slow), op=opps(), od=op.filter(c=>!c.nextOn||c.nextOn<TD), qq=U.filter(u=>u.s<6&&u.block==="quyet");
 const late=T.filter(t=>!t.parent_id&&D.live(t)&&t.due_on&&t.due_on<TD), auto=T.filter(t=>t.auto_cancel&&t.status==="cancel"&&!t.parent_id&&t.due_on&&t.due_on>=TD), over=U.filter(u=>!u.job&&u.s<6&&u.next&&u.next<TD);
 const ids=MGR?staff().map(p=>p.id).concat(W[ME.id]&&!staff().some(p=>p.id===ME.id)?[ME.id]:[]):[ME.id], card=(h,s,b)=>'<div class="xc"><h3>'+h+'</h3><div class="sub">'+s+'</div>'+(b?'<div style="margin-top:8px">'+b+'</div>':'')+'</div>';
 const taskL=(L,l,c)=>L.map(t=>'<p><span class="xg '+c+'">'+l+' '+D.dm(t.due_on)+'</span> <a href="#viec-fb" data-job="'+esc(t.id)+'">'+esc(D.mask(t.title))+'</a> <span class="sub">'+esc(nm(t.assignee_id))+'</span></p>').join("");
 let h='';
 if(MGR){ h+='<h2>Cần xử lý</h2><div class="x2">'
  +(qq.length?card(qq.length+' mã đang chờ quản lý quyết',qq.slice(0,4).map(u=>esc(D.short(u.name))).join(", ")+'.','<button class="xb pri" data-fs="quyet">Xem và quyết</button>'):'')
  +card(nod.length+' mã chưa có ngày cho bước kế tiếp','Trên '+act.length+' mã chưa có mã nội địa. Không có ngày thì dự báo chỉ là tạm tính.','<button class="xb'+(qq.length?'':' pri')+'" data-fs="nod">Xem và đặt ngày</button>')
  +card(sl.length+' mã đứng yên từ '+D.SLOW+' ngày',sl.length?'Lâu nhất: '+esc([...sl].sort((a,b)=>(a.last||"").localeCompare(b.last||"")).slice(0,3).map(u=>D.short(u.name)).join(", "))+'.':'Không có mã nào.',sl.length?'<button class="xb" data-fs="slow">Lọc mã đứng yên</button>':'')
  +card(od.length+' cơ hội bán hàng chưa có ngày hoặc trễ hẹn','Trên '+op.length+' cơ hội đang theo.','<button class="xb" data-tab="sales">Xem sales</button>')
  +card((late.length+over.length)+' việc, mã trễ hẹn'+(auto.length?', '+auto.length+' việc bị tự hủy':''),'','<details><summary>Xem danh sách</summary>'+over.map(u=>'<p><span class="xg r">Trễ '+D.dm(u.next)+'</span> '+esc(D.short(u.name))+' <span class="sub">'+esc(nm(u.owner)||"chưa giao")+'</span></p>').join("")+taskL(late,"Trễ","r")+taskL(auto,"Tự hủy, hạn","y")+'</details>')+'</div>'; }
 h+='<div class="xr xs"><h2>Tuần '+D.dm(st)+' đến '+D.dm(D.add(st,6))+(wk===0?' (tuần này)':'')+'</h2><div class="xr"><button class="xb" data-wk="-1">Tuần trước</button>'+(wk?'<button class="xb" data-wk="0">Tuần này</button>':'')+'<button class="xb" data-wk="1">Tuần sau</button></div></div>';
 h+='<div class="xc"><div class="pp"><span>Người</span><span>Lên bước</span><span>Việc xong</span><span>Đúng hạn</span><span>Đang trễ</span><span>Ngày có ghi</span></div>'+D.people(ids,st,dt,W).map(p=>'<div class="pp"><span>'+esc(nm(p.id))+'</span><b>'+p.up+'</b><span>'+p.done+'</span><span>'+(p.due?p.on+'/'+p.due:'–')+'</span><span>'+(p.late?'<span class="xg r">'+p.late+'</span>':0)+'</span><span>'+p.days+'</span></div>').join("")+'</div>'
  +'<details><summary>Cách đọc bảng này</summary><p class="sub">Lên bước: số lần đưa mã hoặc khách sang bước mới trong tuần, là số quan trọng nhất. Đúng hạn chỉ tính việc có hạn. Đang trễ là tình trạng hôm nay. Không so người theo số việc, vì có việc nhỏ và việc lớn.</p></details>';
 h+='<div class="xw" style="margin-top:8px"><div class="xw-h"></div>'+WD.map((w,i)=>'<div class="xw-h">'+w+' '+D.dm(D.add(st,i))+'</div>').join("")+ids.map(p=>'<div class="xw-n">'+esc(nm(p)||"Người khác")+'</div>'+(W[p]?'':'<p class="sub xw-mo">Chưa có ghi nhận trong tuần.</p>')+WD.map((w,i)=>{ const d=D.add(st,i), L=(W[p]||{})[d]; return '<div class="'+(L?'':'xw-e')+(d===TD?' xw-t':'')+'" data-d="'+w+' '+D.dm(d)+'">'+(L?cell(L):'')+'</div>'; }).join("")).join("")+'</div>';
 return h; },
mvt(){ const F={slow,nod:u=>u.s<5&&!u.next,quyet:u=>u.s<6&&u.block==="quyet",cf:u=>!u.ok&&u.s<5}, FL={slow:"đứng yên",nod:"chưa có ngày",quyet:"chờ quản lý quyết",cf:"chưa xác nhận bước"};
 let X=U.filter(u=>(fs===null||(F[fs]?F[fs](u):u.s===fs))&&(!own||(own==="-"?!u.owner:u.owner===own))).sort((a,b)=>a.s-b.s||String(a.last).localeCompare(String(b.last))); const ncf=U.filter(F.cf).length, ha=Math.round(U.reduce((a,u)=>a+u.ha,0));
 const who=[...new Set(U.map(u=>u.owner).filter(Boolean))];
 return '<h2>'+U.length+' mã'+(ha?', '+ha.toLocaleString("vi-VN")+' ha':'')+' đang ở đâu</h2><div class="x6">'+[0,1,2,3,4,5].map(i=>'<button class="xb" data-fs="'+i+'" aria-pressed="'+(fs===i)+'"><b>'+U.filter(u=>u.s===i).length+'</b>'+D.ST[i]+'</button>').join("")+'</div>'
  +'<div class="xr" style="margin:10px 0"><button class="xb" data-fs="6" aria-pressed="'+(fs===6)+'">Đã có mã ('+U.filter(u=>u.s===6).length+')</button>'+(MGR&&ncf?'<button class="xb" data-fs="cf" aria-pressed="'+(fs==="cf")+'">Chưa xác nhận bước ('+ncf+')</button>':'')+'<select data-own aria-label="Lọc theo người phụ trách"><option value="">Mọi người phụ trách</option><option value="-"'+(own==="-"?' selected':'')+'>Chưa giao</option>'+who.map(i=>'<option value="'+i+'"'+(own===i?' selected':'')+'>'+esc(nm(i))+'</option>').join("")+'</select>'+(fs!==null||own?'<button class="xb" data-fs="x">Bỏ lọc</button><span class="sub">'+X.length+' mã'+(FL[fs]?' '+FL[fs]:'')+'</span>':'')+'</div>'
  +(MGR&&fs==="cf"?'<p class="sub">Bước của các mã này được xếp từ ghi chú ngày 27/12. Mở từng mã, chọn lại nếu sai rồi bấm Đúng bước này.</p>':'')
  +'<div class="xc">'+(X.map(u=>'<button class="u" data-u="'+esc(u.id)+'" aria-expanded="'+(open===u.id)+'"><span><b>'+esc(D.short(u.name))+'</b>'+(u.neu?' <span class="xg y">Mới</span>':!u.ok&&u.s<5?' <span class="xg y">Chưa xác nhận</span>':'')+(u.block&&u.s<6?' <span class="xg r">'+esc(D.lab(D.BLOCK,u.block))+'</span>':'')+'<br><span class="sub">'+esc([u.k,u.ha?u.ha.toFixed(1).replace(".",",")+" ha":"",nm(u.owner)||(u.s<6?"Chưa giao":"")].filter(Boolean).join(" · "))+'</span></span><span>'+D.ST[u.s]+(D.WAIT[u.s]?'<br><span class="sub">Đang chờ: '+D.WAIT[u.s]+'</span>':'')+'</span><span>'+(u.s<6?due(u.next,u.act):'')+'</span><span>'+fcT(u)+'<br><span class="sub">'+lastT(u)+'</span></span></button>'+(open===u.id?det(u):'')).join("")||'<div class="sub">Không có mã nào khớp.</div>')+'</div>'
  +'<details><summary>Cách dự báo ngày có mã nội địa</summary><p class="sub">Cộng số ngày nhanh và chậm của các bước còn lại, tính từ hôm nay. Đây là số tạm đặt, chưa phải số đo thật. Khoảng ngày đi qua kỳ nghỉ Tết 04/02 đến 10/02 được cộng 7 ngày.</p>'+DAYS.map((d,i)=>'<div class="xr xs" style="padding:3px 0"><span style="flex:1 1 140px">'+D.ST[i]+'</span>'+(ME.role==="owner"?'<span class="xr"><input type="number" min="0" max="365" aria-label="'+D.ST[i]+', số ngày nhanh" data-k="'+i+',0" value="'+d[0]+'" style="width:76px"> đến <input type="number" min="0" max="365" aria-label="'+D.ST[i]+', số ngày chậm" data-k="'+i+',1" value="'+d[1]+'" style="width:76px"> ngày</span>':'<span>'+d[0]+' đến '+d[1]+' ngày</span>')+'</div>').join("")+'</details>'; },
sales(){ const L=opps().sort((a,b)=>(a.nextOn||"0").localeCompare(b.nextOn||"0")), end=claims().filter(c=>c.lost||c.stage===4), has=L.filter(c=>c.nextOn&&c.nextOn>=TD).length, qt=L.filter(c=>c.stage===2).length, val=L.reduce((a,c)=>a+(+c.value||0),0), src={}; claims().forEach(c=>{ const k=c.src||"Chưa ghi nguồn"; src[k]=(src[k]||0)+1; });
 const k=(n,t,c)=>'<div class="xb" style="cursor:default"><b'+(c?' style="color:var(--bad)"':'')+'>'+n+'</b>'+t+'</div>';
 return '<h2>Kế hoạch sales</h2><div class="x6">'+k(L.length,"Cơ hội đang theo")+k(has,"Có ngày hẹn")+k(L.length-has,"Chưa có ngày, trễ",L.length-has)+k(qt,"Báo giá đang chờ")+k(val?val.toLocaleString("vi-VN"):"–","Giá trị dự kiến (triệu)")+k(claims().filter(c=>c.stage===4).length,"Đã thu tiền")+'</div>'
  +'<div class="xr xs" style="margin-top:12px"><h2 style="margin:0">Cơ hội đang theo</h2><button class="xb pri" data-newc>+ Thêm khách</button></div>'
  +(L.map(c=>{ const mine=MGR||pidOf(c.person)===ME.id; return '<div class="xc" data-c="'+esc(c.id)+'"><div class="xr xs"><h3>'+esc(oppN(c))+'</h3><span class="xg">'+D.SS[c.stage||0]+'</span></div><div class="sb">'+[0,1,2,3,4].map(i=>'<i class="'+(i<(c.stage||0)?'d':i===(c.stage||0)?'n':'')+'"></i>').join("")+'</div><div>'+due(c.nextOn,c.nextAct)+'</div>'
    +(c.note?'<div style="margin-top:4px">'+esc(D.mask(c.note))+'</div>':'')+'<div class="sub">'+esc([nm(pidOf(c.person))||"Chưa rõ người theo",c.svc&&D.mask(c.svc),money(c.value),c.src&&"Nguồn: "+c.src,"Giữ đến "+D.dm(c.until)].filter(Boolean).join(" · "))+'</div>'
    +(mine?'<div class="xr" style="margin-top:8px"><button class="xb pri" data-gc="'+esc(c.id)+'">Ghi liên hệ</button><button class="xb" data-os="'+esc(c.id)+'" aria-expanded="'+(openS===c.id)+'">'+(openS===c.id?'Đóng':'Đặt ngày, giá trị')+'</button></div>':'')+(openS===c.id?opDet(c):'')+'</div>'; }).join("")||'<div class="xc sub">Chưa có cơ hội nào. Bấm Thêm khách để ghi khách đầu tiên.</div>')
  +(MGR?'<h2>Nguồn khách</h2><div class="xc">'+(Object.entries(src).sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<div class="xr xs" style="padding:2px 0"><span>'+esc(k)+'</span><b>'+n+'</b></div>').join("")||'<span class="sub">Chưa có khách.</span>')+'</div>':'')
  +(MGR&&LEAD&&LEAD.n?'<h2>Kho lead</h2><div class="x2"><div class="xc"><h3>'+LEAD.lock.toLocaleString("vi-VN")+' trên '+LEAD.n.toLocaleString("vi-VN")+' lead thuộc tài khoản đã khóa</h3><div class="sub">Chưa ai nhận lại. Nên chọn 50 lead hợp nhất để giao trước.</div></div><div class="xc"><h3>'+LEAD.over+' cuộc hẹn gọi đã quá hạn</h3><div class="sub"><a href="sales.html" target="_blank" rel="noopener">Mở trang lead</a></div></div></div>':'')
  +(end.length?'<details><summary>Đã thu tiền hoặc dừng ('+end.length+')</summary>'+end.map(c=>'<p>'+esc(oppN(c))+' <span class="xg '+(c.lost?'':'g')+'">'+(c.lost?'Dừng':'Đã thu tiền')+'</span></p>').join("")+'</details>':''); },
ghi(){ if(!q.mode) q=Q0(); const uS=q.mode==="u", mineU=U.filter(u=>u.s<6&&u.owner===ME.id), mineC=opps().filter(c=>pidOf(c.person)===ME.id), soon=D.add(TD,2);
 const todo=[...mineU.map(u=>({k:"u",id:u.id,t:D.short(u.name),d:u.next,a:u.act||D.ST[u.s]})),...mineC.map(c=>({k:"c",id:c.id,t:oppN(c),d:c.nextOn||"",a:c.nextAct||""}))].filter(x=>!x.d||x.d<=soon).sort((a,b)=>(a.d||"9").localeCompare(b.d||"9"));
 const b=(k,L)=>'<div class="xr">'+L.map(([v,l])=>'<button class="xb" data-q="'+k+'" data-v="'+esc(v)+'" aria-pressed="'+(q[k]===v)+'">'+esc(l)+'</button>').join("")+'</div>';
 const u=U.find(x=>x.id===q.u), c=claims().find(x=>x.id===q.c), end=uS?(q.r==="done"&&u&&u.s>=5):["paid","lost"].includes(q.r), ds=[1,3,7,14].map(n=>D.add(TD,n)), ok=(uS?u:c)&&q.r&&(!uS||q.v!=="")&&(end||q.d);
 const top=[...new Set([...todo.filter(x=>x.k==="u").map(x=>x.id),...mineU.map(x=>x.id),...U.filter(x=>x.s<6&&x.next).sort((a,b)=>a.next.localeCompare(b.next)).map(x=>x.id)])].slice(0,4).map(i=>U.find(x=>x.id===i));
 let h='<div class="ph">';
 if(todo.length) h+='<h2>Hẹn của tôi</h2><div class="xc">'+todo.slice(0,8).map(x=>'<button class="u" style="grid-template-columns:minmax(0,1fr)" data-pick="'+x.k+'" data-id="'+esc(x.id)+'"><span><b>'+esc(x.t)+'</b><br>'+due(x.d,x.a)+'</span></button>').join("")+(todo.length>8?'<div class="sub">Còn '+(todo.length-8)+' mục nữa.</div>':'')+'</div>';
 h+='<h2>Ghi việc</h2>'+b("mode",[["u","Mã vùng trồng"],["c","Khách hàng"]])
  +'<div class="xc"><h3>'+(uS?'Mã nào':'Khách nào')+'</h3>'+(uS?b("u",top.map(x=>[x.id,D.short(x.name)]))+'<select data-qs="u" aria-label="Chọn mã" style="width:100%;margin-top:8px"><option value="">Chọn mã khác</option>'+U.filter(x=>x.s<6).sort((a,b)=>D.short(a.name).localeCompare(D.short(b.name),"vi")).map(x=>'<option value="'+esc(x.id)+'"'+(q.u===x.id?' selected':'')+'>'+esc(D.short(x.name))+'</option>').join("")+'</select>'+(u?'<div class="sub" style="margin-top:6px">Đang ở: <b>'+D.ST[u.s]+'</b></div>':'')
    :'<select data-qs="c" aria-label="Chọn khách" style="width:100%"><option value="">Chọn khách</option>'+(MGR?opps():mineC).map(x=>'<option value="'+esc(x.id)+'"'+(q.c===x.id?' selected':'')+'>'+esc(oppN(x))+'</option>').join("")+'</select><button class="xb" data-newc style="margin-top:8px">+ Thêm khách mới</button>')+'</div>'
  +'<div class="xc"><h3>Kết quả</h3>'+b("r",uS?D.RES.map(x=>x[0]==="done"&&u?[x[0],"Xong "+D.ST[u.s].toLowerCase()]:x):D.SRES)+'</div>'
  +(uS?'<div class="xc"><h3>Vướng ở đâu</h3>'+b("v",D.BLOCK.map(x=>[x[0]||"-",x[1]]))+'</div>':'')
  +(end?'':'<div class="xc"><h3>Lần tới khi nào</h3>'+b("d",ds.map(d=>[d,D.dm(d)]).concat([["?","Chưa hẹn được"]]))+'<label class="fl" style="margin-top:8px">Ngày khác<input type="date" data-qd min="'+TD+'" value="'+(q.d&&q.d!=="?"?q.d:'')+'"></label>'+(q.d==="?"?'<div class="sub" style="margin-top:6px">Hệ thống đặt nhắc hỏi lại vào '+D.dm(D.add(TD,7))+'.</div>':'')+'</div>')
  +'<div class="xc"><label class="fl">Ghi thêm nếu cần<input type="text" maxlength="300" data-qn value="'+esc(q.note)+'" placeholder="Không ghi số điện thoại, CCCD"></label>'+(uS&&O.org==="bvi"?'<div class="xr" style="margin-top:8px"><label class="xb" style="display:inline-flex;align-items:center">'+(q.files.length?q.files.length+' ảnh đã chọn':'Chụp ảnh')+'<input type="file" accept="image/*" capture="environment" multiple data-qf hidden></label><button class="xb" data-gps aria-pressed="'+!!q.gps+'">'+(q.gps?'Đã lấy vị trí':'Lấy vị trí')+'</button></div>':'')+'</div>'
  +'<button class="xb pri" data-send style="width:100%;text-align:center"'+(ok&&!sending?'':' disabled')+'>'+(sending?'Đang gửi…':'Gửi')+'</button><p class="sub" style="margin-top:8px">'+(ok?'Gửi xong, '+(uS?'mã':'khách')+' tự cập nhật bước, ngày hẹn và vào bảng tuần.':'Chọn đủ các mục trên để gửi.')+'</p></div>';
 return h; }};
const fcT=u=>{ const f=D.forecast(u.s,TD,u.next,DAYS); return f?(u.next&&u.next>=TD?'<b>'+D.dm(f[0])+' đến '+D.dm(f[1])+'</b>':D.dm(f[0])+' đến '+D.dm(f[1])+' <span class="sub">(tạm tính)</span>'):u.s===5?'Chưa dự báo được':'<b>'+esc(u.code||"Đã có mã")+'</b>'; };
const lastT=u=>{ const n=D.idle(u.last,TD); return n===null?'Chưa có cập nhật':n===0?'Cập nhật hôm nay':'Cập nhật '+n+' ngày trước'; };
const TAG={late:["r","Trễ"],plan:["y","Hẹn"],auto:["r","Bị tự hủy"],rep:["","Báo cáo"],lead:["g","Khách mới"],up:["g","Lên bước"],part:["","Một phần"],log:["","Đã ghi"]};
function item(x){ const g=TAG[x.k], un=x.u?D.short(x.u):"", t=esc(D.mask(x.t))+(un&&!D.norm(x.t).includes(D.norm(un))?' <span class="sub">('+esc(un)+')</span>':'');
 return '<p>'+(g?'<span class="xg '+g[0]+'">'+g[1]+'</span> ':'')+(x.id?'<a href="#viec-fb" data-job="'+esc(x.id)+'">'+t+'</a>':x.unit?'<a href="#dieu-hanh" data-gu="'+esc(x.unit)+'">'+t+'</a>':t)+(x.late?' <span class="xg y">sau hạn</span>':'')+(x.n?'<br><span class="sub">'+esc(x.n)+'</span>':'')+'</p>'+(x.sub.length?'<details><summary>'+x.sub.length+' việc con</summary>'+x.sub.map(s=>'<p class="sub">'+esc(D.mask(s))+'</p>').join("")+'</details>':''); }
const cell=L=>{ const w={up:0,late:1,auto:1}, A=[...L].sort((a,b)=>(w[a.k]??2)-(w[b.k]??2)); return A.slice(0,3).map(item).join("")+(A.length>3?'<details><summary>Thêm '+(A.length-3)+' mục</summary>'+A.slice(3).map(item).join("")+'</details>':''); };
function det(u){ const ph=LG.filter(l=>l.unit_id===u.id&&(l.photos||[]).length);
 return '<div style="padding:2px 0 14px"><div class="sb">'+[0,1,2,3,4,5].map(i=>'<i class="'+(i<u.s?'d':i===u.s?'n':'')+'"></i>').join("")+'</div>'+(u.code?'<p>Mã: <b>'+esc(u.code)+'</b></p>':'')+(u.since?'<p class="sub">Vào bước này từ '+D.dm(u.since)+', '+D.diff(u.since,TD)+' ngày.</p>':'')
  +u.ev.slice(0,6).map(e=>'<p class="sub">'+D.dm(e[0])+': '+esc(D.mask(e[1]))+'</p>').join("")+(ph.length?'<p>'+ph.map(l=>l.photos.map((p,i)=>'<button class="xb" data-ph="'+esc(p)+'">Ảnh '+D.dm(D.vnDay(l.at))+(i?' ('+(i+1)+')':'')+'</button>').join(" ")).join(" ")+'</p>':'')+(u.note?'<details><summary>Ghi chú của vùng</summary><p style="white-space:pre-line">'+esc(D.mask(u.note))+'</p></details>':'')
  +(u.s<6?'<div class="xr" style="margin-top:8px"><button class="xb pri" data-gu2="'+esc(u.id)+'">Ghi việc cho mã này</button>'+(MGR&&!u.ok?'<button class="xb" data-cf="'+esc(u.id)+'">Đúng bước này</button>':'')+'</div>':'')
  +(MGR?'<div class="xr" style="margin-top:10px;align-items:flex-end"><label class="fl">Bước hiện tại<select data-e="stage" data-id="'+esc(u.id)+'">'+D.ST.map((s,i)=>'<option value="'+i+'"'+(i===u.s?' selected':'')+'>'+s+'</option>').join("")+'</select></label><label class="fl">Phụ trách<select data-e="owner_id" data-id="'+esc(u.id)+'"><option value="">Chưa giao</option>'+staff().concat(ME.role==="owner"?[PF[ME.id]]:[]).filter(Boolean).map(p=>'<option value="'+p.id+'"'+((ST[u.id]||{}).owner_id===p.id?' selected':'')+'>'+esc(p.name)+'</option>').join("")+'</select></label><label class="fl">Ngày bước kế tiếp<input type="date" data-e="next_on" data-id="'+esc(u.id)+'" value="'+esc((ST[u.id]||{}).next_on||"")+'"></label><label class="fl" style="flex:1 1 200px">Làm gì<input type="text" maxlength="200" data-e="next_act" data-id="'+esc(u.id)+'" value="'+esc((ST[u.id]||{}).next_act||"")+'" placeholder="Ví dụ: gọi xã chốt lịch kiểm tra"></label>'+(u.block?'<button class="xb" data-ub="'+esc(u.id)+'">Đã gỡ vướng</button>':'')+'</div>':'')+'</div>'; }
function opDet(c){ return '<div class="xr" style="margin-top:10px;align-items:flex-end" data-of="'+esc(c.id)+'"><label class="fl">Ngày liên hệ tới<input type="date" name="nextOn" min="'+TD+'" value="'+esc(c.nextOn||"")+'"></label><label class="fl" style="flex:1 1 180px">Làm gì<input type="text" name="nextAct" maxlength="200" value="'+esc(c.nextAct||"")+'" placeholder="Ví dụ: gửi báo giá"></label><label class="fl">Giá trị dự kiến (triệu đồng)<input type="number" name="value" min="0" step="1" value="'+esc(c.value||"")+'" style="width:130px"></label><label class="fl">Nguồn khách<select name="src"><option value="">Chưa ghi</option>'+D.SRC.map(s=>'<option'+(c.src===s?' selected':'')+'>'+s+'</option>').join("")+'</select></label><button class="xb pri" data-osv="'+esc(c.id)+'">Lưu</button><button class="xb" data-ce="'+esc(c.id)+'">Sửa khách</button></div>'
  +((c.hist||[]).length?'<div style="margin-top:8px">'+[...c.hist].reverse().slice(0,6).map(h=>'<p class="sub">'+D.dm(D.vnDay(h.at))+' '+esc(nm(h.by))+': '+esc(D.lab(D.SRES,h.r))+(h.n?'. '+esc(h.n):'')+'</p>').join("")+'</div>':''); }
function draw(){ if(!ROOT||!document.body.contains(ROOT)) return; const y=window.scrollY;
 ROOT.innerHTML='<div class="xr xs"><h1 style="margin:0">Điều hành</h1><div class="xr"><span class="sub">'+(LOADING?'Đang tải…':AT?'Số liệu lúc '+AT:'')+'</span><button class="xb" data-rl>Tải lại</button></div></div><div class="xt" role="tablist">'+TABS.map(([k,l])=>'<button role="tab" data-tab="'+k+'" aria-selected="'+(tab===k)+'">'+l+'</button>').join("")+'</div>'
  +(ERR?'<div class="alert bad">'+esc(ERR)+'</div>':'')+(LOADED?V[tab]():ERR?'':'<div class="empty">Đang tải dữ liệu…</div>'); window.scrollTo(0,y); }
function tst(m,undo){ document.querySelectorAll(".dxt").forEach(x=>x.remove()); const e=document.createElement("div"); e.className="dxt"; e.setAttribute("role","status"); e.innerHTML='<span>'+esc(m)+'</span>'+(undo?'<button type="button">Hoàn tác</button>':''); document.body.appendChild(e); const h=setTimeout(()=>e.remove(),undo?9000:4000); if(undo) e.querySelector("button").onclick=async()=>{ clearTimeout(h); e.remove(); await undo(); }; }

// ---------- ghi ----------
async function refresh(){ if(LOADING) return; LOADING=true; ERR=""; draw(); try{ await load(); LOADED=true; }catch(e){ ERR=errT(e); } LOADING=false; draw(); }
async function addLog(row,msg){ const {data:r,error}=await SB.from("mvt_logs").insert(row).select("id,unit_id,by,at,kind,result,block,note,next_on,next_act,photos,patch,from_stage,to_stage").single(); if(error){ tst(errT(error)); return null; }
 const s=await SB.from("mvt_state").select("*").eq("unit_id",row.unit_id).maybeSingle(); if(s.data) ST[row.unit_id]=s.data; LG.push(r); mk(); draw();
 tst(msg,async()=>{ const u=await SB.rpc("mvt_undo",{p_id:r.id}); if(u.error) return tst(errT(u.error)); await refresh(); tst("Đã hoàn tác"); }); return r; }
const edit=(id,patch,msg)=>addLog({unit_id:id,kind:"edit",patch},msg);
async function shrink(f){ try{ const b=await createImageBitmap(f,{imageOrientation:"from-image"}), k=Math.min(1,1600/Math.max(b.width,b.height)), c=document.createElement("canvas"); c.width=Math.round(b.width*k); c.height=Math.round(b.height*k); c.getContext("2d").drawImage(b,0,0,c.width,c.height); return await new Promise((r,j)=>c.toBlob(x=>x?r(x):j(new Error("ảnh lỗi")),"image/jpeg",.8)); }catch(e){ throw new Error("Không đọc được ảnh, chọn ảnh khác."); } }
async function send(){ if(sending) return; sending=true; draw(); const ask=q.d==="?", d=ask?D.add(TD,7):q.d; let ok=false;
 try{
  if(q.mode==="u"){ const u=U.find(x=>x.id===q.u), end=q.r==="done"&&u.s>=5, photos=[];
   for(const f of q.files){ const b=await shrink(f), p=ME.id+"/"+TD+"/mvt-"+crypto.randomUUID()+".jpg", r=await SB.storage.from("thuc-dia").upload(p,b,{contentType:"image/jpeg",upsert:false}); if(r.error) throw r.error; photos.push(p); }
   const r=await addLog({unit_id:u.id,kind:"report",result:q.r,block:q.v==="-"?null:q.v,note:q.note.trim()||null,next_on:end?null:d,next_act:end?null:ask?"Hỏi lại ngày hẹn":null,photos,...(q.gps||{})},"Đã ghi cho "+D.short(u.name)); ok=!!r; if(ok){ q=Q0(); tab="mvt"; fs=null; own=""; open=u.id; } }
  else { const c=claims().find(x=>x.id===q.c), {id,...c0}=c, p=D.oppApply(c,q.r,{today:TD,at:new Date().toISOString(),by:ME.id,note:q.note.trim(),nextOn:d,nextAct:ask?"Hỏi lại ngày hẹn":""}); ok=await O.upd("claims",id,p);
   if(ok){ const back={stage:c0.stage||0,lost:!!c0.lost,nextOn:c0.nextOn||"",nextAct:c0.nextAct||"",hist:c0.hist||[]}; q=Q0(); tab="sales"; openS=null; tst("Đã ghi cho "+oppN(c),async()=>{ if(await O.upd("claims",id,back)){ draw(); tst("Đã hoàn tác"); } }); } }
 }catch(e){ tst(errT(e)); }
 sending=false; draw(); if(ok&&open&&tab==="mvt") ROOT.querySelector('[data-u="'+CSS_.escape(open)+'"]')?.scrollIntoView({block:"center"}); }
const CSS_=window.CSS;
function goU(id){ q={...Q0(),u:id}; tab="ghi"; draw(); window.scrollTo(0,0); }
async function click(e){ const b=e.target.closest("button,a[data-job],a[data-gu]"); if(!b||!ROOT.contains(b)) return; const d=b.dataset;
 if(d.job){ e.preventDefault(); O.openJob(d.job); }
 else if(d.gu){ e.preventDefault(); tab="mvt"; fs=null; own=""; open=d.gu; draw(); ROOT.querySelector('[data-u="'+CSS_.escape(d.gu)+'"]')?.scrollIntoView({block:"center"}); }
 else if(d.tab){ tab=d.tab; if(tab==="mvt"){ fs=null; own=""; } draw(); }
 else if("rl" in d) refresh();
 else if(d.wk){ wk=d.wk==="0"?0:wk+ +d.wk; draw(); }
 else if(d.fs){ const v=/^\d$/.test(d.fs)?+d.fs:d.fs, was=tab; tab="mvt"; if(v==="x"){ fs=null; own=""; } else fs=was==="mvt"&&fs===v?null:v; open=null; draw(); if(was!=="mvt") window.scrollTo(0,0); }
 else if(d.u){ open=open===d.u?null:d.u; draw(); }
 else if(d.gu2) goU(d.gu2);
 else if(d.cf){ const X=U.filter(u=>!u.ok&&u.s<5&&u.id!==d.cf).sort((a,b)=>a.s-b.s||String(a.last).localeCompare(String(b.last))); const nx=fs==="cf"&&X[0]; b.disabled=true; if(await edit(d.cf,{confirm:true},"Đã xác nhận bước")&&nx){ open=nx.id; draw(); } }
 else if(d.ub){ b.disabled=true; await edit(d.ub,{block:""},"Đã gỡ vướng"); }
 else if(d.ph){ const w=window.open("","_blank"), r=await SB.storage.from("thuc-dia").createSignedUrl(d.ph,600); if(r.error||!r.data){ w&&w.close(); tst("Không mở được ảnh, có thể anh chị chưa được quyền xem ảnh thực địa."); } else if(w) w.location=r.data.signedUrl; }
 else if("newc" in d) O.editClaim(null);
 else if(d.ce) O.editClaim(d.ce);
 else if(d.gc){ q={...Q0(),mode:"c",c:d.gc}; tab="ghi"; draw(); window.scrollTo(0,0); }
 else if(d.os){ openS=openS===d.os?null:d.os; draw(); }
 else if(d.osv){ const f=ROOT.querySelector('[data-of="'+CSS_.escape(d.osv)+'"]'), g=n=>f.querySelector('[name='+n+']').value.trim(); b.disabled=true; if(await O.upd("claims",d.osv,{nextOn:g("nextOn"),nextAct:D.mask(g("nextAct")),value:Math.max(0,Math.round(+g("value")||0)),src:g("src")})){ openS=null; tst("Đã lưu"); } draw(); }
 else if(d.pick){ q={...Q0(),mode:d.pick,[d.pick]:d.id}; draw(); [...ROOT.querySelectorAll("h2")].find(x=>x.textContent==="Ghi việc")?.scrollIntoView(); }
 else if(d.q){ if(d.q==="mode") q={...Q0(),mode:d.v}; else { q[d.q]=q[d.q]===d.v?"":d.v; if(d.q==="u") q.r=q.r==="done"?"":q.r; } draw(); }
 else if("gps" in d){ if(q.gps){ q.gps=null; return draw(); } b.textContent="Đang lấy…"; navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{ q.gps={lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy}; draw(); },()=>{ tst("Chưa lấy được vị trí. Bật định vị rồi thử lại."); draw(); },{enableHighAccuracy:true,timeout:15000}):tst("Máy này không có định vị."); }
 else if("send" in d) send(); }
async function change(e){ const d=e.target.dataset, v=e.target.value;
 if(d.e){ const u=U.find(x=>x.id===d.id); if(d.e==="next_on"&&v&&v<TD){ tst("Chọn ngày từ hôm nay trở đi"); return draw(); } e.target.disabled=true; if(!await edit(d.id,{[d.e]:d.e==="stage"?+v:v},{stage:"Đã đổi bước",owner_id:"Đã giao phụ trách",next_on:"Đã đặt ngày",next_act:"Đã lưu việc kế tiếp"}[d.e]+": "+D.short(u.name))) draw(); }
 else if("own" in d){ own=v; draw(); }
 else if(d.k){ const [i,k]=d.k.split(","), N=DAYS.map(x=>[...x]); N[i][k]=Math.min(365,Math.max(0,Math.round(+v||0))); const r=await SB.from("sales_settings").upsert({key:"mvt_days",value:{d:N},updated_at:new Date().toISOString(),updated_by:ME.id}); if(r.error) tst("Chưa lưu được: "+errT(r.error)); else { DAYS=N; tst("Đã lưu số ngày dự báo"); } draw(); }
 else if(d.qs){ q[d.qs]=v; if(d.qs==="u"&&q.r==="done") q.r=""; draw(); }
 else if("qd" in d){ q.d=v&&v>=TD?v:""; if(v&&v<TD) tst("Chọn ngày từ hôm nay trở đi"); draw(); }
 else if("qf" in d){ q.files=[...e.target.files].slice(0,6); draw(); } }
function input(e){ if("qn" in e.target.dataset) q.note=e.target.value; }
let CSS_ON=false;
function mount(el,o){ O=o; SB=o.sb; ME=o.me; MGR=["owner","manager"].includes(ME.role); if(!CSS_ON){ const s=document.createElement("style"); s.textContent=CSS; document.head.appendChild(s); CSS_ON=true; }
 if(!tab) tab=MGR?"tuan":"ghi"; if(!q.mode) q=Q0(); ROOT=el; el.classList.add("dx"); el.onclick=click; el.onchange=change; el.oninput=input;
 if(TD!==D.vnDay()) LOADED&&refresh(); draw(); if(!LOADED&&!LOADING&&!ERR) refresh(); }
window.DhUI={mount,refresh,go:t=>{ tab=t; draw(); },reset:()=>{ LOADED=false; ERR=""; T=[]; U=[]; LG=[]; ST={}; FU=[]; LEAD=null; tab=""; q={}; open=null; wk=0; fs=null; }};
})();
