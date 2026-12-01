// Tab "Công việc FarmBase" trong trang điều hành (index.html): việc lớn, việc con, nhật ký, giao việc có quyền,
// vàng/đỏ theo hạn (jobs-core.js), lịch gộp bước tiếp theo Vùng FarmBase. Dữ liệu: bảng job_tasks, job_logs, job_perms (supabase/jobs.sql).
(function(){
const CSS=".vj a{color:inherit}.vj a.btn.pri{color:var(--brand-ink)}:where(.vj){--good:#2f7d4f;--warn:#b7791f;--bad:#b83a2e;--info:#2f5f8a}\n.vj h1{font-size:18px;margin:4px 2px 10px}\n.vj h2{font-size:15px;margin:16px 2px 8px;display:flex;align-items:center;gap:8px}\n.vj h2 .n{background:var(--chip);border-radius:999px;padding:0 8px;font-size:12px;color:var(--muted)}\n.vj .card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px;min-width:0}\n.vj .sub{color:var(--muted);font-size:12.5px}\n.vj .in{width:100%;border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:10px 12px;min-width:0}\n.vj textarea.in{min-height:64px;resize:vertical}\n.vj .f{margin-bottom:10px;min-width:0}.vj .f label{display:block;font-size:12.5px;color:var(--muted);margin-bottom:3px}\n.vj .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n@media (max-width:520px){.vj .g2{grid-template-columns:1fr}}\n.vj .btn{border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:9px 14px;cursor:pointer;font-weight:600;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}\n.vj .btn.pri{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}\n.vj .btn.bad{color:var(--bad);border-color:var(--bad)}\n.vj .btn.sm{padding:6px 10px;font-size:13px}\n.vj .btn:disabled{opacity:.45;cursor:not-allowed}\n.vj .btn.full{width:100%}\n.vj .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}\n.vj .chips{display:flex;flex-wrap:wrap;gap:6px}\n.vj .chip{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:6px 12px;cursor:pointer;font-size:13px;white-space:nowrap}\n.vj .chip.on{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}\n.vj .pill{display:inline-block;border-radius:999px;padding:1px 8px;font-size:12px;background:var(--chip);color:var(--fg);white-space:nowrap}\n.vj .st-red{background:var(--bad);color:#fff}.vj .st-yellow{background:#f5c542;color:#3b2a00}.vj .st-wait{background:rgba(47,95,138,.14);color:var(--info)}\n.vj .st-ok{background:rgba(47,125,79,.14);color:var(--good)}.vj .st-done{background:var(--good);color:#fff}.vj .st-donelate{background:#7a2a22;color:#fff}.vj .st-cancel{background:var(--sunk);color:var(--muted)}\n.vj .msg{margin:8px 0;padding:8px 10px;border-radius:10px;font-size:13px}.vj .msg.bad{background:rgba(184,58,46,.12);color:var(--bad)}.vj .msg.ok{background:rgba(47,125,79,.12);color:var(--good)}.vj .msg.warn{background:rgba(183,121,31,.14);color:var(--warn)}\n.vj .filt{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:6px;margin:8px 0}.vj .filt .in{padding:8px 10px}\n@media (max-width:700px){.vj .filt{grid-template-columns:1fr 1fr}.vj .filt .q{grid-column:1/-1}}\n.vj .jt{display:block;text-decoration:none;background:var(--surface);border:1px solid var(--line);border-left:5px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px;min-width:0}\n.vj .jt.k-red{border-left-color:var(--bad)}.vj .jt.k-yellow{border-left-color:#e0a920}.vj .jt.k-wait{border-left-color:var(--info)}.vj .jt.k-ok{border-left-color:var(--good)}.vj .jt.k-done,.vj .jt.k-donelate,.vj .jt.k-cancel{opacity:.75}\n.vj .jt .tt{font-weight:600;overflow-wrap:anywhere}.vj .jt .mt{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;margin-top:4px;font-size:12.5px;color:var(--muted)}\n.vj .bar{height:5px;background:var(--sunk);border-radius:3px;overflow:hidden;margin-top:6px}.vj .bar i{display:block;height:100%;background:var(--good)}\n.vj .sublist{border:1px solid var(--line);border-radius:10px;overflow:hidden}\n.vj .sitem{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border-top:1px solid var(--line)}.vj .sitem:first-child{border-top:0}\n.vj .sitem input[type=checkbox]{width:18px;height:18px;margin-top:2px;flex:none}.vj .sitem .sn{flex:1;min-width:0;overflow-wrap:anywhere}.vj .sitem.dn .sn{text-decoration:line-through;color:var(--muted)}\n.vj .sitem .x{border:0;background:none;color:var(--muted);cursor:pointer;font-size:16px;padding:0 4px}\n.vj .log{border-left:2px solid var(--line);margin-left:6px;padding-left:12px}\n.vj .log .li{margin-bottom:10px;position:relative}.vj .log .li::before{content:\"\";position:absolute;left:-17px;top:6px;width:8px;height:8px;border-radius:50%;background:var(--line)}\n.vj .log .li.report::before{background:var(--brand)}.vj .log .li .lt{overflow-wrap:anywhere;white-space:pre-wrap}\n.vj .kv{display:grid;grid-template-columns:130px 1fr;gap:4px 10px;font-size:13.5px}.vj .kv dt{color:var(--muted)}.vj .kv dd{margin:0;min-width:0;overflow-wrap:anywhere}\n@media (max-width:420px){.vj .kv{grid-template-columns:110px 1fr}}\n.vj .tbl{width:100%;border-collapse:collapse;font-size:13px}.vj .tbl th,.vj .tbl td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left}.vj .tbl th{background:var(--sunk);font-weight:600;white-space:nowrap}\n.vj .tw{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:var(--surface)}\n.vj .cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}\n.vj .cal .d{background:var(--surface);border:1px solid var(--line);border-radius:8px;min-height:92px;padding:4px;min-width:0}.vj .cal .d.td{border-color:var(--brand);box-shadow:inset 0 0 0 1px var(--brand)}.vj .cal .d.o{opacity:.4}\n.vj .ci{display:block;width:100%;text-align:left;border:0;border-radius:6px;padding:3px 6px;margin-top:3px;font-size:12px;line-height:1.35;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}\n.vj .ci.fb{background:#efe7d8;color:#5a4316}.vj .ci.fb.dn{text-decoration:line-through;opacity:.7}\n@media (prefers-color-scheme:dark){.vj .ci.fb{background:#3a3020;color:#e8d6ae}}\n.vj .lg{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12px;color:var(--muted);margin:6px 2px}.vj .lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}\n.vj h1{font-size:18px;margin:4px 2px 10px}.vj .vnav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.vj .vnav a{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:6px 12px;text-decoration:none;font-size:13px;font-weight:600;white-space:nowrap}.vj .vnav a.on{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}\n.vj .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;cursor:pointer;white-space:nowrap}";

let SB, SBURL="", SBKEY="", ROOT=null, MAIN=null, PATH="toi", PREV="toi", ME=null, MGR=false, TASKS=[], PEOPLE=[], PMAP={}, FBUNITS=null, FBNOTES=null, F={q:"",grp:"",st:"open",who:""}, CALM="", NOTABLE=false;
const $=s=>ROOT.querySelector(s), $$=s=>[...ROOT.querySelectorAll(s)];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pname=id=>id?((PMAP[id]||{}).name||"Người khác"):"";
const tday=()=>JC.vnToday(new Date(Date.now()));
const dm=JC.dm, now=()=>new Date(Date.now());
const canSeeAll=()=>MGR||(ME&&["owner","manager"].includes(ME.role));
const task=id=>TASKS.find(t=>t.id===id);
const subsOf=id=>TASKS.filter(t=>t.parent_id===id).sort((a,b)=>(a.sort-b.sort)||String(a.created_at).localeCompare(String(b.created_at)));
const errText=e=>{ const m=String((e&&e.message)||e||""); return /relation .*job_|does not exist|schema cache/i.test(m)?"Máy chủ chưa bật phần công việc (cần chạy file SQL).":m||"Lỗi mạng"; };
const toast=t=>{ if(typeof window.toast==="function") window.toast(t); };
const dtm=iso=>{ if(!iso) return ""; const d=new Date(new Date(iso).getTime()+7*3600e3).toISOString(); return d.slice(8,10)+"/"+d.slice(5,7)+" "+d.slice(11,16); };

async function loadAll(){
 const p=await SB.rpc("job_people");
 if(p.error){ NOTABLE=true; MAIN.innerHTML='<div class="msg warn">'+esc(errText(p.error))+(ME.role==="owner"?' Làm theo <a href="huong-dan/chay-sql.html#cong-viec" target="_blank" rel="noopener"><b>hướng dẫn chạy SQL</b></a> (khoảng 1 phút).':' Báo owner chạy file cập nhật công việc trong Supabase.')+'</div>'; return false; }
 PEOPLE=(p.data||[]).sort((a,b)=>String(a.name).localeCompare(String(b.name),"vi")); PMAP={}; PEOPLE.forEach(x=>PMAP[x.id]=x);
 MGR=!!(PMAP[ME.id]&&PMAP[ME.id].mgr);
 const all=[]; for(let from=0;;from+=1000){ const {data,error}=await SB.from("job_tasks").select("*").order("created_at").range(from,from+999); if(error){ MAIN.innerHTML='<div class="msg bad">'+esc(errText(error))+'</div>'; return false; } all.push(...data); if(data.length<1000) break; }
 TASKS=all; return true;
}
async function refresh(){ await loadAll(); route(); }
async function loadFb(){
 if(FBUNITS) return FBUNITS;
 try{ const {data}=await SB.auth.getSession(); const hd={"Content-Type":"application/json",apikey:SBKEY,Authorization:"Bearer "+(data.session?.access_token||"")};
  const full=["owner","manager"].includes(ME.role);
  let j=null;
  if(full){ const r=await fetch(SBURL+"/functions/v1/api/fb",{method:"POST",headers:hd,body:"{}"}); j=await r.json().catch(()=>null); }
  if(!j||j.error){ const r=await SB.rpc("job_fb_units"); j=r.error?null:{units:r.data||[]}; }
  if(j&&!j.error){ FBUNITS=(j.units||[]).map(u=>({id:u.id,name:u.name||u.id,code:u.code||"",ward:u.ward||"",province:u.province||""})).sort((a,b)=>a.name.localeCompare(b.name,"vi")); if(full&&j.notes) FBNOTES=j.notes; }
  else FBUNITS=[];
 }catch(e){ FBUNITS=[]; }
 return FBUNITS;
}

// ---------- điều hướng ----------
const NAV=()=>[["toi","Việc của tôi","✓"],["giao","Tôi giao","↗"],...(canSeeAll()?[["tat-ca","Tất cả","☰"]]:[]),["lich","Lịch","▦"],["nguoi","Theo người","☺"],["tao","Tạo việc","+"]];
function navHtml(r){ return '<nav class="vnav">'+NAV().filter(x=>x[0]!=="nguoi"||canSeeAll()).map(([k,t])=>'<a href="#viec-fb" data-go="'+k+'"'+(r===k||(r==="viec"&&k===PREV)?' class="on"':'')+'>'+t+'</a>').join("")+'</nav>'; }
function drawNav(r){ const n=ROOT.querySelector(".vnav"); if(n) n.outerHTML=navHtml(r); }

function route(){
 if(!ME||NOTABLE) return;
 const [r,arg]=PATH.split("/");
 drawNav(r); window.scrollTo(0,0);
 if(r==="viec"&&arg) return drawTask(arg);
 if(r==="tao") return drawForm(null,arg);
 if(r==="sua"&&arg) return drawForm(task(arg));
 if(r==="lich") return drawCal();
 if(r==="nguoi") return drawPeople();
 if(r==="giao"||r==="tat-ca") return drawList(r);
 return drawList("toi");
}

// ---------- danh sách ----------
function progressOf(t){ const s=subsOf(t.id).filter(x=>x.status!=="cancel"); return s.length?[s.filter(x=>x.status==="done").length,s.length]:null; }
function stPill(t){ const s=JC.state(t,now()); return '<span class="pill st-'+s.k+'">'+esc(s.label)+'</span>'; }
function card(t){ const s=JC.state(t,now()), pg=progressOf(t);
 return '<a class="jt k-'+s.k+'" href="#viec-fb" data-go="viec/'+encodeURIComponent(t.id)+'"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><div class="tt">'+esc(t.title)+'</div>'+stPill(t)+'</div>'
  +'<div class="mt"><span class="pill">'+esc(JC.lab(JC.GROUPS,t.grp))+'</span>'+(t.fb_unit_name?'<span>'+esc(t.fb_unit_name)+'</span>':'')
  +'<span>Làm: <b>'+esc(pname(t.assignee_id))+'</b></span>'+(t.creator_id!==t.assignee_id?'<span>Giao: '+esc(pname(t.creator_id))+'</span>':'')
  +(t.due_on?'<span>Hạn '+dm(t.due_on)+'</span>':'<span>Chưa có hạn</span>')+(pg?'<span>'+pg[0]+'/'+pg[1]+' việc con</span>':'')+'</div>'
  +(s.why?'<div class="sub" style="margin-top:3px;color:'+(s.k==="red"?'var(--bad)':s.k==="yellow"?'var(--warn)':'var(--muted)')+'">'+esc(s.why)+'</div>':'')
  +(pg?'<div class="bar"><i style="width:'+Math.round(pg[0]*100/pg[1])+'%"></i></div>':'')+'</a>'; }
function listOf(tab){ const n=F.q.trim().toLowerCase();
 return TASKS.filter(t=>!t.parent_id).filter(t=>tab==="toi"?t.assignee_id===ME.id:tab==="giao"?t.creator_id===ME.id&&t.assignee_id!==ME.id:true)
  .filter(t=>!F.grp||t.grp===F.grp).filter(t=>tab!=="tat-ca"||!F.who||t.assignee_id===F.who)
  .filter(t=>{ const k=JC.state(t,now()).k; return F.st==="all"?true:F.st==="open"?JC.isOpen(t):F.st==="closed"?!JC.isOpen(t):k===F.st; })
  .filter(t=>!n||[t.title,t.note,t.fb_unit_name,pname(t.assignee_id),pname(t.creator_id)].join(" ").toLowerCase().includes(n)); }
function drawList(tab){
 const L=listOf(tab), rank={red:0,yellow:1,wait:2,ok:3,done:4,donelate:4,cancel:5};
 L.sort((a,b)=>(rank[JC.state(a,now()).k]-rank[JC.state(b,now()).k])||String(a.due_on||"9999").localeCompare(String(b.due_on||"9999")));
 const mine=TASKS.filter(t=>!t.parent_id&&t.assignee_id===ME.id&&JC.isOpen(t)), cnt=k=>mine.filter(t=>JC.state(t,now()).k===k).length;
 const title={toi:"Việc của tôi",giao:"Việc tôi giao cho người khác","tat-ca":"Tất cả công việc"}[tab];
 let h='<div class="row" style="justify-content:space-between"><h1>'+title+'</h1><a class="btn pri sm" href="#viec-fb" data-go="tao">+ Tạo việc</a></div>';
 if(tab==="toi"&&(cnt("red")||cnt("yellow")||cnt("wait"))) h+='<div class="msg '+(cnt("red")?'bad':'warn')+'">'+[cnt("red")?cnt("red")+' việc đỏ (trễ, cần quản lý duyệt)':'',cnt("yellow")?cnt("yellow")+' việc cảnh báo, cần báo cáo tiến độ':'',cnt("wait")?cnt("wait")+' việc chờ bạn xác nhận':''].filter(Boolean).join(" · ")+'</div>';
 h+='<div class="filt"><input class="in q" id="fq" placeholder="Tìm việc, vùng, người" value="'+esc(F.q)+'" aria-label="Tìm">'
  +'<select class="in" id="fgrp" aria-label="Nhóm"><option value="">Mọi nhóm</option>'+JC.GROUPS.map(([k,t])=>'<option value="'+k+'"'+(F.grp===k?' selected':'')+'>'+t+'</option>').join("")+'</select>'
  +'<select class="in" id="fst" aria-label="Trạng thái">'+[["open","Đang mở"],["red","Đỏ"],["yellow","Cảnh báo"],["wait","Chờ xác nhận"],["ok","Đang làm đúng hạn"],["closed","Đã xong, hủy"],["all","Tất cả"]].map(([k,t])=>'<option value="'+k+'"'+(F.st===k?' selected':'')+'>'+t+'</option>').join("")+'</select>'
  +(tab==="tat-ca"?'<select class="in" id="fwho" aria-label="Người thực hiện"><option value="">Mọi người</option>'+PEOPLE.map(p=>'<option value="'+p.id+'"'+(F.who===p.id?' selected':'')+'>'+esc(p.name)+'</option>').join("")+'</select>':'<span></span>')+'</div>';
 h+='<div class="sub" style="margin:0 2px 6px">'+L.length+' việc</div>'+(L.length?L.map(card).join(""):'<div class="card sub">Chưa có việc nào'+(tab==="toi"?'. Bấm "Tạo việc" để tự lên việc và hạn.':'.')+'</div>');
 MAIN.innerHTML=h;
 $("#fq").oninput=e=>{ F.q=e.target.value; clearTimeout(drawList.t); drawList.t=setTimeout(()=>{ drawList(tab); const q=$("#fq"); q.focus(); q.setSelectionRange(q.value.length,q.value.length); },250); };
 $("#fgrp").onchange=e=>{ F.grp=e.target.value; drawList(tab); }; $("#fst").onchange=e=>{ F.st=e.target.value; drawList(tab); };
 if($("#fwho")) $("#fwho").onchange=e=>{ F.who=e.target.value; drawList(tab); };
}

// ---------- tạo, sửa ----------
async function drawForm(t,arg){
 if(PATH.startsWith("sua")&&!t){ MAIN.innerHTML='<div class="card">Không tìm thấy việc.</div>'; return; }
 const pre={}; String(arg||"").split("&").forEach(x=>{ const [k,v]=x.split("="); if(k) pre[k]=decodeURIComponent(v||""); });
 const ed=!!t, cf=ed&&!!t.confirmed_at, lockDue=cf&&!MGR, d=t||{grp:pre.vung?"vung":"vung",assignee_id:ME.id,start_on:tday(),fb_unit_id:pre.vung||""};
 const ppl=MGR?PEOPLE:PEOPLE.filter(p=>p.id===ME.id||(ed&&p.id===t.assignee_id));
 MAIN.innerHTML='<h1>'+(ed?'Sửa việc':'Tạo việc')+'</h1><form class="card" id="tf" novalidate>'
  +'<div class="f"><label for="t_title">Tên việc *</label><input class="in" id="t_title" maxlength="300" required value="'+esc(d.title||"")+'" placeholder="Ví dụ: Hoàn thiện hồ sơ MVT Ea HĐing"></div>'
  +'<div class="g2"><div class="f"><label for="t_grp">Nhóm việc</label><select class="in" id="t_grp">'+JC.GROUPS.map(([k,x])=>'<option value="'+k+'"'+(d.grp===k?' selected':'')+'>'+x+'</option>').join("")+'</select></div>'
  +'<div class="f" id="vbox"><label for="t_vung">Vùng FarmBase</label><select class="in" id="t_vung"><option value="">Đang tải vùng…</option></select></div></div>'
  +'<div class="g2"><div class="f"><label for="t_who">Người thực hiện</label><select class="in" id="t_who"'+(ppl.length<2?' disabled':'')+'>'+ppl.map(p=>'<option value="'+p.id+'"'+(d.assignee_id===p.id?' selected':'')+'>'+esc(p.name)+(p.id===ME.id?' (tôi)':'')+'</option>').join("")+'</select>'
  +(!MGR?'<div class="sub">Giao việc cho người khác cần quyền quản lý công việc.</div>':'')+'</div>'
  +'<div class="f"><label>Người tạo</label><input class="in" value="'+esc(pname(ed?t.creator_id:ME.id))+'" disabled></div></div>'
  +'<div class="g2"><div class="f"><label for="t_start">Ngày bắt đầu</label><input class="in" type="date" id="t_start" value="'+esc(d.start_on||"")+'"'+(lockDue?' disabled':'')+'></div>'
  +'<div class="f"><label for="t_due">Hạn hoàn thành *</label><input class="in" type="date" id="t_due" value="'+esc(d.due_on||"")+'"'+(lockDue?' disabled':'')+'>'+(lockDue?'<div class="sub">Việc đã xác nhận, đổi hạn cần quản lý.</div>':'')+'</div></div>'
  +'<div class="f"><label for="t_note">Mô tả, kết quả cần đạt</label><textarea class="in" id="t_note" maxlength="4000">'+esc(d.note||"")+'</textarea></div>'
  +(!ed?'<div class="f"><label for="t_subs">Việc con (mỗi dòng một việc, xong thì tích)</label><textarea class="in" id="t_subs" rows="4" placeholder="Thu ảnh CCCD các hộ còn thiếu&#10;Chụp ảnh sổ đỏ lô còn thiếu&#10;Nộp hồ sơ lên xã"></textarea></div>'
   +'<label class="row" style="gap:6px;margin-bottom:10px" id="selfBox"><input type="checkbox" id="t_self" checked> Tôi xác nhận thực hiện luôn (tính theo hạn ở trên)</label>':'')
  +'<div class="sub" style="margin-bottom:8px">Quá hạn 1 đến 4 ngày hoặc 4 ngày chưa báo cáo tiến độ: vàng. Quá hạn hơn 4 ngày hoặc 8 ngày chưa báo cáo: đỏ, tính là trễ việc, chỉ quản lý đổi trạng thái được. Không ghi số CCCD, số điện thoại nông hộ.</div>'
  +'<div class="row"><button class="btn pri" id="tSave">'+(ed?'Lưu thay đổi':'Tạo việc')+'</button><a class="btn" href="'+(ed?'#viec/'+encodeURIComponent(t.id):'#toi')+'">Hủy</a><span class="sub" id="tMsg"></span></div></form>';
 const syncSelf=()=>{ if($("#selfBox")) $("#selfBox").style.display=$("#t_who").value===ME.id?"":"none"; };
 const syncV=()=>{ $("#vbox").style.visibility=$("#t_grp").value==="vung"?"visible":"hidden"; };
 $("#t_who").onchange=syncSelf; $("#t_grp").onchange=syncV; syncSelf(); syncV();
 loadFb().then(U=>{ const s=$("#t_vung"); if(!s) return; const cur=d.fb_unit_id||"";
  s.innerHTML='<option value="">Không gắn vùng</option>'+U.map(u=>'<option value="'+esc(u.id)+'"'+(u.id===cur?' selected':'')+'>'+esc(u.name)+(u.ward?' · '+esc(u.ward):'')+'</option>').join("")
   +(cur&&!U.find(u=>u.id===cur)?'<option value="'+esc(cur)+'" selected>'+esc(d.fb_unit_name||cur)+'</option>':'');
  if(!U.length) s.insertAdjacentHTML("beforeend",'<option value="" disabled>Chưa đọc được danh sách vùng</option>'); });
 $("#tf").onsubmit=async e=>{ e.preventDefault(); const msg=$("#tMsg");
  const title=$("#t_title").value.trim(), due=$("#t_due").value, st=$("#t_start").value;
  if(!title){ msg.textContent="Cần tên việc."; $("#t_title").focus(); return; }
  if(!due&&!lockDue){ msg.textContent="Cần hạn hoàn thành."; $("#t_due").focus(); return; }
  if(st&&due&&due<st){ msg.textContent="Hạn đang trước ngày bắt đầu."; return; }
  const grp=$("#t_grp").value, vid=grp==="vung"?$("#t_vung").value:"", U=FBUNITS||[], vu=U.find(u=>u.id===vid);
  const p={title,grp,note:$("#t_note").value.trim()||null,assignee_id:$("#t_who").value,fb_unit_id:vid||null,fb_unit_name:vid?(vu?vu.name:(d.fb_unit_name||null)):null};
  if(!lockDue){ p.due_on=due||null; p.start_on=st||null; }
  $("#tSave").disabled=true; msg.textContent="Đang lưu…";
  if(ed){ const ch={}; Object.keys(p).forEach(k=>{ if(String(p[k]??"")!==String(t[k]??"")) ch[k]=p[k]; });
   if(!Object.keys(ch).length){ go("viec/"+encodeURIComponent(t.id)); return; }
   const {error}=await SB.from("job_tasks").update(ch).eq("id",t.id);
   if(error){ $("#tSave").disabled=false; msg.textContent="Chưa lưu được: "+errText(error); return; }
   toast("Đã lưu"); await loadAll(); go("viec/"+encodeURIComponent(t.id)); return; }
  if($("#t_self")&&$("#t_self").checked&&p.assignee_id===ME.id) p.status="doing";
  const {data,error}=await SB.from("job_tasks").insert(p).select().single();
  if(error){ $("#tSave").disabled=false; msg.textContent="Chưa tạo được: "+errText(error); return; }
  const subs=($("#t_subs").value||"").split("\n").map(x=>x.trim()).filter(Boolean).slice(0,50);
  if(subs.length){ const r=await SB.from("job_tasks").insert(subs.map((s,i)=>({title:s.slice(0,300),parent_id:data.id,assignee_id:data.assignee_id,grp:data.grp,sort:i}))); if(r.error) toast("Đã tạo việc, chưa thêm được việc con"); }
  toast(p.assignee_id===ME.id?"Đã tạo việc":"Đã giao việc cho "+pname(p.assignee_id)); await loadAll(); go("viec/"+encodeURIComponent(data.id)); };
}

// ---------- chi tiết ----------
async function drawTask(id){
 let t=task(id);
 if(!t){ const {data}=await SB.from("job_tasks").select("*").eq("id",id).maybeSingle(); if(data){ TASKS.push(data); t=data; } }
 if(!t){ MAIN.innerHTML='<div class="card">Không tìm thấy việc hoặc bạn không có quyền xem. <a href="#viec-fb" data-go="toi">Về danh sách</a></div>'; return; }
 if(t.parent_id) return drawTask(t.parent_id);
 const s=JC.state(t,now()), isA=t.assignee_id===ME.id, isC=t.creator_id===ME.id, canEd=MGR||isA||isC, lk=JC.locked(t,MGR,now()), open=JC.isOpen(t), subs=subsOf(t.id), pg=progressOf(t);
 let acts='';
 if(open&&t.status==="new"&&(isA||MGR)&&!lk) acts+='<button class="btn pri" data-st="doing">'+(isA?'Xác nhận thực hiện':'Xác nhận thay người làm')+'</button>';
 if(open&&canEd) acts+='<button class="btn'+(t.status==="doing"&&!lk?'':' pri')+'" id="bRep">Báo cáo tiến độ</button>';
 if(open&&t.status==="doing"&&canEd&&!lk&&s.k!=="red") acts+='<button class="btn pri" data-st="done">Hoàn thành</button>';
 if(open&&MGR&&s.k==="red") acts+='<button class="btn pri" data-st="done">Xác nhận hoàn thành (trễ)</button>';
 if(!open&&(MGR||(!t.late&&canEd))) acts+='<button class="btn" data-st="doing">Mở lại</button>';
 if(open&&canEd&&!lk) acts+='<button class="btn bad" data-st="cancel">Hủy việc</button>';
 const canDel=MGR||(isC&&!t.confirmed_at&&!t.late);
 let h='<div class="row" style="justify-content:space-between;margin-bottom:6px"><a href="#viec-fb" data-go="'+esc(PREV)+'" class="sub">‹ Quay lại</a>'+(canEd&&!lk?'<a class="btn sm" href="#viec-fb" data-go="sua/'+encodeURIComponent(t.id)+'">Sửa</a>':'')+'</div>'
  +'<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><h1 style="margin:0;overflow-wrap:anywhere">'+esc(t.title)+'</h1>'+stPill(t)+'</div>'
  +(s.why?'<div class="msg '+(s.k==="red"?'bad':s.k==="yellow"?'warn':'ok')+'">'+esc(s.why)+(s.k==="red"?'. Việc tính là trễ. Chỉ quản lý công việc đổi trạng thái hoặc xác nhận hoàn thành, người làm vẫn báo cáo tiến độ được.':'')+'</div>':'')
  +'<dl class="kv" style="margin:10px 0 0"><dt>Nhóm</dt><dd>'+esc(JC.lab(JC.GROUPS,t.grp))+'</dd>'+(t.fb_unit_name?'<dt>Vùng FarmBase</dt><dd>'+esc(t.fb_unit_name)+'</dd>':'')
  +'<dt>Người thực hiện</dt><dd><b>'+esc(pname(t.assignee_id))+'</b></dd><dt>Người tạo</dt><dd>'+esc(pname(t.creator_id))+'</dd>'
  +'<dt>Bắt đầu, hạn</dt><dd>'+(t.start_on?dm(t.start_on)+' → ':'')+(t.due_on?'<b>'+dm(t.due_on)+'/'+t.due_on.slice(0,4)+'</b>':'Chưa có hạn')+'</dd>'
  +'<dt>Xác nhận làm</dt><dd>'+(t.confirmed_at?dtm(t.confirmed_at):'Chưa')+'</dd><dt>Báo cáo gần nhất</dt><dd>'+(t.last_report_at?dtm(t.last_report_at):'Chưa có')+'</dd>'
  +(t.done_at?'<dt>'+(t.status==="cancel"?'Hủy lúc':'Xong lúc')+'</dt><dd>'+dtm(t.done_at)+(t.done_by?' · '+esc(pname(t.done_by)):'')+(t.late?' · <b style="color:var(--bad)">trễ việc</b>':'')+'</dd>':'')+'</dl>'
  +(t.note?'<div style="margin-top:10px;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(t.note)+'</div>':'')
  +(acts?'<div class="row" style="margin-top:12px">'+acts+'</div>':'')+'<div id="repBox"></div></div>'
  +'<h2>Việc con '+(pg?'<span class="n">'+pg[0]+'/'+pg[1]+'</span>':'')+'</h2><div class="sublist card" style="padding:0">'
  +(subs.length?subs.map(x=>'<div class="sitem'+(x.status==="done"?' dn':'')+'"><input type="checkbox" data-sub="'+esc(x.id)+'"'+(x.status==="done"?' checked':'')+(canEd?'':' disabled')+' aria-label="Xong: '+esc(x.title)+'"><div class="sn">'+esc(x.title)+(x.done_at&&x.status==="done"?'<div class="sub">'+esc(pname(x.done_by))+' · '+dtm(x.done_at)+'</div>':'')+'</div>'+(canEd&&(MGR||x.creator_id===ME.id)?'<button class="x" data-sdel="'+esc(x.id)+'" title="Xóa việc con" aria-label="Xóa việc con">×</button>':'')+'</div>').join(""):'<div class="sitem sub">Chưa có việc con.</div>')
  +'</div>'+(canEd?'<form class="row" id="sf" style="margin-top:6px;flex-wrap:nowrap"><input class="in" id="sIn" maxlength="300" placeholder="Thêm việc con" style="flex:1"><button class="btn">Thêm</button></form>':'')
  +'<h2>Nhật ký</h2><div class="card"><div class="log" id="logBox"><div class="sub">Đang tải…</div></div></div>'
  +(canDel?'<div style="margin-top:14px;text-align:right"><button class="btn sm bad" id="bDel">Xóa việc</button></div>':'');
 MAIN.innerHTML=h;
 $$("[data-st]").forEach(b=>b.onclick=()=>setStatus(t,b.dataset.st,b));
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
async function setStatus(t,st,btn){
 if(st==="cancel"&&!confirm("Hủy việc này?")) return;
 if(st==="done"){ const open=subsOf(t.id).filter(x=>x.status==="new"||x.status==="doing").length; if(open&&!confirm("Còn "+open+" việc con chưa xong. Vẫn đánh dấu hoàn thành?")) return; }
 btn.disabled=true; const {error}=await SB.from("job_tasks").update({status:st}).eq("id",t.id);
 if(error){ btn.disabled=false; toast(errText(error)); return; }
 toast(st==="doing"&&t.status==="new"?"Đã xác nhận, tính theo hạn "+dm(t.due_on):st==="done"?"Đã hoàn thành":st==="cancel"?"Đã hủy":"Đã mở lại"); await loadAll(); drawTask(t.id);
}
async function drawLog(t){
 const {data,error}=await SB.from("job_logs").select("*").eq("task_id",t.id).order("at",{ascending:false}).limit(200);
 const box=$("#logBox"); if(!box) return; if(error){ box.innerHTML='<div class="sub">Chưa tải được nhật ký.</div>'; return; }
 box.innerHTML=(data||[]).map(l=>{ const lines=l.kind==="report"?[l.note]:[l.note,...JC.diffText(l.diff,pname)].filter(Boolean);
  return '<div class="li '+esc(l.kind)+'"><div class="sub">'+dtm(l.at)+' · '+esc(pname(l.by)||"Hệ thống")+(l.kind==="report"?' · <b>báo cáo tiến độ</b>':'')+'</div><div class="lt">'+esc(lines.join("\n")||"Sửa")+'</div></div>'; }).join("")||'<div class="sub">Chưa có nhật ký.</div>';
}

// ---------- lịch: công việc + bước tiếp theo của Vùng FarmBase ----------
async function drawCal(){
 const td=tday(); CALM=CALM||td.slice(0,7); const [y,m]=CALM.split("-").map(Number);
 const mineOnly=!canSeeAll()||F.calMine;
 MAIN.innerHTML='<h1>Lịch công việc</h1><div class="sub">Đang tải bước tiếp theo của Vùng FarmBase…</div>';
 if(["owner","manager"].includes(ME.role)) await loadFb();
 const items=[];
 TASKS.filter(t=>!t.parent_id&&t.due_on&&t.status!=="cancel").filter(t=>!mineOnly||t.assignee_id===ME.id||t.creator_id===ME.id).forEach(t=>items.push({d:t.due_on,t}));
 if(FBNOTES){ const linked=new Set(TASKS.map(t=>t.fb_unit_id).filter(Boolean));
  Object.entries(FBNOTES).forEach(([uid,n])=>(n.steps||[]).forEach(x=>{ if(x.d) items.push({d:x.d,fb:{uid,name:((FBUNITS||[]).find(u=>u.id===uid)||{}).name||n.name||uid,x}}); })); }
 const it=o=>{ if(o.t){ const s=JC.state(o.t,now()); return '<a class="ci pill st-'+s.k+'" href="#viec-fb" data-go="viec/'+encodeURIComponent(o.t.id)+'" title="'+esc(o.t.title+" · "+pname(o.t.assignee_id)+" · "+s.label)+'">'+esc(o.t.title)+'</a>'; }
  const nm=o.fb.name.replace(/^v[uù]ng\s+tr[oồ]ng\s+(s[aầ]u\s+ri[eê]ng\s+)?/i,""); return '<a class="ci fb'+(o.fb.x.done?' dn':'')+'" href="#vung-fb" title="'+esc("Vùng FarmBase "+o.fb.name+": "+(o.fb.x.act||"")+(o.fb.x.res?" → "+o.fb.x.res:""))+'">'+esc(nm+": "+(o.fb.x.act||""))+'</a>'; };
 const by={}; items.forEach(o=>{ if(o.d.startsWith(CALM)) (by[o.d]=by[o.d]||[]).push(o); });
 const WD=["CN","T2","T3","T4","T5","T6","T7"], days=new Date(Date.UTC(y,m,0)).getUTCDate();
 let h='<h1>Lịch công việc</h1><div class="row" style="justify-content:space-between"><div class="row" style="gap:4px"><button class="btn sm" data-m="-1" aria-label="Tháng trước">‹</button><b style="min-width:110px;text-align:center">Tháng '+m+'/'+y+'</b><button class="btn sm" data-m="1" aria-label="Tháng sau">›</button><button class="btn sm" data-m="0">Hôm nay</button></div>'
  +(canSeeAll()?'<label class="row" style="gap:6px"><input type="checkbox" id="cMine"'+(F.calMine?' checked':'')+'> Chỉ việc của tôi</label>':'')+'</div>'
  +'<div class="lg"><span><i style="background:var(--bad)"></i>Đỏ</span><span><i style="background:#f5c542"></i>Cảnh báo</span><span><i style="background:rgba(47,95,138,.3)"></i>Chờ xác nhận</span><span><i style="background:rgba(47,125,79,.3)"></i>Đang làm</span><span><i style="background:var(--good)"></i>Xong</span>'+(FBNOTES?'<span><i style="background:#efe7d8;border:1px solid #c9b48a"></i>Bước tiếp theo Vùng FarmBase</span>':'')+'</div>'
  +(!FBNOTES&&["owner","manager"].includes(ME.role)?'<div class="msg warn">Chưa đọc được bước tiếp theo của Vùng FarmBase.</div>':'');
 const od=items.filter(o=>o.t&&JC.isOpen(o.t)&&o.d<td).sort((a,b)=>a.d.localeCompare(b.d));
 if(od.length) h+='<details class="card" style="padding:8px 10px;margin:6px 0" open><summary style="cursor:pointer;color:var(--bad);font-weight:600">Quá hạn, chưa xong ('+od.length+')</summary>'+od.map(o=>'<div class="row" style="flex-wrap:nowrap;gap:6px"><span class="sub" style="min-width:42px">'+dm(o.d)+'</span><div style="flex:1;min-width:0">'+it(o)+'</div></div>').join("")+'</details>';
 if(innerWidth<760){ const ks=Object.keys(by).sort();
  h+=ks.length?ks.map(k=>'<div class="card" style="padding:8px 10px;margin-top:6px'+(k===td?';border-color:var(--brand)':'')+'"><div style="font-weight:600">'+WD[new Date(k+"T00:00:00Z").getUTCDay()]+' '+dm(k)+(k===td?' <span class="sub">· hôm nay</span>':'')+'</div>'+by[k].map(it).join("")+'</div>').join(""):'<div class="card sub" style="margin-top:6px">Tháng này chưa có việc nào có hạn.</div>';
 } else { const first=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;
  h+='<div class="cal" style="margin-top:6px">'+["T2","T3","T4","T5","T6","T7","CN"].map(w=>'<div class="sub" style="text-align:center">'+w+'</div>').join("")+'<div></div>'.repeat(first)
   +Array.from({length:days},(_,i)=>{ const k=CALM+"-"+String(i+1).padStart(2,"0"), L=by[k]||[]; return '<div class="d'+(k===td?' td':'')+'"><div class="sub" style="font-weight:600">'+(i+1)+'</div>'+L.slice(0,5).map(it).join("")+(L.length>5?'<div class="sub">+'+(L.length-5)+' việc</div>':'')+'</div>'; }).join("")+'</div>'; }
 MAIN.innerHTML=h;
 $$("[data-m]").forEach(b=>b.onclick=()=>{ const v=+b.dataset.m; if(!v) CALM=tday().slice(0,7); else { const d=new Date(Date.UTC(y,m-1+v,1)); CALM=d.toISOString().slice(0,7); } drawCal(); });
 if($("#cMine")) $("#cMine").onchange=e=>{ F.calMine=e.target.checked; drawCal(); };
}

// ---------- theo người + cấp quyền ----------
function drawPeople(){
 const S=JC.stats(canSeeAll()?TASKS:TASKS.filter(t=>t.assignee_id===ME.id),now()), ppl=canSeeAll()?PEOPLE:PEOPLE.filter(p=>p.id===ME.id);
 const own=ME.role==="owner";
 let h='<h1>Theo người</h1><div class="sub" style="margin:0 2px 8px">Trễ việc gồm việc đang đỏ và việc xong sau khi đã chuyển đỏ. Chỉ tính việc lớn.</div><div class="tw"><table class="tbl"><thead><tr><th>Người</th><th>Đang mở</th><th>Cảnh báo</th><th>Đỏ</th><th>Xong đúng hạn</th><th>Trễ việc</th><th>Tỉ lệ đúng hạn</th>'+(own?'<th>Giao việc, duyệt việc trễ</th>':'')+'</tr></thead><tbody>'
  +ppl.map(p=>{ const s=S[p.id]||{open:0,yellow:0,red:0,done:0,ontime:0,late:0}, tot=s.ontime+s.late;
   return '<tr><td><b>'+esc(p.name)+'</b>'+(p.mgr?' <span class="pill">quản lý việc</span>':'')+'</td><td>'+s.open+'</td><td'+(s.yellow?' style="color:var(--warn);font-weight:600"':'')+'>'+s.yellow+'</td><td'+(s.red?' style="color:var(--bad);font-weight:600"':'')+'>'+s.red+'</td><td>'+s.ontime+'</td><td>'+s.late+'</td><td>'+(tot?Math.round(s.ontime*100/tot)+'%':'–')+'</td>'
    +(own?'<td>'+(p.role==="owner"?'<span class="sub">Owner</span>':'<label class="row" style="gap:6px"><input type="checkbox" data-perm="'+p.id+'"'+(p.mgr?' checked':'')+'> Được cấp</label>')+'</td>':'')+'</tr>'; }).join("")+'</tbody></table></div>'
  +(own?'<div class="sub" style="margin-top:8px">Người được cấp quyền giao việc cho nhân sự khác, xem mọi việc, đổi trạng thái và xác nhận hoàn thành việc đỏ.</div>':'');
 MAIN.innerHTML=h;
 $$("[data-perm]").forEach(c=>c.onchange=async()=>{ c.disabled=true; const uid=c.dataset.perm;
  const r=c.checked?await SB.from("job_perms").insert({user_id:uid,granted_by:ME.id}):await SB.from("job_perms").delete().eq("user_id",uid);
  c.disabled=false; if(r.error){ c.checked=!c.checked; toast("Chưa lưu được: "+errText(r.error)); return; }
  PMAP[uid].mgr=c.checked; toast(c.checked?"Đã cấp quyền cho "+pname(uid):"Đã bỏ quyền của "+pname(uid)); drawPeople(); });
}


function onClick(e){ const a=e.target.closest("[data-go]"); if(!a||!ROOT.contains(a)) return; e.preventDefault(); go(a.dataset.go); }
function go(p){ p=decodeURIComponent(p||"toi"); const r=p.split("/")[0]; if(["toi","giao","tat-ca","lich","nguoi"].includes(r)) PREV=p; PATH=p; route(); }
let CSS_ON=false, LOADED=false;
async function mount(el,opt){
 if(!CSS_ON){ const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st); CSS_ON=true; }
 SB=opt.sb; SBURL=opt.url||""; SBKEY=opt.key||""; ME=opt.me;
 ROOT=el; ROOT.classList.add("vj"); ROOT.innerHTML='<nav class="vnav"></nav><div class="vjm"></div>'; MAIN=ROOT.querySelector(".vjm");
 ROOT.removeEventListener("click",onClick); ROOT.addEventListener("click",onClick);
 if(window.JobsUI.pending){ PATH=window.JobsUI.pending; window.JobsUI.pending=""; }
 if(!LOADED){ MAIN.innerHTML='<div class="sub" style="padding:30px;text-align:center">Đang tải công việc…</div>'; NOTABLE=false; const ok=await loadAll(); if(!ok) return; LOADED=true; }
 else loadAll().then(ok=>{ if(ok&&ROOT===el&&document.body.contains(el)) route(); });
 route();
}
window.JobsUI={mount,go:p=>{ PATH=p; if(ROOT&&document.body.contains(ROOT)) route(); },pending:"",reset:()=>{ LOADED=false; TASKS=[]; FBUNITS=null; FBNOTES=null; }};
})();
