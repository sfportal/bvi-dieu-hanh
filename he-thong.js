// Hệ thống: bắt lỗi JavaScript gửi về Edge Function nhat-ky-loi, và khung "Hệ thống" trong trang Tài khoản (chỉ owner):
// phiên bản đang chạy, có bản mới chưa, kiểm tra máy chủ, nhật ký lỗi giao diện 7 ngày.
// Phiên bản window.APP_VER do tools/build.py ghi vào index.html từ file VERSION. Bản dựng = giờ xuất bản của index.html
// (Last-Modified của GitHub Pages, đọc qua document.lastModified), nên index.html không chứa mã thay đổi theo nội dung.
(function(){
const REPO="https://github.com/sfportal/bvi-dieu-hanh";
let URL0="", KEY="", SB=null, Q=[], SENT=new Set(), NSENT=0, T=null, ROOT=null, LOG=null, CHK=null, BUSY=false;
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=t=>{ if(typeof window.toast==="function") window.toast(t); };
const LM=Date.parse(document.lastModified)||0; // giờ xuất bản trang đang mở
const p2=n=>String(n).padStart(2,"0"), dt=t=>{ const d=new Date(t); return p2(d.getHours())+":"+p2(d.getMinutes())+" "+p2(d.getDate())+"/"+p2(d.getMonth()+1)+"/"+d.getFullYear(); };
const ver=()=>(window.APP_VER||"?")+(LM?" · bản "+dt(LM):"");
async function tok(){ try{ const {data}=await SB.auth.getSession(); return data.session?.access_token||""; }catch(_){ return ""; } }
async function post(body){
  const t=SB?await tok():"";
  const res=await fetch(URL0+"/functions/v1/nhat-ky-loi",{method:"POST",headers:{"Content-Type":"application/json",apikey:KEY,Authorization:"Bearer "+(t||KEY)},body:JSON.stringify(body),keepalive:true});
  return res.json();
}
/* ---------- bắt lỗi ---------- */
function push(e){
  if(!e||!e.msg) return;
  // lỗi từ tiện ích trình duyệt, script khác miền (không có chi tiết) thì bỏ
  if(/^Script error\.?$/i.test(e.msg)||/^(chrome|moz|safari)-extension:/.test(e.src||"")) return;
  const k=e.msg+"|"+(e.src||"")+"|"+(e.line||0);
  if(SENT.has(k)||NSENT>=20) return; SENT.add(k); NSENT++;
  Q.push({...e,page:location.href}); clearTimeout(T); T=setTimeout(flush,3000);
}
async function flush(){ if(!URL0||!Q.length) return; const b=Q.splice(0,5); try{ await post({action:"report",ver:ver(),errors:b}); }catch(_){} if(Q.length) T=setTimeout(flush,3000); }
window.addEventListener("error",ev=>{ if(ev.target&&ev.target!==window&&ev.target.tagName){ const s=ev.target.src||ev.target.href||""; if(ev.target.tagName==="SCRIPT") push({msg:"Không tải được script",src:s}); return; }
  push({msg:String(ev.message||"Lỗi"),src:ev.filename||"",line:ev.lineno,col:ev.colno,stack:ev.error&&ev.error.stack||""}); },true);
window.addEventListener("unhandledrejection",ev=>{ const r=ev.reason; const m=String((r&&r.message)||r||"Promise bị từ chối");
  if(/Failed to fetch|NetworkError|Load failed|AbortError/i.test(m)) return; // mất mạng không phải lỗi mã
  push({msg:m,stack:r&&r.stack||""}); });
/* ---------- khung Hệ thống (owner) ---------- */
async function loadLog(){ try{ const r=await post({action:"list",days:7}); LOG=r.error?{error:r.error}:r; }catch(e){ LOG={error:"Không kết nối được máy chủ"}; } paint(); }
async function check(){
  BUSY=true; paint(); const out={};
  const t0=performance.now();
  try{ const r=await fetch(URL0+"/auth/v1/health",{headers:{apikey:KEY}}); out.auth=r.ok?Math.round(performance.now()-t0)+" ms":"lỗi "+r.status; }catch(_){ out.auth="không kết nối"; }
  const t1=performance.now();
  try{ const {error}=await SB.from("profiles").select("id",{head:true,count:"exact"}).limit(1); out.db=error?"lỗi: "+error.message:Math.round(performance.now()-t1)+" ms"; }catch(_){ out.db="không kết nối"; }
  try{ const r=await fetch(location.pathname+"?_="+Date.now(),{method:"HEAD",cache:"no-store"}); out.live=Date.parse(r.headers.get("last-modified")||"")||0; }catch(_){ out.live=0; }
  out.at=new Date(); CHK=out; BUSY=false; paint();
}
function vLog(){
  if(!LOG) return '<div class="sub">Đang tải…</div>';
  if(LOG.error) return '<div class="alert bad">'+esc(LOG.error==="owner_only"?"Chỉ owner xem được":/not.found|404|Failed/i.test(LOG.error)?"Máy chủ chưa bật nhật ký lỗi (chưa triển khai hàm nhat-ky-loi).":LOG.error)+'</div>';
  const rows=[]; (LOG.days||[]).forEach(d=>(d.items||[]).forEach(it=>rows.push({...it,day:d.day})));
  if(!rows.length) return '<div class="sub">Không có lỗi giao diện nào trong 7 ngày.</div>';
  rows.sort((a,b)=>a.last<b.last?1:-1);
  const tot=rows.reduce((a,r)=>a+(r.n||1),0);
  return '<div class="sub" style="margin-bottom:6px">'+rows.length+' lỗi khác nhau, '+tot+' lần.</div>'
    +rows.slice(0,60).map(r=>{ const d=new Date(r.last); const p=n=>String(n).padStart(2,"0");
      const where=(r.src||"").split("/").pop()+(r.line?":"+r.line:"");
      return '<details style="border-top:1px solid var(--line);padding:6px 0"><summary style="cursor:pointer;overflow-wrap:anywhere"><b>'+esc(r.msg)+'</b> <span class="pill">'+(r.n||1)+' lần</span><div class="sub">'+p(d.getHours())+':'+p(d.getMinutes())+' '+p(d.getDate())+'/'+p(d.getMonth()+1)+' · '+esc((r.users||[]).join(", "))+(where?' · '+esc(where):'')+'</div></summary>'
        +'<div class="sub" style="overflow-wrap:anywhere">Trang: '+esc(r.page||"")+'<br>Phiên bản: '+esc(r.ver||"")+'<br>Trình duyệt: '+esc(r.ua||"")+'</div>'
        +(r.stack?'<pre style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:11px;max-height:180px;overflow:auto;background:var(--sunk);padding:6px;border-radius:6px">'+esc(r.stack)+'</pre>':'')+'</details>'; }).join("");
}
function vChk(){
  if(BUSY) return '<div class="sub">Đang kiểm tra…</div>';
  if(!CHK) return '<div class="sub">Bấm "Kiểm tra" để đo đăng nhập, cơ sở dữ liệu và xem trang web đang chạy bản nào.</div>';
  const same=CHK.live&&LM&&Math.abs(CHK.live-LM)<5000;
  return '<div class="sub">Đăng nhập: <b>'+esc(CHK.auth)+'</b> · Dữ liệu: <b>'+esc(CHK.db)+'</b></div>'
    +'<div class="sub" style="margin-top:4px">'+(!CHK.live?'Không đọc được bản trên web.':same?'Đang dùng bản mới nhất trên web.':'Trên web đã có bản mới hơn (xuất bản '+esc(dt(CHK.live))+'). <a href="#" id="htReload">Tải lại trang</a>')+'</div>';
}
function paint(){
  if(!ROOT||!ROOT.isConnected) return;
  ROOT.innerHTML='<div class="panel" style="margin-top:12px"><div class="row between" style="flex-wrap:wrap;gap:8px"><div><h2 style="margin:0">Hệ thống</h2><div class="sub">Phiên bản <b>'+esc(ver())+'</b></div></div>'
    +'<div class="row" style="flex-wrap:wrap;gap:6px"><a class="btn sm" target="_blank" rel="noopener" href="'+REPO+'/blob/main/CHANGELOG.md">Thay đổi</a><a class="btn sm" target="_blank" rel="noopener" href="'+REPO+'/actions">Kiểm tra, xuất bản</a><button class="btn sm" id="htChk">Kiểm tra</button></div></div>'
    +'<div style="margin-top:8px">'+vChk()+'</div>'
    +'<div class="row between" style="margin-top:14px;flex-wrap:wrap;gap:6px"><b>Lỗi giao diện 7 ngày</b><div class="row" style="gap:6px"><button class="btn sm" id="htLoad">Tải lại</button><button class="btn sm" id="htClr">Xóa hết</button></div></div>'
    +'<div style="margin-top:6px">'+vLog()+'</div></div>';
  ROOT.querySelector("#htChk").addEventListener("click",check);
  ROOT.querySelector("#htLoad").addEventListener("click",()=>{ LOG=null; paint(); loadLog(); });
  ROOT.querySelector("#htClr").addEventListener("click",async()=>{ if(!confirm("Xóa toàn bộ nhật ký lỗi giao diện?")) return; const r=await post({action:"clear"}).catch(()=>({error:"Lỗi mạng"})); toast(r.error?r.error:"Đã xóa"); LOG=null; loadLog(); });
  ROOT.querySelector("#htReload")?.addEventListener("click",e=>{ e.preventDefault(); location.reload(); });
}
window.HT={
  init(o){ URL0=o.url; KEY=o.key; SB=o.sb; if(Q.length){ clearTimeout(T); T=setTimeout(flush,3000); } },
  mount(el,me){ if(!el||!me||me.role!=="owner") return; ROOT=el; paint(); if(!LOG) loadLog(); },
  ver,
  // để kiểm thử: HT._push({msg:"..."})
  _push:push
};
})();
