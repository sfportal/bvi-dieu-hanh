// Nhiều doanh nghiệp + superadmin (supabase/nhieu-doanh-nghiep.sql, hàm admin-users action whoami, org_*).
// - Nút tài khoản hiện tên doanh nghiệp đang dùng khi không phải BVI hoặc khi là superadmin.
// - Superadmin có nút "Doanh nghiệp" trong khung tài khoản: thêm, sửa, khóa doanh nghiệp, tạo owner, chuyển vào doanh nghiệp.
// Không sửa NAV: gắn vào openMe, renderMe của core.js khi trang tải xong.
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const D$=s=>document.querySelector("#layer "+s);
let WHO=null, LOADING=null, LIST=null, MSG="";
function prof(){ try{ return PROFILE; }catch(_){ return null; } }
async function whoami(){
  const p=prof(); if(!p) return null;
  if(WHO&&WHO.uid===p.id) return WHO;
  if(!LOADING) LOADING=callAdmin({action:"whoami"}).then(r=>{ LOADING=null; WHO=r&&!r.error?{uid:p.id,super:!!r.super,org:r.org||{id:p.org_id||"bvi",name:p.org_id||"BVI"}}:{uid:p.id,super:false,org:{id:p.org_id||"bvi",name:""}}; return WHO; });
  return LOADING;
}
function label(){ if(!WHO) return ""; const o=WHO.org||{}; return (WHO.super||o.id!=="bvi")&&o.name?o.name:""; }
async function listOrgs(){ const r=await callAdmin({action:"org_list"}); if(r.error){ MSG=r.error; LIST=[]; } else { LIST=r.orgs||[]; } }
function orgRow(o,cur){
  const st=o.active?'<span class="pill good">Đang dùng</span>':'<span class="pill bad">Đã khóa</span>';
  const own=(o.owners||[]).map(u=>esc(u.name||u.email)).join(", ")||"chưa có owner";
  return '<div class="panel" style="margin-bottom:8px;padding:10px 12px"><div class="row between" style="gap:8px;flex-wrap:wrap"><div style="min-width:0"><b>'+esc(o.name)+'</b>'+(o.id===cur?' <span class="pill warn">Đang ở đây</span>':'')+'<div class="sub">Mã '+esc(o.id)+' · '+(o.active_users||0)+' tài khoản · owner: '+own+'</div></div>'+st+'</div>'
   +'<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">'+(o.id!==cur?'<button class="btn sm pri" data-osw="'+esc(o.id)+'">Vào doanh nghiệp</button>':'')
   +'<button class="btn sm" data-oown="'+esc(o.id)+'">+ Owner</button><button class="btn sm" data-oed="'+esc(o.id)+'">Sửa tên</button>'
   +(o.id!=="bvi"?'<button class="btn sm" data-oact="'+esc(o.id)+'">'+(o.active?"Khóa":"Mở khóa")+'</button>':'')+'</div><div id="ob_'+esc(o.id)+'"></div></div>';
}
async function openOrgs(){
  if(!WHO||!WHO.super) return;
  showDrawer('<div class="dh"><div><h2>Doanh nghiệp</h2><div class="sub">Superadmin · đang ở '+esc(WHO.org.name||WHO.org.id)+'</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db"><div class="empty">Đang tải…</div></div>');
  MSG=""; await listOrgs(); drawOrgs();
}
function drawOrgs(){
  const cur=WHO.org.id, db=D$(".db"); if(!db) return;
  db.innerHTML=(MSG?'<div class="alert bad" style="margin-bottom:8px">'+esc(MSG)+'</div>':'')
   +'<div class="sub" style="margin-bottom:8px">Mỗi doanh nghiệp có dữ liệu, tài khoản, owner riêng. Vào một doanh nghiệp thì bạn làm việc như owner của doanh nghiệp đó; muốn quay lại thì vào lại BVI.</div>'
   +(LIST||[]).map(o=>orgRow(o,cur)).join("")
   +'<form id="orgNew" class="panel grid" style="gap:8px;padding:10px 12px"><b>Thêm doanh nghiệp</b><div class="f"><label for="on_n">Tên doanh nghiệp</label><input id="on_n" required maxlength="200" placeholder="VD: HTX Sầu riêng Krông Pắc"></div><div class="f"><label for="on_i">Mã (chữ thường không dấu, số, dấu gạch ngang)</label><input id="on_i" required pattern="[a-z0-9][a-z0-9-]{1,29}" maxlength="30" placeholder="vd: htx-krongpac" autocapitalize="off"></div><div class="row" style="gap:8px"><button class="btn pri" type="submit">Thêm</button><span class="sub" id="on_m"></span></div></form>';
  const nn=D$("#on_n"), ni=D$("#on_i");
  nn.addEventListener("input",()=>{ if(!ni.dataset.t) ni.value=nn.value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,30); });
  ni.addEventListener("input",()=>{ ni.dataset.t="1"; });
  D$("#orgNew").addEventListener("submit",async e=>{ e.preventDefault(); const m=D$("#on_m"); m.textContent="Đang lưu…";
    const r=await callAdmin({action:"org_save",id:ni.value.trim(),name:nn.value.trim()}); if(r.error){ m.textContent=r.error; return; }
    toast("Đã thêm doanh nghiệp"); MSG=""; await listOrgs(); drawOrgs(); });
  document.querySelectorAll("#layer [data-osw]").forEach(b=>b.addEventListener("click",async()=>{ b.disabled=true; b.textContent="Đang chuyển…";
    const r=await callAdmin({action:"org_switch",org:b.dataset.osw}); if(r.error){ b.disabled=false; b.textContent="Vào doanh nghiệp"; MSG=r.error; drawOrgs(); return; }
    location.hash=""; location.reload(); }));
  document.querySelectorAll("#layer [data-oact]").forEach(b=>b.addEventListener("click",async()=>{ const o=LIST.find(x=>x.id===b.dataset.oact); if(!o) return;
    b.disabled=true; const r=await callAdmin({action:"org_save",id:o.id,name:o.name,note:o.note,active:!o.active}); MSG=r.error||""; await listOrgs(); drawOrgs(); }));
  document.querySelectorAll("#layer [data-oed]").forEach(b=>b.addEventListener("click",()=>{ const o=LIST.find(x=>x.id===b.dataset.oed), box=D$("#ob_"+CSS.escape(o.id));
    box.innerHTML='<form class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><input value="'+esc(o.name)+'" maxlength="200" style="flex:1 1 180px;min-width:0" aria-label="Tên doanh nghiệp"><button class="btn sm pri" type="submit">Lưu</button><span class="sub"></span></form>';
    box.querySelector("form").addEventListener("submit",async e=>{ e.preventDefault(); const v=box.querySelector("input").value.trim(), m=box.querySelector(".sub"); m.textContent="Đang lưu…";
      const r=await callAdmin({action:"org_save",id:o.id,name:v,note:o.note}); if(r.error){ m.textContent=r.error; return; } if(o.id===WHO.org.id) WHO.org.name=v; await listOrgs(); drawOrgs(); if(typeof renderMe==="function") renderMe(); }); }));
  document.querySelectorAll("#layer [data-oown]").forEach(b=>b.addEventListener("click",()=>{ const id=b.dataset.oown, box=D$("#ob_"+CSS.escape(id));
    box.innerHTML='<form class="grid" style="gap:6px;margin-top:8px"><input type="email" required placeholder="Email owner" autocapitalize="off" aria-label="Email owner"><input placeholder="Tên hiển thị" maxlength="120" aria-label="Tên hiển thị"><div class="row" style="gap:6px"><button class="btn sm pri" type="submit">Tạo owner</button><span class="sub"></span></div></form>';
    const f=box.querySelector("form"), [em,nm]=f.querySelectorAll("input");
    f.addEventListener("submit",async e=>{ e.preventDefault(); const m=f.querySelector(".sub"); m.textContent="Đang tạo…";
      const r=await callAdmin({action:"org_owner",org:id,email:em.value.trim(),name:nm.value.trim()}); if(r.error){ m.textContent=r.error; return; }
      box.innerHTML='<div class="alert" style="margin-top:8px">Đã tạo owner <b>'+esc(r.email)+'</b>. Mật khẩu tạm: <code>'+esc(r.password)+'</code><div class="sub">Gửi riêng cho người dùng, họ phải đổi ở lần đăng nhập đầu. Mật khẩu này chỉ hiện một lần.</div></div>';
      const keep=box.innerHTML; await listOrgs(); drawOrgs(); const nb=D$("#ob_"+CSS.escape(id)); if(nb) nb.innerHTML=keep; }); }));
}
function hook(){
  if(typeof openMe!=="function"||typeof renderMe!=="function"||window._orgHooked) return;
  window._orgHooked=true;
  const _rm=renderMe, _om=openMe;
  window.renderMe=function(){ _rm.apply(this,arguments); const b=document.querySelector("#meBtn"), l=label(); if(b&&l) b.textContent=b.textContent+" · "+l;
    const p=prof(); if(p&&(!WHO||WHO.uid!==p.id)) whoami().then(()=>{ if(label()) _rm2(); }); };
  const _rm2=()=>{ _rm(); const b=document.querySelector("#meBtn"), l=label(); if(b&&l) b.textContent=b.textContent+" · "+l; };
  window.openMe=function(){ _om.apply(this,arguments);
    whoami().then(w=>{ if(!w) return; const row=D$(".db .row"); const sub=D$(".dh .sub");
      if(sub&&w.org&&w.org.name&&(w.super||w.org.id!=="bvi")) sub.insertAdjacentHTML("beforeend",' · '+esc(w.org.name));
      if(w.super&&row&&!D$("#meOrg")){ row.insertAdjacentHTML("afterbegin",'<button class="btn" id="meOrg">Doanh nghiệp (superadmin)</button>'); D$("#meOrg").addEventListener("click",openOrgs); } }); };
  if(prof()) window.renderMe();
}
window.OrgUI={ whoami, openOrgs, reset(){ WHO=null; LIST=null; } };
if(document.readyState==="complete") hook(); else window.addEventListener("load",hook);
})();
