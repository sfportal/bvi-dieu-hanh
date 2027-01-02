// Tab "Công việc đơn vị" trong trang điều hành (index.html): việc lớn, việc con, nhật ký, giao việc có quyền,
// vàng/đỏ theo hạn (jobs-core.js), lịch gộp bước tiếp theo Vùng đơn vị. Dữ liệu: bảng job_tasks, job_logs, job_perms (supabase/jobs.sql).
(function(){
const CSS=`.vj .iw{display:flex;gap:6px;align-items:flex-start;margin-top:3px}.vj .iw>input,.vj .iw>.tk{width:18px;height:18px;margin:5px 0 0!important;flex:none}.vj .id{font-size:12px;color:var(--muted);flex:none;width:58px;padding-top:5px}.vj .ib{flex:1;min-width:0}.vj button.it{display:flex!important;flex-wrap:wrap;column-gap:12px;align-items:baseline;margin-top:0!important;padding:4px 8px!important;font-size:13px!important}.vj .it .t{flex:1 1 340px;min-width:0;overflow-wrap:anywhere}.vj .it .m{max-width:100%;opacity:.85;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vj .ia{display:flex;gap:4px;flex:none}.vj .ia .btn,.vj .ia select{padding:2px 8px;min-height:27px;font-size:12px;font-weight:600;border-radius:8px}.vj .ia select{width:62px;border:1px solid var(--line);background:var(--surface);color:inherit;font-family:inherit}.vj details.sb{font-size:12.5px;margin:1px 0 2px 8px}.vj details.sb summary{cursor:pointer;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vj .card.bx{padding:6px 10px;margin-bottom:6px}.vj .bx>summary{display:flex;gap:4px 10px;align-items:baseline;flex-wrap:wrap;cursor:pointer;list-style:none}.vj .bx>summary::-webkit-details-marker{display:none}.vj .bx>summary::after{content:"Mở ▾";margin-left:auto;font-size:12.5px;color:var(--muted)}.vj .bx[open]>summary::after{content:"Thu gọn ▴"}.vj .bx.td{border:2px solid var(--brand)}.vj .bx.lt{border-color:var(--bad)}.vj .bx.lt>summary b{color:var(--bad)}.vj .dd{margin-top:10px;font-size:13px}.vj .fl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 6px}.vj .fl .in{width:auto;padding:6px 8px;font-size:13px}.vj .fl .q{flex:1 1 200px}@media (max-width:759px){.vj .it .t{flex:1 1 auto}.vj .id{width:54px;white-space:nowrap;font-size:11.5px}.vj .bx>summary::after{content:"▾"}.vj .bx[open]>summary::after{content:"▴"}.vj .ia{flex-direction:column}.vj .ia .btn,.vj .ia select{min-height:32px}.vj .fl select.in{flex:1 1 40%}.vj .fl .q{flex-basis:100%}.vj .vnav [data-hdgo]{display:none}}`+".vj .tdc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.vj .tdc[hidden]{display:none}.vj .tdh{font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;margin-bottom:4px}.vj .tdi{display:block;padding:5px 0;border-bottom:1px solid var(--line);font-size:13px;text-decoration:none}@media (max-width:759px){.vj .tdc{grid-template-columns:1fr}}\n.vj a{color:inherit}.vj a.btn.pri{color:var(--brand-ink)}:where(.vj){--good:#2f7d4f;--warn:#b7791f;--bad:#b83a2e;--info:#2f5f8a}\n.vj h1{font-size:18px;margin:4px 2px 10px}\n.vj h2{font-size:15px;margin:16px 2px 8px;display:flex;align-items:center;gap:8px}\n.vj h2 .n{background:var(--chip);border-radius:999px;padding:0 8px;font-size:12px;color:var(--muted)}\n.vj .card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px;min-width:0}\n.vj .sub{color:var(--muted);font-size:12.5px}\n.vj .in{width:100%;border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:10px 12px;min-width:0}\n.vj textarea.in{min-height:64px;resize:vertical}\n.vj .f{margin-bottom:10px;min-width:0}.vj .f label{display:block;font-size:12.5px;color:var(--muted);margin-bottom:3px}\n.vj .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n@media (max-width:520px){.vj .g2{grid-template-columns:1fr}}\n.vj .btn{border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:9px 14px;cursor:pointer;font-weight:600;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}\n.vj .btn.pri{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}\n.vj .btn.bad{color:var(--bad);border-color:var(--bad)}\n.vj .btn.sm{padding:6px 10px;font-size:13px}\n.vj .btn:disabled{opacity:.45;cursor:not-allowed}\n.vj .btn.full{width:100%}\n.vj .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}\n.vj .chips{display:flex;flex-wrap:wrap;gap:6px}\n.vj .chip{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:6px 12px;cursor:pointer;font-size:13px;white-space:nowrap}\n.vj .chip.on{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}\n.vj .pill{display:inline-block;border-radius:999px;padding:1px 8px;font-size:12px;background:var(--chip);color:var(--fg);white-space:nowrap}\n.vj .st-red{background:var(--bad);color:#fff}.vj .st-yellow{background:#f5c542;color:#3b2a00}.vj .st-wait{background:rgba(47,95,138,.14);color:var(--info)}\n.vj .st-ok{background:rgba(47,125,79,.14);color:var(--good)}.vj .st-done{background:var(--good);color:#fff}.vj .st-donelate{background:#7a2a22;color:#fff}.vj .st-cancel{background:var(--sunk);color:var(--muted)}\n.vj .msg{margin:8px 0;padding:8px 10px;border-radius:10px;font-size:13px}.vj .msg.bad{background:rgba(184,58,46,.12);color:var(--bad)}.vj .msg.ok{background:rgba(47,125,79,.12);color:var(--good)}.vj .msg.warn{background:rgba(183,121,31,.14);color:var(--warn)}\n.vj .bar{height:5px;background:var(--sunk);border-radius:3px;overflow:hidden;margin-top:6px}.vj .bar i{display:block;height:100%;background:var(--good)}\n.vj .sublist{border:1px solid var(--line);border-radius:10px;overflow:hidden}\n.vj .sitem{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border-top:1px solid var(--line)}.vj .sitem:first-child{border-top:0}\n.vj .sitem input[type=checkbox]{width:18px;height:18px;margin-top:2px;flex:none}.vj .sitem .sn{flex:1;min-width:0;overflow-wrap:anywhere}.vj .sitem.dn .sn{text-decoration:line-through;color:var(--muted)}\n.vj .sitem .x{border:0;background:none;color:var(--muted);cursor:pointer;font-size:16px;padding:0 4px}\n.vj .log{border-left:2px solid var(--line);margin-left:6px;padding-left:12px}\n.vj .log .li{margin-bottom:10px;position:relative}.vj .log .li::before{content:\"\";position:absolute;left:-17px;top:6px;width:8px;height:8px;border-radius:50%;background:var(--line)}\n.vj .log .li.report::before{background:var(--brand)}.vj .log .li .lt{overflow-wrap:anywhere;white-space:pre-wrap}\n.vj .kv{display:grid;grid-template-columns:130px 1fr;gap:4px 10px;font-size:13.5px}.vj .kv dt{color:var(--muted)}.vj .kv dd{margin:0;min-width:0;overflow-wrap:anywhere}\n@media (max-width:420px){.vj .kv{grid-template-columns:110px 1fr}}\n.vj .tbl{width:100%;border-collapse:collapse;font-size:13px}.vj .tbl th,.vj .tbl td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left}.vj .tbl th{background:var(--sunk);font-weight:600;white-space:nowrap}\n.vj .tw{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:var(--surface)}\n.vj .cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}\n.vj .cal .d{background:var(--surface);border:1px solid var(--line);border-radius:8px;min-height:92px;padding:4px;min-width:0}.vj .cal .d.td{border-color:var(--brand);box-shadow:inset 0 0 0 1px var(--brand)}.vj .cal .d.o{opacity:.4}\n.vj .ci{display:block;width:100%;text-align:left;border:0;border-radius:6px;padding:3px 6px;margin-top:3px;font-size:12px;line-height:1.35;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}\n.vj .ci.fb{background:#efe7d8;color:#5a4316}.vj .ci.fb.dn{text-decoration:line-through;opacity:.7}\n@media (prefers-color-scheme:dark){.vj .ci.fb{background:#3a3020;color:#e8d6ae}}\n.vj .lg{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12px;color:var(--muted);margin:6px 2px}.vj .lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}\n.vj h1{font-size:18px;margin:4px 2px 10px}.vj .vnav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.vj .vnav a{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:6px 12px;text-decoration:none;font-size:13px;font-weight:600;white-space:nowrap}.vj .vnav a.on{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}\n.vj .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;cursor:pointer;white-space:nowrap}";

let SB, SBURL="", SBKEY="", ROOT=null, MAIN=null, PATH="tat-ca", PREV="tat-ca", ME=null, MGR=false, TASKS=[], PEOPLE=[], PMAP={}, FBUNITS=null, FBNOTES=null, VS=[], F={q:"",grp:"",st:"open",who:""}, CALM="", NOTABLE=false;
const $=s=>ROOT.querySelector(s), $$=s=>[...ROOT.querySelectorAll(s)];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pname=id=>id?((PMAP[id]||{}).name||"Người khác"):"";
const tday=()=>JC.vnToday(new Date(Date.now()));
const dm=JC.dm, now=()=>new Date(Date.now());
const canSeeAll=()=>MGR||(ME&&["owner","manager"].includes(ME.role));
const task=id=>TASKS.find(t=>t.id===id);
// việc cha đã bấm xong nhưng còn việc con đang mở: vẫn tính là đang mở để không biến mất khỏi danh sách
const kidsOpen=id=>TASKS.filter(x=>x.parent_id===id&&JC.isOpen(x));
const isLive=t=>JC.isOpen(t)||(!t.parent_id&&t.status==="done"&&kidsOpen(t.id).length>0);
const subsOf=id=>TASKS.filter(t=>t.parent_id===id).sort((a,b)=>(a.sort-b.sort)||String(a.created_at).localeCompare(String(b.created_at)));
const errText=e=>{ const m=String((e&&e.message)||e||""); return /relation .*job_|does not exist|schema cache/i.test(m)?"Máy chủ chưa bật phần công việc (cần chạy file SQL).":m||"Lỗi mạng"; };
const toast=t=>{ if(typeof window.toast==="function") window.toast(t); };
const dtm=iso=>{ if(!iso) return ""; const d=new Date(new Date(iso).getTime()+7*3600e3).toISOString(); return d.slice(8,10)+"/"+d.slice(5,7)+" "+d.slice(11,16); };

async function loadAll(){
 // người và trang việc đầu tiên tải song song
 const first=SB.from("job_tasks").select("*").order("created_at").range(0,999).then(r=>r); // .then để gửi ngay
 const p=await SB.rpc("job_people");
 if(p.error){ NOTABLE=true; MAIN.innerHTML='<div class="msg warn">'+esc(errText(p.error))+(ME.role==="owner"?' Làm theo <a href="huong-dan/chay-sql.html#cong-viec" target="_blank" rel="noopener"><b>hướng dẫn chạy SQL</b></a> (khoảng 1 phút).':' Báo owner chạy file cập nhật công việc trong Supabase.')+'</div>'; return false; }
 PEOPLE=(p.data||[]).sort((a,b)=>String(a.name).localeCompare(String(b.name),"vi")); PMAP={}; PEOPLE.forEach(x=>PMAP[x.id]=x);
 MGR=!!(PMAP[ME.id]&&PMAP[ME.id].mgr);
 const all=[]; for(let from=0;;from+=1000){ const {data,error}=from?await SB.from("job_tasks").select("*").order("created_at").range(from,from+999):await first; if(error){ MAIN.innerHTML='<div class="msg bad">'+esc(errText(error))+'</div>'; return false; } all.push(...data); if(data.length<1000) break; }
 TASKS=all; return true;
}
async function refresh(){ await loadAll(); route(); loadVS(); }
async function loadFb(){
 if(FBUNITS) return FBUNITS;
 try{ const {data}=await SB.auth.getSession(); const hd={"Content-Type":"application/json",apikey:SBKEY,Authorization:"Bearer "+(data.session?.access_token||"")};
  const full=["owner","manager"].includes(ME.role);
  let j=null;
  if(full){ if(window.fbView) j=await window.fbView().catch(()=>null); else { const r=await fetch(SBURL+"/functions/v1/api/fb",{method:"POST",headers:hd,body:"{}"}); j=await r.json().catch(()=>null); } }
  if(!j||j.error){ const r=await SB.rpc("job_fb_units"); j=r.error?null:{units:r.data||[]}; }
  if(j&&!j.error){ FBUNITS=(j.units||[]).map(u=>({id:u.id,name:u.name||u.id,code:u.code||"",ward:u.ward||"",province:u.province||""})).sort((a,b)=>a.name.localeCompare(b.name,"vi")); if(full&&j.notes) FBNOTES=j.notes; }
  else FBUNITS=[];
 }catch(e){ FBUNITS=[]; }
 return FBUNITS;
}

// ---------- điều hướng ----------
const NAV=()=>[["tat-ca","Tất cả"],["toi","Việc của tôi"],["giao","Tôi giao"],["ht","Tôi hỗ trợ"],["nguoi","Theo người"],["nk","Nhật ký 14 ngày"]];
function navHtml(r){ return '<nav class="vnav">'+NAV().filter(x=>x[0]!=="nguoi"||canSeeAll()).map(([k,t])=>'<a href="#viec-fb" data-go="'+k+'"'+(r===k||(r==="viec"&&k===PREV)?' class="on"':'')+'>'+t+'</a>').join("")+'<a href="#hd-don-vi" data-hdgo="viec-fb">Hướng dẫn</a></nav>'; }
function drawNav(r){ const n=ROOT.querySelector(".vnav"); if(n) n.outerHTML=navHtml(r); }

// ---------- mục từ Điều hành: hẹn mã vùng trồng, hẹn khách, bước việc lớn chưa ai nhận (dh-ui.js). Bấm vào là xử lý ngay trong khung ----------
const SRC={ma:["Mã","vung","background:#dff1e6;color:#14532d"],kh:["Khách","sales","background:#e6e4f7;color:#3b2f80"],vl:["Việc lớn","khac","background:var(--chip);color:inherit"]};
const isOp=o=>o.t?isLive(o.t):o.v?!o.v.done:!o.fb.x.done;
const vOk=v=>v.src!=="vl"&&(!F.who||v.pid===(F.who==="me"?ME.id:F.who))&&(!F.grp||SRC[v.src][1]===F.grp);
async function loadVS(fresh){ if(!OPT.dh||!window.DhUI||!DhUI.agenda) return; let L; try{ L=await DhUI.agenda(OPT.dh(),TASKS,fresh); }catch(e){ return; }
 VS=L; if(!ROOT||!document.body.contains(ROOT)) return; const r=PATH.split("/")[0]; if(["tat-ca","toi","nguoi"].includes(r)&&!(document.activeElement&&MAIN.contains(document.activeElement)&&/INPUT|SELECT/.test(document.activeElement.tagName))){ const y=window.scrollY, key=x=>x.dataset.k||(x.querySelector("summary")?.textContent||"").replace(/\d+/g,""), was={}; MAIN.querySelectorAll("details").forEach(x=>was[key(x)]=x.open); await route(1); MAIN.querySelectorAll("details").forEach(x=>{ const k=key(x); if(k in was) x.open=was[k]; }); window.scrollTo(0,y); } }
function openV(x){ drawer('<div class="dh"><div><h2>'+esc((DhUI.oneT||{})[x.k]||"Ghi kết quả")+'</h2></div><button class="btn sm" data-close>Đóng</button></div><div class="db"><div id="vOne"></div></div>');
 const el=document.querySelector("#layer #vOne"); if(el) DhUI.openOne(el,OPT.dh(),x,async ok=>{ if(ok){ closeDr(); await loadAll(); } await loadVS(ok); }); }
const freeSteps=()=>{ const L=VS.filter(v=>v.src==="vl"); return L.length&&!F.who&&!F.grp?'<details class="card bx" data-k="free"><summary><b>Việc lớn: '+L.length+' bước chưa có người nhận</b></summary>'+L.map(v=>'<div style="display:flex;gap:8px;align-items:center;border-top:1px solid var(--line);padding:6px 0"><div style="flex:1;min-width:0">'+esc(v.act)+'<div class="sub">'+esc(v.name)+', nên xong trước '+dm(v.d)+'</div></div><button class="btn sm" type="button" data-v="vl" data-vid="'+esc(v.id)+'" data-vi="'+v.i+'">'+(canSeeAll()?'Giao việc':'Nhận làm')+'</button></div>').join("")+'</details>':''; };
// việc, mã, khách chưa có ngày: gom một dòng, bấm mới mở
const noDay=L=>L.length?'<details class="card bx" data-k="nod"><summary><b>Chưa có ngày</b><span class="sub">'+[[L.filter(o=>!o.v).length,"việc"],[L.filter(o=>o.v&&o.v.src==="ma").length,"mã"],[L.filter(o=>o.v&&o.v.src==="kh").length,"khách"]].filter(x=>x[0]).map(x=>x.join(" ")).join(", ")+'</span></summary>'+L.map(o=>calItem(o,true)).join("")+'</details>':'';

function route(keep){
 if(!ME||NOTABLE) return;
 const [r,arg]=PATH.split("/");
 drawNav(r); if(!keep) window.scrollTo(0,0);
 if(r==="viec"&&arg) return drawTask(arg);
 if(r==="tao"){ drawAll(); const pre={}; String(arg||"").split("&").forEach(x=>{ const [k,v]=x.split("="); if(k) pre[k]=decodeURIComponent(v||""); }); PATH="tat-ca"; return openEd(null,pre); }
 if(r==="sua"&&arg){ PATH="tat-ca"; drawAll(); return openEd(task(arg)); }
 if(r==="nguoi") return drawPeople();
 if(r==="nk") return drawFeed();
 if(r==="giao"||r==="toi"||r==="ht") return drawList(r);
 return drawAll();
}

// ---------- danh sách ----------
function progressOf(t){ const s=subsOf(t.id).filter(x=>x.status!=="cancel"); return s.length?[s.filter(x=>x.status==="done").length,s.length]:null; }
function stPill(t){ const s=JC.state(t,now()); return '<span class="pill st-'+s.k+'">'+esc(s.label)+'</span>'; }
// nhận làm, dời hạn ở cuối dòng, không cần mở việc
function actRow(t){ if(!JC.isOpen(t)) return ""; const mine=t.assignee_id===ME.id, lk=JC.locked(t,MGR,now()), late=t.due_on&&t.due_on<=tday(), a=t.status==="new"&&mine&&!lk, b=late&&!lk&&JC.canEditDue(t,ME.id,MGR,now())&&(MGR||mine); if(!a&&!b) return "";
 return '<div class="ia">'+(a?'<button class="btn sm pri" type="button" data-take="'+esc(t.id)+'">Nhận làm</button>':'')+(b?'<select data-mv="'+esc(t.id)+'" aria-label="Dời hạn" title="Dời hạn"><option value="">Dời</option>'+[[1,"Mai"],[3,"3 ngày nữa"],[7,"1 tuần nữa"]].map(([n,l])=>'<option value="'+JC.addDays(tday(),n)+'">'+l+'</option>').join("")+'<option value="x">Chọn ngày khác</option></select>':'')+'</div>'; }
// việc con dưới việc cha, tích xong nhanh
const SUBO=new Set(); // việc con đang mở xem
function subRows(t){ const L=subsOf(t.id).filter(x=>x.status!=="cancel"); if(!L.length) return ""; const can=(MGR||t.assignee_id===ME.id||t.creator_id===ME.id||t.support_id===ME.id)&&!JC.locked(t,MGR,now()), nx=L.find(x=>x.status!=="done");
 return '<details class="sb" data-k="s'+esc(t.id)+'"'+(SUBO.has(t.id)?' open':'')+'><summary>Việc con '+L.filter(x=>x.status==="done").length+'/'+L.length+(nx?' · tiếp: '+esc(nx.title):'')+'</summary>'+L.map(x=>'<label style="display:flex;gap:6px;align-items:flex-start;padding:2px 0;cursor:pointer'+(x.status==="done"?';text-decoration:line-through;color:var(--muted)':'')+'"><input type="checkbox" data-qsub="'+esc(x.id)+'"'+(x.status==="done"?' checked':'')+(can?'':' disabled')+' style="width:16px;height:16px;margin:1px 0 0;flex:none"><span style="overflow-wrap:anywhere;min-width:0">'+esc(x.title)+'</span>'+(x.status==="done"&&x.done_at?'<span class="sub" style="flex:none;margin-left:auto">'+esc(pname(x.done_by||x.assignee_id))+' '+dm(JC.vnToday(new Date(x.done_at)))+'</span>':'')+'</label>').join("")+'</details>'; }
function listOf(tab){ const n=F.q.trim().toLowerCase();
 return TASKS.filter(t=>!t.parent_id).filter(t=>tab==="toi"?t.assignee_id===ME.id||kidsOpen(t.id).some(x=>x.assignee_id===ME.id):tab==="giao"?t.creator_id===ME.id&&t.assignee_id!==ME.id:tab==="ht"?t.support_id===ME.id&&t.assignee_id!==ME.id:true)
  .filter(t=>!F.grp||t.grp===F.grp).filter(t=>tab!=="tat-ca"||!F.who||t.assignee_id===F.who)
  .filter(t=>{ const k=JC.state(t,now()).k; return F.st==="all"?true:F.st==="open"?isLive(t):F.st==="closed"?!isLive(t):k===F.st&&(k!=="done"||!isLive(t)); })
  .filter(t=>!n||[t.title,t.note,t.fb_unit_name,pname(t.assignee_id),pname(t.creator_id),t.support_id?pname(t.support_id):""].join(" ").toLowerCase().includes(n)); }
function drawList(tab){
 const L=listOf(tab), rank={red:0,yellow:1,wait:2,ok:3,done:4,donelate:4,cancel:5};
 L.sort((a,b)=>(rank[JC.state(a,now()).k]-rank[JC.state(b,now()).k])||String(a.due_on||"9999").localeCompare(String(b.due_on||"9999")));
 const mine=TASKS.filter(t=>!t.parent_id&&t.assignee_id===ME.id&&JC.isOpen(t)), cnt=k=>mine.filter(t=>JC.state(t,now()).k===k).length;
 const title={toi:"Việc của tôi",giao:"Việc tôi giao cho người khác",ht:"Việc tôi hỗ trợ","tat-ca":"Tất cả công việc"}[tab];
 const n0=F.q.trim().toLowerCase(), td=tday(), VM=tab!=="toi"?[]:VS.filter(v=>v.src!=="vl"&&v.pid===ME.id&&(!F.grp||SRC[v.src][1]===F.grp)&&(!n0||(v.name+" "+v.act).toLowerCase().includes(n0))&&(F.st==="all"||(F.st==="closed"?v.done:F.st==="open"?!v.done:!v.done&&v.d&&(F.st==="red"?JC.dayDiff(td,v.d)>JC.YELLOW_DAYS:F.st==="yellow"?v.d<td&&JC.dayDiff(td,v.d)<=JC.YELLOW_DAYS:F.st==="ok"&&v.d>=td)))).map(v=>({d:v.d,v}));
 const A=L.map(t=>({d:t.due_on||"",t})).concat(VM), warn=tab==="toi"?[cnt("red")?'<b style="color:var(--bad)">'+cnt("red")+' việc đỏ, cần quản lý duyệt</b>':'',cnt("yellow")?'<b style="color:var(--warn)">'+cnt("yellow")+' việc cảnh báo, cần báo cáo</b>':'',cnt("wait")?cnt("wait")+' việc chờ nhận':''].filter(Boolean):[];
 let h=(tab==="toi"?dailyBar(td):'')+'<div class="row" style="justify-content:space-between;margin-bottom:6px"><h1 style="margin:0">'+title+'</h1><button class="btn pri sm" type="button" data-new>+ Thêm việc</button></div>'
  +'<div class="fl"><input class="in q" id="fq" placeholder="Tìm việc, vùng, người" value="'+esc(F.q)+'" aria-label="Tìm">'
  +'<select class="in" id="fgrp" aria-label="Nhóm"><option value="">Mọi nhóm</option>'+JC.GROUPS.map(([k,t])=>'<option value="'+k+'"'+(F.grp===k?' selected':'')+'>'+t+'</option>').join("")+'</select>'
  +'<select class="in" id="fst" aria-label="Trạng thái">'+[["open","Đang mở"],["red","Đỏ"],["yellow","Cảnh báo"],["wait","Chờ"],["ok","Đang làm đúng hạn"],["closed","Đã xong, hủy"],["all","Tất cả"]].map(([k,t])=>'<option value="'+k+'"'+(F.st===k?' selected':'')+'>'+t+'</option>').join("")+'</select><span class="sub">'+[A.length+' việc',...warn].join(" · ")+'</span></div>';
 if(F.st==="open") h+=daySec(A.filter(o=>o.d===td),td)+lateBox(A.filter(o=>o.d&&o.d<td))+soonSec(A,td)+(tab==="toi"?freeSteps():'')+noDay(A.filter(o=>!o.d));
 else h+=F.st==="closed"&&A.length?'<div class="card bx">'+doneList(A,td)+'</div>':A.length?'<div class="card bx">'+A.sort((a,b)=>F.st==="all"?(b.d||"0").localeCompare(a.d||"0"):(a.d||"9").localeCompare(b.d||"9")).map(o=>calItem(o,"d")).join("")+'</div>':'<div class="card bx sub">Không có việc nào khớp.</div>';
 MAIN.innerHTML=h;
 $("#fq").oninput=e=>{ F.q=e.target.value; clearTimeout(drawList.t); drawList.t=setTimeout(()=>{ drawList(tab); const q=$("#fq"); q.focus(); q.setSelectionRange(q.value.length,q.value.length); },250); };
 $("#fgrp").onchange=e=>{ F.grp=e.target.value; drawList(tab); }; $("#fst").onchange=e=>{ F.st=e.target.value; drawList(tab); };
 bindItems(MAIN); if(tab==="toi") todayFill(tday());
}

// ---------- chi tiết ----------
async function drawTask(id){
 let t=task(id);
 if(!t){ const {data}=await SB.from("job_tasks").select("*").eq("id",id).maybeSingle(); if(data){ TASKS.push(data); t=data; } }
 if(!t){ MAIN.innerHTML='<div class="card"><b>Không mở được việc này.</b><div class="sub" style="margin-top:4px">Việc đã bị xóa, hoặc tài khoản '+esc(ME.name||ME.email||"")+' không có quyền xem (chỉ người giao, người làm, người hỗ trợ và người quản lý công việc xem được). Nhờ người gửi link kiểm tra lại.</div><div style="margin-top:8px"><a href="#viec-fb" data-go="toi">Về danh sách</a></div></div>'; return; }
 if(t.parent_id) return drawTask(t.parent_id);
 const s=JC.state(t,now()), isA=t.assignee_id===ME.id, isC=t.creator_id===ME.id, isS=!!t.support_id&&t.support_id===ME.id, canEd=MGR||isA||isC||isS, lk=JC.locked(t,MGR,now()), open=JC.isOpen(t), subs=subsOf(t.id), pg=progressOf(t);
 let acts='';
 if(open&&t.status==="new"&&(isA||MGR)&&!lk) acts+='<button class="btn pri" data-st="doing">'+(isA?'Nhận làm':'Chuyển đang làm thay người làm')+'</button>';
 if(open&&canEd) acts+='<button class="btn'+(t.status==="doing"&&!lk?'':' pri')+'" id="bRep">Báo cáo tiến độ</button>';
 if(open&&t.status==="doing"&&canEd&&!lk&&s.k!=="red") acts+='<button class="btn pri" data-st="done">Hoàn thành</button>';
 if(open&&MGR&&s.k==="red") acts+='<button class="btn pri" data-st="done">Xác nhận hoàn thành (trễ)</button>';
 if(!open&&(MGR||(!t.late&&canEd))) acts+='<button class="btn" data-st="doing">Mở lại</button>';
 if(open&&canEd&&!lk) acts+='<button class="btn bad" data-st="cancel">Hủy việc</button>';
 const canDel=MGR||(isC&&!t.confirmed_at&&!t.late);
 let h='<div class="row" style="justify-content:space-between;margin-bottom:6px"><a href="#viec-fb" data-go="'+esc(PREV)+'" class="sub">‹ Quay lại</a><div class="row" style="gap:6px"><button class="btn sm" type="button" id="bLink" title="Người nhận phải đăng nhập và có quyền xem việc này">Copy link</button>'+(canEd&&!lk?'<button class="btn sm" type="button" data-ed="'+esc(t.id)+'">Sửa</button>':'')+'</div></div>'
  +'<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><h1 style="margin:0;overflow-wrap:anywhere">'+esc(t.title)+'</h1>'+stPill(t)+'</div>'
  +(s.why?'<div class="msg '+(s.k==="red"?'bad':s.k==="yellow"?'warn':'ok')+'">'+esc(s.why)+(s.k==="red"?'. Việc tính là trễ. Chỉ quản lý công việc đổi trạng thái hoặc xác nhận hoàn thành, người làm vẫn báo cáo tiến độ được.':'')+'</div>':'')
  +'<dl class="kv" style="margin:10px 0 0"><dt>Nhóm</dt><dd>'+esc(JC.lab(JC.GROUPS,t.grp))+'</dd>'+(t.fb_unit_name?'<dt>Vùng đơn vị</dt><dd>'+esc(t.fb_unit_name)+'</dd>':'')
  +'<dt>Người thực hiện</dt><dd><b>'+esc(pname(t.assignee_id))+'</b></dd><dt>Người tạo</dt><dd>'+esc(pname(t.creator_id))+'</dd><dt>Người hỗ trợ</dt><dd>'+(t.support_id?esc(pname(t.support_id)):'<span class="sub">Không có</span>')+'</dd>'
  +'<dt>Bắt đầu, hạn</dt><dd>'+(t.start_on?dm(t.start_on)+' → ':'')+(t.due_on?'<b>'+dm(t.due_on)+'/'+t.due_on.slice(0,4)+'</b>':'Chưa có hạn')+'</dd>'
  +'<dt>Xác nhận làm</dt><dd>'+(t.confirmed_at?dtm(t.confirmed_at):'Chưa')+'</dd><dt>Báo cáo gần nhất</dt><dd>'+(t.last_report_at?dtm(t.last_report_at):'Chưa có')+'</dd>'
  +(t.done_at?'<dt>'+(t.status==="cancel"?'Hủy lúc':'Xong lúc')+'</dt><dd>'+dtm(t.done_at)+(t.done_by?' · '+esc(pname(t.done_by)):'')+(t.late?' · <b style="color:var(--bad)">trễ việc</b>':'')+'</dd>':'')+'</dl>'
  +(t.note?'<div style="margin-top:10px"><span class="sub">Kết quả cần đạt</span><div style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(t.note)+'</div></div>':'')
  +(t.memo?'<div style="margin-top:8px"><span class="sub">Ghi chú</span><div style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(t.memo)+'</div></div>':'')
  +(acts?'<div class="row" style="margin-top:12px">'+acts+'</div>':'')+'<div id="repBox"></div></div>'
  +'<h2>Việc con '+(pg?'<span class="n">'+pg[0]+'/'+pg[1]+'</span>':'')+'</h2><div class="sublist card" style="padding:0">'
  +(subs.length?subs.map(x=>'<div class="sitem'+(x.status==="done"?' dn':'')+'"><input type="checkbox" data-sub="'+esc(x.id)+'"'+(x.status==="done"?' checked':'')+(canEd?'':' disabled')+' aria-label="Xong: '+esc(x.title)+'"><div class="sn">'+esc(x.title)+(x.done_at&&x.status==="done"?'<div class="sub">'+esc(pname(x.done_by))+' · '+dtm(x.done_at)+'</div>':'')+'</div>'+(canEd&&(MGR||x.creator_id===ME.id)?'<button class="x" data-sdel="'+esc(x.id)+'" title="Xóa việc con" aria-label="Xóa việc con">×</button>':'')+'</div>').join(""):'<div class="sitem sub">Chưa có việc con.</div>')
  +'</div>'+(canEd?'<form class="row" id="sf" style="margin-top:6px;flex-wrap:nowrap"><input class="in" id="sIn" maxlength="300" placeholder="Thêm việc con" style="flex:1"><button class="btn">Thêm</button></form>':'')
  +'<h2>Nhật ký</h2><div class="card"><div class="log" id="logBox"><div class="sub">Đang tải…</div></div></div>'
  +(canDel?'<div style="margin-top:14px;text-align:right"><button class="btn sm bad" id="bDel">Xóa việc</button></div>':'');
 MAIN.innerHTML=h;
 $$("[data-st]").forEach(b=>b.onclick=()=>setStatus(t,b.dataset.st,b));
 $$("[data-ed]").forEach(b=>b.onclick=()=>openEd(t));
 if($("#bLink")) $("#bLink").onclick=()=>copyLink(t);
 if($("#bRep")) $("#bRep").onclick=()=>{ $("#repBox").innerHTML='<div class="f" style="margin-top:10px"><label for="repT">Tiến độ đến hôm nay (đã làm gì, vướng gì, bước tiếp)</label><textarea class="in" id="repT" maxlength="4000"></textarea></div><div class="row"><button class="btn pri" id="repS">Gửi báo cáo</button><span class="sub" id="repM"></span></div>'; $("#repT").focus();
  $("#repS").onclick=async()=>{ const v=$("#repT").value.trim(); if(!v){ $("#repM").textContent="Ghi vài dòng tiến độ."; return; } $("#repS").disabled=true;
   const {error}=await SB.from("job_logs").insert({task_id:t.id,kind:"report",note:v,by:ME.id}); if(error){ $("#repS").disabled=false; $("#repM").textContent="Chưa gửi được: "+errText(error); return; }
   toast("Đã báo cáo tiến độ"); await loadAll(); drawTask(t.id); }; };
 $$("[data-sub]").forEach(c=>c.onchange=async()=>{ c.disabled=true; const {error}=await SB.from("job_tasks").update({status:c.checked?"done":"new"}).eq("id",c.dataset.sub);
  if(error){ c.checked=!c.checked; c.disabled=false; toast("Chưa lưu được: "+errText(error)); return; } await loadAll(); drawTask(t.id); });
 $$("[data-sdel]").forEach(b=>b.onclick=async()=>{ const x=task(b.dataset.sdel); if(!x||!confirm('Xóa việc con "'+x.title+'"?')) return; const {error}=await SB.from("job_tasks").delete().eq("id",x.id); if(error){ toast("Chưa xóa được: "+errText(error)); return; } await loadAll(); drawTask(t.id); });
 if($("#sf")) $("#sf").onsubmit=async e=>{ e.preventDefault(); const v=$("#sIn").value.trim(); if(!v) return; $("#sIn").disabled=true;
  const {error}=await SB.from("job_tasks").insert({title:v.slice(0,300),parent_id:t.id,assignee_id:t.assignee_id,grp:t.grp,sort:subs.length}); if(error){ $("#sIn").disabled=false; toast("Chưa thêm được: "+errText(error)); return; }
  await loadAll(); drawTask(t.id); setTimeout(()=>$("#sIn")&&$("#sIn").focus(),0); };
 if($("#bDel")) $("#bDel").onclick=async()=>{ if(!confirm("Xóa hẳn việc này và các việc con? Nhật ký cũng bị xóa.")) return; const {error}=await SB.from("job_tasks").delete().eq("id",t.id); if(error){ toast("Chưa xóa được: "+errText(error)); return; } TASKS=TASKS.filter(x=>x.id!==t.id&&x.parent_id!==t.id); toast("Đã xóa"); go("toi"); };
 drawLog(t);
}
// link chia sẻ: không công khai, người mở phải đăng nhập; máy chủ (RLS job_tasks) chỉ trả việc họ được xem
const jobLink=id=>location.origin+location.pathname+"#viec-fb/viec/"+encodeURIComponent(id);
async function copyLink(t,box){ const u=jobLink(t.id), ok=()=>toast("Đã copy link. Người nhận phải đăng nhập và có quyền xem việc này mới mở được");
 try{ await navigator.clipboard.writeText(u); return ok(); }catch(e){}
 if(box){ box.innerHTML='<input class="in" readonly value="'+esc(u)+'" style="width:100%;margin-top:6px">'; const i=box.querySelector("input"); i.focus(); i.select(); return; }
 drawer('<div class="dh"><div><h2>Link công việc</h2></div><button class="btn sm" data-close>Đóng</button></div><div class="db"><input class="in" id="vjLk" readonly value="'+esc(u)+'" style="width:100%"><div class="sub" style="margin-top:6px">Giữ vào ô để chọn và copy. Người nhận phải đăng nhập và có quyền xem việc này mới mở được.</div></div>');
 const i=document.getElementById("vjLk"); if(i){ i.focus(); i.select(); } }
async function setStatus(t,st,btn){
 if(st==="cancel"&&!confirm("Hủy việc này?")) return;
 if(st==="done"){ const open=subsOf(t.id).filter(x=>x.status==="new"||x.status==="doing").length; if(open&&!confirm("Còn "+open+" việc con chưa xong. Vẫn đánh dấu hoàn thành?")) return; }
 if(st==="doing"&&!t.due_on&&!t.parent_id){ toast("Nhập hạn hoàn thành rồi chuyển sang đang làm"); return openEd(t,{needDue:1}); }
 btn.disabled=true; const {error}=await SB.from("job_tasks").update({status:st}).eq("id",t.id);
 if(error){ btn.disabled=false; toast(errText(error)); return; }
 toast(st==="doing"&&t.status==="new"?"Đã chuyển sang đang làm, tính theo hạn "+dm(t.due_on):st==="done"?"Đã hoàn thành":st==="cancel"?"Đã hủy":"Đã mở lại"); await loadAll(); drawTask(t.id);
}
// ---------- Thực địa: gửi việc đi thực địa, xem lần đi (bảng fw_tasks, fw_places ở thuc-dia-dms.sql) ----------
async function fwBox(t,canEd){
 const box=D$("#eFw"); if(!box) return; const IN="width:100%;border:1px solid var(--line);border-radius:8px;padding:7px 9px;background:var(--surface);font:inherit;color:inherit";
 const pl=await SB.from("fw_places").select("id,name,lat,lng,address").eq("active",true).order("name").limit(3000);
 if(pl.error) { box.remove(); return; } // chưa bật thực địa hoặc không có quyền
 const {data:L}=await SB.from("fw_tasks").select("id,due,place,status,assignee").eq("job_id",t.id).order("due",{ascending:false}).limit(20);
 const P=pl.data||[], ST={open:"Chưa đi",done:"Đã xong",skip:"Không làm được"};
 box.innerHTML='<div class="sub" style="font-weight:600">Thực địa</div>'
  +((L||[]).length?(L||[]).map(f=>'<div class="sub" style="font-size:13px">'+dm(f.due)+' · '+esc(f.place||"Không ghi điểm")+' · '+esc(pname(f.assignee))+' · <b>'+(ST[f.status]||f.status)+'</b></div>').join(""):'<div class="sub" style="font-size:13px">Chưa gửi đi thực địa. Check-in, ghi việc tại điểm sẽ tự thành báo cáo tiến độ của việc này.</div>')
  +(canEd&&t.assignee_id?'<details style="margin-top:6px"><summary class="btn" style="display:inline-block;cursor:pointer">Gửi đi thực địa</summary><div style="margin-top:6px;display:grid;gap:6px">'
   +'<label class="sub">Ngày đi<input type="date" id="fwD" value="'+tday()+'" style="'+IN+'"></label>'
   +'<label class="sub">Điểm trong danh bạ<select id="fwP" style="'+IN+'"><option value="">Không chọn, ghi tay bên dưới</option>'+P.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+(x.address?' · '+esc(x.address.slice(0,50)):'')+'</option>').join("")+'</select></label>'
   +'<label class="sub">Địa điểm<input id="fwN" maxlength="200" placeholder="Tên khách, vườn, xã" style="'+IN+'"></label>'
   +'<label class="sub">Tọa độ (dán link Google Maps hoặc vĩ độ, kinh độ)<input id="fwLL" placeholder="12.71, 108.07" style="'+IN+'"></label>'
   +'<div class="row"><button class="btn pri" type="button" id="fwS">Gửi cho '+esc(pname(t.assignee_id))+'</button><span class="sub" id="fwM"></span></div></div></details>':'');
 const sel=D$("#fwP"); if(sel) sel.onchange=()=>{ const x=P.find(q=>q.id===sel.value); if(x){ D$("#fwN").value=x.name; D$("#fwLL").value=x.lat.toFixed(6)+", "+x.lng.toFixed(6); } };
 const b=D$("#fwS"); if(b) b.onclick=async()=>{
  const v=D$("#fwLL").value.trim(), m=v.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/)||v.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if(v&&!m){ D$("#fwM").textContent="Chưa đọc được tọa độ."; return; }
  b.disabled=true; const {error}=await SB.rpc("fw_task_from_job",{p_job:t.id,p_due:D$("#fwD").value||tday(),p_place:D$("#fwN").value.trim(),p_lat:m?+m[1]:null,p_lng:m?+m[2]:null,p_radius:300,p_photo:true,p_place_id:sel&&sel.value||null});
  if(error){ b.disabled=false; D$("#fwM").textContent="Chưa gửi được: "+errText(error); return; }
  toast("Đã gửi đi thực địa"); fwBox(t,canEd);
 };
}
async function drawLog(t){
 const {data,error}=await SB.from("job_logs").select("*").eq("task_id",t.id).order("at",{ascending:false}).limit(200);
 const box=$("#logBox"); if(!box) return; if(error){ box.innerHTML='<div class="sub">Chưa tải được nhật ký.</div>'; return; }
 box.innerHTML=(data||[]).map(l=>{ const lines=l.kind==="report"?[l.note]:[l.note,...JC.diffText(l.diff,pname)].filter(Boolean);
  return '<div class="li '+esc(l.kind)+'"><div class="sub">'+dtm(l.at)+' · '+esc(pname(l.by)||"Hệ thống")+(l.kind==="report"?' · <b>'+(l.diff&&l.diff.src==="field"?'báo cáo từ thực địa':'báo cáo tiến độ')+'</b>':'')+'</div><div class="lt">'+esc(lines.join("\n")||"Sửa")+'</div></div>'; }).join("")||'<div class="sub">Chưa có nhật ký.</div>';
}


// ---------- Tất cả: lịch như Vùng đơn vị (trễ hạn, chưa có ngày, tháng) ----------
const shortV=n=>String(n||"").replace(/^v[uù]ng\s+tr[oồ]ng\s+(s[aầ]u\s+ri[eê]ng\s+)?/i,"").trim();
const ITEM='display:block;width:100%;text-align:left;border:0;border-radius:6px;padding:3px 6px;margin-top:3px;cursor:pointer;font:inherit;font-size:12px;line-height:1.35;';
const ITEM_BG={red:'background:#fee2e2;color:#b91c1c',yellow:'background:#fef3c7;color:#92400e',wait:'background:#e0ecf7;color:#1e4b73',ok:'background:var(--chip);color:inherit',done:'background:#dcfce7;color:#15803d;text-decoration:line-through',donelate:'background:#f3e1df;color:#7a2a22;text-decoration:line-through',fb:'background:#efe7d8;color:#5a4316',fbdone:'background:#efe7d8;color:#5a4316;opacity:.65;text-decoration:line-through',cancel:'background:#eceff1;color:#6b7280;text-decoration:line-through'};
function tickBox(t){ if(!JC.isOpen(t)&&t.status!=="done") return ""; const can=(MGR||t.assignee_id===ME.id||t.creator_id===ME.id||t.support_id===ME.id)&&!JC.locked(t,MGR,now())&&!(t.late&&!MGR);
 return '<input type="checkbox" data-done="'+esc(t.id)+'" title="Tích khi xong" aria-label="Xong: '+esc(t.title)+'"'+(t.status==="done"?' checked':'')+(can?'':' disabled')+' style="width:18px;height:18px;margin:6px 0 0;flex:none">'; }
function fbTick(f){ return '<input type="checkbox" data-fbx="'+esc(f.uid)+'" data-fbi="'+f.i+'" title="Tích khi xong" aria-label="Xong: '+esc(f.x.act||"")+'"'+(f.x.done?' checked':'')+' style="width:18px;height:18px;margin:6px 0 0;flex:none">'; }
function calItem(o,full){
 // một dòng: ô tích, ngày (full="d"), nội dung, nút Nhận làm và Dời ở cuối
 if(full===true||full==="d"||full==="k") return '<div class="iw">'+(o.t?tickBox(o.t)||'<span class="tk"></span>':o.v?'<span class="tk"></span>':fbTick(o.fb))+(full==="d"?'<span class="id"'+(o.d&&o.d<tday()&&isOp(o)?' style="color:var(--bad)"':'')+'>'+dwm(o.d)+'</span>':full==="k"?'<span class="id">'+(doneAt(o)?dtm(doneAt(o)).slice(6):'')+'</span>':'')+'<div class="ib">'+(full==="k"?itemRow(o,1):calItem(o,"x"))+(o.t?subRows(o.t):'')+'</div>'+(o.t?actRow(o.t):'')+'</div>';
 if(full==="x") return itemRow(o);
 if(o.t){ const t=o.t, s=JC.state(t,now()), v=shortV(t.fb_unit_name), who=pname(t.assignee_id);
  const head=v||JC.lab(JC.GROUPS,t.grp), cut=(x,n)=>full||x.length<=n?x:x.slice(0,n)+"…";
  return '<button type="button" data-ed="'+esc(t.id)+'" title="'+esc(head+": "+t.title+(t.note?" → "+t.note:"")+" · Làm: "+who+" · "+s.label+(s.why?" ("+s.why+")":""))+'" style="'+ITEM+ITEM_BG[t.status==="cancel"?"cancel":s.k==="cancel"?"ok":s.k]+'">'+(t.status==="cancel"?'<span style="text-decoration:none;display:inline-block;font-size:11px;font-weight:700;background:#cfd8dc;color:#37474f;border-radius:6px;padding:0 6px;margin-right:4px">'+(t.auto_cancel?'Tự hủy':'Đã hủy')+'</span>':'')+'<b>'+esc(cut(head,full?99:22))+'</b> '+esc(cut(t.title,full?999:40))
   +' <span style="opacity:.75">· '+esc(who.split(" ").pop())+'</span>'+'</button>'; }
 if(o.v){ const v=o.v, late=!v.done&&v.d&&v.d<tday(), k=SRC[v.src]; return '<button type="button" data-v="'+v.src+'" data-vid="'+esc(v.id)+'" title="'+esc(k[0]+" · "+v.name+": "+v.act+(v.n?" → "+v.n:"")+(v.who?" · Làm: "+v.who:""))+'" style="'+ITEM+k[2]+(v.done?';opacity:.7':late?';box-shadow:inset 3px 0 0 var(--bad)':'')+'"><span style="font-size:11px;font-weight:700;border:1px solid currentColor;border-radius:6px;padding:0 5px;margin-right:4px">'+k[0]+'</span><b>'+esc(full||v.name.length<=22?v.name:v.name.slice(0,22)+"…")+'</b> '+(v.done?'✓ ':'')+esc(full||v.act.length<=40?v.act:v.act.slice(0,40)+"…")+(v.who?' <span style="opacity:.75">· '+esc(v.who.split(" ").pop())+'</span>':'')+'</button>'; }
 const x=o.fb.x; return '<button type="button" data-fbu="'+esc(o.fb.uid)+'" data-fbi="'+o.fb.i+'" title="'+esc("Bước tiếp theo Vùng đơn vị · "+o.fb.name+": "+(x.act||"")+(x.res?" → "+x.res:""))+'" style="'+ITEM+ITEM_BG[x.done?"fbdone":"fb"]+'"><b>'+esc(full?shortV(o.fb.name):shortV(o.fb.name).slice(0,22))+'</b> '+esc(full?(x.act||""):(x.act||"").slice(0,40))+'</button>';
}
async function drawAll(){
 const td=tday(); CALM=CALM||td.slice(0,7); const [y,m]=CALM.split("-").map(Number);
 const fbOk=["owner","manager"].includes(ME.role);
 if(fbOk&&!FBUNITS){ MAIN.innerHTML='<div class="sub" style="padding:20px">Đang tải…</div>'; await loadFb(); if(PATH.split("/")[0]!=="tat-ca") return; }
 const showFb=fbOk&&F.fb!==false&&!!FBNOTES;
 const T=TASKS.filter(t=>!t.parent_id&&t.status!=="cancel").filter(t=>!F.who||(F.who==="me"?t.assignee_id===ME.id||t.creator_id===ME.id:t.assignee_id===F.who)).filter(t=>!F.grp||t.grp===F.grp);
 const items=T.map(t=>({d:t.due_on||"",t}));
 const cut30=JC.addDays(td,-30), CX=TASKS.filter(t=>!t.parent_id&&t.status==="cancel"&&String(t.done_at||t.updated_at||t.created_at||"").slice(0,10)>=cut30)
  .filter(t=>!F.who||(F.who==="me"?t.assignee_id===ME.id||t.creator_id===ME.id:t.assignee_id===F.who)).filter(t=>!F.grp||t.grp===F.grp)
  .sort((a,b)=>String(b.done_at||"").localeCompare(String(a.done_at||"")));
 const cxHtml=CX.length?'<details class="card bx" data-k="cx"><summary><b>Đã hủy 30 ngày qua</b><span class="sub">'+CX.length+' việc</span></summary><div class="sub" style="font-size:12px;margin:2px 0 4px">Đã hủy: người làm, người giao hoặc quản lý hủy. Tự hủy: chờ quá 2 ngày không chuyển sang đang làm, tính vào cột Hủy.</div>'+CX.map(t=>'<div style="display:flex;gap:6px;align-items:flex-start"><span class="sub" style="font-size:12px;min-width:44px;padding-top:5px">'+(t.done_at?dm(JC.vnToday(new Date(t.done_at))):'')+'</span><div style="flex:1;min-width:0">'+calItem({d:t.due_on||"",t},"x")+'</div></div>').join("")+'</details>':'';
 if(showFb&&!F.who&&(!F.grp||F.grp==="vung")) Object.entries(FBNOTES).forEach(([uid,n])=>(n.steps||[]).forEach((x,i)=>items.push({d:x.d||"",fb:{uid,i,name:((FBUNITS||[]).find(u=>u.id===uid)||{}).name||n.name||uid,x}})));
 VS.filter(vOk).forEach(v=>items.push({d:v.d,v}));
 const isLate=o=>o.d&&o.d<td&&isOp(o), late=items.filter(isLate).sort((a,b)=>a.d.localeCompare(b.d)), nod=items.filter(o=>!o.d&&!o.v&&isOp(o));
 const cnt=k=>T.filter(t=>JC.isOpen(t)&&JC.state(t,now()).k===k).length;
 const sel=(id,l,L,v)=>'<select class="in" id="'+id+'" aria-label="'+l+'">'+L.map(([k,t])=>'<option value="'+esc(k)+'"'+(v===k?' selected':'')+'>'+esc(t)+'</option>').join("")+'</select>';
 let h='<div class="row" style="justify-content:space-between;margin-bottom:6px"><h1 style="margin:0">Công việc đơn vị</h1><button class="btn pri sm" type="button" data-new>+ Thêm việc</button></div>'
  +todayBlock(items,late,td)+lateBox(late)
  +'<div class="fl"><button type="button" class="chip'+(VIEW!=="list"?' on':'')+'" data-view="cal">Lịch</button><button type="button" class="chip'+(VIEW==="list"?' on':'')+'" data-view="list">Danh sách</button>'
  +sel("aWho","Người",[["","Mọi người"],["me","Việc của tôi"],...PEOPLE.map(p=>[p.id,p.name])],F.who)+sel("aGrp","Nhóm",[["","Mọi nhóm"],...JC.GROUPS],F.grp)
  +(fbOk?'<label class="row" style="gap:6px;font-size:13px"><input type="checkbox" id="aFb"'+(F.fb!==false?' checked':'')+'> Bước ở Vùng đơn vị</label>':'')
  +'<span class="sub">'+[cnt("red")?'<b style="color:var(--bad)">'+cnt("red")+' đỏ</b>':'',cnt("yellow")?'<b style="color:var(--warn)">'+cnt("yellow")+' cảnh báo</b>':'',cnt("wait")?cnt("wait")+' chờ':''].filter(Boolean).join(" · ")+'</span></div>'
  +freeSteps()+noDay(nod.concat(items.filter(o=>!o.d&&o.v)));
 if(VIEW==="list") h+=timeline(items,td)+cxHtml;
 else {
 h+='<div class="row" style="justify-content:space-between;margin:6px 0;flex-wrap:nowrap"><div class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn sm" data-m="-1" aria-label="Tháng trước">‹</button><b style="min-width:110px;text-align:center">Tháng '+m+'/'+y+'</b><button class="btn sm" data-m="1" aria-label="Tháng sau">›</button></div><button class="btn sm" data-m="0">Hôm nay</button></div>';
 const by={}; items.forEach(o=>{ if(o.d&&o.d.startsWith(CALM)) (by[o.d]=by[o.d]||[]).push(o); });
 const WD=["CN","T2","T3","T4","T5","T6","T7"], days=new Date(Date.UTC(y,m,0)).getUTCDate();
 if(innerWidth<760){ const ks=Object.keys(by).sort();
  const D1=k=>'<div class="card bx'+(k===td?' td':'')+'"><b>'+dwm(k)+'</b>'+(k===td?' <span class="sub">hôm nay</span>':'')+dayItems(by[k],true)+'</div>', old=ks.filter(k=>k<td), nw=ks.filter(k=>k>=td);
  h+=ks.length?nw.map(D1).join("")+(old.length?'<details class="card bx" data-k="old"'+(nw.length?'':' open')+'><summary><b>Các ngày đã qua</b><span class="sub">'+old.length+' ngày</span></summary>'+old.map(D1).join("")+'</details>':''):'<div class="card sub" style="margin-top:6px">Tháng này chưa có việc nào.</div>';
 } else { const first=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;
  h+='<div class="cal">'+["T2","T3","T4","T5","T6","T7","CN"].map(w=>'<div class="sub" style="text-align:center">'+w+'</div>').join("")+'<div></div>'.repeat(first)
   +Array.from({length:days},(_,i)=>{ const k=CALM+"-"+String(i+1).padStart(2,"0"), L=by[k]||[]; return '<div class="d'+(k===td?' td':'')+'" data-day="'+k+'"><div class="sub" style="font-weight:600">'+(i+1)+'</div>'+dayItems(L,false)+'</div>'; }).join("")+'</div>'
   +'<div class="sub" style="margin-top:6px">Bấm vào một ngày trống để thêm việc cho ngày đó.</div>'; }
 h+=cxHtml;
 }
 MAIN.innerHTML=h;
 $$("[data-view]").forEach(b=>b.onclick=()=>{ VIEW=b.dataset.view; try{ localStorage.setItem("vjView",VIEW); }catch(e){} drawAll(); });
 $$("[data-m]").forEach(b=>b.onclick=()=>{ const v=+b.dataset.m; if(!v) CALM=tday().slice(0,7); else CALM=new Date(Date.UTC(y,m-1+v,1)).toISOString().slice(0,7); drawAll(); });
 $("#aWho").onchange=e=>{ F.who=e.target.value; drawAll(); }; $("#aGrp").onchange=e=>{ F.grp=e.target.value; drawAll(); };
 if($("#aFb")) $("#aFb").onchange=e=>{ F.fb=e.target.checked; drawAll(); };
 bindItems(MAIN); todayFill(td);
 $$("[data-day]").forEach(d=>d.addEventListener("click",e=>{ if(e.target.closest("button,details")) return; openEd(null,{d:d.dataset.day}); }));
}
// ---------- các phần của danh sách: Hôm nay, Trễ (đóng sẵn, bấm mới mở), Sắp tới ----------
const dwm=d=>d?["CN","T2","T3","T4","T5","T6","T7"][new Date(d+"T00:00:00Z").getUTCDay()]+" "+dm(d):"";
let LATE_OPEN=(()=>{ try{ return localStorage.getItem("vjLate")==="1"; }catch(e){ return false; } })();
const whoOf=o=>o.t?o.t.assignee_id:o.v?o.v.pid:"";
function lateBox(L){ if(!L.length) return ""; const n={}; L.forEach(o=>{ const p=whoOf(o); if(p) n[p]=(n[p]||0)+1; }); const K=Object.entries(n).sort((a,b)=>b[1]-a[1]);
 return '<details class="card bx lt" data-k="late"'+(LATE_OPEN?' open':'')+'><summary><b>Trễ hạn '+L.length+'</b><span class="sub">'+(PATH==="toi"?'bấm để xem và xử lý':K.slice(0,5).map(([p,x])=>esc(pname(p))+' '+x).join(" · "))+'</span></summary>'+lateBar(L)+L.sort((a,b)=>a.d.localeCompare(b.d)).map(o=>calItem(o,"d")).join("")+'</details>'; }
const daySec=(L,td)=>'<div class="card bx td"><b>Hôm nay, '+dwm(td)+'</b> <span class="sub">'+(L.length?L.length+' việc đến hạn':'không có việc đến hạn')+'</span>'+L.map(o=>calItem(o,true)).join("")+'</div>';
function soonSec(items,td){ const L=items.filter(o=>o.d>td&&isOp(o)).sort((a,b)=>a.d.localeCompare(b.d)), cut=JC.addDays(td,14), a=L.filter(o=>o.d<=cut), b=L.filter(o=>o.d>cut);
 return (a.length?'<div class="card bx"><b>Sắp tới</b> <span class="sub">'+a.length+' việc trong 14 ngày</span>'+a.map(o=>calItem(o,"d")).join("")+'</div>':'')+(b.length?'<details class="card bx" data-k="far"><summary><b>Sau 14 ngày</b><span class="sub">'+b.length+' việc</span></summary>'+b.map(o=>calItem(o,"d")).join("")+'</details>':''); }
// nội dung một mục trên một dòng: việc bên trái, người và tình trạng bên phải; bấm để mở đầy đủ
function itemRow(o,dn){ let at, css, tt, ti, m;
 if(o.t){ const t=o.t, s=JC.state(t,now()), v=window.DH?DH.short(t.fb_unit_name):shortV(t.fb_unit_name), who=pname(t.assignee_id), my=PATH==="toi"&&t.assignee_id===ME.id;
  at='data-ed="'+esc(t.id)+'"'; css=ITEM_BG[t.status==="cancel"?"cancel":s.k==="cancel"?"ok":s.k]; ti=(v||JC.lab(JC.GROUPS,t.grp))+": "+t.title+(t.note?" → "+t.note:"")+(t.memo?" · Ghi chú: "+t.memo:"")+" · Làm: "+who+(t.creator_id!==t.assignee_id?" · Giao: "+pname(t.creator_id):"")+" · "+s.label+(s.why?" ("+s.why+")":"");
  tt=(t.status==="cancel"?'<span style="font-size:11px;font-weight:700;background:#cfd8dc;color:#37474f;border-radius:6px;padding:0 6px;margin-right:4px">'+(t.auto_cancel?'Tự hủy':'Đã hủy')+'</span>':'')+'<b>'+esc(v||JC.lab(JC.GROUPS,t.grp))+'</b> '+esc(t.title);
  m=[my?(t.creator_id!==t.assignee_id?"Giao: "+pname(t.creator_id):""):who,s.k==="ok"||!s.why?"":s.why.split(",")[0]];
  const ko=t.status==="done"&&!t.parent_id?kidsOpen(t.id).length:0; if(ko&&!dn){ css=ITEM_BG.ok; m.push("Đã bấm xong nhưng còn "+ko+" việc con"); }
  if(dn){ css=css.replace("text-decoration:line-through",""); const by=doneWho(o), k=doneDay(o); m=[who,t.done_by&&t.done_by!==t.assignee_id?by+(t.status==="cancel"?" hủy":" bấm xong"):"",t.status==="done"?doneIn(t):"",t.due_on&&k>t.due_on&&t.status==="done"?"sau hạn "+JC.dayDiff(k,t.due_on)+" ngày":""]; ti+=t.done_at?" · "+(t.status==="cancel"?"Hủy":"Xong")+" "+dtm(t.done_at)+", người bấm: "+by+(t.confirmed_at?" · Nhận "+dtm(t.confirmed_at):" · Tạo "+dtm(t.created_at)):""; } }
 else if(o.v){ const v=o.v, k=SRC[v.src], late=!v.done&&v.d&&v.d<tday();
  at='data-v="'+v.src+'" data-vid="'+esc(v.id)+'"'; css=k[2]+(v.done?';opacity:.7':late?';box-shadow:inset 3px 0 0 var(--bad)':''); ti=k[0]+" · "+v.name+": "+v.act+(v.n?" → "+v.n:"")+(v.done?"":" · Bấm để ghi kết quả");
  tt='<span style="font-size:11px;font-weight:700;border:1px solid currentColor;border-radius:6px;padding:0 5px;margin-right:4px">'+k[0]+'</span><b>'+esc(v.name)+'</b> '+(v.done?'✓ ':'')+esc(v.act);
  m=[v.n||"",PATH==="toi"?"":v.who||"Chưa có người phụ trách",v.wait&&!v.done?"Chờ quản lý quyết":"",late?"Trễ "+JC.dayDiff(tday(),v.d)+" ngày":""]; }
 else { const x=o.fb.x; at='data-fbu="'+esc(o.fb.uid)+'" data-fbi="'+o.fb.i+'"'; css=ITEM_BG[x.done?"fbdone":"fb"]; ti="Bước tiếp theo Vùng đơn vị · "+o.fb.name+": "+(x.act||"")+(x.res?" → "+x.res:""); tt='<b>'+esc(shortV(o.fb.name))+'</b> '+esc(x.act||""); m=[x.res||""]; }
 m=m.filter(Boolean); return '<button type="button" class="it" '+at+' title="'+esc(ti)+'" style="'+ITEM+css+'"><span class="t">'+tt+'</span>'+(m.length?'<span class="m">'+esc(m.join(" · "))+'</span>':'')+'</button>'; }
const lateBar=L=>{ const n={}; L.forEach(o=>{ const p=o.t?o.t.assignee_id:o.v?o.v.pid:""; if(p) n[p]=(n[p]||0)+1; }); const K=Object.entries(n).sort((a,b)=>b[1]-a[1]), bk=L.filter(o=>o.t).length>1;
 return (canSeeAll()&&(K.length>1||F.who))||bk?'<div class="row" style="gap:6px;margin:6px 0">'+(canSeeAll()?K.map(([p,x])=>'<button type="button" class="chip'+(F.who===p?' on':'')+'" data-pw="'+esc(p)+'">'+esc(pname(p))+' '+x+'</button>').join(""):'')+(bk?'<button type="button" class="btn sm" data-bulk>Xử lý nhiều việc</button>':'')+'</div>':''; };
// lịch: việc đang mở hiện trước, việc đã xong gom thành một dòng
const dayItems=(L,full)=>{ const o=L.filter(isOp), d=L.filter(x=>!isOp(x)); return o.map(x=>calItem(x,full)).join("")+(d.length?'<details class="ddn"><summary style="cursor:pointer;font-size:12px;color:var(--good);padding:4px 2px">✓ '+d.length+' việc xong</summary>'+d.map(x=>calItem(x,full)).join("")+'</details>':''); };
// ---------- khối Hôm nay: hạn hôm nay, quá hạn, đang thực địa, báo cáo hôm nay ----------
let TODAY_OPEN=(()=>{ try{ return localStorage.getItem("vjToday")!=="0"; }catch(e){ return true; } })();
function todayBlock(items,late,td){ const due=items.filter(o=>o.d===td&&isOp(o));
 return dailyBar(td)+'<details class="card bx td" id="tdB" data-k="today"'+(TODAY_OPEN?' open':'')+'><summary><b>Hôm nay, '+dwm(td)+'</b><span class="sub"><b>'+due.length+'</b> việc đến hạn · <span id="tdF">…</span> đang thực địa · <span id="tdR">…</span> báo cáo</span></summary>'
  +(due.length?due.slice(0,12).map(o=>calItem(o,true)).join("")+(due.length>12?'<div class="sub">và '+(due.length-12)+' việc nữa, xem ở lịch bên dưới</div>':''):'<div class="sub">Không có việc đến hạn hôm nay.</div>')
  +'<div class="tdc" hidden style="margin-top:8px"><div><div class="tdh">Đang thực địa</div><div id="tdFL"></div></div><div><div class="tdh">Mới báo cáo</div><div id="tdRL"></div></div></div></details>'; }
async function todayFill(td){
 const qb=ROOT.querySelector("#dqB"); if(qb) qb.onclick=e=>{ e.preventDefault(); openDaily(td); };
 const nb=ROOT.querySelector("#dqN"); if(nb) nb.onclick=async()=>{ nb.disabled=true; try{ await pushOn(); toast("Đã bật nhắc việc trên máy này"); nb.remove(); }catch(e){ nb.disabled=false; toast(/iPhone|iPad/.test(navigator.userAgent)&&!navigator.standalone?"iPhone: thêm trang ra màn hình chính rồi bật lại":(e.message||"Chưa bật được")); } };
 const b=ROOT.querySelector("#tdB"); if(!b) return;
 b.addEventListener("toggle",()=>{ TODAY_OPEN=b.open; try{ localStorage.setItem("vjToday",b.open?"1":"0"); }catch(e){} });
 const from=new Date(td+"T00:00:00+07:00").toISOString(), hm=iso=>dtm(iso).slice(6);
 const set=(id,v)=>{ const e=ROOT.querySelector("#"+id); if(e) e.innerHTML=v; }, grid=()=>{ const e=ROOT.querySelector("#tdB .tdc"); if(e) e.hidden=false; };
 // báo cáo tiến độ hôm nay (theo quyền xem việc)
 try{ const {data,error}=await SB.from("job_logs").select("task_id,by,at,kind,note,diff").gte("at",from).eq("kind","report").order("at",{ascending:false}).limit(60);
  const L=(error?[]:data||[]).filter(l=>task(l.task_id)).concat(VS.filter(v=>v.done&&v.d===td).map(v=>({v,at:v.at}))).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  set("tdR",'<b>'+L.length+'</b>'); if(L.length) grid();
  set("tdRL",L.length?L.slice(0,8).map(l=>l.v?'<div class="tdi"><span class="sub">'+hm(l.at)+'</span> <b>'+esc(l.v.who||"")+'</b>: '+esc(l.v.act+(l.v.n?". "+l.v.n:""))+'<div class="sub">'+SRC[l.v.src][0]+' · '+esc(l.v.name)+'</div></div>':'<a href="#viec-fb" data-go="viec/'+esc(l.task_id)+'" class="tdi"><span class="sub">'+hm(l.at)+'</span> <b>'+esc(pname(l.by))+'</b>: '+esc(String(l.note||"").slice(0,90))+'<div class="sub">'+esc((task(l.task_id)||{}).title||"")+(l.diff&&l.diff.src==="field"?' · từ thực địa':'')+'</div></a>').join(""):'<div class="sub">Chưa có báo cáo nào hôm nay.</div>');
 }catch(e){ set("tdRL",""); }
 // đang thực địa: lần ghi gần nhất hôm nay của từng người, chưa kết thúc ngày (không hiện tọa độ)
 try{ const {data,error}=await SB.from("fw_logs").select("by,at,kind,place,task_id").gte("at",from).order("at",{ascending:false}).limit(500);
  if(error) throw error; const last={}, ci={}; (data||[]).forEach(l=>{ if(!last[l.by]) last[l.by]=l; if(l.kind==="checkin") ci[l.by]=(ci[l.by]||0)+1; });
  const on=Object.values(last).filter(l=>l.kind!=="end");
  set("tdF",'<b>'+on.length+'</b>'); if(on.length) grid();
  set("tdFL",on.length?on.map(l=>'<div class="tdi"><b>'+esc(pname(l.by))+'</b>'+(l.place?' · '+esc(l.place):'')+'<div class="sub">'+(l.kind==="checkin"?"Check-in":l.kind==="start"?"Bắt đầu ngày":l.kind==="out"?"Check-out":"Ghi việc")+' '+hm(l.at)+' · '+(ci[l.by]||0)+' check-in hôm nay</div></div>').join("")+'<div class="sub" style="margin-top:4px">Bản đồ, hành trình xem ở mục Thực địa, sales.</div>':'<div class="sub">Chưa ai bắt đầu ngày thực địa.</div>');
 }catch(e){ set("tdF","–"); set("tdFL",'<div class="sub">Không xem được.</div>'); }
}
// ---------- Báo cáo nhanh trong ngày (sau 15h30): tick việc xong, hôm nay làm gì, cần hỗ trợ gì, mai làm gì ----------
// Lưu chung với "Báo cáo cuối ngày" của trang chính (docs col daily, id <ngày>_<mã nhân sự>) để trang Báo cáo vẫn thấy.
const DQ_H=15*60+30;
const dqMe=()=>typeof me!=="undefined"&&me&&typeof S!=="undefined"&&S.people&&S.people[me]?me:null;
const dqRep=td=>{ const k=dqMe(); return k&&S.daily?S.daily[td+"_"+k]:null; };
function dailyBar(td){
 const k=dqMe(); if(!k||typeof put!=="function") return pushCan()?'<div class="card" style="padding:10px 12px;margin-bottom:10px;display:flex;gap:10px;align-items:center"><div style="flex:1" class="sub">Nhận nhắc việc trên điện thoại, cả khi đóng trang.</div><button class="btn" type="button" id="dqN">🔔 Bật nhắc việc</button></div>':"";
 const nghi=new Date(td+"T00:00:00Z").getUTCDay()===0, nb=pushCan()?'<button class="btn" type="button" id="dqN">🔔 Bật nhắc việc</button>':'';
 if(ME.role==="owner"){ if(nghi||typeof isReporter!=="function") return ""; const M=Object.entries(S.people||{}).filter(([p])=>p!==k&&isReporter(p)&&(!window.mustRepP||mustRepP(p))&&!(S.daily||{})[td+"_"+p]&&!(typeof onLeave==="function"&&onLeave(p,td))).map(([,p])=>p.name);
  return '<div class="card bx" style="display:flex;gap:10px;align-items:center"><div style="flex:1;min-width:0"><b>Báo cáo hôm nay</b> <span class="sub">'+(M.length?'Chưa gửi: '+esc(M.join(", ")):'Mọi người đã gửi.')+'</span></div><a class="btn sm" href="#viec-fb" id="dqB" role="button">Báo cáo của tôi</a>'+nb+'</div>'; }
 const r=dqRep(td), n=new Date(Date.now()+7*3600e3), m=n.getUTCHours()*60+n.getUTCMinutes(), late=!r&&!nghi&&m>=DQ_H&&(!window.mustRep||mustRep(ME.id));
 return '<div class="card bx" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap'+(late?';border:2px solid var(--bad)':'')+'"><div style="flex:1;min-width:180px"><b>Báo cáo nhanh hôm nay</b> <span class="sub">'
  +(r?'Đã gửi lúc '+String(r.at||"").slice(11,16)+' (giờ máy chủ). Sửa được đến hết ngày.':late?'<b style="color:var(--bad)">Đã quá 15h30, bạn chưa báo cáo hôm nay.</b> Tick việc xong và ghi 3 dòng.':'Sau 15h30: tick việc xong, hôm nay làm gì, cần hỗ trợ gì, mai làm gì.')
  +'</span></div><button class="btn sm'+(r?'':' pri')+'" type="button" id="dqB">'+(r?'Sửa báo cáo':'Báo cáo nhanh')+'</button>'+(pushCan()?'<button class="btn" type="button" id="dqN">🔔 Bật nhắc việc</button>':'')+'</div>';
}
// bật nhận thông báo nhắc việc (owner đặt lịch ở Thực địa › Giám sát › Nhắc việc, GPS); dùng chung service worker trang thực địa
const PUSH_FN="https://pkckduidwfcncipwzdxa.supabase.co/functions/v1/fw-push";
const pushCan=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window&&Notification.permission!=="denied"&&!(typeof localStorage!=="undefined"&&localStorage.getItem("fw_pushed")===String(ME&&ME.id));
async function pushOn(){
 if((await Notification.requestPermission())!=="granted") throw new Error("Chưa cho phép thông báo");
 const reg=await navigator.serviceWorker.register("thuc-dia-sw.js",{scope:"./"}); await navigator.serviceWorker.ready;
 let sub=await reg.pushManager.getSubscription();
 if(!sub){ const {key}=await (await fetch(PUSH_FN+"?pub=1")).json(); const b=atob(key.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((key.length+3)%4)); sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(b,c=>c.charCodeAt(0))}); }
 const j=sub.toJSON(); const {error}=await SB.rpc("push_sub_save",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_ua:navigator.userAgent.slice(0,200)});
 if(error) throw new Error(error.message); try{ localStorage.setItem("fw_pushed",String(ME.id)); }catch(_){}
}
function openDaily(td){
 const k=dqMe(); if(!k){ toast("Tài khoản chưa gắn với tên trong danh sách nhân sự."); return; }
 const r0=dqRep(td), tm=JC.addDays(td,1);
 const mine=TASKS.filter(t=>t.assignee_id===ME.id), can=t=>(MGR||t.assignee_id===ME.id)&&!JC.locked(t,MGR,now())&&!(t.late&&!MGR);
 // việc có việc con đang mở: không tick cả việc (dễ làm mất việc con), tick từng việc con
 const kidsMe=t=>kidsOpen(t.id).filter(x=>x.assignee_id===ME.id||MGR), L0=mine.filter(t=>JC.isOpen(t)&&((t.due_on&&t.due_on<=td)||t.status==="doing"||(t.start_on&&t.start_on<=td)))
  .concat(TASKS.filter(t=>!t.parent_id&&t.status==="done"&&kidsOpen(t.id).some(x=>x.assignee_id===ME.id))), PK=new Set(L0.filter(t=>!t.parent_id&&kidsMe(t).length).map(t=>t.id));
 const L=L0.filter(t=>!PK.has(t.parent_id)).sort((a,b)=>String(a.due_on||"9").localeCompare(String(b.due_on||"9")));
 const dqBox=t=>'<input type="checkbox" data-dq="'+esc(t.id)+'" style="width:20px;height:20px;flex:none;margin-top:1px"'+(can(t)?'':' disabled')+'>';
 const dqRow=t=>{ if(PK.has(t.id)){ const K=kidsMe(t); return '<div style="padding:6px 0;border-bottom:1px solid var(--line)">'+esc(t.title)+'<span class="sub"> · '+(t.status==="done"?'đã bấm xong nhưng ':'')+'còn '+K.length+' việc con</span><details style="margin-top:4px"><summary class="sub" style="cursor:pointer">Tick việc con đã xong hôm nay</summary>'+K.map(x=>'<label style="display:flex;gap:8px;align-items:flex-start;padding:4px 0 4px 8px">'+dqBox(x)+'<span style="flex:1;min-width:0">'+esc(x.title)+'</span></label>').join("")+'</details></div>'; }
  return '<label style="display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-bottom:1px solid var(--line)">'+dqBox(t)+'<span style="flex:1;min-width:0">'+esc(t.title)+'<span class="sub"> · '+(t.due_on?'hạn '+dm(t.due_on):'chưa có hạn')+'</span>'+(can(t)?'':'<span class="sub"> · cần quản lý đổi trạng thái</span>')+'</span></label>'; };
 const doneToday=mine.filter(t=>t.status==="done"&&String(t.done_at||"").slice(0,10)===td);
 const next=mine.filter(t=>JC.isOpen(t)&&(t.due_on===tm||(t.start_on&&t.start_on<=tm&&(!t.due_on||t.due_on>=tm))));
 const vl=(f)=>[...new Set(VS.filter(v=>v.src!=="vl"&&v.pid===ME.id&&f(v)).map(v=>"- "+v.name+": "+v.act+(v.n?". "+v.n:"")))];
 const pre=r0||{done:doneToday.map(t=>"- "+t.title).concat(vl(v=>v.done&&v.d===td)).join("\n"),next:next.map(t=>"- "+t.title).concat(vl(v=>!v.done&&v.d===tm)).join("\n")};
 const IN="width:100%;border:1px solid var(--line);border-radius:8px;padding:7px 9px;background:var(--surface);font:inherit;color:inherit";
 drawer('<div class="dh"><div><h2>Báo cáo nhanh '+dm(td)+'</h2><div class="sub">'+esc(pname(ME.id)||"")+'</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db">'
  +(L.length?'<div class="sub" style="font-weight:600;margin-bottom:4px">Tick việc đã xong hôm nay</div>'+L.map(dqRow).join(""):'<div class="sub">Không có việc đang mở đến hạn hôm nay.</div>')
  +'<label class="sub" style="display:block;margin-top:10px">Hôm nay làm gì, kết quả *<textarea id="dq1" rows="4" maxlength="2000" style="'+IN+'">'+esc(pre.done||"")+'</textarea></label>'
  +'<label class="sub" style="display:block;margin-top:8px">Cần hỗ trợ gì, cần ai gỡ<textarea id="dq2" rows="2" maxlength="1000" placeholder="Để trống nếu không cần" style="'+IN+'">'+esc(pre.block||"")+'</textarea></label>'
  +'<label class="sub" style="display:block;margin-top:8px">Mai dự kiến làm gì<textarea id="dq3" rows="3" maxlength="1000" style="'+IN+'">'+esc(pre.next||"")+'</textarea></label>'
  +'<label class="sub" style="display:block;margin-top:8px">Mai làm ở đâu<input id="dq4" maxlength="200" placeholder="Văn phòng; hoặc Thực địa xã, vùng" value="'+esc(pre.loc||"")+'" style="'+IN+'"></label>'
  +'<div class="row" style="margin-top:10px"><button class="btn pri" type="button" id="dqS">Gửi báo cáo</button><span class="sub" id="dqM"></span></div></div>');
 const q=s=>document.querySelector("#layer "+s);
 document.querySelectorAll("#layer [data-dq]").forEach(c=>c.onchange=()=>{ const t=task(c.dataset.dq); if(!t) return; const v=q("#dq1"), line="- "+t.title;
  if(c.checked&&!v.value.includes(line)) v.value=(v.value?v.value.replace(/\s+$/,"")+"\n":"")+line; if(!c.checked) v.value=v.value.split("\n").filter(x=>x!==line).join("\n"); });
 q("#dqS").onclick=async()=>{
  const done=q("#dq1").value.trim(); if(!done){ q("#dqM").textContent="Ghi ít nhất phần hôm nay làm gì."; return; }
  const b=q("#dqS"); b.disabled=true; q("#dqM").textContent="Đang gửi…";
  const ids=[...document.querySelectorAll("#layer [data-dq]:checked")].map(c=>c.dataset.dq), bad=[];
  for(const id of ids){ const {error}=await SB.from("job_tasks").update({status:"done"}).eq("id",id); if(error) bad.push((task(id)||{}).title||id); else { const t=task(id); if(t){ t.status="done"; t.done_at=new Date().toISOString(); } } }
  const d={person:k,date:td,done,block:q("#dq2").value.trim(),next:q("#dq3").value.trim(),loc:q("#dq4").value.trim(),at:new Date().toISOString(),jobsDone:ids.filter(i=>!bad.some(x=>x===((task(i)||{}).title||i))),src:"viec-fb"};
  const ok=await put("daily",td+"_"+k,d);
  if(!ok){ b.disabled=false; q("#dqM").textContent="Chưa gửi được, thử lại."; return; }
  if(S.daily) S.daily[td+"_"+k]=d;
  closeDr(); toast(bad.length?"Đã gửi báo cáo. Chưa tick được: "+bad.join(", "):"Đã gửi báo cáo nhanh"); route();
 };
}
let VIEW=(()=>{ try{ return localStorage.getItem("vjView")||"cal"; }catch(e){ return "cal"; } })();
function timeline(items,td){ const cut=JC.addDays(td,-30), D=items.filter(o=>!isOp(o)&&(!o.t||o.t.status==="done")&&(doneDay(o)||o.d||"")>=cut);
 return (soonSec(items,td)||'<div class="card bx sub">Chưa có việc nào sắp tới.</div>')+(D.length?'<details class="card bx" data-k="done"><summary><b>Đã xong 30 ngày qua</b><span class="sub">'+D.length+' mục, mới nhất trước</span></summary>'+doneList(D,td)+'</details>':''); }
// việc đã xong: nhóm theo ngày xong (giờ Việt Nam), mới nhất trước, ghi giờ, người làm, số ngày làm; người khác bấm xong thì ghi thêm tên
const doneAt=o=>o.t?o.t.done_at||"":o.v?o.v.at||"":"", doneDay=o=>doneAt(o)?JC.vnToday(new Date(doneAt(o))):o.v?o.v.d:"";
const doneWho=o=>o.t?pname(o.t.done_by||o.t.assignee_id):o.v?o.v.who||pname(o.v.pid):"";
// số ngày làm: từ ngày nhận việc (chưa từng bấm nhận thì từ ngày tạo) đến ngày xong
const doneIn=t=>{ const n=Math.max(0,JC.dayDiff(JC.vnToday(new Date(t.done_at)),JC.vnToday(new Date(t.confirmed_at||t.created_at)))); return n?"làm "+n+" ngày":"xong trong ngày"; };
function doneList(L,td){ const by={}; L.forEach(o=>{ const k=doneDay(o); (by[k]=by[k]||[]).push(o); }); const ks=Object.keys(by).sort().reverse(), wk=JC.addDays(td,-6);
 const sec=k=>{ const A=by[k].sort((a,b)=>new Date(doneAt(b)||0)-new Date(doneAt(a)||0)), n={}; A.forEach(o=>{ const w=o.t?pname(o.t.assignee_id):doneWho(o); if(w) n[w]=(n[w]||0)+1; });
  return '<div class="dd"><b>'+(k?(k===td?'Hôm nay, ':k===JC.addDays(td,-1)?'Hôm qua, ':'')+dwm(k):'Không ghi ngày xong')+'</b> <span class="sub">'+A.length+' mục'+(Object.keys(n).length?': '+Object.entries(n).sort((a,b)=>b[1]-a[1]).map(([w,x])=>esc(w)+' '+x).join(", "):'')+'</span></div>'+A.map(o=>calItem(o,"k")).join(""); };
 const a=ks.filter(k=>k>=wk), b=ks.filter(k=>k<wk), nb=b.reduce((s,k)=>s+by[k].length,0);
 return a.map(sec).join("")+(b.length?a.length?'<details class="sb" data-k="dold" style="margin:8px 0 2px"><summary>Các ngày trước đó ('+nb+' mục)</summary>'+b.map(sec).join("")+'</details>':b.map(sec).join(""):''); }
// bước tiếp theo Vùng đơn vị: sửa, tích xong ngay trên trang này (lưu vào ghi chú vùng như trang Vùng đơn vị)
async function fbStepSave(uid,fn){ const n=(FBNOTES||{})[uid]||{}, steps=(n.steps||[]).map(x=>({...x})); fn(steps);
 try{ const {data}=await SB.auth.getSession();
  const r=await fetch(SBURL+"/functions/v1/api/fb",{method:"POST",headers:{"Content-Type":"application/json",apikey:SBKEY,Authorization:"Bearer "+(data.session?.access_token||"")},body:JSON.stringify({action:"note",id:uid,data:{harvest:n.harvest||"",seasonEnd:n.seasonEnd||"",note:n.note||"",steps,name:n.name||((FBUNITS||[]).find(u=>u.id===uid)||{}).name||""}})});
  const j=await r.json().catch(()=>null); if(!j||j.error) return (j&&j.error)||"Lỗi "+r.status;
  FBNOTES=FBNOTES||{}; FBNOTES[uid]=j.note||{...n,steps}; if(typeof window.fbSetNote==="function") window.fbSetNote(uid,FBNOTES[uid]); return "";
 }catch(e){ return "Không kết nối được máy chủ"; } }
function bindItems(root){
 root.querySelectorAll("details[data-k]").forEach(d=>d.addEventListener("toggle",()=>{ const k=d.dataset.k; if(k==="late"){ LATE_OPEN=d.open; try{ localStorage.setItem("vjLate",d.open?"1":"0"); }catch(e){} } else if(k[0]==="s"){ d.open?SUBO.add(k.slice(1)):SUBO.delete(k.slice(1)); } }));
 // hỏi xác nhận trước khi chuyển xong hoặc mở lại
 const ask=(c,name,extra)=>{ const ok=confirm(c.checked?'Xác nhận đã xong: "'+name+'"?'+(extra||""):'Mở lại "'+name+'" (bỏ đánh dấu xong)?'); if(!ok) c.checked=!c.checked; return ok; };
 root.querySelectorAll("[data-done]").forEach(c=>c.onchange=async e=>{ e.stopPropagation(); const t=task(c.dataset.done); if(!t) return;
  const open=c.checked?subsOf(t.id).filter(x=>JC.isOpen(x)).length:0; if(!ask(c,t.title,open?"\nCòn "+open+" việc con chưa xong.":"")) return; c.disabled=true;
  const {error}=await SB.from("job_tasks").update({status:c.checked?"done":"doing"}).eq("id",t.id);
  if(error){ c.checked=!c.checked; c.disabled=false; toast(errText(error)); return; } toast(c.checked?"Đã xong":"Đã mở lại"); await loadAll(); route(); });
 root.querySelectorAll("[data-take]").forEach(b=>b.onclick=async e=>{ e.stopPropagation(); const t=task(b.dataset.take); if(!t.due_on) return openEd(t,{needDue:true}); b.disabled=true; const {error}=await SB.from("job_tasks").update({status:"doing"}).eq("id",t.id); if(error){ b.disabled=false; return toast(errText(error)); } toast("Đã nhận, hạn "+dm(t.due_on)); await loadAll(); route(1); });
 root.querySelectorAll("[data-mv]").forEach(c=>c.onchange=async()=>{ const t=task(c.dataset.mv), v=c.value; if(!v) return; if(v==="x"){ c.value=""; openEd(t); const d=D$("#eD"); if(d) d.focus(); return; } c.disabled=true; const {error}=await SB.from("job_tasks").update({due_on:v}).eq("id",t.id); if(error){ c.disabled=false; c.value=""; return toast(errText(error)); } toast("Đã dời hạn tới "+dm(v)); await loadAll(); route(1); });
 root.querySelectorAll("[data-bulk]").forEach(b=>b.onclick=e=>{ e.preventDefault(); const td=tday(); openBulk(TASKS.filter(t=>!t.parent_id&&JC.isOpen(t)&&t.due_on&&t.due_on<td&&(!F.who||t.assignee_id===(F.who==="me"?ME.id:F.who))&&(!F.grp||t.grp===F.grp)).sort((a,b)=>a.due_on.localeCompare(b.due_on))); });
 root.querySelectorAll("[data-pw]").forEach(b=>b.onclick=e=>{ e.preventDefault(); F.who=F.who===b.dataset.pw?"":b.dataset.pw; route(1); });
 root.querySelectorAll("[data-new]").forEach(b=>b.onclick=()=>openEd(null,{}));
 root.querySelectorAll("[data-ed]").forEach(b=>b.onclick=e=>{ e.preventDefault(); e.stopPropagation(); openEd(task(b.dataset.ed)); });
 root.querySelectorAll("[data-v]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); openV({k:b.dataset.v,id:b.dataset.vid||"",i:+(b.dataset.vi||0)}); });
 root.querySelectorAll("[data-fbu]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const uid=b.dataset.fbu, i=+b.dataset.fbi, x=(((FBNOTES||{})[uid]||{}).steps||[])[i]; if(!x) return;
  openEd(null,{vung:uid,d:x.d||"",title:x.act||x.res||"",note:x.act?x.res||"":"",fromStep:{uid,i}}); });
 root.querySelectorAll("[data-fbx]").forEach(c=>c.onchange=async e=>{ e.stopPropagation(); const x0=((((FBNOTES||{})[c.dataset.fbx]||{}).steps||[])[+c.dataset.fbi])||{}; if(!ask(c,x0.act||x0.res||"bước này")) return; c.disabled=true; const i=+c.dataset.fbi, v=c.checked;
  const err=await fbStepSave(c.dataset.fbx,S=>{ if(S[i]) S[i].done=v; }); if(err){ c.checked=!v; c.disabled=false; toast("Chưa lưu được: "+err); return; } toast(v?"Đã xong":"Đã mở lại"); route(); });
 root.querySelectorAll("[data-qsub]").forEach(c=>c.onchange=async e=>{ e.stopPropagation(); if(!ask(c,(task(c.dataset.qsub)||{}).title||"việc con")) return; c.disabled=true; const {error}=await SB.from("job_tasks").update({status:c.checked?"done":"new"}).eq("id",c.dataset.qsub);
  if(error){ c.checked=!c.checked; c.disabled=false; toast("Chưa lưu được: "+errText(error)); return; } const x=task(c.dataset.qsub); if(x) x.status=c.checked?"done":"new"; toast(c.checked?"Đã xong việc con":"Đã mở lại việc con"); route(); });
}

// ---------- khung thêm, sửa việc (giống "Bước tiếp theo" của Vùng đơn vị) ----------
const D$=s=>document.querySelector("#layer "+s);
function drawer(h){ if(typeof window.showDrawer==="function") window.showDrawer(h); }
const norm=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
function defSupport(){ const p=PEOPLE.find(p=>/\btrinh\b/.test(norm(p.name))); return p?p.id:""; }
function supOk(){ return !TASKS.length||TASKS.some(t=>"support_id" in t); }
function uuid(){ if(window.crypto&&crypto.randomUUID) return crypto.randomUUID(); const b=crypto.getRandomValues(new Uint8Array(16)); b[6]=b[6]&15|64; b[8]=b[8]&63|128; const h=[...b].map(x=>x.toString(16).padStart(2,"0")).join(""); return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20); }
function closeDr(){ if(typeof window.closeDrawer==="function") window.closeDrawer(); }
async function openEd(t,pre){
 pre=pre||{}; if(t&&t.parent_id) t=task(t.parent_id); if(!t) return openNew(pre);
 const isA=t.assignee_id===ME.id, isC=t.creator_id===ME.id, isS=!!t.support_id&&t.support_id===ME.id, canEd=MGR||isA||isC||isS, lk=JC.locked(t,MGR,now()), st=JC.state(t,now());
 const lockDue=!JC.canEditDue(t,ME.id,MGR,now()), ro=!canEd||lk;
 const dueLeft=JC.isOpen(t)&&t.confirmed_at&&!MGR&&!lockDue?Math.max(1,Math.ceil(JC.DUE_EDIT_HOURS-(now()-new Date(t.confirmed_at))/36e5)):0;
 const subs=subsOf(t.id), gLk=OPT.links?((OPT.links()[t.id]||{}).goal||""):"", gCur=gLk&&OPT.goals()[gLk]?gLk:"";
 const saveG=async id=>{ const s=D$("#eB"); if(!s||s.value===gCur) return true; return await OPT.setGoal(id,s.value); };
 const ppl=PEOPLE.concat(!PEOPLE.find(p=>p.id===t.assignee_id)?[{id:t.assignee_id,name:pname(t.assignee_id)}]:[]), supDef=t.support_id||"";
 const vName=t.fb_unit_name||"";
 const sec=x=>x?'<div>'+x+'</div>':'';
 let h='<div class="dh"><div style="min-width:0"><h2 style="overflow-wrap:anywhere">'+esc(t.title)+'</h2><div class="sub">'+[vName&&shortV(vName),pname(t.assignee_id),st.label,st.why].filter(Boolean).map(esc).join(' · ')+'</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db vj">'
  +(lk?'<div class="msg bad">Việc đã chuyển đỏ, tính là trễ. Chỉ người có quyền quản lý công việc đổi được, bạn vẫn báo cáo tiến độ được.</div>':'')
  +(pre.needDue?'<div class="msg warn">Nhập hạn hoàn thành rồi bấm Nhận làm.</div>':'')
  +sec('<div class="g2"><label>Hạn<input type="date" id="eD" value="'+esc(t.due_on||"")+'" style="'+IN+'"'+(ro||lockDue?' disabled':'')+'></label>'
   +'<label>Trạng thái<select id="eSt" style="'+IN+'"'+(ro?' disabled':'')+'>'+[["new","Chờ nhận"],["doing","Đang làm"],["done","Xong"],["cancel","Hủy"]].filter(([k])=>k!=="new"||t.status==="new"||MGR).filter(([k])=>k!=="done"||!t.late||MGR||t.status==="done").map(([k,x])=>'<option value="'+k+'"'+(t.status===k?' selected':'')+'>'+x+'</option>').join("")+'</select></label></div>'
   +(lockDue&&!lk?'<div class="sub" style="margin-top:4px">Đã quá 1 ngày sau khi nhận việc, đổi hạn cần người có quyền quản lý công việc.</div>':dueLeft?'<div class="sub" style="margin-top:4px">Bạn còn sửa hạn được trong '+dueLeft+' giờ.</div>':''))
  +(t.status==="new"&&(isA||MGR)&&!lk?'<div class="row"><button class="btn pri" type="button" id="eConf">'+(isA?'Nhận làm':'Chuyển đang làm thay người làm')+'</button><span class="sub">'+esc(st.why)+'.</span></div>':'')
  +(JC.isOpen(t)&&canEd?'<div><label for="eP" style="font-weight:600">Báo cáo tiến độ</label><div class="row" style="flex-wrap:nowrap;margin-top:4px"><input id="eP" maxlength="4000" placeholder="Đã làm gì, vướng gì" style="'+IN+'"><button class="btn" type="button" id="ePS">Gửi</button></div><div class="sub">Gần nhất: '+(t.last_report_at?dtm(t.last_report_at):'chưa có')+'. 4 ngày không báo cáo là cảnh báo.</div></div>':'')
  +sec('<div style="font-weight:600">Việc con'+(subs.length?' <span class="sub" style="font-weight:400">('+subs.filter(x=>x.status==="done").length+'/'+subs.length+' xong)</span>':'')+'</div>'
   +(subs.length?'<div class="sublist" style="margin-top:4px">'+subs.map(x=>'<label class="sitem'+(x.status==="done"?' dn':'')+'"><input type="checkbox" data-esub="'+esc(x.id)+'"'+(x.status==="done"?' checked':'')+(canEd?'':' disabled')+'><span class="sn">'+esc(x.title)+'</span></label>').join("")+'</div>':'')
   +(canEd?'<div class="row" style="flex-wrap:nowrap;margin-top:4px"><input id="eSubIn" maxlength="300" placeholder="Thêm việc con, bấm Enter" style="'+IN+'"><button class="btn" type="button" id="eSubAdd">Thêm</button></div>':''))
  +sec('<label>Làm gì<input id="eA" maxlength="300" value="'+esc(t.title||"")+'" style="'+IN+'"'+(ro?' disabled':'')+'></label><label style="display:block;margin-top:8px">Kết quả cần đạt<input id="eR" maxlength="4000" value="'+esc(t.note||"")+'" style="'+IN+'"'+(ro?' disabled':'')+'></label>'
   +'<label style="display:block;margin-top:8px">Ghi chú<textarea id="eN" rows="2" maxlength="4000" style="'+IN+'" placeholder="Tình trạng, người liên quan"'+(ro?' disabled':'')+'>'+esc(t.memo||"")+'</textarea></label>')
  +'<details><summary style="cursor:pointer;font-weight:600">Người làm, vùng, việc lớn</summary><div class="g2" style="margin-top:8px">'
  +'<label>Người làm<select id="eW" style="'+IN+'"'+(ro||ppl.length<2?' disabled':'')+'>'+ppl.map(p=>'<option value="'+p.id+'"'+(t.assignee_id===p.id?' selected':'')+'>'+esc(p.name)+(p.id===ME.id?' (tôi)':'')+'</option>').join("")+'</select></label>'
  +'<label>Người hỗ trợ<select id="eH" style="'+IN+'"'+(ro?' disabled':'')+'><option value="">Không có</option>'+PEOPLE.map(p=>'<option value="'+p.id+'"'+(supDef===p.id?' selected':'')+'>'+esc(p.name)+(p.id===ME.id?' (tôi)':'')+'</option>').join("")+'</select></label>'
  +'<label>Vùng trồng<select id="eV" style="'+IN+'"'+(ro?' disabled':'')+'><option value="">Đang tải vùng…</option></select></label>'
  +'<label>Nhóm việc<select id="eG" style="'+IN+'"'+(ro?' disabled':'')+'>'+JC.GROUPS.map(([k,x])=>'<option value="'+k+'"'+(t.grp===k?' selected':'')+'>'+x+'</option>').join("")+'</select></label>'
  +(OPT.goals?'<label>Việc lớn<select id="eB" style="'+IN+'"'+(ro&&!isA?' disabled':'')+'>'+goalOpts(gCur)+'</select></label>':'')+'</div><div class="sub" style="margin-top:6px">Người tạo: '+esc(pname(t.creator_id))+'</div></details>'
  +(JC.isOpen(t)&&!t.parent_id?'<div id="eFw"></div>':'')
  +'<div class="row" style="'+BARS+'">'+(!ro?'<button class="btn pri" type="button" id="eSave">Lưu</button>':'')+'<button class="btn" type="button" id="eMore">Nhật ký</button><button class="btn" type="button" id="eLink" title="Người nhận phải đăng nhập và có quyền xem việc này">Copy link</button>'
  +(MGR||(isC&&!t.confirmed_at&&!t.late)?'<button class="btn" type="button" id="eDel" style="color:var(--bad)">Xóa</button>':'')+'<span class="sub" id="eM"></span></div></div>';
 drawer(h);
 if(D$("#eFw")) fwBox(t,canEd);
 D$("#eSt").onchange=()=>{ if(D$("#eSt").value==="doing"&&!D$("#eD").value){ msg("Nhập hạn hoàn thành."); D$("#eD").focus(); } };
 D$("#eD").addEventListener("input",()=>{ const m=D$("#eM"); if(m) m.textContent=""; });
 D$("#eV").onchange=()=>{ if(D$("#eV").value) D$("#eG").value="vung"; };
 fillV(t.fb_unit_id||"",t.fb_unit_name);
 const msg=t=>{ const m=D$("#eM"); if(m) m.textContent=t; };
 if(D$("#eSubAdd")) D$("#eSubIn").addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); D$("#eSubAdd").click(); } });
 const after=async(txt)=>{ toast(txt); closeDr(); await loadAll(); route(); };
 if(D$("#eConf")) D$("#eConf").onclick=async()=>{ const due=D$("#eD").value; if(!due){ msg("Nhập hạn hoàn thành trước."); D$("#eD").focus(); return; }
  D$("#eConf").disabled=true; const up={status:"doing"}; if(due!==(t.due_on||"")) up.due_on=due; const {error}=await SB.from("job_tasks").update(up).eq("id",t.id); if(error){ D$("#eConf").disabled=false; msg(errText(error)); return; } after("Đã chuyển sang đang làm, hạn "+dm(due)); };
 D$("#eSubAdd")&&(D$("#eSubAdd").onclick=async()=>{ const v=D$("#eSubIn").value.trim(); if(!v) return; D$("#eSubAdd").disabled=true;
  const {error}=await SB.from("job_tasks").insert({title:v.slice(0,300),parent_id:t.id,assignee_id:t.assignee_id,grp:t.grp,sort:subs.length}); if(error){ D$("#eSubAdd").disabled=false; msg("Chưa thêm được: "+errText(error)); return; }
  await loadAll(); openEd(task(t.id)); setTimeout(()=>D$("#eSubIn")&&D$("#eSubIn").focus(),0); });
 document.querySelectorAll("#layer [data-esub]").forEach(c=>c.onchange=async()=>{ c.disabled=true; const {error}=await SB.from("job_tasks").update({status:c.checked?"done":"new"}).eq("id",c.dataset.esub);
  c.disabled=false; if(error){ c.checked=!c.checked; msg("Chưa lưu được: "+errText(error)); return; } const x=task(c.dataset.esub); if(x) x.status=c.checked?"done":"new"; c.closest(".sitem").classList.toggle("dn",c.checked); });
 if(D$("#ePS")) D$("#ePS").onclick=async()=>{ const v=D$("#eP").value.trim(); if(!v){ msg("Ghi vài chữ tiến độ."); return; } D$("#ePS").disabled=true;
  const {error}=await SB.from("job_logs").insert({task_id:t.id,kind:"report",note:v,by:ME.id}); if(error){ D$("#ePS").disabled=false; msg("Chưa gửi được: "+errText(error)); return; } after("Đã báo cáo tiến độ"); };
 if(D$("#eMore")) D$("#eMore").onclick=()=>{ closeDr(); go("viec/"+t.id); };
 if(D$("#eLink")) D$("#eLink").onclick=()=>copyLink(t,D$("#eM"));
 if(D$("#eDel")) D$("#eDel").onclick=async()=>{ if(!confirm("Xóa hẳn việc này?")) return; const {error}=await SB.from("job_tasks").delete().eq("id",t.id); if(error){ msg("Chưa xóa được: "+errText(error)); return; } TASKS=TASKS.filter(x=>x.id!==t.id&&x.parent_id!==t.id); after("Đã xóa"); };
 if(D$("#eSave")) D$("#eSave").onclick=async()=>{
  const title=D$("#eA").value.trim(), due=D$("#eD").value, vid=D$("#eV").value, vu=(FBUNITS||[]).find(u=>u.id===vid);
  if(!title){ msg("Cần ghi làm gì."); D$("#eA").focus(); return; }
    const nst=D$("#eSt").value;
  if(!due&&!lockDue&&nst==="doing"){ msg("Việc đang làm cần hạn hoàn thành."); D$("#eD").focus(); return; }
  const p={title,note:D$("#eR").value.trim()||null,memo:D$("#eN").value.trim()||null,grp:D$("#eG").value,assignee_id:D$("#eW").value,fb_unit_id:vid||null,fb_unit_name:vid?(vu?vu.name:(t.fb_unit_name||null)):null};
  if(supOk()) p.support_id=D$("#eH").value||null;
  if(!lockDue) p.due_on=due||null;
  D$("#eSave").disabled=true; msg("Đang lưu…");
  if(nst!==t.status) p.status=nst;
   if(p.status==="cancel"&&!confirm("Hủy việc này?")){ D$("#eSave").disabled=false; msg(""); return; }
   if(p.status==="done"){ const open=subsOf(t.id).filter(x=>JC.isOpen(x)).length; if(open&&!confirm("Còn "+open+" việc con chưa xong. Vẫn đánh dấu xong?")){ D$("#eSave").disabled=false; msg(""); return; } }
   const ch={}; Object.keys(p).forEach(k=>{ if(String(p[k]??"")!==String(t[k]??"")) ch[k]=p[k]; });
   const gch=!!D$("#eB")&&D$("#eB").value!==gCur; if(gch&&!await saveG(t.id)){ D$("#eSave").disabled=false; msg("Chưa gắn được vào việc lớn."); return; }
   if(!Object.keys(ch).length){ closeDr(); if(gch) toast("Đã lưu"); return; }
   let {error}=await SB.from("job_tasks").update(ch).eq("id",t.id);
   if(error&&/support_id/.test(error.message||"")&&"support_id" in ch){ delete ch.support_id; if(Object.keys(ch).length) ({error}=await SB.from("job_tasks").update(ch).eq("id",t.id)); else error=null; }
   if(error){ D$("#eSave").disabled=false; msg("Chưa lưu được: "+errText(error)); return; }
   return after(ch.status==="done"?"Đã xong":ch.status==="doing"&&t.status==="new"?"Đã chuyển sang đang làm":ch.status==="cancel"?"Đã hủy":"Đã lưu"); };
}
const IN='width:100%;border:1px solid var(--line);border-radius:8px;padding:9px 10px;background:var(--surface);font:inherit;color:inherit', BARS='position:sticky;bottom:-14px;background:var(--bg);padding:10px 0 14px;margin-bottom:-14px;border-top:1px solid var(--line);gap:8px';
const goalOpts=cur=>'<option value="">Không gắn</option>'+Object.entries(OPT.goals()).filter(([k,g])=>!g.closed||k===cur).map(([k,g])=>'<option value="'+esc(k)+'"'+(k===cur?' selected':'')+'>'+esc(g.name)+'</option>').join("");
const fillV=(cur,name)=>loadFb().then(U=>{ const s=D$("#eV"); if(!s) return; if(s.dataset.v!==undefined) cur=s.dataset.v||cur;
 s.innerHTML='<option value="">Không gắn vùng</option>'+U.map(u=>'<option value="'+esc(u.id)+'"'+(u.id===cur?' selected':'')+'>'+esc(shortV(u.name)||u.name)+(u.ward?' · '+esc(u.ward):'')+'</option>').join("")+(cur&&!U.find(u=>u.id===cur)?'<option value="'+esc(cur)+'" selected>'+esc(name||cur)+'</option>':''); return U; });
// ---------- thêm việc: chỉ hỏi làm gì, ai làm, hạn; còn lại tự điền hoặc nằm ở Thêm chi tiết ----------
let ND=null; // bản đang nhập dở, giữ lại khi lỡ đóng khung
const ND0=pre=>({title:"",who:ME.id,due:"",nod:false,vung:"",vt:false,goal:"",res:"",subs:[],grp:"",sup:defSupport(),memo:"",done:false,more:false,tpl:-1,...pre});
function openNew(pre){ const plain=!Object.keys(pre).length;
 if(!plain||!ND) ND=ND0({title:pre.title||"",due:pre.d||"",vung:pre.vung||"",vt:!!pre.vung,res:pre.note||"",keep:plain});
 const N=ND, td=tday(), from=pre.fromStep, ch=(on,a,l)=>'<button type="button" class="chip'+(on?' on':'')+'" style="min-height:40px" '+a+' aria-pressed="'+!!on+'">'+l+'</button>', L0='style="display:block;font-weight:600;margin-bottom:6px"';
 const ppl=[...PEOPLE].sort((a,b)=>(b.id===ME.id)-(a.id===ME.id));
 drawer('<div class="dh"><h2>Thêm việc</h2><button class="btn sm" data-close>Đóng</button></div><div class="db vj">'
  +'<div><label for="nT" '+L0+'>Làm gì</label><input id="nT" maxlength="300" autocomplete="off" placeholder="Ví dụ: Nộp hồ sơ vùng Ea Kiết cho xã" style="'+IN+';font-size:16px"><div id="nTp" class="chips" style="margin-top:8px"></div></div>'
  +'<div><span '+L0+'>Ai làm</span><div id="nW" class="chips"></div></div>'
  +'<div><span '+L0+'>Hạn xong</span><div id="nD" class="chips" style="align-items:center"></div></div>'
  +'<div class="g2"><label>Vùng trồng (nếu có)<select id="eV" style="'+IN+'"><option value="">Đang tải vùng…</option></select></label><label>Xong thì có kết quả gì<input id="nR" maxlength="4000" placeholder="Ví dụ: có giấy hẹn của xã" style="'+IN+'"></label></div>'
  +'<div><span '+L0+'>Việc con <span class="sub" style="font-weight:400">(nếu cần chia nhỏ)</span></span><div id="nS"></div><div class="row" style="flex-wrap:nowrap;margin-top:4px"><input id="nSi" maxlength="300" placeholder="Thêm việc con, bấm Enter" style="'+IN+'"><button class="btn" type="button" id="nSa">Thêm</button></div></div>'
  +'<details id="nM"'+(N.more?' open':'')+'><summary style="cursor:pointer;font-weight:600">Thêm chi tiết</summary><div class="g2" style="margin-top:8px">'
  +(OPT.goals?'<label>Thuộc việc lớn<select id="nB" style="'+IN+'">'+goalOpts(N.goal)+'</select></label>':'')
  +'<label>Nhóm việc<select id="nG" style="'+IN+'"><option value="">Tự chọn theo việc</option>'+JC.GROUPS.map(([k,x])=>'<option value="'+k+'"'+(N.grp===k?' selected':'')+'>'+x+'</option>').join("")+'</select></label>'
  +'<label>Người hỗ trợ<select id="nH" style="'+IN+'"><option value="">Không có</option>'+PEOPLE.map(p=>'<option value="'+p.id+'"'+(N.sup===p.id?' selected':'')+'>'+esc(p.name)+'</option>').join("")+'</select></label></div>'
  +'<label style="display:block;margin-top:8px">Ghi chú<textarea id="nN" rows="2" maxlength="4000" style="'+IN+'" placeholder="Không ghi số CCCD, số điện thoại nông hộ">'+esc(N.memo)+'</textarea></label></details>'
  +'<div style="'+BARS+'"><div class="sub" id="nI" style="margin-bottom:8px"></div><div class="row"><button class="btn pri" type="button" id="nSave">Lưu việc</button>'+(from?'':'<button class="btn" type="button" id="nAgain">Lưu, thêm việc nữa</button>')+'<span id="eM" role="status" style="color:var(--bad);font-size:13px"></span></div></div></div>');
 const el=D$("#nT"), msg=t=>{ const m=D$("#eM"); if(m) m.textContent=t; };
 const grp=()=>N.grp||(N.vung?"vung":N.tpl>=0?JC.TPL[N.tpl].g:/khách|báo giá|hợp đồng|sales|bán hàng/i.test(N.title)?"sales":/fanpage|đăng bài|viết bài|video|marketing|standee|backdrop/i.test(N.title)?"marketing":/vùng|hồ sơ|mã|cccd|sổ đỏ|farmbase|questionnaire/i.test(N.title)?"vung":"khac");
 const info=()=>{ D$("#nI").textContent=N.done?"Lưu là việc đã xong.":!N.due&&!N.nod?"Chọn hạn để lưu.":N.who===ME.id?(N.due?"Vào Đang làm ngay, hạn "+dm(N.due)+".":"Vào Chờ, có hạn thì bấm Nhận làm."):pname(N.who)+" thấy việc ở mục Việc của tôi và bấm Nhận làm"+(N.due?", hạn "+dm(N.due)+".":"."); D$("#nI").textContent+=" Nhóm: "+JC.lab(JC.GROUPS,grp())+"."; };
 const draw=()=>{ const Q=JC.dueQuick(td);
  D$("#nTp").innerHTML=(N.title&&N.tpl<0?'':'<span class="sub" style="align-self:center">Mẫu:</span>'+JC.TPL.map((x,i)=>ch(N.tpl===i,'data-tp="'+i+'"',x.l)).join(""));
  D$("#nW").innerHTML=ppl.map(p=>ch(N.who===p.id,'data-w="'+p.id+'"',p.id===ME.id?"Tôi":esc(p.name))).join("");
  D$("#nD").innerHTML=Q.map(([d,l])=>ch(N.due===d,'data-d="'+d+'"',l+(d===td||l==="Mai"?"":" "+dm(d)))).join("")+'<input type="date" id="nDi" aria-label="Ngày khác" value="'+esc(N.due&&!Q.some(x=>x[0]===N.due)?N.due:"")+'" style="'+IN+';width:150px">'+ch(N.nod,'data-nod',"Chưa rõ hạn")+(N.who===ME.id?'<label class="row" style="gap:6px;min-height:40px"><input type="checkbox" id="nX" style="width:18px;height:18px"'+(N.done?' checked':'')+'> Đã làm xong rồi</label>':'');
  D$("#nS").innerHTML=N.subs.length?'<div class="sublist">'+N.subs.map((x,i)=>'<div class="sitem"><span class="sn">'+esc(x)+'</span><button class="btn sm" type="button" data-sx="'+i+'" aria-label="Bỏ việc con này">×</button></div>').join("")+'</div>':'';
  document.querySelectorAll("#layer [data-tp]").forEach(b=>b.onclick=()=>{ const i=+b.dataset.tp, x=JC.TPL[i], o=N.tpl>=0?JC.TPL[N.tpl]:null, off=N.tpl===i; if(!N.title||(o&&N.title===o.t)) N.title=off?"":x.t; if(!N.res||(o&&N.res===o.r)) N.res=off?"":x.r; N.subs=N.subs.filter(s=>!o||!o.s.includes(s)); if(!off) N.subs=[...x.s,...N.subs]; N.tpl=off?-1:i; el.value=N.title; D$("#nR").value=N.res; draw(); });
  document.querySelectorAll("#layer [data-w]").forEach(b=>b.onclick=()=>{ N.who=b.dataset.w; if(N.who!==ME.id) N.done=false; draw(); });
  document.querySelectorAll("#layer [data-d]").forEach(b=>b.onclick=()=>{ N.due=b.dataset.d; N.nod=false; msg(""); draw(); });
  D$("[data-nod]").onclick=()=>{ N.nod=!N.nod; if(N.nod) N.due=""; msg(""); draw(); };
  D$("#nDi").onchange=e=>{ N.due=e.target.value; N.nod=false; msg(""); draw(); };
  if(D$("#nX")) D$("#nX").onchange=e=>{ N.done=e.target.checked; msg(""); info(); };
  document.querySelectorAll("#layer [data-sx]").forEach(b=>b.onclick=()=>{ N.subs.splice(+b.dataset.sx,1); draw(); }); info(); };
 // tên vùng nằm trong việc thì tự chọn vùng, trừ khi người nhập đã tự chọn
 const guess=()=>{ if(N.vt||!FBUNITS) return; const t=norm(N.title), u=FBUNITS.map(u=>[u,norm(window.DH?DH.short(u.name):shortV(u.name))]).filter(([,n])=>n.length>4&&new RegExp("(^|[^\\p{L}\\d])"+n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"($|[^\\p{L}\\d])","u").test(t)).sort((a,b)=>b[1].length-a[1].length)[0]; N.vung=u?u[0].id:""; const s=D$("#eV"); if(s) s.value=N.vung; };
 el.value=N.title; D$("#nR").value=N.res; draw();
 el.oninput=()=>{ const had=!!N.title; N.title=el.value; guess(); if(had!==!!N.title) draw(); else info(); };
 D$("#nR").oninput=e=>N.res=e.target.value; D$("#nN").oninput=e=>N.memo=e.target.value; D$("#nH").onchange=e=>N.sup=e.target.value; D$("#nG").onchange=e=>{ N.grp=e.target.value; info(); }; if(D$("#nB")) D$("#nB").onchange=e=>N.goal=e.target.value; D$("#nM").ontoggle=()=>N.more=D$("#nM").open;
 D$("#eV").onchange=e=>{ N.vung=e.target.value; N.vt=true; info(); };
 fillV(N.vung).then(()=>{ if(ND===N&&D$("#nT")){ guess(); if(N.vung) D$("#eV").value=N.vung; info(); } });
 const addS=()=>{ const i=D$("#nSi"), v=i.value.trim(); if(!v) return; N.subs.push(v.slice(0,300)); i.value=""; draw(); i.focus(); };
 D$("#nSa").onclick=addS; D$("#nSi").onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); addS(); } };
 el.onkeydown=e=>{ if(e.key==="Enter"&&!e.isComposing){ e.preventDefault(); save(false); } };
 const save=async again=>{ const title=N.title.trim(); if(!title){ msg("Cần ghi làm gì."); el.focus(); return; } if(!N.due&&!N.nod&&!N.done){ msg("Chọn hạn, hoặc bấm Chưa rõ hạn."); return; }
  if(D$("#nSi").value.trim()) addS(); const mine=N.who===ME.id, due=N.due||(N.done?td:""), vu=(FBUNITS||[]).find(u=>u.id===N.vung), B=[D$("#nSave"),D$("#nAgain")].filter(Boolean); B.forEach(b=>b.disabled=true); msg("");
  const p={id:uuid(),title,note:N.res.trim()||null,memo:N.memo.trim()||null,grp:grp(),assignee_id:N.who,due_on:due||null,fb_unit_id:N.vung||null,fb_unit_name:N.vung?(vu?vu.name:null):null}; if(supOk()) p.support_id=N.sup||null; if(mine&&due) p.status="doing";
  let {error}=await SB.from("job_tasks").insert(p); if(error&&/support_id/.test(error.message||"")&&"support_id" in p){ delete p.support_id; ({error}=await SB.from("job_tasks").insert(p)); }
  if(error){ B.forEach(b=>b.disabled=false); msg("Chưa lưu được: "+errText(error)); return; }
  const bad=[]; if(N.goal&&!await OPT.setGoal(p.id,N.goal)) bad.push("chưa gắn được vào việc lớn");
  if(N.subs.length){ const r=await SB.from("job_tasks").insert(N.subs.slice(0,50).map((x,i)=>({id:uuid(),title:x,parent_id:p.id,assignee_id:p.assignee_id,grp:p.grp,sort:i}))); if(r.error) bad.push("chưa thêm được việc con"); else if(N.done) await SB.from("job_tasks").update({status:"done"}).eq("parent_id",p.id); }
  if(N.done){ const r=await SB.from("job_tasks").update({status:"done"}).eq("id",p.id); if(r.error) bad.push("chưa đánh dấu xong được"); }
  if(from){ const e=await fbStepSave(from.uid,S=>{ S.splice(from.i,1); }); if(e) bad.push("chưa bỏ được bước cũ của vùng"); }
  toast((mine?"Đã thêm việc":"Đã giao việc cho "+pname(N.who))+(bad.length?", nhưng "+bad.join(", "):"")); closeDr();
  ND=again?ND0({who:N.who,due:N.due,nod:N.nod,vung:N.vt?N.vung:"",vt:N.vt,goal:N.goal,sup:N.sup,grp:N.grp,more:N.more}):null; await loadAll(); route(1); if(again) openNew({}); };
 D$("#nSave").onclick=()=>save(false); if(D$("#nAgain")) D$("#nAgain").onclick=()=>save(true); if(innerWidth>=760||!N.title) setTimeout(()=>D$("#nT")&&D$("#nT").focus(),50); }
// ---------- xử lý nhiều việc trễ một lần ----------
function openBulk(L){ L=L.filter(t=>JC.isOpen(t)&&!JC.locked(t,MGR,now())&&(MGR||t.assignee_id===ME.id||t.creator_id===ME.id)); if(!L.length) return toast("Không có việc nào anh chị đổi được"); const S=new Set(), td=tday();
 drawer('<div class="dh"><div><h2>Xử lý nhiều việc</h2><div class="sub">Tick việc, rồi chọn cách xử lý ở dưới.</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db vj"><label class="row" style="gap:8px;min-height:40px"><input type="checkbox" id="bA" style="width:20px;height:20px"> Chọn tất cả ('+L.length+')</label><div class="sublist">'+L.map(t=>'<label class="sitem"><input type="checkbox" data-b="'+esc(t.id)+'"><span class="sn">'+esc(t.title)+'<div class="sub">'+esc(pname(t.assignee_id))+(t.due_on?' · hạn '+dm(t.due_on):'')+' · '+esc(JC.state(t,now()).label)+'</div></span></label>').join("")+'</div>'
  +'<div style="'+BARS+'"><div class="sub" id="bN" style="margin-bottom:6px">Chưa chọn việc nào.</div><div class="row"><button class="btn pri" type="button" data-bk="done">Đã xong</button><select id="bD" style="'+IN+';width:auto"><option value="">Dời hạn tới…</option>'+[[1,"Mai"],[3,"3 ngày nữa"],[7,"1 tuần nữa"],[14,"2 tuần nữa"]].map(([n,l])=>'<option value="'+JC.addDays(td,n)+'">'+l+' ('+dm(JC.addDays(td,n))+')</option>').join("")+'</select>'+(MGR?'<select id="bW" style="'+IN+';width:auto"><option value="">Giao lại cho…</option>'+PEOPLE.map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join("")+'</select>':'')+'<button class="btn bad" type="button" data-bk="cancel">Hủy việc</button></div><div id="eM" role="status" class="sub"></div></div></div>');
 const cnt=()=>{ D$("#bN").textContent=S.size?"Đã chọn "+S.size+" việc.":"Chưa chọn việc nào."; }, bx=[...document.querySelectorAll("#layer [data-b]")];
 bx.forEach(c=>c.onchange=()=>{ c.checked?S.add(c.dataset.b):S.delete(c.dataset.b); cnt(); }); D$("#bA").onchange=e=>{ bx.forEach(c=>{ c.checked=e.target.checked; c.checked?S.add(c.dataset.b):S.delete(c.dataset.b); }); cnt(); };
 const run=async(up,q)=>{ if(!S.size){ D$("#eM").textContent="Tick việc trước."; return false; } if(!confirm(q+" "+S.size+" việc đã chọn?")) return false; const C=[...document.querySelectorAll("#layer .btn,#layer select,#layer input")]; C.forEach(x=>x.disabled=true); const bad=[]; let n=0;
  for(const id of S){ D$("#eM").textContent="Đang lưu "+(++n)+"/"+S.size; const {error}=await SB.from("job_tasks").update(up).eq("id",id); if(error) bad.push((task(id)||{}).title+": "+errText(error)); }
  await loadAll(); route(1); loadVS(); if(bad.length){ C.forEach(x=>x.disabled=false); D$("#eM").textContent="Xong "+(n-bad.length)+"/"+n+". Chưa được: "+bad.slice(0,3).join("; "); } else { closeDr(); toast("Đã xử lý "+n+" việc"); } return true; };
 document.querySelectorAll("#layer [data-bk]").forEach(b=>b.onclick=()=>run({status:b.dataset.bk},b.dataset.bk==="done"?"Đánh dấu xong":"Hủy"));
 D$("#bD").onchange=async e=>{ if(!await run({due_on:e.target.value},"Dời hạn tới "+dm(e.target.value))) e.target.value=""; }; if(D$("#bW")) D$("#bW").onchange=async e=>{ if(!await run({assignee_id:e.target.value},"Giao cho "+pname(e.target.value))) e.target.value=""; }; }
// ---------- theo người + cấp quyền ----------
function drawPeople(){
 const S=JC.stats(canSeeAll()?TASKS:TASKS.filter(t=>t.assignee_id===ME.id),now()), rp=p=>!window.mustRep||mustRep(p.id), all=canSeeAll()?PEOPLE:PEOPLE.filter(p=>p.id===ME.id), ppl=all.filter(rp).concat(all.filter(p=>!rp(p))), nR=all.filter(rp).length;
 const own=ME.role==="owner";
 let h='<h1>Theo người</h1><div class="sub" style="margin:0 2px 8px">Trễ việc gồm việc đang đỏ và việc xong sau khi đã chuyển đỏ. Hủy gồm cả việc tự hủy trước đây, từ '+JC.CANCEL_WARN+' việc trong 30 ngày là cảnh báo KPI. Chỉ tính việc lớn.</div><div class="tw"><table class="tbl"><thead><tr><th>Người</th><th>Đang mở</th><th>Cảnh báo</th><th>Đỏ</th><th>Xong đúng hạn</th><th>Trễ việc</th><th>Tỉ lệ đúng hạn</th><th>Hủy (30 ngày)</th><th>Mã, khách có hẹn</th>'+(own?'<th>Giao việc, duyệt việc trễ</th>':'')+'</tr></thead><tbody>'
  +ppl.map((p,i)=>{ const s=S[p.id]||{open:0,yellow:0,red:0,done:0,ontime:0,late:0,cancel:0}, tot=s.ontime+s.late;
   return (i===nR&&nR?'<tr><td colspan="'+(own?10:9)+'" class="sub">Không phải báo cáo</td></tr>':'')+'<tr><td><b>'+esc(p.name)+'</b>'+(p.mgr?' <span class="pill">quản lý việc</span>':'')+(own&&p.role!=="owner"&&window.viewAs?' <button class="btn sm" type="button" data-as="'+esc(p.id)+'">Xem như</button>':'')+'</td><td>'+s.open+'</td><td'+(s.yellow?' style="color:var(--warn);font-weight:600"':'')+'>'+s.yellow+'</td><td'+(s.red?' style="color:var(--bad);font-weight:600"':'')+'>'+s.red+'</td><td>'+s.ontime+'</td><td>'+s.late+'</td><td>'+(tot?Math.round(s.ontime*100/tot)+'%':'–')+'</td><td'+(s.cancel>=JC.CANCEL_WARN?' style="color:var(--bad);font-weight:600" title="Hủy nhiều, cảnh báo KPI"':'')+'>'+s.cancel+(s.cancel>=JC.CANCEL_WARN?' ⚠':'')+'</td>'+(()=>{ const V=VS.filter(v=>v.src!=="vl"&&!v.done&&v.d&&v.pid===p.id), l=V.filter(v=>v.d<tday()).length; return '<td>'+V.length+(l?', <b style="color:var(--bad)">trễ '+l+'</b>':'')+'</td>'; })()
    +(own?'<td>'+(p.role==="owner"?'<span class="sub">Owner</span>':p.mgr?'Được cấp':'<span class="sub">Chưa cấp</span>')+'</td>':'')+'</tr>'; }).join("")+'</tbody></table></div>'
  +(own?'<div class="sub" style="margin-top:8px">Ai cũng giao việc được. Người được cấp quyền xem mọi việc, đổi trạng thái, chuyển việc về Chờ và xác nhận hoàn thành việc đỏ. Cấp hoặc bỏ quyền ở <a href="#tai-khoan">Quản trị › Tài khoản › Quyền từng thành viên</a>.</div>':'');
 MAIN.innerHTML=h;
 $$("[data-as]").forEach(b=>b.onclick=()=>window.viewAs(b.dataset.as));
}


// ---------- nhật ký 14 ngày: ai cập nhật việc gì mỗi ngày (hàm job_feed, supabase/nhat-ky-14-ngay.sql) ----------
// Mọi người dùng Công việc đều xem được, kể cả việc không giao cho mình; việc của owner máy chủ chỉ trả cho owner.
let FEED=null, FWHO="";
async function drawFeed(){
 MAIN.innerHTML='<h1>Nhật ký 14 ngày</h1><div class="sub" style="padding:20px">Đang tải…</div>';
 const {data,error}=await SB.rpc("job_feed",{p_days:14}); if(PATH.split("/")[0]!=="nk") return;
 if(error){ MAIN.innerHTML='<h1>Nhật ký 14 ngày</h1><div class="msg warn">'+esc(/job_feed|does not exist|schema cache/i.test(error.message||"")?"Máy chủ chưa bật nhật ký 14 ngày (cần chạy file SQL nhat-ky-14-ngay.sql).":errText(error))+'</div>'; return; }
 FEED=data||[]; feedHtml(); }
function feedHtml(){
 const td=tday(), D=JC.feedDays(FEED,td,14,ME.role!=="owner"), who=FWHO, pn=id=>id?pname(id):"Hệ thống";
 const ids=[...new Set(D.flatMap(x=>x.people.map(p=>p.by)))].sort((a,b)=>pn(a).localeCompare(pn(b),"vi"));
 const tot=D.reduce((s,x)=>s+x.n,0);
 const line=l=>{ const t=task(l.task_id), w=l.kind==="report"||l.kind==="sub"&&l.note?[l.note]:[l.note,...JC.diffText(l.diff,pname)].filter(Boolean), txt=w.join(" · ")||JC.FEED_KIND[l.kind]||"Sửa";
  const head='<span class="sub">'+dtm(l.at).slice(6)+'</span> <b>'+esc(l.title||"Việc")+'</b>';
  const body='<div class="sub" style="color:inherit;overflow-wrap:anywhere">'+(l.kind==="sub"?"":esc((JC.FEED_KIND[l.kind]||"")+(l.kind==="report"&&l.diff&&l.diff.src==="field"?" từ thực địa":"")+": "))+esc(txt.length>300?txt.slice(0,300)+"…":txt)+'</div>';
  return t?'<a href="#viec-fb" data-go="viec/'+esc(l.task_id)+'" class="tdi">'+head+body+'</a>':'<div class="tdi">'+head+body+'</div>'; };
 let h='<h1>Nhật ký 14 ngày</h1><div class="sub" style="margin:0 2px 8px">Ai đã cập nhật việc gì trên hệ thống mỗi ngày: tạo, sửa, đổi trạng thái, báo cáo tiến độ, việc con. Mọi thành viên đều xem được, trừ việc của owner.</div>'
  +'<div class="fl"><select class="in" id="fWho" aria-label="Người"><option value="">Mọi người ('+tot+' cập nhật)</option>'+ids.map(id=>'<option value="'+esc(id)+'"'+(who===id?' selected':'')+'>'+esc(pn(id))+'</option>').join("")+'</select></div>';
 h+=D.map((x,i)=>{ const P=x.people.filter(p=>!who||p.by===who), n=P.reduce((s,p)=>s+p.items.length,0);
  return '<details class="card bx'+(x.d===td?' td':'')+'" data-k="nk'+x.d+'"'+(i===0&&n||who&&n&&i<3?' open':'')+'><summary><b>'+dwm(x.d)+'</b>'+(x.d===td?' <span class="sub">hôm nay</span>':'')+'<span class="sub">'+(n?n+' cập nhật'+(who?'':', '+P.length+' người'):'Không có cập nhật')+'</span></summary>'
   +(n?'<div class="dd">'+P.map(p=>'<div style="margin-bottom:8px"><div style="font-weight:700">'+esc(pn(p.by))+' <span class="sub" style="font-weight:400">'+p.items.length+' cập nhật, '+p.tasks+' việc</span></div>'+p.items.map(line).join("")+'</div>').join("")+'</div>':'')+'</details>'; }).join("");
 if(!tot) h+='<div class="sub" style="margin-top:8px">Chưa có ai cập nhật việc trong 14 ngày qua.</div>';
 MAIN.innerHTML=h;
 const s=$("#fWho"); if(s) s.onchange=e=>{ FWHO=e.target.value; feedHtml(); };
}

function onClick(e){ const a=e.target.closest("[data-go]"); if(!a||!ROOT.contains(a)) return; e.preventDefault(); go(a.dataset.go); }
function go(p){ p=decodeURIComponent(p||"tat-ca"); const r=p.split("/")[0]; if(["toi","giao","ht","tat-ca","lich","nguoi","nk"].includes(r)) PREV=p; PATH=p; route(); }
let CSS_ON=false, LOADED=false, OPT={};
async function mount(el,opt){
 if(!CSS_ON){ const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st); CSS_ON=true; }
 SB=opt.sb; SBURL=opt.url||""; SBKEY=opt.key||""; ME=opt.me; OPT=opt;
 ROOT=el; ROOT.classList.add("vj"); ROOT.innerHTML='<nav class="vnav"></nav><div class="vjm"></div>'; MAIN=ROOT.querySelector(".vjm");
 ROOT.removeEventListener("click",onClick); ROOT.addEventListener("click",onClick);
 if(window.JobsUI.pending){ PATH=window.JobsUI.pending; window.JobsUI.pending=""; }
 if(window.VJ_DEEP){ PATH=window.VJ_DEEP; window.VJ_DEEP=""; } // mở từ link chia sẻ #viec-fb/viec/<mã>
 if(!LOADED){ MAIN.innerHTML='<div class="sub" style="padding:30px;text-align:center">Đang tải công việc…</div>'; NOTABLE=false; const ok=await loadAll(); if(!ok) return; LOADED=true; if(!canSeeAll()){ if(PATH==="tat-ca") PATH="toi"; if(PREV==="tat-ca") PREV="toi"; } }
 else { FBUNITS=null; FBNOTES=null; loadAll().then(ok=>{ if(ok&&ROOT===el&&document.body.contains(el)){ route(); loadVS(true); } }); }
 route(); if(!VS.length) loadVS();
}
window.JobsUI={openEd:(id)=>openEd(task(id)),mount,go:p=>{ PATH=p||"tat-ca"; if(ROOT&&document.body.contains(ROOT)) route(); },pending:"",reset:()=>{ LOADED=false; PATH=PREV="tat-ca"; ND=null; TASKS=[]; VS=[]; FBUNITS=null; FBNOTES=null; }};
})();
