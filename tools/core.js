/* ---------- ứng dụng độc lập: Supabase ---------- */
window.__APP=true;
const SB_URL="https://pkckduidwfcncipwzdxa.supabase.co", SB_KEY="sb_publishable_ZHvz0flMvyIsxmT-tKS_Hw_q_Vz_7RF";
// Bản tinh gọn chỉ đọc các loại dữ liệu trang đang dùng. Dữ liệu cũ (tasks, contracts, faqs, supports, contacts) vẫn nằm nguyên trong docs.
const COLS=["people","daily","events","leaves","claims","away","zones","units","goals","goal_links","opp_notes"];
let SB=null, PROFILE=null, RAW={};
const ROLE_L={owner:"Owner",manager:"Quản lý",staff:"Nhân viên",viewer:"Chỉ xem",ctv:"Cộng tác viên"};
function canFin(){ return !!PROFILE&&(PROFILE.role==="owner"||PROFILE.can_finance); }
function isOwner(){ return PROFILE?.role==="owner"; }
function rebuild(col){ S[col]=RAW[col]||{}; }
let rT=null;
function softRender(){ clearTimeout(rT); rT=setTimeout(()=>{ if(ready) render(); },120); }
function errMsg(e){ const m=(e?.message||e?.code||"")+""; if(/row-level security|permission|not allowed|42501/i.test(m)) return "Bạn không có quyền thao tác này"; return "Chưa lưu được: "+m; }
async function put(col,id,data){
  try{ const {error}=await SB.from("docs").upsert({col,id,data}); if(error) throw error; RAW[col]={...RAW[col],[id]:data}; rebuild(col); softRender(); return true;
  }catch(e){ toast(errMsg(e)); return false; } }
async function upd(col,id,patch){
  try{ const {error}=await SB.rpc("doc_merge",{p_col:col,p_id:id,p_patch:patch}); if(error) throw error;
    RAW[col]={...RAW[col],[id]:{...(RAW[col]?.[id]||{}),...patch}}; rebuild(col); softRender(); return true;
  }catch(e){ toast(errMsg(e)); return false; } }
async function del(col,id){
  try{ const {error}=await SB.from("docs").delete().eq("col",col).eq("id",id); if(error) throw error;
    const o={...RAW[col]}; delete o[id]; RAW[col]=o; rebuild(col); softRender(); return true; }catch(e){ toast("Chưa xóa được: "+errMsg(e)); return false; } }
async function loadAll(){
  RAW={}; COLS.forEach(c=>RAW[c]={});
  for(let from=0;;from+=1000){ const {data,error}=await SB.from("docs").select("col,id,data").in("col",COLS).range(from,from+999); if(error) throw error; data.forEach(r=>{ (RAW[r.col]||(RAW[r.col]={}))[r.id]=r.data; }); if(data.length<1000) break; }
  COLS.forEach(rebuild);
}
function subscribe(){
  const ch=SB.channel("bvi-live").on("postgres_changes",{event:"*",schema:"public",table:"docs"},p=>{
    const r=p.new&&p.new.col?p.new:p.old; if(!r||!COLS.includes(r.col)) return; const o={...(RAW[r.col]||{})};
    if(p.eventType==="DELETE") delete o[r.id]; else o[r.id]=p.new.data; RAW[r.col]=o; rebuild(r.col); softRender(); });
  ch.subscribe();
}
assetsNs=null;
function makeAssets(){ return {
  async upload(f){ if(f.size>3*1024*1024){ const e=new Error("too_large"); e.code="too_large"; throw e; }
    const ext=(f.name.match(/\.[a-z0-9]{1,5}$/i)||[""])[0].toLowerCase(); const path=todayStr().slice(0,7)+"/"+crypto.randomUUID()+ext;
    const {error}=await SB.storage.from("files").upload(path,f,{contentType:f.type||undefined,upsert:false}); if(error){ const e=new Error(error.message); e.code=/mime|type/i.test(error.message)?"unsupported_type":/size|large/i.test(error.message)?"too_large":"error"; throw e; }
    return {id:path,url:SB.storage.from("files").getPublicUrl(path).data.publicUrl,contentType:f.type}; },
  async delete(id){ await SB.storage.from("files").remove([id]); } }; }
function shellAuth(on){ document.querySelector("header.top nav.tabs").style.display=on?"":"none"; $("#bot").style.display=on?"":"none"; $("#meBox").style.display=on?"":"none"; }
function authCard(inner){ shellAuth(false); $("#app").innerHTML='<div style="max-width:380px;margin:40px auto" class="panel">'+inner+'</div>'; }
function showLogin(msg){
  authCard('<h1 style="margin-top:0">Đăng nhập</h1><div class="sub" style="margin-bottom:10px">BVI Điều hành · tài khoản do owner cấp</div>'+(msg?'<div class="alert bad" style="margin-bottom:8px">'+esc(msg)+'</div>':'')
   +'<form id="lf" class="grid" style="gap:8px"><div class="f"><label for="lem">Email</label><input id="lem" type="email" autocomplete="username" required></div><div class="f"><label for="lpw">Mật khẩu</label><input id="lpw" type="password" autocomplete="current-password" required></div><button class="btn pri">Đăng nhập</button><div class="sub" id="lmsg"></div></form>'
   +'<div class="sub" style="margin-top:12px">Quên mật khẩu: nhờ owner đặt lại trong mục Tài khoản.</div><div style="margin-top:8px"><a href="#" id="bootLink" class="sub">Cài đặt lần đầu (tạo tài khoản owner)</a></div>');
  $("#lf").addEventListener("submit",async e=>{ e.preventDefault(); $("#lmsg").textContent="Đang đăng nhập…";
    const {error}=await SB.auth.signInWithPassword({email:$("#lem").value.trim(),password:$("#lpw").value});
    if(error){ $("#lmsg").textContent=/invalid/i.test(error.message)?"Sai email hoặc mật khẩu.":/banned/i.test(error.message)?"Tài khoản đã bị khóa.":error.message; return; }
    await logEv("login"); startSession(); });
  $("#bootLink").addEventListener("click",e=>{ e.preventDefault(); showBootstrap(); });
}
function showBootstrap(){
  authCard('<h1 style="margin-top:0">Tạo tài khoản owner</h1><div class="sub" style="margin-bottom:10px">Chỉ làm một lần. Email owner: minhducuy@gmail.com</div><form id="bf" class="grid" style="gap:8px"><div class="f"><label for="bcode">Mã khởi tạo</label><input id="bcode" required autocomplete="off"></div><div class="f"><label for="bpw">Mật khẩu owner (từ 8 ký tự)</label><input id="bpw" type="password" minlength="8" required autocomplete="new-password"></div><div class="f"><label for="bpw2">Nhập lại mật khẩu</label><input id="bpw2" type="password" minlength="8" required autocomplete="new-password"></div><button class="btn pri">Tạo owner</button><div class="sub" id="bmsg"></div></form><div style="margin-top:8px"><a href="#" id="backLogin" class="sub">← Đăng nhập</a></div>');
  $("#backLogin").addEventListener("click",e=>{e.preventDefault();showLogin();});
  $("#bf").addEventListener("submit",async e=>{ e.preventDefault(); if($("#bpw").value!==$("#bpw2").value){ $("#bmsg").textContent="Hai mật khẩu chưa khớp."; return; }
    $("#bmsg").textContent="Đang tạo…"; const r=await callAdmin({action:"bootstrap",code:$("#bcode").value,password:$("#bpw").value},true);
    if(r.error){ $("#bmsg").textContent=r.error==="already_bootstrapped"?"Đã có owner. Hãy đăng nhập.":r.error; return; }
    const {error}=await SB.auth.signInWithPassword({email:r.email,password:$("#bpw").value}); if(error){ showLogin("Đã tạo owner, hãy đăng nhập."); return; } startSession(); });
}
async function logEv(a,sum){ if(REAL) return; try{ await SB.rpc("log_event",{p_action:a,p_summary:sum||null}); }catch(e){} }
async function signOutLog(){ await logEv("logout"); await SB.auth.signOut(); }
async function callAdmin(body,anon){
  try{ const h={"Content-Type":"application/json",apikey:SB_KEY}; if(!anon){ const {data}=await SB.auth.getSession(); h.Authorization="Bearer "+(data.session?.access_token||""); }
    const res=await fetch(SB_URL+"/functions/v1/admin-users",{method:"POST",headers:h,body:JSON.stringify(body)}); return await res.json(); }catch(e){ return {error:"Không kết nối được máy chủ"}; } }
function showChangePw(first){
  const html='<h1 style="margin-top:0">'+(first?'Đổi mật khẩu lần đầu':'Đổi mật khẩu')+'</h1><div class="sub" style="margin-bottom:10px">'+esc(PROFILE?.email||"")+(first?' · mật khẩu được cấp chỉ dùng một lần':'')+'</div><form id="cpf" class="grid" style="gap:8px"><div class="f"><label for="np1">Mật khẩu mới (từ 8 ký tự)</label><input id="np1" type="password" minlength="8" required autocomplete="new-password"></div><div class="f"><label for="np2">Nhập lại</label><input id="np2" type="password" minlength="8" required autocomplete="new-password"></div><button class="btn pri">Lưu mật khẩu</button><div class="sub" id="cpm"></div></form>'+(first?'<div style="margin-top:8px"><a href="#" id="lo2" class="sub">Đăng xuất</a></div>':'');
  if(first) authCard(html); else showDrawer('<div class="dh"><h2>Đổi mật khẩu</h2><button class="btn sm" data-close>Đóng</button></div><div class="db">'+html.replace(/<h1[^]*?<\/h1>/,"")+'</div>');
  $("#lo2")?.addEventListener("click",async e=>{e.preventDefault(); await signOutLog(); location.reload();});
  $("#cpf").addEventListener("submit",async e=>{ e.preventDefault(); const a=$("#np1").value; if(a!==$("#np2").value){ $("#cpm").textContent="Hai mật khẩu chưa khớp."; return; } if(a.length<8){ $("#cpm").textContent="Cần ít nhất 8 ký tự."; return; }
    $("#cpm").textContent="Đang lưu…"; const {error}=await SB.auth.updateUser({password:a}); if(error){ $("#cpm").textContent=/same/i.test(error.message)?"Mật khẩu mới phải khác mật khẩu cũ.":error.message; return; }
    await SB.from("profiles").update({must_change_pw:false}).eq("id",PROFILE.id); PROFILE.must_change_pw=false; logEv("password",first?"đổi mật khẩu lần đầu":"đổi mật khẩu"); toast("Đã đổi mật khẩu"); if(first) startSession(); else closeDrawer(); });
}
/* ---------- owner xem app dưới góc nhìn một nhân viên: chỉ xem ----------
   Trang tải lại rồi dựng theo hồ sơ người được chọn (vai trò, menu, việc của họ). Phiên đăng nhập vẫn là của owner, nên mọi lệnh ghi
   bị chặn ở vaClient và vaFetch, và dữ liệu đọc được lọc lại đúng theo quyền trên máy chủ (RLS) của người đó. Chỉ có tác dụng ở tab đang mở. */
let REAL=null, VA_L=[]; // REAL: hồ sơ owner khi đang xem như người khác
const VA_READ=["job_people","job_fb_units","job_board"];
const vaMsg=()=>"Đang xem như "+(PROFILE?.name||PROFILE?.email||"nhân viên")+", chỉ xem, không ghi được";
const vaKey=id=>{ try{ if(id===undefined) return sessionStorage.getItem("vaAs")||""; id?sessionStorage.setItem("vaAs",id):sessionStorage.removeItem("vaAs"); }catch(e){} return ""; };
window.viewAs=id=>{ if((REAL||PROFILE)?.role!=="owner") return; vaKey(id||""); if(id) history.replaceState(null,"","#viec-fb"); location.reload(); };
const vaDeny=()=>{ const p=new Proxy(function(){},{get:(_,k)=>k==="then"?(ok=>ok({data:null,error:{message:vaMsg()}})):()=>p}); return p; };
function vaClient(sb,p,o){
  const read=(t,x)=>{ if(o.staff){ if(t==="profiles") return x.eq("id",p.id); if(t==="activity_log") return x.eq("user_id",p.id);
      if(t==="crm_contacts") return x.in("claim_id",Object.entries(RAW.claims||{}).filter(([,c])=>p.person_id&&c.person===p.person_id).map(([k])=>k)); }
    if(!o.fw&&t==="fw_logs") return x.eq("by",p.id); if(!o.fw&&t==="fw_tasks") return x.eq("assignee",p.id);
    // job_logs: trang chỉ hiện nhật ký của việc đã tải được, nên lọc job_tasks là đủ
    if(!o.jobs&&t==="job_tasks") return x.or(["creator_id","assignee_id","support_id"].map(k=>k+".eq."+p.id).concat(o.kids.length?["parent_id.in.("+o.kids.join(",")+")"]:[]).join(","));
    return x; };
  const st=b=>{ const s=sb.storage.from(b); return {createSignedUrl:(...a)=>s.createSignedUrl(...a),getPublicUrl:(...a)=>s.getPublicUrl(...a),download:(...a)=>s.download(...a),upload:vaDeny,remove:vaDeny}; };
  return {from:t=>({select:(...a)=>read(t,sb.from(t).select(...a)),insert:vaDeny,update:vaDeny,upsert:vaDeny,delete:vaDeny}), rpc:(n,a)=>VA_READ.includes(n)?sb.rpc(n,a):vaDeny(),
    auth:{getSession:()=>sb.auth.getSession(),getUser:()=>sb.auth.getUser(),updateUser:vaDeny,signOut:vaDeny}, storage:{from:st}, channel:(...a)=>sb.channel(...a), removeChannel:c=>sb.removeChannel(c)}; }
function vaFetch(){ const f0=window.fetch.bind(window); window.fetch=(u,o)=>{ const url=String(u&&u.url||u), m=String(o&&o.method||u&&u.method||"GET").toUpperCase();
  if(!url.startsWith(SB_URL)||m==="GET"||m==="HEAD"||(url===SB_URL+"/functions/v1/api/fb"&&o&&o.body==="{}")) return f0(u,o);
  return Promise.resolve(new Response(JSON.stringify({error:vaMsg()}),{status:403,headers:{"Content-Type":"application/json"}})); }; }
async function vaList(){ const {data}=await SB.from("profiles").select("*").eq("active",true).in("role",["manager","staff"]); return (data||[]).filter(p=>p.active&&["manager","staff"].includes(p.role)).sort((a,b)=>String(a.name).localeCompare(String(b.name),"vi")); }
async function vaStart(prof){
  const id=vaKey(); if(!id) return null; if(prof.role!=="owner"){ vaKey(""); return null; }
  VA_L=await vaList(); const p=VA_L.find(x=>x.id===id); if(!p){ vaKey(""); return null; }
  const [pm,fv]=await Promise.all([SB.from("job_perms").select("user_id").eq("user_id",id),SB.from("sales_settings").select("key,value").eq("key","fw_view")]); if(pm.error||fv.error) throw pm.error||fv.error;
  const o={staff:p.role==="staff",jobs:p.role==="manager"||!!(pm.data||[]).length,fw:(((fv.data||[])[0]||{}).value?.users||[]).includes(id),kids:[]};
  if(!o.jobs){ const T=[]; for(let i=0;;i+=1000){ const {data,error}=await SB.from("job_tasks").select("id,parent_id,creator_id,assignee_id,support_id").order("id").range(i,i+999); if(error) throw error; T.push(...data); if(data.length<1000) break; }
    const pa=new Set(T.map(t=>t.parent_id).filter(Boolean)); o.kids=T.filter(t=>pa.has(t.id)&&[t.creator_id,t.assignee_id,t.support_id].includes(id)).map(t=>t.id); }
  SB=vaClient(SB,p,o); vaFetch(); return p; }
function vaBar(){ let b=$("#vaBar"); if(!REAL) return; if(!b){ b=document.createElement("div"); b.id="vaBar"; $("header.top").prepend(b); }
  b.innerHTML='<label for="vaSel">Chỉ xem như</label><select id="vaSel">'+VA_L.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===PROFILE.id?' selected':'')+'>'+esc(p.name||p.email)+' ('+ROLE_L[p.role].toLowerCase()+')</option>').join("")+'</select>'+(fwUrl()&&!phone()?'<button class="btn sm" id="vaTd">Đi thực địa</button>':'')+'<button class="btn sm" id="vaOut">Thoát</button>';
  if($("#vaTd")) $("#vaTd").addEventListener("click",phoneView);
  $("#vaSel").addEventListener("change",e=>window.viewAs(e.target.value)); $("#vaOut").addEventListener("click",()=>window.viewAs("")); }
// các trang riêng chạy bằng tài khoản owner nên không mở trong lúc xem như người khác
document.addEventListener("click",e=>{ const a=REAL&&e.target.closest&&e.target.closest('a[href*="thuc-dia.html"]:not([href*="as="]),a[href*="sales.html"],a[href*="bao-gia.html"]'); if(a){ e.preventDefault(); e.stopPropagation(); toast("Trang này mở bằng tài khoản của anh. Thoát chế độ xem trước đã."); } },true);
// trang thực địa của người đang xem: của mình, hoặc của người được chọn ở Chỉ xem như (trang đó tự chặn ghi, không lấy vị trí)
const fwUrl=q=>!PROFILE||!["owner","manager","staff"].includes(PROFILE.role)?"":"thuc-dia.html"+(q||REAL?"?":"")+[q,REAL&&"as="+encodeURIComponent(PROFILE.id)].filter(Boolean).join("&");
async function startSession(){
  const {data:{session}}=await SB.auth.getSession(); if(!session){ showLogin(); return; }
  let {data:prof,error}=await SB.from("profiles").select("*").eq("id",session.user.id).maybeSingle();
  if(error||!prof){ await SB.auth.signOut(); showLogin("Tài khoản chưa được cấp quyền. Liên hệ owner."); return; }
  if(!prof.active){ await SB.auth.signOut(); showLogin("Tài khoản đã bị khóa."); return; }
  if(prof.role==="ctv"){ location.replace("sales.html"); return; } // cộng tác viên chỉ dùng trang sales
  PROFILE=prof; if(prof.must_change_pw){ showChangePw(true); return; }
  if(!REAL){ let v=null; try{ v=await vaStart(prof); }catch(e){ vaKey(""); toast("Chưa mở được chế độ xem như nhân viên, thử lại"); } if(v){ REAL=prof; PROFILE=prof=v; vaBar(); } }
  if(fieldGo()) return;
  logEv("open"); if(!REAL&&!window._seenT){ window._seenT=setInterval(()=>{ if(document.visibilityState==="visible") logEv("open"); },15*60e3); document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible") logEv("open"); }); } userCan=["owner","manager"].includes(prof.role); me=prof.person_id||null; viewerName=prof.name||prof.email;
  if(prof.role!=="viewer") assetsNs=makeAssets();
  await menuLoad();
  shellAuth(true); renderShell(); $("#app").innerHTML='<div class="empty">Đang tải dữ liệu…</div>';
  try{ await loadAll(); }catch(e){ $("#app").innerHTML='<div class="alert bad">Không đọc được dữ liệu: '+esc(e.message||"")+'. Tải lại trang.</div>'; return; }
  loadedCols=new Set(COLS); ready=true; subscribe(); render();
}
async function boot(){
  renderShell(); shellAuth(false);
  if(!window.supabase){ $("#app").innerHTML='<div class="alert bad">Không tải được thư viện kết nối. Kiểm tra mạng rồi tải lại trang.</div>'; return; }
  SB=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
  if(window.HT) HT.init({url:SB_URL,key:SB_KEY,sb:SB}); // nhật ký lỗi giao diện (he-thong.js)
  SB.auth.onAuthStateChange(ev=>{ if(ev==="SIGNED_OUT"){ PROFILE=null; ready=false; if(window.JobsUI) JobsUI.reset(); if(window.KqUI) KqUI.reset(); if(window.DhUI) DhUI.reset(); showLogin(); } });
  startSession();
}
// Hai chế độ trên điện thoại: Điều hành (trang này) và Đi thực địa (thuc-dia.html), chung phiên đăng nhập. Máy nhớ chế độ dùng lần cuối (localStorage bvi_mode).
const phone=()=>matchMedia("(max-width:759px)").matches;
function fieldBtn(){ return fwUrl()?'<a href="'+fwUrl()+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>Đi thực địa</a>':''; }
function fieldGo(){ let m=""; try{ m=localStorage.getItem("bvi_mode"); }catch(e){} if(m!=="field"||REAL||location.hash.length>1||!phone()||!["owner","manager","staff"].includes(PROFILE.role)) return false; location.replace("thuc-dia.html"); return true; }
function renderMe(){ const b=$("#meBtn"); if(b) b.textContent=(viewerName||"Tài khoản")+(PROFILE?" · "+ROLE_L[PROFILE.role]:""); }
function openMe(){
  if(REAL){ showDrawer('<div class="dh"><div><h2>'+esc(PROFILE.name||PROFILE.email)+'</h2><div class="sub">'+ROLE_L[PROFILE.role]+'</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db"><p>'+esc(vaMsg())+'.</p><button class="btn pri" id="meBack">Về tài khoản của tôi</button></div>'); $("#meBack").addEventListener("click",()=>window.viewAs("")); return; }
  showDrawer('<div class="dh"><div><h2>'+esc(PROFILE.name||PROFILE.email)+'</h2><div class="sub">'+esc(PROFILE.email)+' · '+ROLE_L[PROFILE.role]+'</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db">'
   +'<div class="sub">Nhân sự gắn với tài khoản: <b>'+esc(pname(me)||"chưa gắn")+'</b></div><div class="sub">Phiên bản ứng dụng: '+esc(window.HT?HT.ver():"")+'</div><div class="row" style="margin-top:12px;flex-wrap:wrap"><button class="btn" id="mePw">Đổi mật khẩu</button>'+(isOwner()?'<a class="btn" href="#tai-khoan" id="meAcc">Quản lý tài khoản</a>':'')+(canManage()?'<a class="btn" href="#nhat-ky" id="meLog">Nhật ký hoạt động</a>':'')+'<button class="btn" id="meOut">Đăng xuất</button></div>'+(isOwner()?'<h3 style="margin:18px 0 2px">Xem như nhân viên</h3><div class="sub">Thấy đúng màn hình và việc của người đó. Chỉ xem, không ghi được.</div><div class="row" id="meAs" style="margin-top:8px;flex-wrap:wrap"><span class="sub">Đang tải…</span></div>':'')+'</div>');
  if(isOwner()) vaList().then(L=>{ const b=$("#meAs"); if(!b) return; b.innerHTML=L.map(p=>'<button class="btn" data-as="'+esc(p.id)+'">'+esc(p.name||p.email)+'</button>').join("")||'<span class="sub">Chưa có tài khoản nào.</span>'; b.querySelectorAll("[data-as]").forEach(x=>x.addEventListener("click",()=>window.viewAs(x.dataset.as))); });
  $("#mePw").addEventListener("click",()=>showChangePw(false)); $("#meAcc")?.addEventListener("click",()=>closeDrawer()); $("#meLog")?.addEventListener("click",()=>closeDrawer());
  $("#meOut").addEventListener("click",async()=>{ await signOutLog(); location.hash=""; location.reload(); });
}
/* ---------- quản lý tài khoản (owner) ---------- */
let ACC=null;
let ACT=null;
async function loadAct(){ const since=new Date(Date.now()-30*864e5).toISOString(); const m={};
  try{ const {data,error}=await SB.from("activity_log").select("user_id,action,at").gte("at",since).order("at",{ascending:false}).limit(5000); if(error) throw error;
    const w7=Date.now()-7*864e5; (data||[]).forEach(r=>{ const o=m[r.user_id]||(m[r.user_id]={seen:null,work:null,n7:0}); if(!o.seen) o.seen=r.at; if(["create","update","delete"].includes(r.action)){ if(!o.work) o.work=r.at; if(new Date(r.at)>=w7) o.n7++; } });
  }catch(e){} ACT=m; }
function accT(x){ if(!x) return ""; const d=new Date(x); if(isNaN(d)) return ""; const p=n=>String(n).padStart(2,"0"); const mins=Math.round((Date.now()-d)/6e4);
  const rel=mins<60?(mins<=1?"vừa xong":mins+" phút trước"):mins<1440?Math.round(mins/60)+" giờ trước":Math.round(mins/1440)+" ngày trước";
  return p(d.getHours())+":"+p(d.getMinutes())+" "+p(d.getDate())+"/"+p(d.getMonth()+1)+'<div class="sub">'+rel+'</div>'; }
function accSeenCell(u){ const a=(ACT||{})[u.id]||{}; const seen=[a.seen,u.last_sign_in_at].filter(Boolean).sort().pop(); const old=!seen||Date.now()-new Date(seen)>3*864e5;
  return '<td'+(old?' style="color:var(--warn,#d9a441)"':'')+'>'+(seen?accT(seen):'<span class="sub">Chưa vào</span>')+'</td><td>'+(a.work?accT(a.work):'<span class="sub">Chưa có</span>')+'</td><td>'+(a.n7?'<b>'+a.n7+'</b>':'<span class="sub">0</span>')+'</td>'; }
async function loadAcc(){ const [r]=await Promise.all([callAdmin({action:"list"}),loadAct()]); if(r.error){ toast(r.error==="owner_only"?"Chỉ owner xem được":r.error); ACC=[]; } else ACC=r.users; if(ui.view==="tai-khoan") render(); }
function vAccounts(){
  if(!isOwner()) return '<div class="alert bad">Chỉ owner quản lý tài khoản.</div>';
  if(ACC===null){ loadAcc(); return '<div class="empty">Đang tải danh sách tài khoản…</div>'; }
  let h='<div class="row between"><div><h1>Tài khoản, phân quyền</h1><div class="sub">'+ACC.length+' tài khoản. Owner: toàn quyền, cấp tài khoản. Quản lý: sửa mọi dữ liệu, giao và xác nhận việc. Nhân viên: ghi việc, báo cáo, khách đang giữ. Chỉ xem: không sửa.</div></div><div class="row"><a class="btn" href="#nhat-ky">Nhật ký</a><button class="btn" id="accBulk">Tạo tài khoản cho nhân sự</button><button class="btn pri" id="accAdd">Thêm tài khoản</button></div></div>';
  h+='<div class="tw panel" style="margin-top:12px"><table><thead><tr><th>Tài khoản</th><th>Nhân sự</th><th>Vai trò</th><th>Trạng thái</th><th>Vào web gần nhất</th><th>Thao tác nghiệp vụ gần nhất</th><th title="Số lần tạo, sửa, xóa dữ liệu trong 7 ngày">Thao tác 7 ngày</th></tr></thead><tbody>'
   +ACC.map(u=>'<tr data-acc="'+u.id+'" style="cursor:pointer"><td><b>'+esc(u.name||"")+'</b><div class="sub">'+esc(u.email)+'</div></td><td>'+esc(pname(u.person_id)||"—")+'</td><td>'+ROLE_L[u.role]+'</td><td>'+(u.active?(u.must_change_pw?'<span class="pill warn">Chờ đổi mật khẩu</span>':'<span class="pill good">Hoạt động</span>'):'<span class="pill bad">Đã khóa</span>')+'</td>'+accSeenCell(u)+'</tr>').join("")+'</tbody></table></div>';
  h+=vMenus();
  h+=vTl();
  h+='<div id="htRoot"></div>'; setTimeout(()=>{ if(window.HT) HT.mount(document.getElementById("htRoot"),PROFILE); },0); // khung Hệ thống (he-thong.js)
  h+=vFbApi();
  return h;
}
/* ---------- Kết nối FarmBase API (thử, chỉ đọc, chỉ owner): hàm farmbase đọc api.farmbase.vn bằng token cá nhân, token không bao giờ trả về trình duyệt ---------- */
let FBA=null, FBAU=null, FBAQ="", FBAB=false;
async function fbaPost(body){ try{ const {data}=await SB.auth.getSession(); const res=await fetch(SB_URL+"/functions/v1/farmbase",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+(data.session?.access_token||"")},body:JSON.stringify(body)}); let j=null; try{ j=await res.json(); }catch(_){} return j||{error:"http_"+res.status}; }catch(e){ return {error:"Không kết nối được máy chủ"}; } }
const FBA_ERR={personal_token_invalid:"Token không đúng hoặc đã bị xóa trên FarmBase.",personal_token_expired:"Token đã hết hạn, tạo token mới trên FarmBase.",personal_token_forbidden:"Thao tác này không dùng được bằng token.",personal_token_read_only:"Token chỉ đọc, không sửa được dữ liệu.",out_of_scope:"Token đang ở ngoài phạm vi doanh nghiệp (cần token của nhân viên trong doanh nghiệp, hoặc chọn doanh nghiệp trên FarmBase).",user_forbidden:"Tài khoản FarmBase không đủ quyền.",unauthorized:"FarmBase chưa nhận xác thực.",network:"Không kết nối được api.farmbase.vn."};
const fbaErr=es=>(es||[]).map(e=>FBA_ERR[e.code]||e.message||e.code).filter((v,i,a)=>a.indexOf(v)===i).join(" ");
async function fbaLoad(){ FBAB=true; const r=await fbaPost({action:"status"}); FBA=r; FBAB=false; if(ui.view==="tai-khoan") softRender(); }
async function fbaUnits(more){ FBAB=true; softRender(); const r=await fbaPost({action:"units",first:20,search:FBAQ,after:more?FBAU?.pageInfo?.endCursor:undefined}); FBAB=false;
  if(more&&FBAU&&!r.error) FBAU={...r,units:[...FBAU.units,...(r.units||[])]}; else FBAU=r; softRender(); }
function fbaUnitRow(u){ const ha=u.totalAreaM2?(u.totalAreaM2/10000).toLocaleString("vi-VN",{maximumFractionDigits:2})+" ha":"";
  const st={ACTIVE:'<span class="pill good">Đang hoạt động</span>',PENDING:'<span class="pill warn">Chờ duyệt</span>',INACTIVE:'<span class="pill">Ngừng</span>'}[u.status]||esc(u.status||"");
  return '<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="row between" style="gap:8px;flex-wrap:wrap"><b style="min-width:0;overflow-wrap:anywhere">'+esc(u.name)+'</b>'+st+'</div>'
   +'<div class="sub" style="overflow-wrap:anywhere">Mã: <b>'+esc(u.code||"—")+'</b>'+(u.internalCode?' · Mã nội bộ: '+esc(u.internalCode):'')+(u.externalCode?' · Mã ngoài: '+esc(u.externalCode):'')+'</div>'
   +'<div class="sub">'+[u.crop?.name,u.cropVariety,[u.ward?.name,u.province?.name].filter(Boolean).join(", "),ha,u.totalFarmerCount!=null?u.totalFarmerCount+" hộ":"",u.totalPlotCount!=null?u.totalPlotCount+" lô":"",u.ownerVendor?.name].filter(Boolean).map(esc).join(" · ")+'</div></div>'; }
function vFbApi(){
  let h='<div class="panel" style="margin-top:12px"><h2 style="margin:0">Kết nối FarmBase (thử, chỉ đọc)</h2><div class="sub">Đọc mã vùng trồng từ api.farmbase.vn bằng token cá nhân của owner. Token lưu mã hóa trên máy chủ, không hiện lại, hệ thống chỉ đọc, không sửa dữ liệu FarmBase.</div>';
  if(FBA===null){ if(!FBAB) fbaLoad(); return h+'<div class="sub" style="margin-top:8px">Đang kiểm tra…</div></div>'; }
  if(FBA.error&&!FBA.source) return h+'<div class="alert bad" style="margin-top:8px">Chưa kiểm tra được: '+esc(FBA.error==="owner_only"?"chỉ owner dùng được.":FBA.error)+'</div></div>';
  const src={env:"Secret PAT_TOKEN của máy chủ",db:"Token owner đã lưu"+(FBA.savedAt?" lúc "+new Date(FBA.savedAt).toLocaleString("vi-VN",{hour12:false}):""),db_unreadable:"Token đã lưu nhưng không giải mã được, hãy lưu lại",none:"Chưa có token"}[FBA.source]||FBA.source;
  const m=FBA.me;
  h+='<div class="sub" style="margin-top:8px">Nguồn token: <b>'+esc(src)+'</b></div>';
  if(FBA.source==="env"||FBA.source==="db") h+=FBA.connected?'<div class="alert" style="margin-top:6px"><b style="color:var(--good)">Kết nối được.</b> Tài khoản FarmBase: <b>'+esc(m?.username||"")+'</b>'+(m?.tenantType?' · '+(m.tenantType==="VENDOR"?"trong doanh nghiệp":"trong đại lý"):' · ở cấp chung (chưa vào doanh nghiệp)')+' · Token: '+(m?.readOnly===false?'<b>được ghi</b> (hệ thống vẫn chỉ đọc)':'chỉ đọc')+'</div>':'<div class="alert bad" style="margin-top:6px">Chưa kết nối được. '+esc(fbaErr(FBA.errors)||"")+'</div>';
  h+='<form id="fbaTf" class="row" style="margin-top:8px;flex-wrap:wrap;gap:8px"><input id="fbaTok" type="password" autocomplete="off" spellcheck="false" placeholder="'+(FBA.source==="db"?"Dán token mới để thay":"Dán token pat_… tạo trên FarmBase")+'" style="flex:1;min-width:200px"><button class="btn pri">Lưu token</button>'+(FBA.source==="db"||FBA.source==="db_unreadable"?'<button type="button" class="btn" id="fbaDel">Xóa token đã lưu</button>':'')+'<button type="button" class="btn" id="fbaChk">Kiểm tra lại</button><span class="sub" id="fbaM"></span></form>';
  if(FBA.source==="env") h+='<div class="sub">Đang dùng secret PAT_TOKEN, token lưu ở đây chỉ dùng khi bỏ secret đó.</div>';
  if(FBA.connected){
    h+='<form id="fbaSf" class="row" style="margin-top:12px;flex-wrap:wrap;gap:8px"><input id="fbaQ" value="'+esc(FBAQ)+'" placeholder="Tìm theo mã hoặc tên vùng" style="flex:1;min-width:180px"><button class="btn">Xem vùng trồng</button></form>';
    if(FBAU){
      if(FBAU.error) h+='<div class="alert bad" style="margin-top:8px">'+esc(FBAU.error)+'</div>';
      else{ if(FBAU.errors?.length) h+='<div class="alert bad" style="margin-top:8px">'+esc(fbaErr(FBAU.errors))+'</div>';
        const pi=FBAU.pageInfo; if(pi) h+='<div class="sub" style="margin-top:8px">Đọc được <b>'+(pi.totalCount??FBAU.units.length)+'</b> vùng trồng'+(FBAQ?' khớp "'+esc(FBAQ)+'"':'')+', đang hiện '+FBAU.units.length+'.</div>';
        h+=FBAU.units.map(fbaUnitRow).join("");
        if(pi?.hasNextPage) h+='<button class="btn sm" id="fbaMore" style="margin-top:8px">Xem thêm</button>'; }
    }
    if(FBAB) h+='<div class="sub" style="margin-top:8px">Đang đọc từ FarmBase…</div>';
  }
  return h+'</div>';
}
function bindFbApi(A){
  if(!FBA) return;
  $("#fbaTf")?.addEventListener("submit",async e=>{ e.preventDefault(); const m=$("#fbaM"), i=$("#fbaTok"), v=i.value.trim(); if(!v) return; i.value="";
    m.textContent="Đang kiểm tra token…"; const r=await fbaPost({action:"save_token",token:v}); if(r.error){ m.textContent=r.error+(r.errors?.length?": "+fbaErr(r.errors):""); return; }
    toast("Đã lưu token FarmBase"); FBA=null; FBAU=null; softRender(); });
  $("#fbaDel")?.addEventListener("click",async()=>{ if(!confirm("Xóa token FarmBase đã lưu?")) return; const r=await fbaPost({action:"delete_token"}); if(r.error){ toast("Chưa xóa được: "+r.error); return; } toast("Đã xóa token"); FBA=null; FBAU=null; softRender(); });
  $("#fbaChk")?.addEventListener("click",()=>{ FBA=null; FBAU=null; softRender(); });
  $("#fbaSf")?.addEventListener("submit",e=>{ e.preventDefault(); FBAQ=$("#fbaQ").value.trim(); fbaUnits(false); });
  $("#fbaMore")?.addEventListener("click",()=>fbaUnits(true));
}
/* ---------- Tài liệu xem bằng mã PIN (tai-lieu.html, hàm tai-lieu): chỉ owner đổi PIN, ẩn hiện tài liệu ---------- */
let TL=null;
async function tlPost(body){ try{ const {data}=await SB.auth.getSession(); const res=await fetch(SB_URL+"/functions/v1/tai-lieu",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+(data.session?.access_token||"")},body:JSON.stringify(body)}); return await res.json(); }catch(e){ return {error:"Không kết nối được máy chủ"}; } }
async function tlLoad(){ const r=await tlPost({action:"pin_status"}); TL=r.error?{error:r.error}:r; if(ui.view==="tai-khoan") softRender(); }
function vTl(){
  const link=location.href.split("#")[0].replace(/[^/]*$/,"")+"tai-lieu.html";
  let h='<div class="panel" style="margin-top:12px"><div class="row between" style="flex-wrap:wrap"><div><h2 style="margin:0">Tài liệu có mã PIN</h2><div class="sub">Ai có link và mã PIN thì xem được, không tải về. Chỉ owner đổi PIN. Đổi PIN thì người đang xem phải nhập lại.</div></div><button class="btn sm" data-cp="'+esc(link)+'">Sao chép link</button></div>';
  if(TL===null){ tlLoad(); return h+'<div class="sub" style="margin-top:8px">Đang tải…</div></div>'; }
  if(TL.error) return h+'<div class="alert bad" style="margin-top:8px">Chưa tải được: '+esc(TL.error)+'</div></div>';
  h+='<div class="sub" style="margin-top:8px">Link: <a href="'+esc(link)+'" target="_blank" rel="noopener">'+esc(link)+'</a></div>';
  h+='<div class="sub">Mã PIN: '+(TL.hasPin?'đã đặt'+(TL.pinAt?', đổi lần cuối '+esc(new Date(TL.pinAt).toLocaleString("vi-VN",{hour12:false})):''):'<b>chưa đặt</b>')+'. Hệ thống chỉ lưu bản băm nên không hiện lại PIN cũ.</div>';
  h+='<form id="tlPf" class="row" style="margin-top:8px;flex-wrap:wrap;gap:8px"><input id="tlPin" type="text" autocomplete="off" minlength="6" maxlength="64" placeholder="Mã PIN mới (ít nhất 6 ký tự)" style="flex:1;min-width:200px"><button class="btn pri">Đổi mã PIN</button><span class="sub" id="tlM"></span></form>';
  const docs=TL.docs||[];
  h+='<div class="tw" style="margin-top:10px"><table><thead><tr><th>Tài liệu</th><th>Trang</th><th>Hiện</th></tr></thead><tbody>'
   +(docs.length?docs.map(d=>'<tr><td><b>'+esc(d.title)+'</b><div class="sub">'+esc(d.group||"")+'</div></td><td>'+(d.pages||0)+'</td><td><label class="chk"><input type="checkbox" data-tlh="'+esc(d.id)+'"'+(d.hidden?'':' checked')+'><span></span></label></td></tr>').join(""):'<tr><td colspan="3" class="sub">Chưa có tài liệu.</td></tr>')+'</tbody></table></div></div>';
  return h;
}
function bindTl(A){
  bindFbApi(A);
  if(!TL||TL.error) return;
  $("#tlPf")?.addEventListener("submit",async e=>{ e.preventDefault(); const m=$("#tlM"), v=$("#tlPin").value.trim(); if(v.length<6){ m.textContent="PIN cần ít nhất 6 ký tự."; return; }
    m.textContent="Đang lưu…"; const r=await tlPost({action:"set_pin",pin:v}); if(r.error){ m.textContent=r.error==="pin_length"?"PIN từ 6 đến 64 ký tự.":"Chưa lưu được: "+r.error; return; }
    $("#tlPin").value=""; TL.hasPin=true; TL.pinAt=r.pinAt; toast("Đã đổi mã PIN"); softRender(); });
  A.querySelectorAll("[data-tlh]").forEach(c=>c.addEventListener("change",async()=>{ const docs=(TL.docs||[]).map(d=>d.id===c.dataset.tlh?{...d,hidden:!c.checked}:d);
    const r=await tlPost({action:"docs_save",docs}); if(r.error){ toast("Chưa lưu được: "+r.error); c.checked=!c.checked; return; } TL.docs=r.docs; toast(c.checked?"Đã hiện tài liệu":"Đã ẩn tài liệu"); }));
  bindCp(A);
}
function accForm(u){
  const people=Object.entries(S.people).sort((a,b)=>(a[1].name||"").localeCompare(b[1].name||"","vi"));
  const isSelf=u&&u.id===PROFILE.id;
  return '<div class="dh"><div><h2>'+(u?esc(u.email):"Thêm tài khoản")+'</h2>'+(u?'<div class="sub">'+ROLE_L[u.role]+(u.active?'':' · đã khóa')+'</div>':'')+'</div><button class="btn sm" data-close>Đóng</button></div><div class="db"><form id="accF" class="grid" style="gap:8px">'
   +(u?'':'<div class="f"><label for="a_em">Email đăng nhập</label><input id="a_em" type="email" required></div>')
   +'<div class="f"><label for="a_nm">Tên hiển thị</label><input id="a_nm" value="'+esc(u?.name||"")+'"></div>'
   +'<div class="f"><label for="a_p">Gắn với nhân sự (để thấy việc của mình)</label><select id="a_p"><option value="">— Chưa gắn —</option>'+people.map(([k,p])=>'<option value="'+k+'"'+(u?.person_id===k?" selected":"")+'>'+esc(p.name)+'</option>').join("")+'</select></div>'
   +'<div class="f2"><div class="f"><label for="a_r">Vai trò</label><select id="a_r"'+(isSelf?" disabled":"")+'>'+Object.entries(ROLE_L).filter(([k])=>k!=="owner"||u?.role==="owner").map(([k,l])=>'<option value="'+k+'"'+((u?.role||"staff")===k?" selected":"")+'>'+l+'</option>').join("")+'</select></div>'
   +'</div>'
   +(u?'':'<div class="f"><label for="a_pw">Mật khẩu cấp lần đầu (để trống: hệ thống tự tạo)</label><input id="a_pw" minlength="8" autocomplete="off"></div>')
   +'<div class="row"><button class="btn pri">'+(u?"Lưu":"Tạo tài khoản")+'</button><span class="sub" id="accM"></span></div></form>'
   +(u&&!isSelf?'<div class="panel" style="margin-top:12px"><div class="row" style="flex-wrap:wrap"><button class="btn" id="accPw">Đặt lại mật khẩu</button><button class="btn" id="accAct">'+(u.active?"Ngừng kích hoạt":"Kích hoạt lại")+'</button><button class="btn" id="accDel">Xóa tài khoản</button></div><div id="accOut" style="margin-top:8px"></div></div>':'')
   +(u&&isSelf?'<div class="panel" style="margin-top:12px"><button class="btn" id="accPwSelf">Đổi mật khẩu của tôi</button></div>':'')+'</div>';
}
function pwBox(email,pw){ return '<div class="alert" style="margin-top:8px">Gửi riêng cho người dùng (không đăng nhóm):<br>Email: <b>'+esc(email)+'</b><br>Mật khẩu tạm: <b class="mono">'+esc(pw)+'</b><br>Lần đầu đăng nhập hệ thống sẽ bắt đổi mật khẩu. <button type="button" class="btn sm" data-cp="'+esc("Đăng nhập BVI Điều hành: "+location.href.split("#")[0]+"\nEmail: "+email+"\nMật khẩu tạm: "+pw)+'">Sao chép</button></div>'; }
function bindCp(L){ L.querySelectorAll("[data-cp]").forEach(b=>b.addEventListener("click",async()=>{ try{ await navigator.clipboard.writeText(b.dataset.cp); toast("Đã sao chép"); }catch(e){ toast("Trình duyệt chặn sao chép"); } })); }
function openAcc(id){
  const u=id?ACC.find(x=>x.id===id):null; ui.drawer=null; showDrawer(accForm(u)); const L=$("#layer");
  $("#accF").addEventListener("submit",async e=>{ e.preventDefault(); const m=$("#accM"); m.textContent="Đang lưu…";
    const body={name:$("#a_nm").value.trim(),person_id:$("#a_p").value||null,role:$("#a_r").value,can_finance:!!u?.can_finance};
    const r=u?await callAdmin({action:"update",id:u.id,...body}):await callAdmin({action:"create",email:$("#a_em").value.trim(),password:$("#a_pw").value.trim()||undefined,...body});
    if(r.error){ m.textContent=/already/i.test(r.error)?"Email này đã có tài khoản.":r.error; return; }
    m.textContent="Đã lưu"; if(!u){ $("#accF").insertAdjacentHTML("afterend",pwBox(r.email,r.password)); bindCp(L); $("#accF").querySelector("button").disabled=true; } await loadAcc(); });
  $("#accPw")?.addEventListener("click",async()=>{ const r=await callAdmin({action:"reset_password",id:u.id}); if(r.error){ toast(r.error); return; } $("#accOut").innerHTML=pwBox(u.email,r.password); bindCp(L); loadAcc(); });
  $("#accAct")?.addEventListener("click",async()=>{ const r=await callAdmin({action:"set_active",id:u.id,active:!u.active}); if(r.error){ toast(r.error); return; } toast(u.active?"Đã khóa tài khoản":"Đã kích hoạt lại"); closeDrawer(); loadAcc(); });
  $("#accDel")?.addEventListener("click",async e=>{ const b=e.currentTarget; if(b.dataset.c!=="1"){ b.dataset.c="1"; b.textContent="Bấm lần nữa để xóa hẳn"; return; } const r=await callAdmin({action:"delete",id:u.id}); if(r.error){ toast(r.error); return; } toast("Đã xóa tài khoản"); closeDrawer(); loadAcc(); });
  $("#accPwSelf")?.addEventListener("click",()=>showChangePw(false));
}
function slugName(n){ const w=String(n||"").replace(/^(anh|chị|chi|em|ông|ong|bà|ba|cô|co|chú|chu)\s+/i,"").trim().split(/\s+/).pop()||"user"; return w.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase().replace(/[^a-z0-9]/g,""); }
function bulkPlan(domain){
  const taken=new Set((ACC||[]).map(u=>u.email.toLowerCase())); const linked=new Set((ACC||[]).map(u=>u.person_id).filter(Boolean));
  const ps=Object.entries(S.people).filter(([k,p])=>p.active!==false&&!linked.has(k)).sort((a,b)=>(a[1].order||99)-(b[1].order||99));
  const cnt={}; return ps.map(([k,p])=>{ const b=slugName(p.name); let n=(cnt[b]||0)+1, em; do{ em=b+(n>1?n:"")+"@"+domain; n++; }while(taken.has(em)); cnt[b]=n-1; taken.add(em);
    return {pid:k,name:p.name,email:em,role:p.team==="dieuphoi"||p.team==="lead"?"manager":"staff",fin:false,on:true}; }); }
function openBulk(){
  const st={domain:"salefronts.com",pw:"123123123",rows:null}; st.rows=bulkPlan(st.domain);
  const draw=()=>{ showDrawer('<div class="dh"><div><h2>Tạo tài khoản cho nhân sự</h2><div class="sub">Nhân sự chưa có tài khoản. Email = tên gọi không dấu, trùng thì thêm số.</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db">'
    +'<div class="f2"><div class="f"><label for="bkD">Tên miền email</label><input id="bkD" value="'+esc(st.domain)+'"></div><div class="f"><label for="bkP">Mật khẩu cấp chung (từ 8 ký tự)</label><input id="bkP" value="'+esc(st.pw)+'" autocomplete="off"></div></div><div class="sub" style="margin:4px 0 8px">Ai cũng phải đổi mật khẩu ở lần đăng nhập đầu.</div>'
    +(st.rows.length?st.rows.map((r,i)=>'<div class="panel" style="margin-bottom:6px;padding:8px 10px"><label class="chk"><input type="checkbox" data-bk="'+i+'"'+(r.on?" checked":"")+'><span><b>'+esc(r.name)+'</b></span></label><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:4px"><input data-bke="'+i+'" value="'+esc(r.email)+'" style="flex:1 1 200px;min-width:0"><select data-bkr="'+i+'">'+["manager","staff","viewer"].map(x=>'<option value="'+x+'"'+(r.role===x?" selected":"")+'>'+ROLE_L[x]+'</option>').join("")+'</select></div><div class="sub" id="bkm'+i+'"></div></div>').join(""):'<div class="sub">Mọi nhân sự đã có tài khoản.</div>')
    +'<div class="row" style="position:sticky;bottom:0;background:var(--surface);padding:10px 0"><button class="btn pri" id="bkGo"'+(st.rows.some(r=>r.on)?'':' disabled')+'>Tạo '+st.rows.filter(r=>r.on).length+' tài khoản</button><span class="sub" id="bkMsg"></span></div></div>');
    const L=$("#layer");
    $("#bkD").addEventListener("change",e=>{ st.domain=e.target.value.trim().replace(/^@/,""); st.rows=bulkPlan(st.domain); draw(); });
    $("#bkP").addEventListener("input",e=>{ st.pw=e.target.value; });
    L.querySelectorAll("[data-bk]").forEach(c=>c.addEventListener("change",()=>{ st.rows[+c.dataset.bk].on=c.checked; draw(); }));
    L.querySelectorAll("[data-bke]").forEach(c=>c.addEventListener("change",()=>{ st.rows[+c.dataset.bke].email=c.value.trim().toLowerCase(); }));
    L.querySelectorAll("[data-bkr]").forEach(c=>c.addEventListener("change",()=>{ st.rows[+c.dataset.bkr].role=c.value; }));
    $("#bkGo")?.addEventListener("click",async e=>{ if(st.pw.length<8){ toast("Mật khẩu cần ít nhất 8 ký tự"); return; } e.currentTarget.disabled=true; let ok=0; const todo=st.rows.filter(r=>r.on);
      for(const r of todo){ const i=st.rows.indexOf(r); $("#bkMsg").textContent="Đang tạo "+(ok+1)+"/"+todo.length+"…";
        const res=await callAdmin({action:"create",email:r.email,password:st.pw,name:r.name,person_id:r.pid,role:r.role,can_finance:r.fin});
        $("#bkm"+i).textContent=res.error?("Lỗi: "+(/already/i.test(res.error)?"email đã có tài khoản":res.error)):"✓ Đã tạo"; if(!res.error){ ok++; r.on=false; } }
      $("#bkMsg").textContent="Đã tạo "+ok+"/"+todo.length+" tài khoản."; await loadAcc(); });
  }; draw(); }

/* ---------- nhật ký hoạt động (owner, quản lý) ---------- */
const LOG_ACT={login:["Đăng nhập","good"],open:["Mở ứng dụng",""],logout:["Đăng xuất",""],password:["Mật khẩu",""],create:["Thêm","good"],update:["Sửa","warn"],delete:["Xóa","bad"],finance:["Thanh toán","warn"],account:["Tài khoản","bad"],import:["Nhập file","bad"],sales:["Bán hàng","warn"],fb_note:["Vùng đơn vị","warn"],farmbase_sync:["Đồng bộ FarmBase",""],goal_check:["Mục tiêu",""],api_read:["Đọc API",""]};
const LOG_COL={zones:"Vùng",people:"Nhân sự",tasks:"Việc",contracts:"Hợp đồng",daily:"Báo cáo",units:"Đơn vị",events:"Lịch",leaves:"Nghỉ phép",faqs:"FAQ",supports:"Hỗ trợ",contacts:"Liên hệ",accounts:"Tài khoản",api_keys:"Khóa API",shares:"Bản gửi khách",expenses:"Thu chi",goals:"Mục tiêu",job_tasks:"Công việc đơn vị",kq_months:"Kết quả tháng đơn vị",away:"Báo vắng",claims:"Khách đang giữ"};
const LG_DATA=["create","update","delete","finance","import","sales","fb_note","goal_check"];
const LG_AREA={job:["Công việc đơn vị",r=>r.col==="job_tasks"],kq:["Kết quả tháng đơn vị",r=>r.col==="kq_months"],fb:["Vùng đơn vị",r=>r.action==="fb_note"||r.action==="farmbase_sync"],sales:["Bán hàng",r=>r.action==="sales"]};
const LG={t:0,p:"7",from:"",to:"",who:"",act:"",q:"",rows:null,n:200,err:""};
function lgRange(){ const d0=new Date(); d0.setHours(0,0,0,0); let a=new Date(d0), b=null;
  if(LG.p==="7") a.setDate(a.getDate()-6); else if(LG.p==="30") a.setDate(a.getDate()-29); else if(LG.p==="month") a.setDate(1);
  else if(LG.p==="custom"){ if(LG.from) a=new Date(LG.from+"T00:00:00"); if(LG.to){ b=new Date(LG.to+"T00:00:00"); b.setDate(b.getDate()+1); } }
  return [a,b]; }
async function loadLogs(){ LG.rows=null; LG.err=""; const [a,b]=lgRange();
  let q=SB.from("activity_log").select("*").gte("at",a.toISOString()).order("at",{ascending:false}).limit(2000); if(b) q=q.lt("at",b.toISOString());
  const {data,error}=await q; LG.t=Date.now(); if(error){ LG.err=error.message; LG.rows=[]; } else LG.rows=data||[]; if(ui.view==="nhat-ky") render(); }
function lgFilter(){ const q=LG.q.trim().toLowerCase();
  return (LG.rows||[]).filter(r=>(!LG.who||(r.user_id||"sys")===LG.who)&&(!LG.act||(LG.act==="auth"?["login","open","logout","password"].includes(r.action):LG.act==="data"?LG_DATA.includes(r.action):LG_AREA[LG.act]?LG_AREA[LG.act][1](r):r.action===LG.act))&&(!q||((r.name||"")+" "+(r.title||"")+" "+(r.summary||"")).toLowerCase().includes(q))); }
// khung giờ vào hệ thống và thao tác của từng người trong 30 ngày (giờ máy người xem, thường là giờ Việt Nam)
const HM_B=[[0,6,"Trước 6h"],[6,8,"6-8h"],[8,10,"8-10h"],[10,12,"10-12h"],[12,14,"12-14h"],[14,16,"14-16h"],[16,18,"16-18h"],[18,20,"18-20h"],[20,22,"20-22h"],[22,24,"Sau 22h"]];
async function loadHm(){ LG.hm="loading"; const a=new Date(); a.setHours(0,0,0,0); a.setDate(a.getDate()-29); const all=[];
  for(let from=0;from<20000;from+=1000){ const {data,error}=await SB.from("activity_log").select("user_id,name,email,action,at").gte("at",a.toISOString()).order("at",{ascending:false}).range(from,from+999); if(error){ LG.hm={err:error.message}; break; } all.push(...(data||[])); if(!data||data.length<1000){ LG.hm={rows:all,t:Date.now()}; break; } }
  if(ui.view==="nhat-ky") render(); }
function vHm(){ if(!LG.hmOpen) return '<div class="panel" style="margin-top:12px"><div class="row between"><b>Khung giờ vào hệ thống, thao tác (30 ngày)</b><button class="btn sm" id="hmOpen">Xem</button></div></div>';
  if(!LG.hm||(LG.hm.t&&Date.now()-LG.hm.t>300000)){ loadHm(); return '<div class="panel" style="margin-top:12px">Đang tính khung giờ 30 ngày…</div>'; }
  if(LG.hm==="loading") return '<div class="panel" style="margin-top:12px">Đang tính khung giờ 30 ngày…</div>';
  if(LG.hm.err) return '<div class="alert bad" style="margin-top:12px">Không đọc được: '+esc(LG.hm.err)+'</div>';
  const P={}; LG.hm.rows.forEach(r=>{ if(!r.user_id) return; const k=r.user_id, o=P[k]||(P[k]={name:r.name||r.email||"",v:HM_B.map(()=>0),a:HM_B.map(()=>0),days:new Set(),n:0}); const d=new Date(r.at), h=d.getHours(), i=HM_B.findIndex(b=>h>=b[0]&&h<b[1]);
    if(["login","open","logout"].includes(r.action)) o.v[i]++; else { o.a[i]++; o.n++; } o.days.add(d.toDateString()); });
  const E=Object.values(P).sort((a,b)=>b.n-a.n), mx=Math.max(1,...E.map(o=>Math.max(...o.v.map((x,i)=>x+o.a[i]))));
  const cell=(v,a)=>{ const t=v+a, al=t?0.15+0.75*t/mx:0; return '<td title="'+v+' lượt vào, '+a+' thao tác" style="text-align:center;padding:6px 4px;background:'+(t?'rgba(47,125,79,'+al.toFixed(2)+')':'transparent')+';color:'+(al>0.55?'#fff':'inherit')+'">'+(t?(a?'<b>'+a+'</b>':'')+(v?'<span style="font-size:11px;opacity:.8">'+(a?' · ':'')+v+'v</span>':''):'')+'</td>'; };
  const peak=o=>{ const t=o.v.map((x,i)=>x+o.a[i]); const m=Math.max(...t); return m?HM_B[t.indexOf(m)][2]:"–"; };
  return '<div class="panel" style="margin-top:12px"><div class="row between"><b>Khung giờ vào hệ thống, thao tác (30 ngày)</b><button class="btn sm" id="hmClose">Ẩn</button></div>'
   +'<div class="sub" style="margin:4px 0 8px">Số đậm là thao tác (thêm, sửa, xóa, báo cáo, việc), số nhỏ có chữ v là lượt vào (mở ứng dụng ghi tối đa 2 giờ một lần). Ô càng đậm càng nhiều. Di chuột vào ô để xem số.</div>'
   +(E.length?'<div class="tw"><table style="font-size:12.5px"><thead><tr><th>Người</th><th>Số ngày có vào</th><th>Giờ nhiều nhất</th>'+HM_B.map(b=>'<th style="text-align:center;white-space:nowrap">'+b[2]+'</th>').join("")+'</tr></thead><tbody>'
   +E.map(o=>'<tr><td><b>'+esc(o.name)+'</b></td><td>'+o.days.size+'/30</td><td>'+peak(o)+'</td>'+o.v.map((v,i)=>cell(v,o.a[i])).join("")+'</tr>').join("")+'</tbody></table></div>':'<div class="sub">Chưa có dữ liệu.</div>')+'</div>'; }
function lgTime(t){ return new Date(t).toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"}); }
function lgDay(t){ const d=new Date(t); return d.toLocaleDateString("vi-VN",{weekday:"long",day:"2-digit",month:"2-digit",year:"numeric"}); }
function vLog(){
  if(!canManage()) return '<div class="alert bad">Chỉ owner và quản lý xem được nhật ký.</div>';
  if(LG.rows!==null&&Date.now()-LG.t>120000) LG.rows=null;
  if(LG.rows===null){ loadLogs(); return '<div class="empty">Đang tải nhật ký…</div>'; }
  const rows=lgFilter(); const people={}; (LG.rows||[]).forEach(r=>{ const k=r.user_id||"sys"; if(!people[k]) people[k]=r.name||r.email||"Hệ thống"; });
  let h='<div class="row between"><div><h1>Nhật ký hoạt động</h1><div class="sub">Tự ghi khi đăng nhập, thêm, sửa, xóa dữ liệu (vùng, việc, Công việc đơn vị, Kết quả tháng, ghi chú Vùng đơn vị, bán hàng) và quản lý tài khoản. Mở ứng dụng khi đang đăng nhập sẵn ghi tối đa 2 giờ một lần. Đăng xuất chỉ ghi khi bấm nút Đăng xuất, đóng trình duyệt thì không ghi. Sửa liên tục cùng một mục trong 3 phút được gộp thành một dòng. Lưu 12 tháng.</div></div><button class="btn" id="lgRe">Làm mới</button></div>';
  h+='<div class="panel" style="margin-top:12px"><div class="row" style="flex-wrap:wrap;gap:8px">'
   +'<select id="lgP" aria-label="Thời gian">'+[["today","Hôm nay"],["7","7 ngày"],["30","30 ngày"],["month","Tháng này"],["custom","Từ ngày đến ngày"]].map(([v,l])=>'<option value="'+v+'"'+(LG.p===v?" selected":"")+'>'+l+'</option>').join("")+'</select>'
   +(LG.p==="custom"?'<input type="date" id="lgF" value="'+esc(LG.from)+'" aria-label="Từ ngày"><input type="date" id="lgT" value="'+esc(LG.to)+'" aria-label="Đến ngày">':'')
   +'<select id="lgW" aria-label="Người"><option value="">Mọi người</option>'+Object.entries(people).sort((a,b)=>a[1].localeCompare(b[1],"vi")).map(([k,n])=>'<option value="'+esc(k)+'"'+(LG.who===k?" selected":"")+'>'+esc(n)+'</option>').join("")+'</select>'
   +'<select id="lgA" aria-label="Loại"><option value="">Mọi thao tác</option><option value="auth"'+(LG.act==="auth"?" selected":"")+'>Đăng nhập, đăng xuất</option><option value="data"'+(LG.act==="data"?" selected":"")+'>Thay đổi dữ liệu</option>'+["create","update","delete","finance","account"].map(a=>'<option value="'+a+'"'+(LG.act===a?" selected":"")+'>'+LOG_ACT[a][0]+'</option>').join("")+'<optgroup label="Theo khu vực">'+Object.entries(LG_AREA).map(([k,v])=>'<option value="'+k+'"'+(LG.act===k?" selected":"")+'>'+v[0]+'</option>').join("")+'</optgroup></select>'
   +'<input id="lgQ" placeholder="Tìm tên vùng, việc, nội dung…" value="'+esc(LG.q)+'" style="flex:1 1 180px;min-width:0"></div></div>';
  if(LG.err) h+='<div class="alert bad" style="margin-top:8px">Không đọc được nhật ký: '+esc(LG.err)+'</div>';
  // tổng hợp theo người
  const sum={}; rows.forEach(r=>{ const k=r.user_id||"sys"; const o=sum[k]||(sum[k]={name:r.name||r.email||"Hệ thống",login:0,last:null,create:0,update:0,del:0,tot:0}); if(r.action==="login"||r.action==="open"){ o.login++; if(!o.last) o.last=r.at; } else if(r.action==="create") o.create++; else if(["update","finance","sales","fb_note"].includes(r.action)) o.update++; else if(r.action==="delete") o.del++; if(!["login","open","logout"].includes(r.action)) o.tot++; });
  const se=Object.entries(sum).sort((a,b)=>b[1].tot-a[1].tot);
  if(se.length) h+='<div class="tw panel" style="margin-top:12px"><table><thead><tr><th>Người</th><th>Vào hệ thống gần nhất</th><th>Lượt vào</th><th>Thêm</th><th>Sửa</th><th>Xóa</th></tr></thead><tbody>'
    +se.map(([k,o])=>'<tr data-lgw="'+esc(k)+'" style="cursor:pointer"><td><b>'+esc(o.name)+'</b></td><td class="sub">'+(o.last?lgTime(o.last)+' · '+new Date(o.last).toLocaleDateString("vi-VN"):'—')+'</td><td>'+o.login+'</td><td>'+o.create+'</td><td>'+o.update+'</td><td>'+(o.del?'<b style="color:var(--bad)">'+o.del+'</b>':0)+'</td></tr>').join("")+'</tbody></table></div>';
  h+=vHm();
  if(!rows.length) return h+'<div class="empty" style="margin-top:12px">Chưa có hoạt động nào trong khoảng này.</div>';
  h+='<div class="panel" style="margin-top:12px">'; let day="";
  rows.slice(0,LG.n).forEach(r=>{ const d=lgDay(r.at); if(d!==day){ day=d; h+='<h3 style="margin:14px 0 6px;text-transform:capitalize">'+esc(d)+'</h3>'; }
    const A=LOG_ACT[r.action]||[r.action,""]; const can=r.col&&r.col!=="accounts"&&r.action!=="delete"&&(r.col==="job_tasks"||r.col==="kq_months"||(S[r.col]&&S[r.col][r.doc_id]));
    h+='<div class="row" style="gap:8px;align-items:flex-start;padding:6px 0;border-top:1px solid var(--line)"><span class="mono sub" style="flex:0 0 44px">'+lgTime(r.at)+'</span><span class="pill '+A[1]+'" style="flex:0 0 auto">'+A[0]+'</span><div style="flex:1;min-width:0"><b>'+esc(r.name||r.email||"Hệ thống")+'</b> '
     +(r.col?'<span class="sub">'+esc(LOG_COL[r.col]||r.col)+'</span> '+(can?'<a href="#" style="color:var(--brand)" data-lgo="'+esc(r.col)+'|'+esc(r.doc_id)+'">'+esc(r.title||r.doc_id)+'</a>':esc(r.title||r.doc_id||""))+': ':'')
     +'<span>'+esc(r.summary||"")+'</span></div></div>'; });
  h+='</div>'+(rows.length>LG.n?'<div class="row" style="justify-content:center;margin-top:8px"><button class="btn" id="lgMore">Xem thêm ('+(rows.length-LG.n)+' dòng)</button></div>':'');
  return h; }
function bindLog(A){
  const re=()=>{ LG.n=200; render(); };
  $("#lgRe")?.addEventListener("click",()=>{ loadLogs(); if(LG.hm&&LG.hm!=="loading") LG.hm=null; render(); });
  $("#hmOpen")?.addEventListener("click",()=>{ LG.hmOpen=true; render(); }); $("#hmClose")?.addEventListener("click",()=>{ LG.hmOpen=false; render(); });
  $("#lgP")?.addEventListener("change",e=>{ LG.p=e.target.value; if(LG.p!=="custom") loadLogs(); render(); });
  $("#lgF")?.addEventListener("change",e=>{ LG.from=e.target.value; loadLogs(); render(); });
  $("#lgT")?.addEventListener("change",e=>{ LG.to=e.target.value; loadLogs(); render(); });
  $("#lgW")?.addEventListener("change",e=>{ LG.who=e.target.value; re(); });
  $("#lgA")?.addEventListener("change",e=>{ LG.act=e.target.value; re(); });
  let qt=null; $("#lgQ")?.addEventListener("input",e=>{ LG.q=e.target.value; clearTimeout(qt); qt=setTimeout(()=>{ re(); const i=$("#lgQ"); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } },350); });
  $("#lgMore")?.addEventListener("click",()=>{ LG.n+=300; render(); });
  A.querySelectorAll("[data-lgw]").forEach(r=>r.addEventListener("click",()=>{ LG.who=LG.who===r.dataset.lgw?"":r.dataset.lgw; re(); }));
  const OP={events:openEvent};
  A.querySelectorAll("[data-lgo]").forEach(a=>a.addEventListener("click",e=>{ e.preventDefault(); const [c,id]=a.dataset.lgo.split("|"); if(c==="job_tasks"){ vjOpen("viec/"+id); return; } if(c==="kq_months"){ location.hash="#kq-fb"; return; } const f=OP[c]; if(f) f(id); else toast("Mục này không mở chi tiết được"); }));
}
/* ---------- API cho đối tác (chỉ owner) ---------- */
const API_BASE=SB_URL+"/functions/v1/api/v1";
const API_RES={zones:"Vùng trồng (dữ liệu cũ)",tasks:"Công việc (dữ liệu cũ)",events:"Lịch công tác, sự kiện",leaves:"Lịch nghỉ (dữ liệu cũ)",daily:"Báo cáo ngày",units:"Công ty, khách hàng (dữ liệu cũ)",people:"Nhân sự",faqs:"Hỏi đáp (dữ liệu cũ)",supports:"Yêu cầu hỗ trợ (dữ liệu cũ)",contracts:"Hợp đồng, không có số tiền (dữ liệu cũ)",leads:"Nhu cầu khách hàng (che SĐT, email)",leads_write:"Gửi nhu cầu khách hàng (chỉ ghi)",farmbase_sync:"Đồng bộ FarmBase từ extension (chỉ ghi)"};
const API_W=["leads_write","farmbase_sync"];
let APIK=null, APIERR="";
async function callApiAdmin(body){
  try{ const {data}=await SB.auth.getSession(); const res=await fetch(SB_URL+"/functions/v1/api/admin",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+(data.session?.access_token||"")},body:JSON.stringify(body)});
    let j=null; try{ j=await res.json(); }catch(_){} return j||{error:"http_"+res.status}; }catch(e){ return {error:"Không kết nối được máy chủ"}; } }
async function loadApiKeys(){ const r=await callApiAdmin({action:"list"}); if(r.error){ APIERR=r.error==="owner_only"?"Chỉ owner quản lý API.":r.error; APIK=[]; } else { APIERR=""; APIK=r.keys||[]; } if(ui.view==="api") render(); }
function apiTime(x){ if(!x) return '<span class="sub">—</span>'; const d=new Date(x); return d.toLocaleDateString("vi-VN")+' '+String(d.getHours()).padStart(2,"0")+':'+String(d.getMinutes()).padStart(2,"0"); }
function apiState(k){ if(k.revoked_at) return '<span class="pill bad">Đã thu hồi</span>'; if(k.expires_at&&new Date(k.expires_at)<new Date()) return '<span class="pill warn">Hết hạn</span>'; return '<span class="pill good">Đang dùng</span>'; }
function vApi(){
  if(!isOwner()) return '<div class="alert bad">Chỉ owner quản lý API.</div>';
  if(APIK===null){ loadApiKeys(); return '<div class="empty">Đang tải danh sách khóa API…</div>'; }
  let h='<div class="row between"><div><h1>API cho đối tác</h1><div class="sub">Chỉ owner thấy trang này. Đối tác dùng khóa để <b>đọc</b> dữ liệu, không sửa được gì; riêng quyền "Gửi nhu cầu khách hàng" cho phép form, hệ thống khác thêm nhu cầu mới. API không bao giờ trả CCCD, sổ đỏ, số điện thoại, số tiền hợp đồng, link Drive.</div></div><div class="row"><button class="btn" id="apiRe">Tải lại</button><button class="btn pri" id="apiAdd">Tạo khóa mới</button></div></div>';
  if(APIERR) h+='<div class="alert bad" style="margin-top:8px">'+esc(APIERR)+'</div>';
  if(!APIK.length) h+='<div class="empty" style="margin-top:12px">Chưa có khóa nào. Bấm "Tạo khóa mới" để cấp cho một đối tác.</div>';
  else h+='<div class="tw panel" style="margin-top:12px"><table><thead><tr><th>Đối tác</th><th>Khóa</th><th>Quyền</th><th>Tạo</th><th>Hết hạn</th><th>Dùng gần nhất</th><th>Lượt gọi</th><th>Trạng thái</th><th></th></tr></thead><tbody>'
    +APIK.map(k=>'<tr><td><b>'+esc(k.name)+'</b></td><td class="mono">'+esc(k.prefix)+'…</td><td style="max-width:260px">'+(k.scopes||[]).map(s=>'<span class="pill" style="margin:1px">'+esc(API_RES[s]||s)+'</span>').join("")+'</td><td>'+apiTime(k.created_at)+'<div class="sub">'+esc(k.created_by||"")+'</div></td><td>'+(k.expires_at?apiTime(k.expires_at):'<span class="sub">Không hạn</span>')+'</td><td>'+apiTime(k.last_used_at)+(k.last_ip?'<div class="sub mono">'+esc(k.last_ip)+'</div>':'')+'</td><td>'+(k.use_count||0)+'</td><td>'+apiState(k)+'</td><td><div class="row" style="gap:4px;flex-wrap:nowrap">'
      +(k.revoked_at?'':'<button class="btn sm" data-apied="'+k.id+'">Sửa quyền</button><button class="btn sm" data-apirv="'+k.id+'">Thu hồi</button>')+'<button class="btn sm" data-apidel="'+k.id+'">Xóa</button></div></td></tr>').join("")+'</tbody></table></div>';
  const ex=API_BASE+"/zones?limit=100";
  const DOC="https://sfportal.github.io/bvi-dieu-hanh/api.html";
  h+='<div class="panel" style="margin-top:12px"><h2>Hướng dẫn gửi đối tác</h2>'
   +'<div class="sub">Trang hướng dẫn công khai (không chứa khóa), gửi link này cùng khóa cho đối tác:</div><div class="row" style="gap:6px;margin:4px 0 12px"><a class="mono" href="'+DOC+'" target="_blank" rel="noopener" style="flex:1;min-width:0;overflow-wrap:anywhere;color:var(--brand)">'+DOC+'</a><button class="btn sm" id="apiCpDoc">Sao chép link</button></div>'
   +'<div class="sub">Kết nối AI (MCP, dùng chung khóa, xem mục "Kết nối AI" trong trang hướng dẫn):</div><div class="row" style="gap:6px;margin:4px 0 12px"><code class="mono" style="flex:1;min-width:0;overflow-wrap:anywhere">'+esc(API_BASE.replace(/\/v1$/,"")+"/mcp")+'</code><button class="btn sm" id="apiCpMcp">Sao chép</button></div>'
   +'<div class="sub">Địa chỉ gốc:</div><div class="row" style="gap:6px;margin:4px 0 10px"><code class="mono" style="flex:1;min-width:0;overflow-wrap:anywhere">'+esc(API_BASE)+'</code><button class="btn sm" id="apiCpBase">Sao chép</button></div>'
   +'<div class="sub">Gửi khóa trong header <code>X-API-Key</code> (hoặc <code>Authorization: Bearer &lt;khóa&gt;</code>). Chỉ dùng GET.</div>'
   +'<div class="tw" style="margin-top:8px"><table><thead><tr><th>Đường dẫn</th><th>Dữ liệu</th></tr></thead><tbody>'
   +'<tr><td class="mono">GET /v1</td><td>Thông tin khóa và các loại dữ liệu được đọc</td></tr>'
   +Object.entries(API_RES).filter(([k])=>!API_W.includes(k)).map(([k,l])=>'<tr><td class="mono">GET /v1/'+k+'</td><td>'+esc(l)+'</td></tr>').join("")
   +'<tr><td class="mono">POST /v1/leads</td><td>Gửi nhu cầu khách hàng từ form, hệ thống khác (quyền "Gửi nhu cầu khách hàng")</td></tr>'
   +'<tr><td class="mono">POST /v1/farmbase-sync</td><td>Extension FarmBase gửi kết quả kiểm tra hồ sơ vùng (quyền "Đồng bộ FarmBase")</td></tr>'
   +'<tr><td class="mono">GET /v1/&lt;loại&gt;/&lt;id&gt;</td><td>Một bản ghi</td></tr></tbody></table></div>'
   +'<div class="sub" style="margin-top:8px">Tham số: <code>limit</code> (1 đến 1000, mặc định 500), <code>offset</code>, <code>updated_since</code> (ISO 8601, chỉ lấy bản ghi sửa từ thời điểm đó). Kết quả có <code>total</code> và <code>next_offset</code> để lấy trang tiếp. Tối đa 120 lượt mỗi phút cho mỗi khóa.</div>'
   +'<textarea id="apiEx" readonly rows="6" class="mono" style="width:100%;margin-top:8px">curl -H "X-API-Key: bvi_..." "'+esc(ex)+'"\n\n// JavaScript\nconst r = await fetch("'+esc(ex)+'", { headers: { "X-API-Key": "bvi_..." } });\nconst { data, total, next_offset } = await r.json();</textarea>'
   +'<div class="row" style="margin-top:6px"><button class="btn sm" id="apiCpEx">Sao chép ví dụ</button></div>'
   +'<div class="sub" style="margin-top:8px">Mã lỗi: 401 thiếu khóa, khóa sai, đã thu hồi hoặc hết hạn; 403 khóa không được đọc loại dữ liệu đó; 404 không có; 429 gọi quá nhanh.</div></div>';
  return fbsPanel()+h;
}
const API_PRESET=[["leads","Chỉ thu nhu cầu khách",["leads_write"]],["fb","Extension FarmBase",["farmbase_sync"]],["rep","Vùng, việc bản cũ",["zones","tasks","events"]],["none","Bỏ chọn hết",[]]];
function apiScopeBoxes(sel){ const box=(k,l)=>'<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-apis="'+k+'"'+(sel.includes(k)?" checked":"")+'> '+esc(l)+'</label>';
  return '<div class="row" style="flex-wrap:wrap;gap:6px;margin:6px 0">'+API_PRESET.map(([k,l])=>'<button type="button" class="btn sm" data-apip="'+k+'">'+l+'</button>').join("")+'</div>'
   +'<div class="sub" style="margin-top:6px">Ghi vào hệ thống</div><div class="row" style="flex-wrap:wrap;gap:6px 14px;margin-top:4px">'+box("leads_write","Gửi nhu cầu khách hàng (form, website, hệ thống khác thêm nhu cầu mới; không đọc được gì)")+box("farmbase_sync","Đồng bộ FarmBase từ extension (chỉ ghi khối FarmBase của vùng; không đọc được gì)")+'</div>'
   +'<div class="sub" style="margin-top:8px">Đọc dữ liệu</div><div class="row" style="flex-wrap:wrap;gap:6px 14px;margin-top:4px">'+Object.entries(API_RES).filter(([k])=>!API_W.includes(k)).map(([k,l])=>box(k,l)).join("")+'</div>'
   +'<div class="sub" id="apiSum" style="margin-top:6px"></div>'; }
function apiBindScopes(){ const L=$("#layer"); const sum=()=>{ const p=apiPicked(), r=p.filter(x=>!API_W.includes(x)); const e=$("#apiSum"); if(e) e.textContent=!p.length?"Chưa chọn quyền nào.":(p.includes("leads_write")?"Được gửi nhu cầu khách hàng. ":"")+(p.includes("farmbase_sync")?"Được đồng bộ FarmBase. ":"")+(r.length?"Được đọc "+r.length+" loại dữ liệu.":"Không đọc được dữ liệu nào."); };
  L.querySelectorAll("[data-apip]").forEach(b=>b.addEventListener("click",()=>{ const want=API_PRESET.find(x=>x[0]===b.dataset.apip)[2]; L.querySelectorAll("[data-apis]").forEach(x=>x.checked=want.includes(x.dataset.apis)); sum(); }));
  L.querySelectorAll("[data-apis]").forEach(x=>x.addEventListener("change",sum)); sum(); }
function apiPicked(){ return [...$("#layer").querySelectorAll("[data-apis]")].filter(x=>x.checked).map(x=>x.dataset.apis); }
function openApiNew(){
  showDrawer('<div class="dh"><div><h2>Tạo khóa API</h2><div class="sub">Khóa chỉ hiện một lần sau khi tạo. Hãy gửi cho đối tác qua kênh riêng.</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db">'
   +'<label>Tên đối tác hoặc mục đích<input id="apiN" maxlength="80" placeholder="Ví dụ: Yanning Hải Nam, đồng bộ báo cáo"></label>'
   +'<div style="margin-top:10px"><b>Quyền của khóa</b>'+apiScopeBoxes(["zones","tasks","events"])+'</div>'
   +'<label style="margin-top:10px">Thời hạn<select id="apiD"><option value="30">30 ngày</option><option value="90" selected>90 ngày</option><option value="365">1 năm</option><option value="0">Không hạn</option></select></label>'
   +'<div class="row" style="margin-top:14px"><button class="btn pri" id="apiGo">Tạo khóa</button><span class="sub" id="apiMsg"></span></div></div>');
  apiBindScopes();
  $("#apiGo").addEventListener("click",async()=>{ const b=$("#apiGo"); const name=$("#apiN").value.trim(), scopes=apiPicked();
    if(!name){ $("#apiMsg").textContent="Cần nhập tên"; return; } if(!scopes.length){ $("#apiMsg").textContent="Chọn ít nhất một quyền"; return; }
    b.disabled=true; $("#apiMsg").textContent="Đang tạo…"; const r=await callApiAdmin({action:"create",name,scopes,days:Number($("#apiD").value)});
    if(r.error){ b.disabled=false; $("#apiMsg").textContent=r.error; return; }
    APIK=null; loadApiKeys(); showApiKey(r.key,r.meta); });
}
function showApiKey(key,m){
  showDrawer('<div class="dh"><div><h2>Khóa API cho '+esc(m.name)+'</h2></div><button class="btn sm" data-close>Đóng</button></div><div class="db">'
   +'<div class="alert bad">Sao chép và lưu khóa ngay. Đóng cửa sổ này là không xem lại được. Mất khóa thì tạo khóa mới và thu hồi khóa cũ.</div>'
   +'<textarea id="apiKeyT" readonly rows="2" class="mono" style="width:100%;margin-top:10px">'+esc(key)+'</textarea>'
   +'<div class="row" style="margin-top:8px"><button class="btn pri" id="apiKeyC">Sao chép khóa</button></div>'
   +'<div class="sub" style="margin-top:10px">Địa chỉ gốc: <span class="mono">'+esc(API_BASE)+'</span></div></div>');
  $("#apiKeyC").addEventListener("click",()=>{ navigator.clipboard?.writeText(key).then(()=>toast("Đã sao chép khóa"),()=>{ $("#apiKeyT").select(); toast("Chọn và sao chép thủ công"); }); });
}
function openApiEdit(id){ const k=(APIK||[]).find(x=>x.id===id); if(!k) return;
  showDrawer('<div class="dh"><div><h2>Sửa quyền khóa</h2><div class="sub mono">'+esc(k.prefix)+'…</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db">'
   +'<label>Tên<input id="apiN" maxlength="80" value="'+esc(k.name)+'"></label><div style="margin-top:10px"><b>Quyền của khóa</b>'+apiScopeBoxes(k.scopes||[])+'</div>'
   +'<div class="row" style="margin-top:14px"><button class="btn pri" id="apiSave">Lưu</button><span class="sub" id="apiMsg"></span></div></div>');
  apiBindScopes();
  $("#apiSave").addEventListener("click",async()=>{ const scopes=apiPicked(); if(!scopes.length){ $("#apiMsg").textContent="Chọn ít nhất một quyền"; return; }
    $("#apiMsg").textContent="Đang lưu…"; const r=await callApiAdmin({action:"update",id,name:$("#apiN").value.trim(),scopes}); if(r.error){ $("#apiMsg").textContent=r.error; return; }
    closeDrawer(); toast("Đã lưu"); loadApiKeys(); });
}
function bindApi(A){ bindFbs(A);
  $("#apiAdd")?.addEventListener("click",openApiNew);
  $("#apiRe")?.addEventListener("click",()=>{ APIK=null; render(); });
  const cp=t=>navigator.clipboard?.writeText(t).then(()=>toast("Đã sao chép"),()=>toast("Chọn và sao chép thủ công"));
  $("#apiCpBase")?.addEventListener("click",()=>cp(API_BASE)); $("#apiCpMcp")?.addEventListener("click",()=>cp(API_BASE.replace(/\/v1$/,"")+"/mcp")); $("#apiCpDoc")?.addEventListener("click",()=>cp("https://sfportal.github.io/bvi-dieu-hanh/api.html")); $("#apiCpEx")?.addEventListener("click",()=>cp($("#apiEx").value));
  A.querySelectorAll("[data-apied]").forEach(b=>b.addEventListener("click",()=>openApiEdit(b.dataset.apied)));
  const twice=(b,label,fn)=>b.addEventListener("click",async()=>{ if(b.dataset.arm!=="1"){ b.dataset.arm="1"; b.textContent=label; b.classList.add("bad"); setTimeout(()=>{ if(b.isConnected){ b.dataset.arm=""; render(); } },4000); return; } b.disabled=true; await fn(); });
  A.querySelectorAll("[data-apirv]").forEach(b=>twice(b,"Bấm lần nữa để thu hồi",async()=>{ const r=await callApiAdmin({action:"revoke",id:b.dataset.apirv}); toast(r.error||"Đã thu hồi, khóa không dùng được nữa"); loadApiKeys(); }));
  A.querySelectorAll("[data-apidel]").forEach(b=>twice(b,"Bấm lần nữa để xóa",async()=>{ const r=await callApiAdmin({action:"delete",id:b.dataset.apidel}); toast(r.error||"Đã xóa khóa"); loadApiKeys(); }));
}
/* ---------- Đồng bộ một chiều từ extension FarmBase (chỉ owner): extension gửi 12 tiêu chí hồ sơ vùng, app lưu ở z.fbId, z.fbs ---------- */
const FB12=["Thiếu địa chỉ","Thiếu thị trường","Thiếu tiêu chuẩn áp dụng","Chưa chọn nông dân đại diện","Thiếu ảnh bảng tên vùng trồng","Thiếu ảnh flycam","Thiếu ảnh kho thuốc","Thiếu ảnh quy trình thu hoạch","Thiếu ảnh bẫy côn trùng","DN thiếu CCCD mặt trước","DN thiếu CCCD mặt sau","DN thiếu giấy phép kinh doanh"];
const FBS_OLD=14; // ngày
let FBS=null, FBSERR="";
function fbDays(iso){ return iso?Math.floor((Date.now()-new Date(iso))/864e5):null; }
function fbWhen(iso){ if(!iso) return "—"; const d=new Date(iso), p=n=>String(n).padStart(2,"0"); return p(d.getDate())+"/"+p(d.getMonth()+1)+" "+p(d.getHours())+":"+p(d.getMinutes()); }
// trạng thái đồng bộ của một vùng: none (chưa ghép), old (quá 14 ngày), ok
function fbsState(z){ const f=z?.fbs; if(!z?.fbId||!f) return "none"; return fbDays(f.syncedAt)>FBS_OLD?"old":"ok"; }
async function loadFbs(){ const r=await callApiAdmin({action:"fb_status"}); if(r.error){ FBSERR=String(r.error); FBS={}; } else { FBSERR=""; FBS=r.last||{}; } if(ui.view==="api") render(); }
function fbsPanel(){ if(!isOwner()) return "";
  if(FBS===null){ loadFbs(); return '<div class="panel" style="margin-bottom:12px"><h2>Extension FarmBase (dự phòng)</h2><div class="sub">Đang tải…</div></div>'; }
  const zs=Object.values(S.zones).filter(z=>z.active!==false), n=zs.length, paired=zs.filter(z=>z.fbId).length, old=zs.filter(z=>fbsState(z)==="old").length;
  const zk=new Set(Object.values(S.zones).filter(z=>!z.fbId).map(z=>zkey(z.name))), c=FBS.counts||{};
  const L=(FBS.unmatched||[]).slice().sort((a,b)=>(zk.has(zkey(b.name))-zk.has(zkey(a.name)))||String(a.name||"").localeCompare(String(b.name||""),"vi")); // vùng trùng tên với app lên đầu
  let h='<div class="panel" style="margin-bottom:12px"><h2>Extension FarmBase (dự phòng)</h2><div class="sub">Vùng đơn vị tự lấy số liệu từ FarmBase mỗi giờ, không cần extension. Chỉ dùng extension khi kết nối đó lỗi. Không dùng nữa thì tắt lịch trong extension và thu hồi khóa có quyền "Đồng bộ FarmBase".</div>';
  if(FBSERR) h+='<div class="alert bad" style="margin-top:8px">'+esc(FBSERR)+'</div>';
  h+='<div class="row" style="gap:6px 16px;flex-wrap:wrap;margin-top:8px"><span>Extension gửi lần cuối: <b>'+(FBS.syncedAt?fbWhen(FBS.syncedAt):"chưa có")+'</b>'+(FBS.ranAt?' <span class="sub">(dữ liệu lấy lúc '+fbWhen(FBS.ranAt)+')</span>':'')+'</span>'
   +(FBS.sent?'<span>Gửi '+FBS.sent+' vùng: cập nhật '+(c.updated||0)+', giữ nguyên '+(c.same||0)+(c.old?', bỏ qua bản cũ '+c.old:'')+'</span>':'')
   +'<span>Xem ở trang <a href="#vung-fb" style="color:var(--brand)">Vùng đơn vị</a></span><button class="btn sm" id="fbsRe">Tải lại</button></div>';
  if(L.length){ const zopts=Object.entries(S.zones).filter(([,z])=>z.active!==false&&!z.fbId).sort((a,b)=>(a[1].name||"").localeCompare(b[1].name||"","vi"));
    h+='<details style="margin-top:8px"'+(ui.fbsOpen?" open":"")+' id="fbsDet"><summary style="cursor:pointer"><b>'+L.length+' vùng FarmBase chưa ghép</b> <span class="sub">chọn vùng tương ứng trên app, lần đồng bộ sau tự khớp</span></summary><div style="display:grid;gap:6px;margin-top:6px">'
     +L.slice(0,300).map(r=>'<div style="border:1px solid var(--line);border-radius:8px;padding:6px 8px;min-width:0"><div style="overflow-wrap:anywhere"><b>'+esc(r.name||r.id)+'</b> <span class="sub">'+esc([r.code,r.ward,r.province,r.vendor].filter(Boolean).join(" · "))+' · thiếu '+(r.missing||0)+'/12</span></div>'
       +'<div class="row" style="gap:6px;flex-wrap:nowrap;margin-top:4px"><select data-fbsz="'+esc(r.id)+'" style="flex:1;min-width:0"><option value="">Chọn vùng trên app…</option>'+zopts.map(([k,z])=>'<option value="'+esc(k)+'"'+(zkey(z.name)===zkey(r.name)?" selected":"")+'>'+esc(z.name)+(z.ward?' · '+esc(z.ward):'')+'</option>').join("")+'</select><button class="btn sm" data-fbsp="'+esc(r.id)+'">Ghép</button></div></div>').join("")
     +(L.length>300?'<div class="sub">Còn '+(L.length-300)+' vùng, ghép xong đợt này rồi tải lại.</div>':'')+'</div></details>'; }
  return h+'</div>'; }
function bindFbs(A){
  $("#fbsRe")?.addEventListener("click",()=>{ FBS=null; render(); });
  $("#fbsDet")?.addEventListener("toggle",e=>{ ui.fbsOpen=e.target.open; });
  A.querySelectorAll("[data-fbsp]").forEach(b=>b.addEventListener("click",async()=>{ const id=b.dataset.fbsp, sel=A.querySelector('[data-fbsz="'+CSS.escape(id)+'"]'), zone=sel?.value;
    if(!zone){ toast("Chọn vùng trên app trước"); return; } b.disabled=true;
    const r=await callApiAdmin({action:"fb_pair",fbId:id,zone}); if(r.error){ b.disabled=false; toast(r.error); return; }
    toast("Đã ghép với "+(S.zones[zone]?.name||zone)); FBS=null; render(); })); }

/* ---------- Trang "Vùng đơn vị": mọi vùng FarmBase đồng bộ từ extension (owner, quản lý xem) ---------- */
const FB_STL={ACTIVE:["Đang hoạt động","good"],PENDING:["Chờ duyệt","warn"],INACTIVE:["Đã ngừng",""]};
const FB_DP=[["fNoId","Nông hộ thiếu số CCCD","NH: số CCCD"],["fNoImg","Nông hộ thiếu ảnh CCCD","NH: ảnh CCCD"],["pNoImg","Lô thiếu ảnh sổ đỏ","Lô: ảnh sổ đỏ"],["pNoPage","Lô thiếu số tờ bản đồ","Lô: số tờ"],["pNoPlot","Lô thiếu số thửa","Lô: số thửa"],["pNoTrees","Lô thiếu số cây","Lô: số cây"],["pNoArea","Lô thiếu diện tích","Lô: diện tích"],["pZero","Lô diện tích bằng 0","Lô: DT = 0"],["dup","Trùng tờ, thửa trong vùng","Trùng thửa"]];
// mở một việc trong tab Công việc đơn vị (từ chi tiết vùng, lịch vùng)
window.vjOpen=p=>{ if(!window.JobsUI) return; JobsUI.pending=p; if(typeof closeDrawer==="function") closeDrawer(); if(location.hash==="#viec-fb"){ JobsUI.pending=""; JobsUI.go(p); } else location.hash="#viec-fb"; };
const canJobs=()=>!!PROFILE&&["owner","manager","staff"].includes(PROFILE.role);
// Trang Điều hành (dh-ui.js): tuần này, việc lớn, mã vùng trồng, sales
function vDh(){ return canJobs()?'<div id="dhRoot"></div>':'<div class="empty">Tài khoản này chưa xem được trang Điều hành.</div>'; }
function bindDh(){ const el=document.getElementById("dhRoot"); if(el&&window.DhUI) DhUI.mount(el,dhOpt()); }
const dhOpt=()=>({ro:REAL?vaMsg():"",sb:SB,url:SB_URL,key:SB_KEY,me:PROFILE,org:PROFILE.org_id||"bvi",claims:()=>RAW.claims,daily:()=>RAW.daily,goals:()=>RAW.goals,links:()=>RAW.goal_links,notes:()=>RAW.opp_notes,put,del,people:()=>S.people,reps:()=>REPS,upd,editClaim:clEdit,openJob:id=>vjOpen("viec/"+id)});
function vJobs(){ return '<div id="vjRoot"></div>'; }
// tab Kết quả tháng đơn vị (kq-ui.js)
function vKq(){ return '<div id="kqRoot"></div>'; }
// Hôm nay ở công ty: ai không lên công ty (tự báo, nghỉ phép, công tác, báo cáo hôm trước) và lịch hôm nay. Lưu tự báo ở docs col "away", id <ngày>_<người>.
const AWAY_MAX=10; // báo trước ít nhất 1 ngày, đặt trước tối đa 10 ngày; owner, quản lý báo giúp người khác, cả trong ngày
const AWAY_K=[["thucdia","Đi thực địa"],["sukien","Sự kiện, hội thảo"],["hop","Họp, làm việc bên ngoài"],["nghi","Nghỉ"],["online","Làm online"],["khac","Khác"]];
window.kqToday=function(){ if(typeof S==="undefined"||!S.people) return ""; const d=todayStr(), A=RAW.away||{};
  const ps=Object.entries(S.people).filter(([k])=>isReporter(k)).sort((a,b)=>(a[1].order||99)-(b[1].order||99));
  const evs=Object.entries(S.events||{}).filter(([,e])=>e.date===d&&e.status!=="cancel").sort((a,b)=>(a[1].time||"").localeCompare(b[1].time||""));
  const out=[], inn=[];
  ps.forEach(([k,p])=>{ const a=A[d+"_"+k]; let r=null;
    if(a) r={t:(AWAY_K.find(x=>x[0]===a.kind)||[,"Khác"])[1]+(a.note?": "+a.note:""),src:a.byId&&a.byId!==a.person?(a.by||"quản lý")+" báo giúp":"tự báo"};
    else if(onLeave(k,d)) r={t:"Nghỉ phép",src:"đơn nghỉ"};
    else { const e=evs.find(([,e])=>(e.people||[]).includes(k)); if(e) r={t:(EKIND[e[1].kind]||"Lịch")+": "+(e[1].title||"")+(e[1].place?" ("+e[1].place+")":""),src:"lịch công tác"};
      else { const w=repWhere(k,d); if(w&&w.c) r={t:w.txt,src:w.src||""}; } }
    (r?out:inn).push([k,p,r]); });
  const up=Object.entries(A).filter(([,a])=>a.date>d&&a.date<=addDays(d,AWAY_MAX)).sort((a,b)=>(a[1].date+pname(a[1].person)).localeCompare(b[1].date+pname(b[1].person)));
  const who=a=>a.byId&&a.byId!==a.person?" · "+esc(a.by||"quản lý")+" báo giúp":"";
  return '<div class="card"><div class="row" style="justify-content:space-between"><b>Hôm nay ở công ty · '+dmy(d)+'</b>'+(me||userCan?'<button class="kbtn" id="kqAway">Báo vắng, nghỉ</button>':'')+'</div>'
   +(out.length?out.map(([k,p,r])=>'<div class="bl info"><b>'+esc(p.name)+':</b> '+esc(r.t)+(r.src?' <span class="sub">('+esc(r.src)+')</span>':'')+'</div>').join(""):'<div class="sub" style="margin-top:6px">Hôm nay chưa ai báo vắng, mọi người làm ở công ty.</div>')
   +(inn.length?'<div class="sub" style="margin-top:6px">Ở công ty hoặc chưa báo: '+inn.map(([,p])=>esc(p.name)).join(", ")+'</div>':'')
   +(evs.length?'<div style="margin-top:8px"><b style="font-size:13px">Lịch hôm nay</b>'+evs.map(([,e])=>'<div class="sub">'+esc((e.time?e.time+" · ":"")+(EKIND[e.kind]||"")+": "+(e.title||"")+(e.place?" · "+e.place:"")+((e.people||[]).length?" · "+(e.people||[]).map(pname).filter(Boolean).join(", "):""))+'</div>').join("")+'</div>':'')
   +(up.length?'<div style="margin-top:8px"><b style="font-size:13px">Sắp vắng ('+AWAY_MAX+' ngày tới)</b>'+up.map(([id,a])=>'<div class="sub">'+dmy(a.date)+' · <b>'+esc(pname(a.person)||"")+'</b>: '+esc((AWAY_K.find(x=>x[0]===a.kind)||[,"Khác"])[1]+(a.note?": "+a.note:""))+who(a)+((a.person===me||userCan)?' <button class="kbtn" data-awx="'+esc(id)+'" style="padding:1px 8px;font-size:12px">Xóa</button>':'')+'</div>').join("")+'</div>':'')
   +awayTimeline()
   +'<div class="sub" style="margin-top:6px">Không lên công ty (đi thực địa, sự kiện, nghỉ) thì báo trước ít nhất 1 ngày, đặt trước tối đa '+AWAY_MAX+' ngày. Việc đột xuất trong ngày nhờ owner, quản lý báo giúp.</div></div>'; };
// Lịch vắng theo timeline: mỗi người một hàng, 3 ngày trước đến 10 ngày tới. Nguồn: báo vắng (docs away), đơn nghỉ, lịch công tác.
const AW_C={thucdia:"#2f7d4f",sukien:"#7a4fb3",hop:"#2c6aa8",nghi:"#d6483b",online:"#1f7a7a",khac:"#8a8f98",phep:"#c0532d",lich:"#b7791f"};
function awayTimeline(){ const t=todayStr(), A=RAW.away||{}, days=[]; for(let i=-3;i<=AWAY_MAX;i++) days.push(addDays(t,i));
  const ps=Object.entries(S.people||{}).filter(([k])=>isReporter(k)).sort((a,b)=>(a[1].order||99)-(b[1].order||99));
  const cell=(k,d)=>{ const a=A[d+"_"+k]; if(a) return [a.kind in AW_C?a.kind:"khac",awayLab(a)+(a.note?": "+a.note:"")];
    if(onLeave(k,d)) return ["phep","Nghỉ phép"]; const e=Object.values(S.events||{}).find(e=>e.date===d&&e.status!=="cancel"&&(e.people||[]).includes(k)); if(e) return ["lich",(EKIND[e.kind]||"Lịch")+": "+(e.title||"")]; return null; };
  const wd=d=>["CN","T2","T3","T4","T5","T6","T7"][new Date(d+"T00:00:00").getDay()];
  const used=new Set();
  const rows=ps.map(([k,p])=>'<tr><th class="awn">'+esc(p.name)+'</th>'+days.map(d=>{ const c=cell(k,d); if(c) used.add(c[0]); return '<td class="'+(d===t?"awt":"")+'">'+(c?'<i style="background:'+AW_C[c[0]]+'" title="'+esc(dmy(d)+" · "+c[1])+'"></i>':'')+'</td>'; }).join("")+'</tr>').join("");
  const lg=[...AWAY_K.map(([k,l])=>[k,l]),["phep","Nghỉ phép (đơn)"],["lich","Lịch công tác"]].filter(([k])=>used.has(k));
  return '<div style="margin-top:12px"><b style="font-size:13px">Lịch vắng theo người</b> <span class="sub">3 ngày trước đến '+AWAY_MAX+' ngày tới, rê chuột hoặc chạm để xem lý do</span>'
   +'<div class="awtl"><table><thead><tr><th class="awn"></th>'+days.map(d=>'<th class="'+(d===t?"awt":"")+'">'+wd(d)+'<br>'+d.slice(8)+'</th>').join("")+'</tr></thead><tbody>'+rows+'</tbody></table></div>'
   +(lg.length?'<div class="sub" style="display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:4px">'+lg.map(([k,l])=>'<span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:'+AW_C[k]+';margin-right:4px"></i>'+esc(l)+'</span>').join("")+'</div>':'<div class="sub">Chưa ai có lịch vắng trong thời gian này.</div>')+'</div>'; }
// Khách hàng, lead, đối tác nhân sự đang giữ: ghi nhận doanh thu bán hàng, thưởng giới thiệu. Bảo lưu 45 ngày. Lưu ở docs col "claims".
const CL_DAYS=45, CL_T=[["khach","Khách hàng"],["lead","Lead"],["doitac","Đối tác"]], CL_R=[["doanhthu","Doanh thu bán hàng"],["gioithieu","Thưởng giới thiệu"]];
const clNorm=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/\s+/g," ").trim();
const clLeft=c=>Math.ceil((new Date((c.until||"")+"T23:59:59")-new Date())/864e5);
window.kqClaims=function(){ if(typeof S==="undefined"||!S.people) return ""; const C=Object.entries(RAW.claims||{}).sort((a,b)=>(b[1].at||"").localeCompare(a[1].at||""));
  const act=C.filter(([,c])=>clLeft(c)>0), old=C.filter(([,c])=>clLeft(c)<=0).slice(0,10);
  const row=([id,c])=>{ const L=clLeft(c), mine=c.person===me; return '<div class="bl '+(L>0?(L<=7?"":"info"):"")+'" style="'+(L>0?'':'opacity:.6')+'"><b>'+esc(c.name)+'</b> <span class="sub">'+esc((CL_T.find(x=>x[0]===c.type)||[,""])[1])+(c.svc?" · "+esc(c.svc):"")+' · '+esc((CL_R.find(x=>x[0]===c.rec)||[,""])[1])+'</span>'
    +'<div>'+esc(pname(c.person)||c.by||"")+(c.byId&&c.byId!==c.person&&c.by?' <span class="sub">('+esc(c.by)+' ghi giúp)</span>':'')+' giữ từ '+dmy(c.from)+' · '+(L>0?'còn '+L+' ngày (đến '+dmy(c.until)+')':'hết bảo lưu '+dmy(c.until))+(c.note?' · '+esc(c.note):'')
    +((mine||userCan)?' <button class="kbtn" data-cle="'+esc(id)+'" style="padding:2px 8px;font-size:12px">Sửa</button>':'')+'</div></div>'; };
  return '<div class="card"><div class="row" style="justify-content:space-between"><b>Khách hàng, lead, đối tác đang giữ</b>'+(me?'<button class="kbtn" id="kqClaim">+ Ghi nhận khách đang giữ</button>':'')+'</div>'
   +'<div class="sub">Ghi tên khách, lead, đối tác bạn đang chăm sóc hoặc giới thiệu để được tính doanh thu bán hàng, thưởng giới thiệu. Bảo lưu '+CL_DAYS+' ngày kể từ ngày ghi, quá hạn chưa chốt thì người khác được nhận. Không ghi số điện thoại, CCCD.</div>'
   +(act.length?act.map(row).join(""):'<div class="sub" style="margin-top:6px">Chưa có ai ghi nhận.</div>')
   +(old.length?'<details style="margin-top:6px"><summary class="sub">Đã hết bảo lưu ('+old.length+')</summary>'+old.map(row).join("")+'</details>':'')+'</div>'; };
function clEdit(id){ const c=id?(RAW.claims||{})[id]:null, t=todayStr(); const nid=id||(t+"_"+(me||"x")+"_"+Math.random().toString(36).slice(2,7));
  showDrawer('<div class="dh"><div style="min-width:0"><h2>'+(c?'Sửa ghi nhận':'Ghi nhận khách đang giữ')+'</h2><div class="sub">Bảo lưu '+CL_DAYS+' ngày kể từ ngày ghi</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db">'
   +(userCan?'<label style="display:block;margin-bottom:8px">Người giữ khách<select id="clP" style="width:100%">'+Object.entries(S.people||{}).filter(([k])=>isReporter(k)).sort((a,b)=>(a[1].order||99)-(b[1].order||99)).map(([k,p])=>'<option value="'+esc(k)+'"'+(k===(c?.person||me)?" selected":"")+'>'+esc(p.name)+'</option>').join("")+'</select></label>':'')
   +'<label>Tên khách hàng, lead, đối tác<input id="clN" maxlength="160" value="'+esc(c?.name||"")+'" style="width:100%" placeholder="Ví dụ: HTX Nông nghiệp Ea Kiết"></label><div id="clDup" class="sub" style="color:var(--bad)"></div>'
   +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><label>Loại<select id="clT" style="width:100%">'+CL_T.map(([k,l])=>'<option value="'+k+'"'+(c?.type===k?" selected":"")+'>'+l+'</option>').join("")+'</select></label>'
   +'<label>Ghi nhận<select id="clR" style="width:100%">'+CL_R.map(([k,l])=>'<option value="'+k+'"'+(c?.rec===k?" selected":"")+'>'+l+'</option>').join("")+'</select></label></div>'
   +'<label style="display:block;margin-top:8px">Dịch vụ<input id="clS" maxlength="80" value="'+esc(c?.svc||"")+'" style="width:100%" placeholder="Mã vùng trồng, truy xuất nguồn gốc, cơ sở đóng gói…"></label>'
   +'<label style="display:block;margin-top:8px">Ghi chú<input id="clO" maxlength="300" value="'+esc(c?.note||"")+'" style="width:100%" placeholder="Đã gặp, đã gửi báo giá, ai giới thiệu…"></label>'
   +(c&&userCan?'<label style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" id="clX" style="width:auto"> Gia hạn thêm '+CL_DAYS+' ngày từ hôm nay</label>':'')
   +'<div class="row" style="gap:6px;margin-top:10px"><button class="btn pri" id="clSv">Lưu</button>'+(c?'<button class="btn" id="clDel">Xóa</button>':'')+'</div></div>');
  const dup=()=>{ const n=clNorm($("#clN").value); const h=n&&Object.entries(RAW.claims||{}).find(([k,x])=>k!==id&&clLeft(x)>0&&clNorm(x.name)===n); $("#clDup").textContent=h?"Đang có "+(pname(h[1].person)||"người khác")+" giữ khách này đến "+dmy(h[1].until)+". Trao đổi với quản lý trước khi ghi.":""; return h; };
  $("#clN").addEventListener("input",dup); dup();
  $("#clSv").onclick=async()=>{ const name=$("#clN").value.trim(); if(!name){ toast("Nhập tên khách"); return; } if(dup()&&!userCan){ toast("Khách đang có người giữ, báo quản lý"); return; }
    const from=c&&!($("#clX")||{}).checked?c.from:t; const d={...(c||{}),name,type:$("#clT").value,rec:$("#clR").value,svc:$("#clS").value.trim(),note:$("#clO").value.trim(),person:(userCan&&$("#clP")?$("#clP").value:null)||c?.person||me,by:c?.by||viewerName,byId:c?.byId||me||null,from,until:addDays(from,CL_DAYS),at:c?.at||new Date().toISOString(),title:"Giữ khách: "+name};
    if(await put("claims",nid,d)){ toast("Đã lưu"); closeDrawer(); if(window.KqUI&&KqUI.redraw) KqUI.redraw(); } };
  $("#clDel")?.addEventListener("click",async e=>{ const bt=e.currentTarget; if(!bt.dataset.ok){ bt.dataset.ok="1"; bt.textContent="Bấm lần nữa để xóa"; return; } if(await del("claims",id)){ toast("Đã xóa"); closeDrawer(); if(window.KqUI&&KqUI.redraw) KqUI.redraw(); } }); }
window.kqTodayBind=function(root){ root.querySelectorAll(".awtl i[title]").forEach(i=>i.onclick=()=>toast(i.title)); root.querySelector("#kqClaim")?.addEventListener("click",()=>clEdit(null)); root.querySelectorAll("[data-cle]").forEach(b=>b.onclick=()=>clEdit(b.dataset.cle)); root.querySelectorAll("[data-awx]").forEach(x=>x.onclick=async()=>{ if(!x.dataset.ok){ x.dataset.ok="1"; x.textContent="Bấm lần nữa"; return; } if(await del("away",x.dataset.awx)){ toast("Đã xóa"); x.parentElement.remove(); if(window.KqUI&&KqUI.redraw) KqUI.redraw(); } });
  const b=root.querySelector("#kqAway"); if(!b) return; b.onclick=()=>awayEdit(); };
function awayEdit(){ const t=todayStr(), mn=userCan?addDays(t,-7):addDays(t,1), mx=addDays(t,AWAY_MAX);
  const ps=Object.entries(S.people||{}).filter(([k])=>isReporter(k)).sort((a,b)=>(a[1].order||99)-(b[1].order||99));
  const p0=me||(ps[0]||[])[0]||"", d0=userCan?t:mn;
  showDrawer('<div class="dh"><div style="min-width:0"><h2>Báo vắng, nghỉ</h2><div class="sub">Báo trước ít nhất 1 ngày, đặt trước tối đa '+AWAY_MAX+' ngày'+(userCan?'. Owner, quản lý báo giúp được cả trong ngày':'')+'</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db">'
   +(userCan?'<label>Người vắng<select id="awP" style="width:100%">'+ps.map(([k,p])=>'<option value="'+esc(k)+'"'+(k===p0?" selected":"")+'>'+esc(p.name)+'</option>').join("")+'</select></label>':'')
   +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><label>Từ ngày<input type="date" id="awF" min="'+mn+'" max="'+mx+'" value="'+d0+'" style="width:100%"></label><label>Đến ngày<input type="date" id="awT" min="'+mn+'" max="'+mx+'" value="'+d0+'" style="width:100%"></label></div>'
   +'<label style="display:block;margin-top:8px">Lý do<select id="awK" style="width:100%">'+AWAY_K.map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join("")+'</select></label>'
   +'<label style="display:block;margin-top:8px">Ghi chú (đi đâu, làm gì, mấy giờ về)<input id="awN" maxlength="200" style="width:100%" placeholder="Ví dụ: Xã Ea Kiết, họp dân ký hồ sơ"></label>'
   +'<div id="awE" class="sub" style="color:var(--bad);margin-top:6px"></div>'
   +'<div class="row" style="gap:6px;margin-top:10px"><button class="btn pri" id="awS">Lưu</button></div></div>');
  $("#awF").addEventListener("change",()=>{ if($("#awT").value<$("#awF").value) $("#awT").value=$("#awF").value; });
  $("#awS").onclick=async()=>{ const f=$("#awF").value, to=$("#awT").value||f, who=userCan?$("#awP").value:me, E=$("#awE");
    if(!who){ E.textContent="Tài khoản chưa gắn với nhân sự."; return; }
    if(!f||f<mn||to>mx||to<f){ E.textContent=userCan?"Chọn ngày trong khoảng "+dmy(mn)+" đến "+dmy(mx)+".":"Báo trước ít nhất 1 ngày (từ "+dmy(mn)+") và tối đa "+AWAY_MAX+" ngày (đến "+dmy(mx)+"). Việc đột xuất hôm nay nhờ owner, quản lý báo giúp."; return; }
    const kind=$("#awK").value, note=$("#awN").value.trim().slice(0,200), at=new Date().toISOString(); let n=0;
    for(let d=f; d<=to; d=addDays(d,1)){ if(await put("away",d+"_"+who,{title:"Không lên công ty "+dmy(d)+" · "+(pname(who)||""),date:d,person:who,kind,note,at,by:viewerName,byId:me||null})) n++; }
    if(n){ toast("Đã báo "+n+" ngày"); closeDrawer(); if(window.KqUI&&KqUI.redraw) KqUI.redraw(); } }; }
// Ô gọn dưới mô phỏng công ty (trang Kết quả tháng đơn vị): bấm để xem đầy đủ trong khung bên phải.
const awayLab=a=>(AWAY_K.find(x=>x[0]===a.kind)||[,"Khác"])[1];
window.kqTodayMini=function(){ if(typeof S==="undefined"||!S.people) return ""; const d=todayStr(), A=RAW.away||{};
  const ps=Object.entries(S.people).filter(([k])=>isReporter(k)); const out=[];
  ps.forEach(([k,p])=>{ const a=A[d+"_"+k]; let t=null; if(a) t=awayLab(a); else if(onLeave(k,d)) t="Nghỉ phép"; else { const e=Object.values(S.events||{}).find(e=>e.date===d&&e.status!=="cancel"&&(e.people||[]).includes(k)); if(e) t=EKIND[e.kind]||"Lịch"; else { const w=repWhere(k,d); if(w&&w.c) t=w.txt; } } if(t) out.push([p.name,t]); });
  const up=Object.values(A).filter(a=>a.date>d&&a.date<=addDays(d,AWAY_MAX)).length;
  return '<div class="tile" data-tile="today" role="button" tabindex="0"><div class="tt"><span>Hôm nay ở công ty</span><span class="more">Xem đủ ›</span></div><div class="tn">'+(ps.length-out.length)+'<small>/'+ps.length+' ở công ty</small></div>'
   +(out.length?out.slice(0,3).map(([n,t])=>'<div class="tl"><b>'+esc(n)+'</b> · '+esc(String(t).slice(0,40))+'</div>').join("")+(out.length>3?'<div class="tl sub">và '+(out.length-3)+' người khác</div>':''):'<div class="tl sub">Chưa ai báo vắng hôm nay</div>')
   +(up?'<div class="tl sub">Sắp vắng: '+up+' ngày công trong '+AWAY_MAX+' ngày tới</div>':'')
   +((me||userCan)?'<button class="kbtn sm" id="kqAway">Báo vắng, nghỉ</button>':'')+'</div>'; };
window.kqClaimsMini=function(){ if(typeof S==="undefined"||!S.people) return ""; const act=Object.values(RAW.claims||{}).filter(c=>clLeft(c)>0).sort((a,b)=>(b.at||"").localeCompare(a.at||""));
  const soon=act.filter(c=>clLeft(c)<=7).length;
  return '<div class="tile" data-tile="claims" role="button" tabindex="0"><div class="tt"><span>Khách, lead, đối tác đang giữ</span><span class="more">Xem đủ ›</span></div><div class="tn">'+act.length+'<small> đang giữ</small></div>'
   +(act.length?act.slice(0,3).map(c=>'<div class="tl"><b>'+esc(c.name)+'</b> · '+esc(pname(c.person)||"")+' · còn '+clLeft(c)+' ngày</div>').join(""):'<div class="tl sub">Chưa ai ghi nhận. Bảo lưu '+CL_DAYS+' ngày.</div>')
   +(soon?'<div class="tl" style="color:var(--warn)">'+soon+' khách sắp hết bảo lưu (≤ 7 ngày)</div>':'')
   +(me||userCan?'<button class="kbtn sm" id="kqClaim">+ Ghi nhận khách</button>':'')+'</div>'; };
window.kqTileOpen=function(kind){ if(kind==="claims"&&navOk("khach-giu")){ location.hash="#khach-giu"; return; } const h=kind==="today"?kqToday():kqClaims(); showDrawer('<div class="dh"><div style="min-width:0"><h2>'+(kind==="today"?"Hôm nay ở công ty":"Khách, lead, đối tác đang giữ")+'</h2></div><button class="btn sm" data-close>Đóng</button></div><div class="db kq kqfull">'+h+'</div>'); kqTodayBind(document.querySelector("#layer .drawer")); };
/* ---------- Tab Khách đang giữ (#khach-giu, nhóm Đơn vị): mọi tài khoản xem ai đang follow khách, lead, đối tác nào, ghi nhận hoa hồng gì, bảo lưu đến ngày nào. Dữ liệu docs col "claims". ---------- */
let CLF={p:"",st:"act",t:"",r:""};
const clSt=c=>{ const L=clLeft(c); return L<=0?"old":L<=7?"soon":"act"; };
function vClaimsPage(){ if(typeof S==="undefined"||!S.people) return "";
  const C=Object.entries(RAW.claims||{});
  const act=C.filter(([,c])=>clLeft(c)>0), soon=act.filter(([,c])=>clLeft(c)<=7);
  const by={}; act.forEach(([,c])=>{ const k=c.person||""; const o=by[k]||(by[k]={n:0,dt:0,gt:0,soon:0}); o.n++; c.rec==="gioithieu"?o.gt++:o.dt++; if(clLeft(c)<=7) o.soon++; });
  const lab=(L,k)=>(L.find(x=>x[0]===k)||[,""])[1];
  const L=C.filter(([,c])=>{ const st=clSt(c); return (!CLF.p||c.person===CLF.p)&&(!CLF.t||c.type===CLF.t)&&(!CLF.r||c.rec===CLF.r)&&(CLF.st==="all"||(CLF.st==="act"?st!=="old":st===CLF.st)); })
   .sort((a,b)=>{ const x=clLeft(a[1]),y=clLeft(b[1]); return (x>0&&y>0)?x-y:(y>0)-(x>0)||(b[1].until||"").localeCompare(a[1].until||""); });
  const sel=(id,v,opts)=>'<select id="'+id+'">'+opts.map(([k,l])=>'<option value="'+esc(k)+'"'+(k===v?" selected":"")+'>'+esc(l)+'</option>').join("")+'</select>';
  const ppl=Object.entries(S.people||{}).filter(([k])=>isReporter(k)||by[k]||C.some(([,c])=>c.person===k)).sort((a,b)=>(a[1].order||99)-(b[1].order||99));
  let h='<style>.cg-h{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap}.cg-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:10px 0}.cg-k .tile b{font-size:22px}.cg-pp{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin-top:8px}.cg-pp button{text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:8px 10px;cursor:pointer;font:inherit;color:inherit}.cg-pp button.on{border-color:var(--brand);box-shadow:0 0 0 1px var(--brand)}.cg-f{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 4px}.cg-f select,.cg-f input{border:1px solid var(--line);background:var(--surface);color:inherit;border-radius:8px;padding:6px 8px;font:inherit;font-size:13px;max-width:100%}.cg-f input{flex:1 1 160px;min-width:0}.cg-c{border:1px solid var(--line);border-left:4px solid #7a4fb3;border-radius:10px;background:var(--surface);padding:10px 12px;margin-top:8px;min-width:0}.cg-c.soon{border-left-color:#e0a920}.cg-c.old{border-left-color:var(--line);opacity:.65}.cg-c .nm{font-weight:700;overflow-wrap:anywhere}.cg-c .ln{font-size:13px;margin-top:3px;overflow-wrap:anywhere}.cg-c .tg{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}</style>';
  h+='<div class="cg-h"><div style="min-width:0"><h1 style="margin:0 0 4px">Khách, lead, đối tác đang giữ</h1><div class="sub">Ai đang follow khách nào, ghi nhận hoa hồng gì, bảo lưu đến ngày nào. Bảo lưu '+CL_DAYS+' ngày kể từ ngày ghi, quá hạn chưa chốt thì người khác được nhận.</div></div>'+(me||userCan?'<button class="btn pri" id="cgAdd">+ Ghi nhận khách</button>':'')+'</div>';
  const k=(n,t,c)=>'<div class="tile"><b'+(c?' style="color:'+c+'"':'')+'>'+n+'</b><span class="sub">'+t+'</span></div>';
  h+='<div class="cg-k">'+k(act.length,"đang giữ")+k(act.filter(([,c])=>c.rec!=="gioithieu").length,"tính doanh thu bán hàng")+k(act.filter(([,c])=>c.rec==="gioithieu").length,"tính thưởng giới thiệu")+k(soon.length,"sắp hết bảo lưu (≤ 7 ngày)",soon.length?"var(--warn)":"")+'</div>';
  const pk=Object.keys(by).sort((a,b)=>by[b].n-by[a].n);
  h+='<div class="panel"><b>Theo người đang giữ</b> <span class="sub">Bấm để lọc</span>'+(pk.length?'<div class="cg-pp">'+pk.map(p=>{ const o=by[p]; return '<button data-cgp="'+esc(p)+'" class="'+(CLF.p===p?"on":"")+'"><b>'+esc(pname(p)||"Chưa rõ")+'</b><div class="sub">'+o.n+' đang giữ · '+o.dt+' doanh thu · '+o.gt+' giới thiệu'+(o.soon?' · <span style="color:var(--warn)">'+o.soon+' sắp hết</span>':'')+'</div></button>'; }).join("")+'</div>':'<div class="sub" style="margin-top:6px">Chưa ai đang giữ khách nào.</div>')+'</div>';
  h+='<div class="cg-f">'+sel("cgP",CLF.p,[["","Mọi người"],...ppl.map(([k,p])=>[k,p.name])])+sel("cgS",CLF.st,[["act","Còn bảo lưu"],["soon","Sắp hết (≤ 7 ngày)"],["old","Đã hết bảo lưu"],["all","Tất cả"]])+sel("cgT",CLF.t,[["","Mọi loại"],...CL_T])+sel("cgR",CLF.r,[["","Mọi ghi nhận"],...CL_R])+'<input id="cgQ" type="search" placeholder="Tìm tên khách, dịch vụ, ghi chú"></div>';
  h+='<div class="sub" id="cgN">'+L.length+' dòng</div>';
  h+=L.length?L.map(([id,c])=>{ const Lf=clLeft(c), st=clSt(c), mine=c.person===me;
    return '<div class="cg-c '+st+'" data-cgq="'+esc(clNorm([c.name,c.svc,c.note,pname(c.person)].join(" ")))+'"><div class="nm">'+esc(c.name)+'</div>'
     +'<div class="tg"><span class="pill">'+esc(lab(CL_T,c.type)||"Khách hàng")+'</span><span class="pill info">'+esc(lab(CL_R,c.rec)||"Doanh thu bán hàng")+'</span>'+(c.svc?'<span class="pill">'+esc(c.svc)+'</span>':'')+'<span class="pill '+(st==="old"?"":st==="soon"?"warn":"good")+'">'+(Lf>0?'Còn '+Lf+' ngày':'Hết bảo lưu')+'</span></div>'
     +'<div class="ln"><b>'+esc(pname(c.person)||c.by||"Chưa rõ")+'</b> đang giữ'+(c.byId&&c.byId!==c.person&&c.by?' <span class="sub">('+esc(c.by)+' ghi giúp)</span>':'')+' · từ '+dmy(c.from)+' đến '+dmy(c.until)+'</div>'
     +(c.note?'<div class="ln sub">'+esc(c.note)+'</div>':'')
     +((mine||userCan)?'<div style="margin-top:6px"><button class="btn sm" data-cle="'+esc(id)+'">Sửa'+(userCan?', gia hạn':'')+'</button></div>':'')+'</div>'; }).join(""):'<div class="empty" style="margin-top:8px">Không có khách nào khớp bộ lọc.</div>';
  return h; }
function bindClaimsPage(A){ const set=(k,v)=>{ CLF[k]=v; render(); };
  A.querySelector("#cgAdd")?.addEventListener("click",()=>clEdit(null));
  A.querySelectorAll("[data-cle]").forEach(b=>b.onclick=()=>clEdit(b.dataset.cle));
  A.querySelectorAll("[data-cgp]").forEach(b=>b.onclick=()=>set("p",CLF.p===b.dataset.cgp?"":b.dataset.cgp));
  [["#cgP","p"],["#cgS","st"],["#cgT","t"],["#cgR","r"]].forEach(([s,k])=>A.querySelector(s)?.addEventListener("change",e=>set(k,e.target.value)));
  const q=A.querySelector("#cgQ"); q?.addEventListener("input",()=>{ const v=clNorm(q.value); let n=0; A.querySelectorAll("[data-cgq]").forEach(c=>{ const ok=!v||c.dataset.cgq.includes(v); c.style.display=ok?"":"none"; if(ok) n++; }); const N=A.querySelector("#cgN"); if(N) N.textContent=n+" dòng"; }); }
function bindKq(){ const el=document.getElementById("kqRoot"); if(el&&window.KqUI) KqUI.mount(el,{sb:SB,url:SB_URL,key:SB_KEY,me:PROFILE}); }
function bindJobs(){ const el=document.getElementById("vjRoot"); if(el&&window.JobsUI) JobsUI.mount(el,{sb:SB,url:SB_URL,key:SB_KEY,me:PROFILE,dh:dhOpt,goals:()=>Object.fromEntries(Object.entries(RAW.goals||{}).filter(([,g])=>!g.mau)),links:()=>RAW.goal_links||{},setGoal:(id,g)=>put("goal_links",id,{goal:g,at:new Date().toISOString(),by:PROFILE.id})}); }
let FBU=null, FBUERR="", FBUL=false, FBN={}, FBJ=[], FBJP={}; const pname2=id=>FBJP[id]||""; // FBN: ghi chú, ngày vụ, bước tiếp theo, tiến độ hồ sơ giấy theo id vùng FarmBase (API /api/fb, lưu app_secrets fbsync:notes)
window.fbSetNote=(id,n)=>{ FBN[id]=n; }; // trang Công việc đơn vị sửa bước tiếp theo thì cập nhật luôn ở đây
async function fbPost(body){ const {data}=await SB.auth.getSession(); const res=await fetch(SB_URL+"/functions/v1/api/fb",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+(data.session?.access_token||"")},body:JSON.stringify(body||{})});
  const j=await res.json().catch(()=>null); return j||{error:"Lỗi "+res.status}; }
// Bước tiếp theo: [{d: ngày, act: làm gì, res: kết quả cần đạt, done}]
const fbToday=()=>new Date(Date.now()+7*3600e3).toISOString().slice(0,10);
function fbNextStep(n){ const L=(n?.steps||[]).filter(x=>!x.done); if(!L.length) return null; return L.slice().sort((a,b)=>(a.d||"9999").localeCompare(b.d||"9999"))[0]; }
// bước tiếp theo của vùng = công việc FarmBase gắn vùng (cộng các bước cũ chưa chuyển)
const fbAll=id=>[...(FBN[id]?.steps||[]),...FBJ.filter(t=>t.fb_unit_id===id&&t.status!=="cancel").map(t=>({d:t.due_on||"",act:t.title,res:t.note||"",done:t.status==="done",job:t.id}))];
function fbStepCell(u){ const all=fbAll(u.id), x=fbNextStep({steps:all}); if(!all.length) return '<span class="fn">Chưa có</span>';
  if(!x) return fbBadge("Xong "+all.length+" bước","ok");
  const late=x.d&&x.d<fbToday(); return (x.d?fbBadge((late?"Trễ · ":"")+fbDate(x.d),late?"err":""):'')+'<div style="overflow-wrap:anywhere">'+esc(x.act||"")+'</div>'+(x.res?'<div class="sub" style="font-size:12px">→ '+esc(x.res)+'</div>':'')+(all.filter(y=>!y.done).length>1?'<div class="sub" style="font-size:12px">+'+(all.filter(y=>!y.done).length-1)+' bước nữa</div>':''); }
// Hồ sơ scan: lấy từ FarmBase qua extension (file tên chứa "scan_hoso" trong thư viện vùng), chỉ cần có hay chưa
function fbScanCell(u){ return u.scan>0?fbBadge("Có"+(u.scan>1?" ("+u.scan+" file)":""),"ok"):u.scan===0?fbBadge("Chưa có","err"):u.scan===-1?fbBadge("Lỗi đọc thư viện","err"):'<span class="fn">Chưa kiểm tra</span>'; }
const fbDate=s=>s?s.slice(8,10)+"/"+s.slice(5,7)+"/"+s.slice(0,4):"";
function openFbNote(id){ const u=(FBU?.units||[]).find(x=>x.id===id); if(!u) return; const n=FBN[id]||{};
  showDrawer('<div class="dh"><div style="min-width:0"><h2 style="overflow-wrap:anywhere">'+esc(u.name||id)+'</h2><div class="sub">'+esc([u.code,u.vendor].filter(Boolean).join(" · "))+'</div></div><button class="btn sm" data-close>Đóng</button></div>'
   +'<div class="db"><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px"><label>Ngày thu hoạch<input type="date" id="fbnH" value="'+esc(n.harvest||"")+'" style="width:100%"></label><label>Ngày kết thúc vụ<input type="date" id="fbnE" value="'+esc(n.seasonEnd||"")+'" style="width:100%"></label></div>'
   +'<label style="display:block;margin-top:8px">Ghi chú<textarea id="fbnN" rows="5" style="width:100%;border:1px solid var(--line);border-radius:8px;padding:8px;background:var(--surface)" placeholder="Tình trạng hồ sơ, việc cần làm, người phụ trách…">'+esc(n.note||"")+'</textarea></label>'
   +'<h3 style="margin:12px 0 4px;font-size:14px">Bước tiếp theo, công việc</h3><div class="sub" style="font-size:12px">Nhập bằng khung Công việc đơn vị (người thực hiện, hạn, kết quả, việc con).</div>'
   +(()=>{ const J=FBJ.filter(t=>t.fb_unit_id===id&&t.status!=="cancel").sort((a,b)=>String(a.due_on||"9999").localeCompare(String(b.due_on||"9999")));
     return (J.length?'<div style="border:1px solid var(--line);border-radius:8px;margin-top:4px">'+J.map((t,i)=>'<a href="#viec-fb" onclick="vjOpen(\'sua/'+esc(t.id)+'\');return false" style="display:block;padding:6px 10px;text-decoration:none;color:inherit;'+(i?'border-top:1px solid var(--line)':'')+(t.status==="done"?';opacity:.6;text-decoration:line-through':'')+'"><b>'+(t.due_on?fbDate(t.due_on):'Chưa có hạn')+'</b> '+esc(t.title)+(t.note?'<div class="sub" style="font-size:12px">→ '+esc(t.note)+'</div>':'')+'</a>').join("")+'</div>':'')
      +((n.steps||[]).length?'<div class="sub" style="font-size:12px;margin-top:4px">Còn '+n.steps.length+' bước cũ chưa chuyển sang công việc (owner chạy file chuyển dữ liệu).</div>':''); })()
   +'<a class="btn sm" style="margin-top:6px;display:inline-flex" href="#viec-fb" onclick="vjOpen(\'tao/vung='+esc(id)+'\');return false">+ Thêm việc cho vùng</a>'
   +'<div class="sub" style="font-size:12px;margin-top:8px">Không ghi số CCCD, số điện thoại nông hộ.'+(n.updatedAt?' Sửa lần cuối '+fbWhen(n.updatedAt)+'.':'')+'</div>'
   +'<div class="row" style="gap:6px;margin-top:8px"><button class="btn pri" id="fbnS">Lưu</button><span class="sub" id="fbnM"></span></div></div>');
  $("#fbnS").addEventListener("click",async()=>{ const steps=n.steps||[]; // bước cũ giữ nguyên đến khi chuyển sang công việc
    const d={harvest:$("#fbnH").value||"",seasonEnd:$("#fbnE").value||"",note:$("#fbnN").value.trim().slice(0,2000),steps,name:u.name||""};
    if(d.harvest&&d.seasonEnd&&d.seasonEnd<d.harvest){ $("#fbnM").textContent="Ngày kết thúc vụ đang trước ngày thu hoạch."; return; }
    $("#fbnS").disabled=true; $("#fbnM").textContent="Đang lưu…";
    const r=await fbPost({action:"note",id,data:d}).catch(()=>({error:"Không kết nối được máy chủ"})); if(r.error){ $("#fbnS").disabled=false; $("#fbnM").textContent="Chưa lưu được: "+r.error; return; }
    const ch=[(n.harvest||"")!==d.harvest||(n.seasonEnd||"")!==d.seasonEnd?"ngày vụ":"",(n.note||"")!==d.note?"ghi chú":""].filter(Boolean).join(", ")||"lưu";
    logEv("fb_note","Vùng đơn vị "+(u.name||id)+": sửa "+ch); FBN[id]=r.note||d; toast("Đã lưu"); closeDrawer(); render(); }); }
let FBF={q:"",st:"",ven:"",k:"",s:"",own:"",crit:"",n:60,view:""};
const FB12S=["Địa chỉ","Thị trường","Tiêu chuẩn","ND đại diện","Ảnh bảng tên","Ảnh flycam","Ảnh kho thuốc","Ảnh thu hoạch","Ảnh bẫy côn trùng","DN: CCCD trước","DN: CCCD sau","DN: GPKD"];
const FBT_CSS='<style>.fbt{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--surface);margin-top:4px}.fbt table{border-collapse:collapse;width:100%;font-size:13px}.fbt th,.fbt td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;white-space:nowrap;vertical-align:top}.fbt th{position:sticky;top:0;background:var(--sunk);font-weight:600;z-index:1}.fbt th.v{writing-mode:vertical-rl;transform:rotate(180deg);font-size:11px;padding:8px 3px;vertical-align:bottom;text-align:left}.fbt td.c{text-align:center;padding:6px 2px}.fbt td.nm{white-space:normal;min-width:220px}.fbt td.w{white-space:normal;min-width:150px}.fbt .f1{color:#fff;background:var(--bad);border-radius:4px;padding:1px 5px;font-size:11px}.fbt .f0{color:var(--good)}.fbt .fn{color:var(--muted);font-size:11px}.fbt .n1{color:var(--warn);font-weight:600}.fbt .n2{color:var(--bad);font-weight:600}.fbt tr:hover td{background:var(--chip)}</style>';
const FBB='display:inline-block;border-radius:4px;padding:1px 6px;font-size:11px;white-space:nowrap;margin:2px 3px 0 0;';
const fbBadge=(t,k)=>'<span style="'+FBB+(k==="err"?'background:#fee2e2;color:#b91c1c':k==="ok"?'background:#dcfce7;color:#15803d':'background:#fef3c7;color:#92400e')+'">'+esc(t)+'</span>';
function fbMissCell(u){ const d=u.deep, ok=d&&!d.error, fl=u.flags||[], m=fl.filter(x=>x===1).length, unk=fl.filter(x=>x===-1).length;
  let h='<span style="color:var(--brand);text-decoration:underline">'+(ok?d.f+' hộ · '+d.p+' lô':'Xem chi tiết')+'</span>'+(u.areaM2!=null?' <span class="sub" style="font-size:12px">'+fmtHa(u.areaM2/10000)+' ha</span>':'')+'<br>';
  h+=m?fbBadge("Hồ sơ vùng: "+m+"/12","err"):unk?fbBadge("Hồ sơ vùng: "+unk+" chưa KT",""):fbBadge("Hồ sơ vùng đủ","ok");
  if(!d) h+=fbBadge("Chưa KT nông hộ, lô",""); else if(d.error) h+=fbBadge("Lỗi đọc nông hộ, lô","err");
  else { const bad=FB_DP.filter(([k])=>d[k]>0); h+=bad.length?bad.map(([k,,sh])=>fbBadge(sh+" "+d[k],k==="dup"||k==="pZero"?"err":"")).join(""):fbBadge("Nông hộ, lô đủ","ok"); }
  return h; }
// Tin nhắn Zalo xin nông hộ bổ sung (chỉ tên và mục thiếu, không có số CCCD, số tờ, số thửa)
function fbZaloMsg(u,mode){ const d=u&&u.deep; if(!d||d.error) return "";
  const vn=String(u.name||u.code||"").trim(), lab=/^(mvt|mã vùng|vùng)\b/i.test(vn)?vn:"MVT "+vn, cmp=(a,b)=>String(a).localeCompare(String(b),"vi");
  const out=[];
  if(mode!=="plot"){ const F=(d.farmers||[]).filter(f=>f.i||f.f||f.b).slice().sort((a,b)=>cmp(a.n||"",b.n||""));
    if(F.length) out.push("Danh sách thiếu cần bsung CCCD ("+lab+"):\n"+F.map((f,i)=>(i+1)+". Nông hộ "+(String(f.n||"").trim()||"(chưa có tên)")+": thiếu "
      +[f.i?"số CCCD":"",f.f&&f.b?"ảnh CCCD mặt trước & mặt sau":f.f?"ảnh CCCD mặt trước":f.b?"ảnh CCCD mặt sau":""].filter(Boolean).join(", ")).join("\n")); }
  if(mode!=="cccd"){ const G=new Map(), IT=[["img","ảnh sổ đỏ"],["pg","số tờ"],["pl","số thửa"],["t","số cây"],["a","diện tích"],["z","diện tích (đang để 0)"],["d","số tờ, thửa trùng với lô khác, cần kiểm tra lại"]];
    (d.plots||[]).forEach(p=>{ const o=String(p.o||"").trim()||"(chưa rõ chủ hộ)", c=G.get(o)||{}; let any=false; IT.forEach(([k])=>{ if(p[k]&&!(k==="z"&&p.a)){ c[k]=(c[k]||0)+1; any=true; } }); if(any) G.set(o,c); });
    const K=[...G.keys()].sort(cmp);
    if(K.length) out.push("Danh sách thiếu cần bsung sổ đỏ, thông tin lô ("+lab+"):\n"+K.map((o,i)=>{ const c=G.get(o), m=IT.filter(([k])=>c[k]&&k!=="d").map(([k,t])=>c[k]+" lô thiếu "+t);
      if(c.d) m.push(c.d+" lô có "+IT[6][1]); return (i+1)+". Nông hộ "+o+": "+m.join("; "); }).join("\n")); }
  return out.join("\n\n"); }
function openFbDetail(id){ const u=(FBU?.units||[]).find(x=>x.id===id); if(!u) return; const d=u.deep, ok=d&&!d.error, fl=u.flags||[], st=FB_STL[u.status]||[u.status||"",""], n=FBN[id]||{};
  let h='<div class="dh"><div style="min-width:0"><h2 style="overflow-wrap:anywhere">'+esc(u.name||id)+'</h2><div class="sub">'+esc([u.code,u.vendor,st[0]].filter(Boolean).join(" · "))+'</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db">';
  // tiến độ và thao tác nhanh ở trên cùng
  const m=FBM.units[id], x0=fbNext(u);
  if(m) h+=fbBar(m.s).replace("fb6\"","fb6\" style=\"max-width:none\"")+'<div class="row between" style="gap:6px"><b>'+esc(FBM.st[m.s])+(m.ok?'':' <span class="sub" style="font-weight:400">(tạm tính)</span>')+'</b><span class="sub">'+esc(m.who||(m.s<6?"Chưa giao ai":""))+'</span></div>'+(m.s<6&&x0?'<div style="margin-top:4px">'+(x0.d?fbBadge((x0.d<fbToday()?"Trễ, hẹn ":"")+fbDate(x0.d),x0.d<fbToday()?"err":"ok"):'')+' '+esc(x0.act||"")+'</div>':'');
  if(m&&!m.ok&&FBM.mgr) h+='<div class="row between" style="gap:8px;margin-top:8px"><span class="sub">Bước này do hệ thống đoán từ dữ liệu cũ.</span><button class="btn sm" data-fd="ok">Đúng bước này</button></div>';
  h+='<div class="row" style="gap:6px;flex-wrap:wrap;margin:10px 0">'+(m&&m.s<6?'<button class="btn pri" data-fd="gq">Ghi kết quả</button>':'')+'<button class="btn" data-fd="nv">+ Thêm việc</button><button class="btn" data-fbn2="'+esc(id)+'">Ngày vụ, ghi chú</button></div>';
  if(m&&m.s<6&&FBM.mgr) h+='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:10px"><label>Đang ở bước<select class="in" data-fe="stage" style="width:100%">'+FBM.st.map((l,i)=>'<option value="'+i+'"'+(i===m.s?' selected':'')+'>'+esc(l)+'</option>').join("")+'</select></label><label>Người phụ trách<select class="in" data-fe="owner_id" style="width:100%"><option value="">Chưa giao</option>'+FBM.staff.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===m.owner?' selected':'')+'>'+esc(p.name)+'</option>').join("")+'</select></label><label>Ngày kế tiếp<input class="in" type="date" data-fe="next_on" min="'+fbToday()+'" value="'+esc(m.next||"")+'" style="width:100%"></label></div>';
  if(ok) h+='<div class="sub">'+d.f+' nông hộ, '+d.p+' lô</div><div>'+(FB_DP.filter(([k])=>d[k]>0).map(([k,l])=>fbBadge(l+": "+d[k],k==="dup"||k==="pZero"?"err":"")).join("")||fbBadge("Nông hộ, lô đủ giấy tờ","ok"))+'</div>';
  else h+='<div class="alert'+(d?.error?' bad':'')+'">'+(d?.error?'Chưa đọc được nông hộ, lô của vùng này trên FarmBase.':'Lần cập nhật này chưa kiểm tra nông hộ, lô.')+'</div>';
  h+='<div style="margin-top:10px">'+(u.scan>0?fbBadge("Có "+u.scan+" file scan hồ sơ trong thư viện","ok"):u.scan===0?fbBadge("Chưa có file scan hồ sơ (tên chứa scan_hoso) trong thư viện","err"):u.scan===-1?fbBadge("Không đọc được thư viện vùng","err"):fbBadge("Chưa kiểm tra file scan hồ sơ",""))+'</div>';
  // chi tiết ai thiếu, lô nào (extension 2.7.0 trở lên)
  const X='<span style="'+FBB+'background:#fee2e2;color:#b91c1c;margin:0">Thiếu</span>', V='<span style="color:var(--good)">✓</span>', yn=v=>v?X:V;
  const TB='<div style="overflow-x:auto;flex-shrink:0;border:1px solid var(--line);border-radius:8px"><table style="border-collapse:collapse;width:100%;font-size:13px">', TH='padding:6px 8px;text-align:left;background:var(--sunk);font-weight:600;white-space:nowrap', TD='padding:6px 8px;border-top:1px solid var(--line);white-space:nowrap';
  if(ok&&d.farmers?.length) h+='<h3 style="margin:12px 0 4px;font-size:14px">Nông hộ còn thiếu ('+d.farmers.length+')</h3>'+TB+'<tr><th style="'+TH+'">Nông hộ</th><th style="'+TH+'">Số CCCD</th><th style="'+TH+'">Ảnh trước</th><th style="'+TH+'">Ảnh sau</th></tr>'
    +d.farmers.map(f=>'<tr><td style="'+TD+';white-space:normal;min-width:140px">'+esc(f.n||"(không tên)")+'</td><td style="'+TD+'">'+yn(f.i)+'</td><td style="'+TD+'">'+yn(f.f)+'</td><td style="'+TD+'">'+yn(f.b)+'</td></tr>').join("")+'</table></div>';
  if(ok&&(d.farmers?.length||d.plots?.length)) h+='<h3 style="margin:12px 0 4px;font-size:14px">Tin nhắn Zalo xin bổ sung</h3><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px"><select class="in" id="fbZm" style="width:auto;flex:1;min-width:150px" aria-label="Nội dung tin nhắn"><option value="all">CCCD và sổ đỏ, lô</option><option value="cccd">Chỉ CCCD</option><option value="plot">Chỉ sổ đỏ, lô</option></select><button class="btn sm pri" id="fbZc" type="button">Chép tin nhắn</button></div><textarea class="in" id="fbZt" rows="8" style="width:100%;min-height:170px;flex-shrink:0;resize:vertical;font-size:13px;line-height:1.45" aria-label="Tin nhắn Zalo">'+esc(fbZaloMsg(u,"all"))+'</textarea><div class="sub" style="font-size:12px">Sửa được trước khi chép. Tin chỉ có tên nông hộ và mục thiếu, không có mã lô, số CCCD, số tờ, số thửa.</div>';
  if(ok&&d.dupG?.length) h+='<h3 style="margin:12px 0 4px;font-size:14px">Lô trùng tờ, thửa ('+d.dupG.length+' nhóm)</h3>'+d.dupG.map(g=>'<div style="margin-top:3px">'+g.map(c=>fbBadge(c,"err")).join("")+'</div>').join("");
  else if(ok&&d.dupPlots?.length) h+='<h3 style="margin:12px 0 4px;font-size:14px">Lô trùng tờ, thửa</h3><div>'+d.dupPlots.map(c=>fbBadge(c,"err")).join("")+'</div>';
  if(ok&&d.plots?.length) h+='<h3 style="margin:12px 0 4px;font-size:14px">Lô còn thiếu hoặc cần xem lại ('+d.plots.length+')</h3>'+TB+'<tr><th style="'+TH+'">Lô</th><th style="'+TH+'">Nông hộ</th><th style="'+TH+'">Ảnh sổ đỏ</th><th style="'+TH+'">Số tờ</th><th style="'+TH+'">Số thửa</th><th style="'+TH+'">Số cây</th><th style="'+TH+'">Diện tích (m²)</th></tr>'
    +d.plots.map(p=>'<tr><td style="'+TD+'">'+esc(p.c||"")+(p.d?' '+fbBadge("Trùng","err"):'')+'</td><td style="'+TD+';white-space:normal;min-width:120px">'+esc(p.o||"")+'</td><td style="'+TD+'">'+yn(p.img)+'</td><td style="'+TD+'">'+yn(p.pg)+'</td><td style="'+TD+'">'+yn(p.pl)+'</td><td style="'+TD+'">'+(p.t?X:esc(String(p.trees??"")))+'</td><td style="'+TD+'">'+(p.a?X:p.z?fbBadge("0","err"):esc(String(p.area??"")))+'</td></tr>').join("")+'</table></div>';
  if(ok&&!d.farmers&&(d.fNoId||d.fNoImg||d.pNoImg||d.pNoPage||d.pNoPlot||d.pNoTrees||d.pNoArea||d.pZero)) h+='<div class="sub" style="margin-top:8px">Bấm Cập nhật ngay để xem tên từng nông hộ, mã từng lô còn thiếu.</div>';
  h+='<h3 style="margin:12px 0 4px;font-size:14px">Hồ sơ vùng (12 mục)'+(u.checkedAt?' <span class="sub" style="font-weight:400">kiểm tra trên FarmBase '+fbDate(u.checkedAt.slice(0,10))+'</span>':'')+'</h3><div style="border:1px solid var(--line);border-radius:8px">'
   +(fl.length&&fl.every(f=>f===0)?'<div style="padding:6px 10px">'+fbBadge("Đủ 12 mục","ok")+'</div>':'')
   +FB12S.map((l,i)=>fl[i]===0?'':'<div class="row between" style="padding:6px 10px;gap:8px;'+(i?'border-top:1px solid var(--line)':'')+'"><span>'+esc(FB12[i].replace(/^(Thiếu|Chưa chọn) /,"").replace(/^DN thiếu /,"Doanh nghiệp: ").replace(/^./,c=>c.toUpperCase()))+'</span>'+(fl[i]===1?fbBadge("Thiếu","err"):fl[i]===0?'<span style="color:var(--good)">✓</span>':fbBadge("Chưa kiểm tra",""))+'</div>').join("")+'</div>';
  { const J=FBJ.filter(t=>t.fb_unit_id===id&&t.status!=="cancel"), JS=typeof JC!=="undefined"?JC:null;
    h+='<h3 style="margin:12px 0 4px;font-size:14px">Công việc của vùng ('+J.length+')</h3>'+(J.length?'<div style="border:1px solid var(--line);border-radius:8px">'+J.sort((a,b)=>String(a.due_on||"9999").localeCompare(String(b.due_on||"9999"))).map((t,i)=>{ const st=JS?JS.state(t,new Date()):{k:"",label:t.status};
      return '<a href="#viec-fb" onclick="vjOpen(\'viec/'+esc(t.id)+'\');return false" style="display:block;padding:6px 10px;text-decoration:none;color:inherit;'+(i?'border-top:1px solid var(--line)':'')+'">'+fbBadge(st.label,st.k==="red"||st.k==="donelate"?"err":st.k==="done"||st.k==="ok"?"ok":"")+' <b>'+esc(t.title)+'</b><div class="sub" style="font-size:12px">'+(t.due_on?'Hạn '+fbDate(t.due_on):'Chưa có hạn')+' · '+esc(pname2(t.assignee_id))+'</div></a>'; }).join("")+'</div>':'<div class="sub">Chưa có công việc gắn vùng này.</div>'); }
  if(n.steps?.length) h+='<h3 style="margin:12px 0 4px;font-size:14px">Bước tiếp theo</h3><div style="border:1px solid var(--line);border-radius:8px">'+n.steps.slice().sort((a,b)=>(a.done-b.done)||(a.d||"9999").localeCompare(b.d||"9999")).map((x,i)=>'<div style="padding:6px 10px;'+(i?'border-top:1px solid var(--line)':'')+(x.done?';opacity:.6':'')+'"><div>'+(x.done?fbBadge("Xong","ok"):x.d&&x.d<fbToday()?fbBadge("Trễ","err"):'')+'<b>'+(x.d?fbDate(x.d):'Chưa có ngày')+'</b></div><div style="overflow-wrap:anywhere">'+esc(x.act||"")+'</div>'+(x.res?'<div class="sub" style="overflow-wrap:anywhere">Kết quả: '+esc(x.res)+'</div>':'')+'</div>').join("")+'</div>';
  if(n.harvest||n.seasonEnd||n.note) h+='<h3 style="margin:12px 0 4px;font-size:14px">Ghi chú</h3><div class="sub">Thu hoạch: '+(n.harvest?fbDate(n.harvest):'–')+' · Kết thúc vụ: '+(n.seasonEnd?fbDate(n.seasonEnd):'–')+'</div>'+(n.note?'<div style="white-space:pre-wrap;overflow-wrap:anywhere;margin-top:4px">'+esc(n.note)+'</div>':'');
  h+='<div class="sub" style="font-size:12px;margin-top:10px">Không lưu số CCCD, số tờ, số thửa; xem trên FarmBase. Số liệu vùng này đổi lần cuối '+fbWhen(u.syncedAt)+'.</div></div>';
  showDrawer(FBL_CSS+h); $("#layer [data-fbn2]")?.addEventListener("click",()=>openFbNote(id));
  $("#layer [data-fd=gq]")?.addEventListener("click",()=>fbLog(id)); $("#layer [data-fd=nv]")?.addEventListener("click",()=>vjOpen("tao/vung="+id));
  $("#layer [data-fd=ok]")?.addEventListener("click",async e=>{ e.target.disabled=true; await fbSet(id,{confirm:true},"Đã xác nhận bước: "+fbShort(u)); if(document.querySelector("#layer [data-fd]")) openFbDetail(id); });
  document.querySelectorAll("#layer [data-fe]").forEach(i=>i.addEventListener("change",async()=>{ const k=i.dataset.fe; if(k==="next_on"&&i.value&&i.value<i.min) return; i.disabled=true; await fbSet(id,{[k]:k==="stage"?+i.value:i.value},({owner_id:"Đã giao phụ trách: ",stage:"Đã đổi bước: "}[k]||"Đã đặt ngày: ")+fbShort(u)); if(document.querySelector("#layer [data-fe]")) openFbDetail(id); }));
  $("#fbZm")?.addEventListener("change",()=>{ $("#fbZt").value=fbZaloMsg(u,$("#fbZm").value)||"Không có mục thiếu."; });
  $("#fbZc")?.addEventListener("click",()=>{ const t=$("#fbZt").value; navigator.clipboard?.writeText(t).then(()=>toast("Đã chép, dán vào Zalo"),()=>{ $("#fbZt").select(); toast("Chọn và sao chép thủ công"); }); }); }
function fbTable(L){
  const cell=f=>f===1?'<span class="f1">Thiếu</span>':f===0?'<span class="f0">✓</span>':'<span class="fn">?</span>';
  const head='<tr><th>#</th><th>Tên vùng trồng</th><th>Doanh nghiệp</th><th>Tỉnh / Xã</th><th>Trạng thái</th><th>Thiếu</th><th>Hồ sơ scan</th><th>Bước tiếp theo</th><th>Thu hoạch</th><th>Kết thúc vụ</th><th>Ghi chú</th>'
    +FB12S.map((l,i)=>'<th class="v" title="'+esc(FB12[i])+'">'+esc(l)+'</th>').join("")
    +FB_DP.map(([,l,sh])=>'<th class="v" title="'+esc(l)+'">'+esc(sh)+'</th>').join("")+'</tr>';
  const rows=L.map((u,i)=>{ const st=FB_STL[u.status]||[u.status||"?",""], d=u.deep, ok=d&&!d.error;
    const dl=ok?FB_DP.filter(([k])=>d[k]>0):[];
    return '<tr><td class="sub">'+(i+1)+'</td><td class="nm"><b>'+esc(u.name||u.id)+'</b>'+(u.code?'<div class="sub" style="font-size:12px">'+esc(u.code)+'</div>':'')+'</td>'
     +'<td class="w">'+esc(u.vendor||"")+'</td><td>'+esc(u.province||"")+'<div class="sub" style="font-size:12px">'+esc(u.ward||"")+'</div></td>'
     +'<td><span class="pill '+st[1]+'" style="font-size:12px">'+esc(st[0])+'</span></td>'
     +'<td class="w" data-fbd="'+esc(u.id)+'" title="Bấm để xem ai thiếu, lô nào" style="min-width:190px;max-width:280px;cursor:pointer">'+fbMissCell(u)+'</td>'
     +'<td>'+fbScanCell(u)+'</td>'
     +'<td class="w" style="min-width:170px;max-width:260px"><button data-fbn="'+esc(u.id)+'" title="Nhập bước tiếp theo" style="border:0;padding:0;background:none;text-align:left;cursor:pointer;font:inherit;color:inherit;width:100%">'+fbStepCell(u)+'</button></td>'
     +(()=>{ const n=FBN[u.id]||{}; return '<td>'+(n.harvest?fbDate(n.harvest):'<span class="fn">–</span>')+'</td><td>'+(n.seasonEnd?fbDate(n.seasonEnd):'<span class="fn">–</span>')+'</td>'
       +'<td class="w" style="max-width:260px"><div style="display:flex;gap:6px;align-items:flex-start"><span style="flex:1;min-width:0;overflow-wrap:anywhere">'+(n.note?esc(n.note.length>90?n.note.slice(0,90)+"…":n.note):'<span class="fn">Chưa có</span>')+'</span><button class="btn sm" data-fbn="'+esc(u.id)+'" title="Nhập ghi chú, ngày thu hoạch, ngày kết thúc vụ">Sửa</button></div></td>'; })()
     +(u.flags||[]).map(f=>'<td class="c">'+cell(f)+'</td>').join("")
     +FB_DP.map(([k])=>'<td class="c"'+(k==="dup"&&d?.dupPlots?.length?' title="Lô trùng: '+esc(d.dupPlots.join(", "))+'"':'')+'>'+(!ok?'<span class="fn">–</span>':d[k]>0?'<span class="'+(k==="dup"||k==="pZero"?"n2":"n1")+'">'+d[k]+'</span>':'<span class="f0">✓</span>')+'</td>').join("")+'</tr>'; }).join("");
  return FBT_CSS+'<div class="fbt"><table>'+head+rows+'</table></div>'; }
async function loadFbu(){ if(FBUL) return; FBUL=true;
  try{ const {data}=await SB.auth.getSession(); const res=await fetch(SB_URL+"/functions/v1/api/fb",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+(data.session?.access_token||"")},body:"{}"});
    const j=await res.json().catch(()=>null); if(!j||j.error){ FBUERR=String(j?.error||("Lỗi "+res.status)); FBU={units:[]}; } else { FBUERR=""; FBU=j; }
    FBN=(j&&!j.error&&j.notes)||{};
    // công việc (tab Công việc đơn vị) gắn với vùng FarmBase: hiện trong chi tiết vùng và lịch
    const jr=await SB.from("job_tasks").select("id,title,note,status,due_on,fb_unit_id,late,assignee_id,confirmed_at,last_report_at,created_at,auto_cancel").not("fb_unit_id","is",null).is("parent_id",null).limit(2000);
    FBJ=jr.error?[]:(jr.data||[]);
    if(FBJ.length){ const jp=await SB.rpc("job_people"); FBJP={}; (jp.data||[]).forEach(x=>FBJP[x.id]=x.name); } }
  catch(e){ FBUERR="Không kết nối được máy chủ"; FBU={units:[]}; }
  await fbProg(!!FBM.fresh); FBUL=false; if(ui.view==="vung-fb") render(); }
// tiến độ mã (bước, người phụ trách, việc kế tiếp) lấy chung với trang Điều hành
let FBM={mgr:false,st:[],staff:[],units:{}}, FBMERR=false;
async function fbProg(fresh){ if(!window.DhUI||!DhUI.progress) return; try{ FBM=await DhUI.progress(dhOpt(),fresh); FBMERR=false; }catch(e){ FBMERR=true; } }
const fbRe=async()=>{ await fbProg(); if(ui.view==="vung-fb"){ const y=scrollY; render(); scrollTo(0,y); } };
const fbShort=u=>window.DH?DH.short(u.name||u.id):(u.name||u.id);
// việc kế tiếp của vùng: ngày sớm nhất giữa hẹn ở Điều hành và việc đang mở gắn vùng
function fbNext(u){ const m=FBM.units[u.id]||{}, j=fbNextStep({steps:fbAll(u.id)}), a=m.next?{d:m.next,act:m.act||""}:null; if(m.s>=6) return null; return a&&(!j||!j.d||a.d<=j.d)?a:j||null; }
const fbLate=u=>{ const x=fbNext(u); return !!(x&&x.d&&x.d<fbToday()); };
const fbNod=u=>{ const m=FBM.units[u.id], x=fbNext(u); return !!m&&m.s<5&&!(x&&x.d); };
const FBK=[["","Tất cả",()=>true],["late","Trễ hẹn",fbLate,1],["nod","Chưa có ngày",fbNod,1],["hs","Thiếu hồ sơ vùng",u=>u.missing>0,1],["dp","Thiếu giấy tờ hộ, lô",u=>!!u.deep&&!u.deep.error&&u.deep.issues>0,1],["ok","Đủ giấy tờ",u=>u.missing===0&&(u.flags||[]).every(x=>x===0)&&fbDeepOk(u)]];
const fbDeepOk=u=>u.deep&&!u.deep.error&&!(u.deep.issues>0);
function fbuList(){ const F=FBF, n=norm(F.q||"");
  return (FBU?.units||[]).filter(u=>(!n||norm([u.name,u.code,u.vendor,u.ward,u.province,FBN[u.id]?.note,...(FBN[u.id]?.steps||[]).map(x=>x.act+" "+x.res)].join(" ")).includes(n))
    &&(!F.st||u.status===F.st)&&(!F.ven||u.vendor===F.ven)
    &&(!F.k||FBK.find(x=>x[0]===F.k)[2](u))&&(F.s===""||(FBM.units[u.id]||{}).s===+F.s)&&(!F.own||(F.own==="-"?!(FBM.units[u.id]||{}).owner:(FBM.units[u.id]||{}).owner===F.own))
    &&(!F.crit||(F.crit==="s:1"?u.scan>0:F.crit==="s:0"?u.scan===0:F.crit.startsWith("d:")?(u.deep?.[F.crit.slice(2)]||0)>0:(u.flags||[])[+F.crit]===1)))
   .map(u=>{ const x=fbNext(u); return [u,(FBM.units[u.id]||{}).s>=6?"z":x&&x.d||"9999"]; }) // hẹn gần nhất trước, chưa có ngày sau, đã có mã cuối
   .sort(([a,x],[b,y])=>x.localeCompare(y)||((b.missing||0)+(b.deep?.issues||0))-((a.missing||0)+(a.deep?.issues||0))||String(a.name).localeCompare(String(b.name),"vi")).map(x=>x[0]); }
// Lịch bước tiếp theo: các bước của những vùng đang lọc, theo tháng
function fbCal(L){
  const td=fbToday(), mon=FBF.mon||td.slice(0,7), [y,m]=mon.split("-").map(Number);
  const items=[]; L.forEach(u=>(FBN[u.id]?.steps||[]).forEach(x=>items.push({u,x})));
  const LU={}; L.forEach(u=>LU[u.id]=u); FBJ.forEach(t=>{ const u=LU[t.fb_unit_id]; if(u&&t.status!=="cancel") items.push({u,j:t.id,x:{d:t.due_on||"",act:t.title,res:t.note||"",done:t.status==="done"}}); });
  const nm=u=>(u.name||u.id).replace(/^v[uù]ng\s+tr[oồ]ng\s+(s[aầ]u\s+ri[eê]ng\s+)?/i,"");
  const it=(o,full)=>{ const late=!o.x.done&&o.x.d&&o.x.d<td, k=o.x.done?"ok":late?"err":"";
    return (o.j?'<a href="#viec-fb" onclick="vjOpen(\'viec/'+esc(o.j)+'\');return false"':'<button data-fbn="'+esc(o.u.id)+'"')+' title="'+esc(nm(o.u)+": "+(o.x.act||"")+(o.x.res?" → "+o.x.res:""))+'" style="display:block;width:100%;text-align:left;border:0;border-radius:6px;padding:3px 6px;margin-top:3px;cursor:pointer;font:inherit;font-size:12px;line-height:1.35;'
      +(k==="ok"?'background:#dcfce7;color:#15803d;text-decoration:line-through':k==="err"?'background:#fee2e2;color:#b91c1c':'background:var(--chip);color:inherit')+'"><b>'+esc(full?nm(o.u):(nm(o.u).length>22?nm(o.u).slice(0,22)+"…":nm(o.u)))+'</b> '+esc(full?(o.x.act||""):((o.x.act||"").length>40?o.x.act.slice(0,40)+"…":o.x.act||""))
      +(full&&o.x.res?'<div style="opacity:.8">→ '+esc(o.x.res)+'</div>':'')+(o.j?'</a>':'</button>'); };
  const late=items.filter(o=>!o.x.done&&o.x.d&&o.x.d<td).sort((a,b)=>a.x.d.localeCompare(b.x.d)), nod=items.filter(o=>!o.x.d&&!o.x.done);
  let h='';
  if(!items.length) return h+'<div class="alert">Chưa có vùng nào có công việc. Thêm ở tab Công việc đơn vị (chọn vùng trồng trong khung thêm việc).</div>';
  if(late.length) h+='<details class="panel" style="padding:8px 10px;margin-bottom:8px" open><summary style="cursor:pointer;color:var(--bad);font-weight:600">Trễ hạn, chưa xong ('+late.length+')</summary>'+late.map(o=>'<div style="display:flex;gap:6px;align-items:flex-start"><span class="sub" style="font-size:12px;min-width:44px;padding-top:5px">'+fbDate(o.x.d).slice(0,5)+'</span><div style="flex:1;min-width:0">'+it(o,true)+'</div></div>').join("")+'</details>';
  if(nod.length) h+='<details class="panel" style="padding:8px 10px;margin-bottom:8px"><summary style="cursor:pointer;font-weight:600">Chưa có ngày ('+nod.length+')</summary>'+nod.map(o=>it(o,true)).join("")+'</details>';
  h+='<div class="row between" style="gap:6px;margin:6px 0;flex-wrap:nowrap"><div class="row" style="gap:4px"><button class="btn sm" data-fbm="-1">‹</button><b style="min-width:110px;text-align:center">Tháng '+m+'/'+y+'</b><button class="btn sm" data-fbm="1">›</button></div><button class="btn sm" data-fbm="0">Hôm nay</button></div>';
  const days=new Date(Date.UTC(y,m,0)).getUTCDate(), ds=d=>mon+"-"+String(d).padStart(2,"0"), by={};
  items.forEach(o=>{ if(o.x.d&&o.x.d.startsWith(mon)) (by[o.x.d]=by[o.x.d]||[]).push(o); });
  const WD=["CN","T2","T3","T4","T5","T6","T7"];
  if(innerWidth<760){ const ks=Object.keys(by).sort();
    h+=ks.length?ks.map(k=>'<div class="panel" style="padding:8px 10px;margin-top:6px'+(k===td?';border-color:var(--brand)':'')+'"><div style="font-weight:600">'+WD[new Date(k+"T00:00:00Z").getUTCDay()]+' '+fbDate(k).slice(0,5)+(k===td?' <span class="sub">· hôm nay</span>':'')+'</div>'+by[k].map(o=>it(o,true)).join("")+'</div>').join(""):'<div class="sub" style="margin-top:6px">Tháng này chưa có bước nào.</div>';
    return h; }
  const first=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7; // tuần bắt đầu thứ Hai
  let g='<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">'+["T2","T3","T4","T5","T6","T7","CN"].map(w=>'<div class="sub" style="font-size:12px;text-align:center">'+w+'</div>').join("");
  for(let i=0;i<first;i++) g+='<div></div>';
  for(let d=1;d<=days;d++){ const k=ds(d), L2=by[k]||[];
    g+='<div style="min-height:92px;border:1px solid '+(k===td?'var(--brand)':'var(--line)')+';border-radius:8px;padding:4px;background:var(--surface);min-width:0"><div style="font-size:12px;'+(k===td?'color:var(--brand);font-weight:700':'color:var(--muted)')+'">'+d+'</div>'+L2.slice(0,4).map(o=>it(o,false)).join("")+(L2.length>4?'<div class="sub" style="font-size:11px;margin-top:2px">+'+(L2.length-4)+' bước</div>':'')+'</div>'; }
  return h+g+'</div>'; }
const FBL_CSS='<style>.fk{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-top:10px}.fk button{text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:8px 10px;cursor:pointer;font:inherit;font-size:13px;color:var(--muted);min-width:0;line-height:1.3}.fk b{display:block;font-size:20px;color:var(--ink,inherit)}.fk .w b{color:var(--bad)}.fk [aria-pressed=true]{outline:2px solid var(--brand);outline-offset:-1px}'
 +'.ff{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center}.ff input{flex:1 1 200px;min-width:0}.ff select{flex:0 1 auto;max-width:190px;min-width:0}.ff input,.ff select{min-height:36px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:inherit;padding:4px 8px;font:inherit;font-size:14px}'
 +'.fl{border:1px solid var(--line);border-radius:12px;background:var(--surface);margin-top:8px}.fr{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,.8fr) minmax(0,1.2fr) minmax(0,1.5fr) auto;gap:4px 14px;padding:10px 12px;border-top:1px solid var(--line);align-items:center;font-size:14px;cursor:pointer}.fr:first-child{border-top:0}.fr:hover{background:var(--chip)}.fr>*{min-width:0;overflow-wrap:anywhere}.fr .sub{font-size:12px}.fr .nmb{border:0;background:none;padding:0;font:inherit;font-weight:700;text-align:left;color:inherit;cursor:pointer}.fr .ac{display:flex;gap:6px}'
 +'.fb6{display:flex;gap:2px;margin-bottom:3px;max-width:150px}.fb6 i{flex:1;height:5px;border-radius:3px;background:var(--line)}.fb6 .d{background:var(--good)}.fb6 .n{background:var(--warn)}.fr input[type=date]{border:1px solid var(--line);border-radius:8px;background:var(--surface);color:inherit;font:inherit;font-size:13px;padding:3px 6px;min-height:32px}.fm-m{position:relative}.fm-m>div{position:absolute;right:0;top:40px;z-index:20;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:6px;display:grid;gap:4px;min-width:170px;box-shadow:0 6px 20px rgba(0,0,0,.14)}.fm-m summary{list-style:none}.fm-m summary::-webkit-details-marker{display:none}'
 +'@media(max-width:900px){.fk{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.fk button{padding:7px 8px;font-size:12px}.fk b{font-size:18px}.fr{grid-template-columns:minmax(0,1fr) auto}.fr .c1{grid-column:1}.fr .c2{grid-column:2;text-align:right;max-width:130px}.fr .c3{grid-column:1/-1}.fr .c4{grid-column:1}.fr .ac{grid-column:2;justify-self:end}.fr .ac .btn{min-height:40px}.fr .ac [data-fgq]+[data-fnv]{display:none}.fr .fb6{margin-left:auto;width:90px}.ff select{flex:1 1 calc(50% - 6px);max-width:none}.ff input{flex-basis:100%}}</style>';
const fbBar=s=>'<div class="fb6">'+[0,1,2,3,4,5].map(i=>'<i class="'+(i<s?"d":i===s?"n":"")+'"></i>').join("")+'</div>';
// còn thiếu gì: tối đa 3 nhãn, phần còn lại xem trong chi tiết
function fbMiss(u){ const d=u.deep, ok=d&&!d.error, L=[]; if(u.missing>0) L.push(["Hồ sơ vùng "+u.missing+"/12","err"]); else if((u.flags||[]).some(x=>x===-1)||!(u.flags||[]).length) L.push(["Hồ sơ vùng chưa kiểm tra đủ",""]);
  if(ok) FB_DP.filter(([k])=>d[k]>0).sort((a,b)=>d[b[0]]-d[a[0]]).forEach(([k,l])=>L.push([(k==="dup"?"Trùng tờ, thửa":l)+": "+d[k],k==="dup"||k==="pZero"?"err":""])); else L.push([d?"Lỗi đọc nông hộ, lô":"Chưa kiểm tra nông hộ, lô",d?"err":""]);
  return L.length?L.slice(0,3).map(x=>fbBadge(x[0],x[1])).join("")+(L.length>3?'<span class="sub"> +'+(L.length-3)+'</span>':''):fbBadge("Đủ giấy tờ","ok"); }
function fbRow(u){ const m=FBM.units[u.id], x=fbNext(u), d=u.deep, ok=d&&!d.error, late=x&&x.d&&x.d<fbToday(), st=u.status&&u.status!=="ACTIVE"?FB_STL[u.status]:null, more=fbAll(u.id).filter(y=>!y.done).length;
  return '<div class="fr" data-fr="'+esc(u.id)+'"><div class="c1"><button class="nmb" data-fbd="'+esc(u.id)+'">'+esc(fbShort(u))+'</button>'+(st?' <span class="pill '+st[1]+'" style="font-size:12px">'+esc(st[0])+'</span>':'')+(fbGone(u)?' '+fbBadge("Không còn trên FarmBase","err"):'')+'<div class="sub">'+esc([u.vendor,u.ward,u.areaM2!=null?fmtHa(u.areaM2/10000)+" ha":"",ok?d.f+" hộ, "+d.p+" lô":""].filter(Boolean).join(" · "))+(u.code?'<br>'+esc(u.code):'')+'</div></div>'
   +'<div class="c2">'+(m?(m.s<6?fbBar(m.s):'')+(m.s>=6?fbBadge(FBM.st[6],"ok"):esc(FBM.st[m.s])+(m.ok?'':'<div class="sub">tạm tính</div>')):'')+(m&&m.block?'<br>'+fbBadge(m.block,"err"):'')+'</div>'
   +'<div class="c3">'+fbMiss(u)+(u.scan>0?fbBadge("Có file scan","ok"):'')+'</div>'
   +'<div class="c4">'+(m&&m.s>=6?'':x?(x.d?fbBadge((late?"Trễ, hẹn ":x.d===fbToday()?"Hôm nay ":"")+fbDate(x.d).slice(0,5),late?"err":x.d===fbToday()?"":"ok"):fbNod(u)?fbBadge("Chưa có ngày","err"):'')+' '+esc(x.act||"")+(more>1?' <span class="sub">+'+(more-1)+' việc</span>':''):fbNod(u)?(FBM.mgr?'<label class="sub">Đặt ngày kế tiếp <input type="date" data-fnx="'+esc(u.id)+'" min="'+fbToday()+'"></label>':fbBadge("Chưa có ngày","err")):'<span class="sub">Chưa có việc kế tiếp</span>')
   +(m&&m.s<6?' <span class="sub" style="white-space:nowrap">· '+esc(m.who||"Chưa giao ai")+'</span>':'')+'</div>'
   +'<div class="ac">'+(m&&m.s<6?'<button class="btn sm" data-fgq="'+esc(u.id)+'">Ghi kết quả</button>':'')+'<button class="btn sm" data-fnv="'+esc(u.id)+'" aria-label="Thêm việc cho '+esc(fbShort(u))+'">+ Việc</button></div></div>'; }
// ghi kết quả ngay trong khung, dùng chung form với trang Điều hành
function fbLog(id){ showDrawer('<div class="dh"><div><h2>'+esc(DhUI.oneT.ma)+'</h2></div><button class="btn sm" data-close>Đóng</button></div><div class="db"><div id="vOne"></div></div>');
  const el=document.querySelector("#layer #vOne"); if(el) DhUI.openOne(el,dhOpt(),{k:"ma",id},ok=>{ if(ok) closeDrawer(); fbRe(); }); }
const fbSet=(id,patch,msg)=>DhUI.setUnit(dhOpt(),id,patch,msg,fbRe).then(ok=>{ fbRe(); return ok; });
// lấy số mới từ FarmBase ngay (hàm farmbase-sync, cũng chạy theo lịch mỗi giờ)
let FBSY=false; const fbRl='<button class="btn" id="fbuRe" style="white-space:nowrap">Tải lại</button>';
const fbCanSync=()=>["owner","manager"].includes(PROFILE?.role)&&!(typeof REAL!=="undefined"&&REAL);
const fbGone=u=>!!(u.seenAt&&FBU?.syncedAt&&new Date(FBU.syncedAt)-new Date(u.seenAt)>864e5); // lần đọc mới nhất không thấy vùng này nữa
async function fbSync(){ if(FBSY) return; FBSY=true; render(); let r;
  try{ const {data}=await SB.auth.getSession(); const res=await fetch(SB_URL+"/functions/v1/farmbase-sync",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+(data.session?.access_token||"")},body:"{}"}); r=await res.json().catch(()=>null)||{error:"Lỗi "+res.status}; }catch(e){ r={error:"Không kết nối được máy chủ"}; }
  FBSY=false; if(r.error){ toast("Chưa cập nhật được: "+r.error); if(ui.view==="vung-fb") render(); return; }
  toast(r.recent?"Số liệu vừa cập nhật dưới 1 phút trước":r.updated?"Đã cập nhật, "+r.updated+" vùng có thay đổi":"Đã cập nhật, không có gì thay đổi"); await loadFbu(); }
function vFbUnits(){
  if(!canJobs()) return '<div class="alert bad">Chỉ owner, quản lý và nhân viên xem trang này.</div>';
  if(FBU===null){ loadFbu(); return '<div class="empty">Đang tải vùng…</div>'; }
  const U=FBU.units||[], L=fbuList(), F=FBF, cnt=f=>U.filter(f).length, old=FBU.syncedAt?fbDays(FBU.syncedAt):null, dk=U.filter(u=>u.deep&&!u.deep.error), sum=k=>dk.reduce((s,u)=>s+(u.deep[k]||0),0);
  let h=FBL_CSS+'<div class="row between" style="gap:8px;flex-wrap:nowrap;align-items:center"><div style="min-width:0"><h1 style="margin:0">Vùng đơn vị</h1></div>'
   +'<div class="row" style="gap:6px;flex-wrap:nowrap">'+(fbCanSync()?'<button class="btn" id="fbuSync" style="white-space:nowrap"'+(FBSY?' disabled':'')+'>'+(FBSY?'Đang cập nhật…':'Cập nhật ngay')+'</button>':fbRl)+'<details class="fm-m"><summary class="btn" style="white-space:nowrap">Thêm ▾</summary><div>'+(fbCanSync()?fbRl:'')+'<button class="btn" id="fbuPdf">Xuất PDF</button><button class="btn" id="fbuCsv">Tải CSV</button><button class="btn" id="fbuHelp">Hướng dẫn</button></div></details></div></div><div class="sub" style="margin-top:4px">'+U.length+' vùng, '+fmtHa(U.reduce((a,u)=>a+(u.areaM2||0),0)/10000)+' ha, '+sum("f")+' hộ, '+sum("p")+' lô · Lấy từ FarmBase lúc <b>'+(FBU.syncedAt?fbWhen(FBU.syncedAt):"chưa có")+'</b>'+(old>0?' <span style="color:var(--bad)">(đã '+old+' ngày chưa cập nhật)</span>':', tự cập nhật mỗi giờ')+'</div>';
  if(FBUERR) h+='<div class="alert bad" style="margin-top:8px">'+esc(FBUERR)+'</div>';
  if(FBMERR) h+='<div class="alert" style="margin-top:8px">Chưa đọc được bước và ngày hẹn của các mã. Bấm Tải lại.</div>';
  if(!U.length) return h+'<div class="empty" style="margin-top:12px">Chưa có dữ liệu vùng từ FarmBase.</div>';
  h+='<div class="fk">'+FBK.map(([k,l,f,w])=>{ const n=cnt(f); return '<button data-fbk="'+k+'" aria-pressed="'+(F.k===k)+'"'+(w&&n?' class="w"':'')+'><b>'+n+'</b>'+l+'</button>'; }).join("")+'</div>';
  const vens=[...new Set(U.map(u=>u.vendor).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi")), sts=[...new Set(U.map(u=>u.status).filter(Boolean))], M=id=>FBM.units[id]||{}, own=[...new Map(U.map(u=>[M(u.id).owner,M(u.id).who]).filter(x=>x[0]))], uc=(k,f)=>cnt(u=>f(u)===k);
  const sel=(id,opts,v,lab)=>'<select id="'+id+'" aria-label="'+lab+'">'+opts.map(([k,l])=>'<option value="'+esc(k)+'"'+(String(k)===v?" selected":"")+'>'+esc(l)+'</option>').join("")+'</select>';
  h+='<div class="ff"><input id="fbuQ" type="search" aria-label="Tìm vùng" placeholder="Tìm tên, mã, xã, ghi chú" value="'+esc(F.q)+'">'
   +(FBM.st.length?sel("fbuS",[["","Mọi bước"],...FBM.st.map((l,i)=>[i,l+" ("+cnt(u=>M(u.id).s===i)+")"])],F.s,"Lọc theo bước"):'')
   +(own.length?sel("fbuOwn",[["","Mọi người phụ trách"],["-","Chưa giao ("+cnt(u=>!M(u.id).owner)+")"],...own.map(([k,l])=>[k,l+" ("+uc(k,u=>M(u.id).owner)+")"])],F.own,"Lọc theo người phụ trách"):'')
   +sel("fbuVen",[["","Mọi tổ chức"],...vens.map(v=>[v,v+" ("+uc(v,u=>u.vendor)+")"])],F.ven,"Lọc theo tổ chức")
   +(sts.length>1?sel("fbuSt",[["","Mọi trạng thái"],...sts.map(k=>[k,(FB_STL[k]||[k])[0]])],F.st,"Lọc theo trạng thái"):'')
   +(()=>{ const o=(k,l,c)=>c||k===F.crit||!k?'<option value="'+esc(k)+'"'+(k===F.crit?" selected":"")+'>'+esc(l)+(c!=null?" ("+c+")":"")+'</option>':'';
     return '<select id="fbuCrit" aria-label="Lọc theo mục còn thiếu">'+o("","Thiếu gì: tất cả")
      +'<optgroup label="Hồ sơ vùng">'+FB12.map((l,i)=>o(String(i),l,cnt(u=>(u.flags||[])[i]===1))).join("")+o("s:0","Chưa có file scan",cnt(u=>u.scan===0))+'</optgroup>'
      +'<optgroup label="Nông hộ, lô">'+FB_DP.map(([k,l])=>o("d:"+k,l,cnt(u=>(u.deep?.[k]||0)>0))).join("")+'</optgroup></select>'; })()+'</div>';
  const view=F.view||"list", any=F.q||F.k||F.s!==""||F.own||F.ven||F.st||F.crit;
  h+='<div class="row between" style="gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0"><div class="sub">'+(any?'Đang lọc: '+L.length+'/'+U.length+' vùng <button class="btn sm" id="fbuNoCrit">Bỏ lọc</button>':'Vùng có hẹn gần nhất ở trên')+'</div><div class="row" style="gap:4px">'+[["list","Danh sách"],["cal","Lịch"],["tbl","Bảng đầy đủ"]].map(([k,l])=>'<button class="btn sm'+(view===k?" pri":"")+'" data-fbv="'+k+'">'+l+'</button>').join("")+'</div></div>';
  if(view==="cal") return h+fbCal(L);
  h+=view==="tbl"?fbTable(L.slice(0,F.n)):L.length?'<div class="fl">'+L.slice(0,F.n).map(fbRow).join("")+'</div>':'<div class="empty">Không có vùng nào khớp.</div>';
  if(L.length>F.n) h+='<div class="row" style="margin-top:8px"><button class="btn" id="fbuMore">Xem thêm ('+(L.length-F.n)+' vùng)</button></div>';
  return h; }
// Ghim hàng tiêu đề của bảng Vùng đơn vị khi cuộn trang (bảng cuộn ngang nên position:sticky không bám theo trang được)
function fbStickyHead(A){
  document.getElementById("fbtFloat")?.remove(); if(fbStickyHead.off) fbStickyHead.off();
  const box=A.querySelector(".fbt"), tbl=box?.querySelector("table"), hr=tbl?.rows[0]; if(!hr) return;
  const fl=document.createElement("div"); fl.id="fbtFloat"; fl.className="fbt"; fl.style.cssText="position:fixed;z-index:15;overflow:hidden;display:none;margin:0;border-top:0;border-radius:0;box-shadow:0 3px 6px rgba(0,0,0,.08)";
  const t2=document.createElement("table"); t2.style.tableLayout="fixed"; const r2=hr.cloneNode(true); t2.appendChild(r2); fl.appendChild(t2); document.body.appendChild(fl);
  const size=()=>{ t2.style.width=tbl.offsetWidth+"px"; [...hr.cells].forEach((c,i)=>{ const w=c.getBoundingClientRect().width+"px", x=r2.cells[i]; x.style.width=x.style.minWidth=x.style.maxWidth=w; x.style.boxSizing="border-box"; x.style.height=c.getBoundingClientRect().height+"px"; }); };
  const upd=()=>{ if(!document.body.contains(box)){ off(); return; }
    const top=document.querySelector("header.top")?.getBoundingClientRect().bottom||0, b=box.getBoundingClientRect(), hh=hr.getBoundingClientRect().height;
    const show=b.top<top&&b.bottom>top+hh*1.5; fl.style.display=show?"block":"none";
    if(show){ fl.style.top=top+"px"; fl.style.left=b.left+"px"; fl.style.width=box.clientWidth+"px"; t2.style.transform="translateX("+(-box.scrollLeft)+"px)"; } };
  const rs=()=>{ size(); upd(); };
  const off=()=>{ removeEventListener("scroll",upd); removeEventListener("resize",rs); box.removeEventListener("scroll",upd); fl.remove(); fbStickyHead.off=null; };
  fbStickyHead.off=off; size(); addEventListener("scroll",upd,{passive:true}); addEventListener("resize",rs); box.addEventListener("scroll",upd,{passive:true}); upd();
  r2.querySelectorAll("[data-fbn],[data-fbd]").forEach(x=>x.removeAttribute("data-fbn")); }
// Báo cáo ngắn các vùng đang lọc còn thiếu gì: mở trang in, người dùng chọn "Lưu thành PDF"
function fbPdf(L){
  const td=fbToday(), e=esc, fn=[];
  const z=L.map(u=>{ const d=u.deep, ok=d&&!d.error, fl=u.flags||[], n=FBN[u.id]||{}, x=[];
    const h12=fl.map((f,i)=>f===1?FB12S[i]:null).filter(Boolean); if(h12.length) x.push('<li><b>Hồ sơ vùng ('+h12.length+'/12):</b> '+e(h12.join(", "))+'</li>');
    if(u.scan===0) x.push('<li><b>Chưa có file scan hồ sơ</b> (tên chứa scan_hoso)</li>'); else if(u.scan===-1) x.push('<li>Không đọc được thư viện vùng</li>');
    if(ok){ const fm=(d.farmers||[]).map(f=>e(f.n||"?")+' ('+[f.i?"số CCCD":"",f.f&&f.b?"ảnh CCCD 2 mặt":f.f?"ảnh CCCD trước":f.b?"ảnh CCCD sau":""].filter(Boolean).join(", ")+')');
      if(fm.length) x.push('<li><b>Nông hộ thiếu ('+fm.length+'):</b> '+fm.join("; ")+'</li>'); else if(d.fNoId||d.fNoImg) x.push('<li><b>Nông hộ:</b> '+d.fNoId+' thiếu số CCCD, '+d.fNoImg+' thiếu ảnh CCCD</li>');
      const pm=(d.plots||[]).filter(p=>p.img||p.pg||p.pl||p.t||p.a||p.z).map(p=>e(p.c||"?")+(p.o?' – '+e(p.o):'')+' ('+[p.img?"ảnh sổ đỏ":"",p.pg?"số tờ":"",p.pl?"số thửa":"",p.t?"số cây":"",p.a?"diện tích":"",p.z?"diện tích 0":""].filter(Boolean).join(", ")+')');
      if(pm.length) x.push('<li><b>Lô thiếu ('+pm.length+'):</b> '+pm.join("; ")+'</li>'); else if(!d.plots&&(d.pNoImg||d.pNoPage||d.pNoPlot||d.pNoTrees||d.pNoArea||d.pZero)) x.push('<li><b>Lô:</b> '+FB_DP.slice(2,8).filter(([k])=>d[k]).map(([k,,sh])=>sh+" "+d[k]).join(", ")+'</li>');
      const dg=d.dupG?.length?d.dupG.map(g=>g.join(" = ")):(d.dupPlots||[]).length?[d.dupPlots.join(", ")]:[]; if(dg.length) x.push('<li><b>Lô trùng tờ, thửa:</b> '+e(dg.join("; "))+'</li>'); }
    else if(d?.error) x.push('<li>Không đọc được nông hộ, lô</li>'); else x.push('<li>Chưa kiểm tra nông hộ, lô</li>');
    const ns=fbNextStep(n); if(ns) x.push('<li><b>Bước tiếp theo:</b> '+(ns.d?fbDate(ns.d)+(ns.d<td?' (trễ)':'')+' · ':'')+e(ns.act||"")+(ns.res?' → '+e(ns.res):'')+'</li>');
    const bad=x.some(s=>!s.startsWith('<li><b>Bước')); if(!bad) fn.push(u.name); return bad?'<section><h3>'+e(u.name||u.id)+'</h3><div class="m">'+e([u.code,u.vendor,[u.ward,u.province].filter(Boolean).join(", "),(FB_STL[u.status]||[u.status||""])[0],ok?d.f+" hộ · "+d.p+" lô":"",u.areaM2!=null?fmtHa(u.areaM2/10000)+" ha":""].filter(Boolean).join(" · "))+'</div><div class="st">'+[fl.length?(u.missing>0?'<span class="b">Hồ sơ vùng: thiếu '+u.missing+'/12</span>':'<span class="g">Hồ sơ vùng: đủ</span>'):'<span>Hồ sơ vùng: chưa kiểm tra</span>',u.scan>0?'<span class="g">Có file scan</span>':u.scan===0?'<span class="b">Chưa có file scan</span>':'',ok?(d.issues>0?'<span class="b">Nông hộ, lô: '+d.issues+' chỗ thiếu</span>':'<span class="g">Nông hộ, lô: đủ</span>'):''].filter(Boolean).join(" · ")+'</div><ul>'+x.join("")+'</ul></section>':''; }).join("");
  // Tổng quan: mỗi mục thiếu → số vùng → tên vùng
  const nm=u=>e(u.name||u.id), rows=[];
  FB12.forEach((l,i)=>{ const v=L.filter(u=>(u.flags||[])[i]===1); rows.push(["Hồ sơ vùng",FB12S[i],v.length,"",v.map(nm)]); });
  { const v=L.filter(u=>u.scan===0); rows.push(["Hồ sơ vùng","File scan hồ sơ",v.length,"",v.map(nm)]); }
  FB_DP.forEach(([k,l])=>{ const v=L.filter(u=>u.deep&&!u.deep.error&&(u.deep[k]||0)>0); rows.push(["Nông hộ, lô",l,v.length,v.reduce((a,u)=>a+u.deep[k],0),v.map(u=>nm(u)+' ('+u.deep[k]+')')]); });
  rows.sort((a,b)=>b[2]-a[2]);
  const has=rows.filter(r=>r[2]), none=rows.filter(r=>!r[2]);
  const dk=L.filter(u=>u.deep&&!u.deep.error), c=(v,l,w)=>'<div class="t"><b'+(w&&v?' class="b"':'')+'>'+v+'</b><span>'+l+'</span></div>';
  const ov='<h2>1. Tổng quan</h2><div class="ts">'+c(L.length,"Vùng")+c(L.length-fn.length,"Vùng còn thiếu",1)+c(fn.length,"Vùng đủ hết")
   +c(L.filter(u=>(u.flags||[]).length&&u.missing===0).length+"/"+L.length,"Đủ 12 mục hồ sơ")+c(L.filter(u=>u.scan>0).length+"/"+L.length,"Có file scan")+c(dk.filter(u=>!u.deep.issues).length+"/"+dk.length,"Đủ nông hộ, lô")+'</div>'
   +(has.length?'<table class="ov"><thead><tr><th>Mục thiếu</th><th class="n">Số vùng</th><th>Vùng thiếu</th></tr></thead><tbody>'+has.map(r=>'<tr><td><b>'+e(r[1])+'</b>'+(r[3]?' <span class="m">('+r[3]+(r[1].startsWith("Nông hộ")?" hộ":r[1].startsWith("Trùng")?" nhóm":" lô")+')</span>':'')+'</td><td class="n"><b class="b">'+r[2]+'</b></td><td>'+r[4].join(", ")+'</td></tr>').join("")+'</tbody></table>':'')
   +(none.length?'<p class="ok"><b>Không vùng nào thiếu:</b> '+e(none.map(r=>r[1]).join(", "))+'</p>':'');
  const f=FBF, fl=[f.q&&'tìm "'+f.q+'"',f.st&&(FB_STL[f.st]||[f.st])[0],f.ven,f.crit&&"lọc: "+(f.crit==="s:1"?"Có file scan":f.crit==="s:0"?"Chưa có file scan":f.crit.startsWith("d:")?(FB_DP.find(x=>x[0]===f.crit.slice(2))||[])[1]:FB12[+f.crit])].filter(Boolean).join(", ");
  const html='<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vùng đơn vị còn thiếu '+td+'</title><style>body{font:13px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1f2937;margin:24px;max-width:900px}h1{font-size:20px;margin:0 0 4px}h3{font-size:14px;margin:0 0 2px}.s{color:#6b7280}section{border-top:1px solid #e5e7eb;padding:8px 0;break-inside:avoid}.m{color:#6b7280;font-size:12px}ul{margin:4px 0 0;padding-left:18px}li{margin:2px 0}.ok{margin-top:10px;color:#15803d}h2{font-size:16px;margin:16px 0 8px}.b{color:#b91c1c}.g{color:#15803d}.st{font-size:12px;margin-top:2px}.ts{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:6px;margin-bottom:10px}.t{border:1px solid #e5e7eb;border-radius:8px;padding:6px 8px}.t b{display:block;font-size:17px}.t span{font-size:12px;color:#6b7280}table.ov{border-collapse:collapse;width:100%}.ov th,.ov td{border-top:1px solid #e5e7eb;padding:3px 6px;text-align:left;vertical-align:top}.ov th{font-size:12px;color:#6b7280;border-top:0}.ov td:first-child{width:34%}.ov .n{text-align:center;width:56px}.ov tr{break-inside:avoid}.dt{break-before:page}.bar{position:sticky;top:0;background:#fff;padding:8px 0;margin-bottom:6px}.bar button{font:inherit;padding:6px 12px;border:1px solid #d1d5db;border-radius:8px;background:#1f5135;color:#fff}@media print{.bar{display:none}body{margin:12mm}}</style></head><body>'
   +'<div class="bar"><button onclick="print()">Lưu PDF / In</button> <span class="s">Chọn máy in "Lưu thành PDF" (Save as PDF).</span></div>'
   +'<h1>Vùng đơn vị còn thiếu thông tin</h1><div class="s">Xuất ngày '+fbDate(td)+(FBU?.syncedAt?' · dữ liệu FarmBase đồng bộ '+e(fbWhen(FBU.syncedAt)):'')+' · '+L.length+' vùng'+(fl?' ('+e(fl)+')':'')+' · '+(L.length-fn.length)+' vùng còn thiếu, '+fn.length+' vùng đủ</div>'
   +ov+'<h2 class="dt">2. Chi tiết từng vùng</h2>'+(z||'<p class="ok">Tất cả vùng trong danh sách đã đủ thông tin.</p>')+(fn.length&&z?'<p class="ok"><b>Đã đủ ('+fn.length+'):</b> '+e(fn.join("; "))+'</p>':'')
   +'<p class="s" style="margin-top:14px">Báo cáo nội bộ, không có số CCCD, số tờ, số thửa. Không gửi ra ngoài công ty.</p><script>setTimeout(()=>print(),400)<\/script></body></html>';
  const w=window.open("","_blank"); if(!w){ toast("Trình duyệt chặn cửa sổ mới, hãy cho phép rồi bấm lại"); return; } w.document.open(); w.document.write(html); w.document.close(); }
function bindFbUnits(A){
  $("#fbuPdf")?.addEventListener("click",()=>fbPdf(fbuList()));
  setTimeout(()=>fbStickyHead(A),0);
  $("#fbuSync")?.addEventListener("click",fbSync);
  $("#fbuRe")?.addEventListener("click",()=>{ FBU=null; if(window.DhUI&&DhUI.progress) FBM.fresh=true; render(); });
  $("#fbuHelp")?.addEventListener("click",()=>{ if(window.HdUI) HdUI.open("vung-fb"); else window.open("huong-dan/vung-farmbase.html","_blank"); });
  const set=(id,k,ev)=>$(id)?.addEventListener(ev||"change",e=>{ FBF[k]=e.target.value; FBF.n=60; if(ev==="input"){ clearTimeout(set.t); set.t=setTimeout(()=>{ render(); const q=$("#fbuQ"); if(q){ q.focus(); q.setSelectionRange(q.value.length,q.value.length); } },250); } else render(); });
  set("#fbuQ","q","input"); set("#fbuSt","st"); set("#fbuVen","ven"); set("#fbuS","s"); set("#fbuOwn","own"); set("#fbuCrit","crit");
  A.querySelectorAll("[data-fbk]").forEach(b=>b.addEventListener("click",()=>{ const k=b.dataset.fbk; FBF.k=FBF.k===k?"":k; FBF.n=60; render(); }));
  $("#fbuNoCrit")?.addEventListener("click",()=>{ FBF={...FBF,q:"",st:"",ven:"",k:"",s:"",own:"",crit:""}; render(); });
  A.querySelectorAll("[data-fr]").forEach(r=>r.addEventListener("click",e=>{ if(!e.target.closest("button,input,label,a")) openFbDetail(r.dataset.fr); }));
  A.querySelectorAll("[data-fgq]").forEach(b=>b.addEventListener("click",()=>fbLog(b.dataset.fgq)));
  A.querySelectorAll("[data-fnv]").forEach(b=>b.addEventListener("click",()=>vjOpen("tao/vung="+b.dataset.fnv)));
  A.querySelectorAll("[data-fnx]").forEach(i=>i.addEventListener("change",async()=>{ if(!i.value||i.value<i.min) return; i.disabled=true; const u=FBU.units.find(x=>x.id===i.dataset.fnx); await fbSet(u.id,{next_on:i.value},"Đã đặt ngày "+fbDate(i.value).slice(0,5)+": "+fbShort(u)); }));
  $("#fbuMore")?.addEventListener("click",()=>{ FBF.n+=100; render(); });
  A.querySelectorAll("[data-fbn]").forEach(b=>b.addEventListener("click",()=>openFbNote(b.dataset.fbn)));
  A.querySelectorAll("[data-fbd]").forEach(b=>b.addEventListener("click",()=>openFbDetail(b.dataset.fbd)));
  A.querySelectorAll("[data-fbv]").forEach(b=>b.addEventListener("click",()=>{ FBF.view=b.dataset.fbv; render(); }));
  A.querySelectorAll("[data-fbm]").forEach(b=>b.addEventListener("click",()=>{ const k=+b.dataset.fbm; if(!k){ FBF.mon=""; } else { const [y,m]=(FBF.mon||fbToday().slice(0,7)).split("-").map(Number), d=new Date(Date.UTC(y,m-1+k,1)); FBF.mon=d.toISOString().slice(0,7); } render(); }));
  $("#fbuCsv")?.addEventListener("click",()=>{ const L=fbuList(), q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
    const head=["Tên vùng","Mã","Trạng thái","Tổ chức","Xã","Tỉnh","Diện tích (ha)","Số mục hồ sơ thiếu",...FB12,"Số nông hộ","Số lô",...FB_DP.map(x=>x[1]),"Lô trùng thửa","File scan hồ sơ","Ngày thu hoạch","Ngày kết thúc vụ","Ghi chú","Bước tiếp theo","Đồng bộ lúc"];
    const rows=L.map(u=>[u.name,u.code,(FB_STL[u.status]||[u.status])[0],u.vendor,u.ward,u.province,u.areaM2!=null?(u.areaM2/10000).toFixed(2):"",u.missing,...(u.flags||[]).map(x=>x===1?"Thiếu":x===0?"Đủ":"Chưa kiểm tra"),u.deep?.f??"",u.deep?.p??"",...FB_DP.map(([k])=>u.deep?.error?"Lỗi":u.deep?.[k]??""),(u.deep?.dupPlots||[]).join(" "),u.scan==null?"":u.scan===-1?"Lỗi":u.scan,FBN[u.id]?.harvest||"",FBN[u.id]?.seasonEnd||"",FBN[u.id]?.note||"",(()=>{ const x=fbNextStep(FBN[u.id]); return x?[fbDate(x.d),x.act,x.res].filter(Boolean).join(" · "):""; })(),u.syncedAt]);
    const blob=new Blob(["﻿"+[head,...rows].map(r=>r.map(q).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="vung-farmbase_"+todayStr()+".csv"; a.click(); });
}

/* ---------- Menu: bản tinh gọn (2.0) chỉ còn nhóm Đơn vị và Quản trị, không còn bật/tắt menu.
   Bản đầy đủ có mọi trang cũ: tag ban-day-du / v1.10.0. Quyền xem Thực địa lưu ở sales_settings key "fw_view". ---------- */
let FW_VIEW=new Set();
// xem mục Thực địa, sales: owner, và tài khoản owner cấp (máy chủ kiểm tra lại bằng fw_mgr())
function canFw(){ return !!PROFILE&&(PROFILE.role==="owner"||FW_VIEW.has(PROFILE.id)); }
async function menuLoad(){ try{ const {data}=await SB.from("sales_settings").select("key,value").in("key",["fw_view","reporters"]); const v=k=>{ const x=(data||[]).find(r=>r.key===k)?.value; return Array.isArray(x?.users)?x.users:[]; }; FW_VIEW=new Set(v("fw_view")); await repSet(v("reporters")); }catch(_){ FW_VIEW=new Set(); } }
// ai phải báo cáo công việc (owner chọn ở trang Tài khoản, sales_settings key "reporters" {users}); rỗng là mọi nhân sự
let REPS=[], REPP=[];
async function repSet(users){ REPS=users; REPP=[]; if(!users.length) return; if(PROFILE&&PROFILE.role==="staff"){ REPP=users.includes(PROFILE.id)?[PROFILE.person_id]:[]; return; }
  const {data}=await SB.from("profiles").select("id,person_id").in("id",users); REPP=(data||[]).map(p=>p.person_id).filter(Boolean); }
window.mustRep=id=>!REPS.length||REPS.includes(id); // theo tài khoản
window.mustRepP=k=>!REPS.length||REPP.includes(k); // theo mã nhân sự
function menuFirst(){ return NAV.flatMap(g=>g[3]).find(navOk)||null; }
function navFix(){ if(!PROFILE) return; const v=ui.view;
  if(v!=="menu-trong"&&navOk(v)) return;
  const f=menuFirst(); ui.view=f||"menu-trong"; if(f&&location.hash!=="#"+f) history.replaceState(null,"","#"+f); }
function vMenuNone(){ return '<div class="empty">Tài khoản của bạn chưa có mục nào được mở. Nhờ owner cấp quyền trong trang Tài khoản.</div>'; }
function vMenus(){ return isOwner()?vRepAcc()+vFwAcc():""; }
// Ai phải báo cáo công việc: chưa chọn ai thì tính mọi nhân sự
function vRepAcc(){ const L=(ACC||[]).filter(u=>u.active&&["manager","staff"].includes(u.role));
  return '<div class="panel" style="margin-top:12px" id="repAcc"><h2 style="margin:0">Ai phải báo cáo công việc</h2><div class="sub">Người được tích bị nhắc khi chưa báo cáo và hiện trong các bảng thống kê (Điều hành, Thực địa). Người không tích vẫn được giao việc như thường.</div>'
   +'<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:4px 12px;margin-top:8px">'+L.map(u=>'<label class="chk"><input type="checkbox" class="repOn" value="'+esc(u.id)+'"'+(window.mustRep(u.id)?" checked":"")+'><span>'+esc(u.name||u.email)+'</span></label>').join("")+'</div><div class="sub" id="repM" style="margin-top:6px"></div></div>'; }
async function repSave(A,c){ const X=[...A.querySelectorAll(".repOn")], on=X.filter(x=>x.checked).map(x=>x.value), m=$("#repM");
  if(!on.length){ c.checked=true; m.textContent="Cần ít nhất một người."; return; }
  X.forEach(x=>x.disabled=true); m.textContent="Đang lưu…"; const {error}=await SB.from("sales_settings").upsert({key:"reporters",value:{users:on},updated_at:new Date().toISOString(),updated_by:PROFILE.id}); X.forEach(x=>x.disabled=false);
  if(error){ c.checked=!c.checked; m.textContent="Chưa lưu được: "+error.message; return; }
  await repSet(on); m.textContent="Đã lưu, "+on.length+" người phải báo cáo."; toast("Đã lưu người phải báo cáo"); }
function vFwAcc(){
  const L=(ACC||[]).filter(u=>u.active&&u.role!=="owner"&&u.role!=="viewer");
  return '<div class="panel" style="margin-top:12px"><h2 style="margin:0">Xem Thực địa, sales</h2><div class="sub">Người được tích thấy mục Thực địa, sales: hành trình, ảnh check-in, việc của mọi người, và giao việc thực địa. Người không được tích chỉ thấy việc của chính mình trên trang thực địa. Owner luôn thấy.</div>'
   +'<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:4px 12px;margin-top:8px">'+(L.length?L.map(u=>'<label class="chk"><input type="checkbox" class="fwOn" value="'+esc(u.id)+'"'+(FW_VIEW.has(u.id)?" checked":"")+'><span>'+esc(u.name||u.email)+'</span></label>').join(""):'<div class="empty">Chưa có tài khoản.</div>')+'</div><div class="sub" id="fwM" style="margin-top:6px"></div></div>';
}
async function fwSave(on){ const m=$("#fwM"); if(m) m.textContent="Đang lưu…";
  const {error}=await SB.from("sales_settings").upsert({key:"fw_view",value:{users:[...on]},updated_at:new Date().toISOString(),updated_by:PROFILE.id});
  if(error){ if(m) m.textContent="Chưa lưu được: "+error.message; return false; }
  FW_VIEW=new Set(on); toast("Đã lưu quyền xem thực địa"); if(m) m.textContent="Đã lưu. Người được cấp thấy sau khi tải lại trang."; return true; }
function bindMenus(A){
  A.querySelectorAll(".repOn").forEach(c=>c.addEventListener("change",()=>repSave(A,c)));
  A.querySelectorAll(".fwOn").forEach(c=>c.addEventListener("change",async()=>{ const on=new Set(FW_VIEW); c.checked?on.add(c.value):on.delete(c.value); A.querySelectorAll(".fwOn").forEach(x=>x.disabled=true); const ok=await fwSave(on); A.querySelectorAll(".fwOn").forEach(x=>x.disabled=false); if(!ok) c.checked=!c.checked; }));
}

/* ---------- Thực địa, sales: nhúng tab Giám sát của thuc-dia.html (cùng phiên đăng nhập). Owner và người được cấp (canFw). ---------- */
function vFieldWork(){
  if(!canFw()) return '<div class="empty">Bạn chưa được cấp quyền xem Thực địa, sales. Nhờ owner cấp trong trang Tài khoản.</div>';
  return '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 4px"><h1 style="margin:0;flex:1">Thực địa, sales</h1>'+(phone()?'':'<button class="btn" type="button" id="fwPhone">Xem trên khung điện thoại</button>')+'</div><iframe id="fwFrame" src="'+fwUrl("embed=1")+'#giam-sat" title="Thực địa, sales" scrolling="no" style="width:100%;height:700px;border:0;display:block;background:transparent;overflow:hidden"></iframe>';
}
// khung liền mạch: tự kéo cao theo nội dung, không có thanh cuộn riêng
let FW_RO=null;
// khung điện thoại trên máy tính: chạy đúng trang nhân sự dùng, bằng tài khoản đang đăng nhập, ghi là ghi thật
function phoneView(){
  if(document.getElementById("phView")) return; const d=document.createElement("div"); d.id="phView"; d.setAttribute("role","dialog"); d.setAttribute("aria-label","Khung điện thoại");
  d.style.cssText="position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.8);display:flex;gap:16px;align-items:center;justify-content:center;padding:12px";
  d.innerHTML='<iframe src="'+fwUrl()+'#hom-nay" title="Đi thực địa trên điện thoại" allow="camera;geolocation" style="width:390px;height:min(844px,100%);border:8px solid #111;border-radius:28px;background:#fff;box-sizing:content-box;flex:none"></iframe><div style="color:#fff;max-width:230px;font-size:14px;line-height:1.5"><button class="btn" type="button" id="phX" style="background:#fff;color:#111">Đóng</button>'+(REAL?'<p><b>Đang xem như '+esc(PROFILE.name||PROFILE.email)+'.</b> Thấy đúng việc, khách, kế hoạch của người này. Không ghi được, không lấy vị trí.</p>':'<p><b>Đây là trang thật.</b> Check-in, ghi việc ở đây được lưu bằng tài khoản của bạn.</p><p>Vị trí lấy theo máy tính nên có thể lệch. Chụp ảnh dùng webcam.</p>')+'</div>';
  const end=()=>{ d.remove(); removeEventListener("keydown",key); removeEventListener("hashchange",end); }, key=e=>{ if(e.key==="Escape") end(); };
  document.body.appendChild(d); document.getElementById("phX").onclick=end; d.onclick=e=>{ if(e.target===d) end(); }; addEventListener("keydown",key); addEventListener("hashchange",end); document.getElementById("phX").focus();
}
function bindFieldWork(){
  const pb=document.getElementById("fwPhone"); if(pb) pb.onclick=phoneView;
  const f=document.getElementById("fwFrame"); if(!f) return;
  const fit=()=>{ try{ const d=f.contentDocument; if(!d||!d.body) return; const h=Math.max(d.body.scrollHeight,400); if(Math.abs(f.offsetHeight-h)>4) f.style.height=h+"px"; }catch(_){ } };
  f.addEventListener("load",()=>{ fit(); try{ FW_RO&&FW_RO.disconnect(); FW_RO=new ResizeObserver(fit); FW_RO.observe(f.contentDocument.body); }catch(_){ } });
}


/* ---------- Sự kiện công ty (#su-kien, nhóm Đơn vị): lịch sự kiện, thông tin (chủ đề, đối tác, số người), checklist công việc, báo cáo, nhiều ảnh.
   Dùng chung dữ liệu docs loại events (kind "sukien") với trang Lịch, mở bằng drawEvent. Checklist lưu ở events.data.checklist = [{k,t,ph,who,done,by,at}]. ---------- */
const EV_PH=[["truoc","Trước sự kiện"],["tai","Tại sự kiện"],["sau","Sau sự kiện"]];
const EV_CK_TPL=[["truoc","Chốt chủ đề, chương trình, thời gian"],["truoc","Chốt địa điểm, bàn ghế, âm thanh, máy chiếu"],["truoc","Gửi thư mời, xác nhận khách và đối tác"],["truoc","Banner, backdrop, standee"],["truoc","Tài liệu, quà tặng, phiếu đăng ký"],
  ["tai","Đón khách, lấy danh sách ký tên"],["tai","Chụp ảnh, quay video"],["tai","Ghi nhận khách quan tâm, nhu cầu"],
  ["sau","Gửi cảm ơn khách, đối tác"],["sau","Tải ảnh, viết báo cáo sự kiện"],["sau","Giao việc chăm sóc khách quan tâm"]];
function evCkTpl(){ return EV_CK_TPL.map(([ph,t])=>({k:uid(),t,ph,who:"",done:false})); }
function evCkN(e){ const c=e.checklist||[]; return [c.filter(x=>x.done).length,c.length]; }
function evCkBlock(id,e){
  const c=e.checklist||[], [d,n]=evCkN(e), ro=PROFILE?.role==="viewer";
  const ppl=Object.entries(S.people).sort((a,b)=>a[1].name.localeCompare(b[1].name,"vi"));
  let h='<div class="panel"><div class="row between"><h2>Checklist công việc ('+d+'/'+n+')</h2>'+(n?'<span class="pill '+(d===n?"good":"info")+'">'+Math.round(d*100/n)+'%</span>':'')+'</div>';
  if(n) h+='<div style="height:6px;border-radius:3px;background:var(--line,#e5e5e5);overflow:hidden;margin:4px 0 8px"><div style="height:100%;width:'+Math.round(d*100/n)+'%;background:var(--brand,#2e6b3f)"></div></div>';
  EV_PH.forEach(([pk,pl])=>{ const it=c.map((x,i)=>[x,i]).filter(([x])=>(x.ph||"truoc")===pk); if(!it.length) return;
    h+='<div class="sub" style="margin:8px 0 4px"><b>'+pl+'</b></div><div style="display:grid;gap:4px">'+it.map(([x])=>'<div class="row" style="gap:8px;align-items:flex-start;flex-wrap:nowrap"><input type="checkbox" data-ck="'+esc(x.k)+'"'+(x.done?" checked":"")+(ro?" disabled":"")+' aria-label="'+esc(x.t)+'" style="margin-top:3px;flex:none"><div style="flex:1;min-width:0;overflow-wrap:anywhere"><span style="'+(x.done?"text-decoration:line-through;opacity:.6":"")+'">'+esc(x.t)+'</span>'+(x.who?' <span class="sub">· '+esc(pname(x.who))+'</span>':'')+(x.done&&x.by?'<div class="sub">Xong: '+esc(pname(x.by)||"")+(x.at?' · '+esc(dmy(x.at.slice(0,10))):'')+'</div>':'')+'</div>'+(ro?'':'<button type="button" class="btn sm" data-ckrm="'+esc(x.k)+'" aria-label="Bỏ mục">Bỏ</button>')+'</div>').join("")+'</div>'; });
  if(!n) h+='<div class="sub">Chưa có mục nào.'+(ro?'':' <button type="button" class="btn sm" id="ck_tpl">Dùng checklist mẫu</button>')+'</div>';
  if(!ro) h+='<div style="display:grid;gap:6px;margin-top:10px"><input id="ck_t" placeholder="Thêm việc, ví dụ: in 200 tờ rơi" aria-label="Việc cần làm"><div class="row" style="gap:6px;flex-wrap:nowrap"><select id="ck_ph" aria-label="Giai đoạn" style="flex:1;min-width:0">'+EV_PH.map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join("")+'</select><select id="ck_who" aria-label="Người làm" style="flex:1;min-width:0"><option value="">Người làm</option>'+ppl.map(([k,p])=>'<option value="'+k+'">'+esc(p.name)+'</option>').join("")+'</select><button type="button" class="btn sm" id="ck_add">Thêm</button></div></div>';
  return h+'</div>';
}
function evCkBind(L,id){
  const cur=()=>[...(S.events[id]?.checklist||[])];
  L.querySelectorAll("[data-ck]").forEach(b=>b.addEventListener("change",async()=>{ const c=cur().map(x=>x.k===b.dataset.ck?{...x,done:b.checked,by:b.checked?(me||""):"",at:b.checked?new Date().toISOString():""}:x); b.disabled=true; if(!await upd("events",id,{checklist:c,...stamp()})) b.checked=!b.checked; b.disabled=false; }));
  L.querySelectorAll("[data-ckrm]").forEach(b=>b.addEventListener("click",async()=>{ if(b.dataset.c!=="1"){ b.dataset.c="1"; b.textContent="Bỏ?"; return; } await upd("events",id,{checklist:cur().filter(x=>x.k!==b.dataset.ckrm),...stamp()}); }));
  L.querySelector("#ck_tpl")?.addEventListener("click",async()=>{ if(await upd("events",id,{checklist:[...cur(),...evCkTpl()],...stamp()})) toast("Đã thêm checklist mẫu"); });
  const add=async()=>{ const t=$("#ck_t").value.trim(); if(!t){ $("#ck_t").focus(); return; } const it={k:uid(),t:t.slice(0,200),ph:$("#ck_ph").value,who:$("#ck_who").value,done:false};
    if(await upd("events",id,{checklist:[...cur(),it],...stamp()})){ toast("Đã thêm"); setTimeout(()=>$("#ck_t")?.focus(),200); } };
  L.querySelector("#ck_add")?.addEventListener("click",add);
  L.querySelector("#ck_t")?.addEventListener("keydown",ev=>{ if(ev.key==="Enter"){ ev.preventDefault(); add(); } });
}
function coEvRow(k,e){
  const d=e.date?new Date(e.date+"T00:00:00"):null, [cd,cn]=evCkN(e), ph=(e.photos||[]).length, att=e.report?.attendees, miss=evNeedsReport(e);
  const meta=[e.time,e.place].filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join("");
  const line=[e.topic?'Chủ đề: '+e.topic:'',e.partners?'Đồng hành: '+e.partners:''].filter(Boolean).map(x=>'<div class="sub" style="overflow-wrap:anywhere">'+esc(x.length>120?x.slice(0,120)+"…":x)+'</div>').join("");
  const nums=[cn?'Checklist '+cd+'/'+cn:'',att?att+' người dự'+(e.expect?' / '+e.expect+' dự kiến':''):e.expect?'Dự kiến '+e.expect+' người':'',ph?ph+' ảnh':''].filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join("");
  return '<button class="ev" data-ev="'+esc(k)+'"><span class="dt">'+(d?WD[d.getDay()]:"")+'<b>'+(e.date?e.date.slice(8,10):"?")+'</b>'+(e.date?e.date.slice(5,7):"")+'</span><span style="min-width:0"><div class="nm">'+esc(e.title||"(chưa có tên)")+'</div>'+(meta?'<div class="meta">'+meta+'</div>':'')+line+(nums?'<div class="meta">'+nums+'</div>':'')+'</span><span class="rt">'+(miss?'<span class="pill bad">Thiếu báo cáo</span>':'<span class="pill '+(e.status==="done"?"good":e.status==="cancel"?"":e.status==="draft"?"warn":"info")+'">'+esc(ESTAT[e.status||"plan"])+'</span>')+'</span></button>';
}
function vCoEv(){
  ui.cef=ui.cef||"up"; const f=ui.cef, t=todayStr();
  const all=Object.entries(S.events||{}).filter(([,e])=>e.kind==="sukien");
  const missN=all.filter(([,e])=>evNeedsReport(e)).length, upN=all.filter(([,e])=>(e.end||e.date||"")>=t&&e.status!=="cancel").length;
  let es=f==="up"?all.filter(([,e])=>(e.end||e.date||"")>=t&&e.status!=="cancel"):f==="past"?all.filter(([,e])=>(e.end||e.date||"")<t):f==="miss"?all.filter(([,e])=>evNeedsReport(e)):all;
  es.sort((a,b)=>(a[1].date+(a[1].time||"")).localeCompare(b[1].date+(b[1].time||""))); if(f!=="up") es.reverse();
  const ro=PROFILE?.role==="viewer";
  let h='<div class="row between" style="gap:8px"><div style="min-width:0"><h1>Sự kiện công ty</h1><div class="sub">Lịch sự kiện, thông tin đối tác, checklist việc cần làm, báo cáo và ảnh sau sự kiện. Bấm vào sự kiện để cập nhật.</div></div>'+(ro?'':'<button class="btn pri" id="coEvNew">+ Thêm sự kiện</button>')+'</div>';
  h+='<div class="filters"><div class="focusbar" role="group" aria-label="Thời gian">'+[["up","Sắp tới · "+upN],["past","Đã qua"],["miss","Thiếu báo cáo · "+missN],["all","Tất cả"]].map(([k,l])=>'<button data-cef="'+k+'" aria-pressed="'+(f===k)+'">'+l+'</button>').join("")+'</div></div>';
  if(!es.length) return h+'<div class="empty">'+(f==="up"?'Chưa có sự kiện sắp tới.'+(ro?'':' Bấm "+ Thêm sự kiện" để ghi lịch.'):'Không có sự kiện nào ở mục này.')+'</div>';
  return h+'<div class="list">'+es.map(([k,e])=>'<div style="margin-bottom:8px">'+coEvRow(k,e)+'</div>').join("")+'</div>';
}
function bindCoEv(A){
  $("#coEvNew")?.addEventListener("click",()=>openEvent(null,{kind:"sukien"}));
  A.querySelectorAll("[data-cef]").forEach(b=>b.addEventListener("click",()=>{ ui.cef=b.dataset.cef; render(); }));
}
