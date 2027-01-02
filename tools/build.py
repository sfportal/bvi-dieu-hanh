import re,sys
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))  # chạy được từ bất kỳ thư mục nào
src=open('source.html').read(); core=open('core.js').read()
s=src
def R(a,b,cnt=1):
    global s; assert s.count(a)==cnt,(s.count(a),a[:70]); s=s.replace(a,b)
# document skeleton
s='<!doctype html>\n<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow">\n'+s
R('<header class="top">','</head><body>\n<header class="top">')
s=s.rstrip()+'\n</body></html>\n'
# user menu instead of "Tôi là"
R('<div class="me"><span class="lbl sub">Tôi là</span><select id="meSel" aria-label="Chọn tên của bạn"></select></div>','<div class="me" id="meBox"><button class="btn sm" id="meBtn" style="max-width:220px;overflow:hidden;text-overflow:ellipsis">Tài khoản</button><select id="meSel" hidden></select></div>')
R('$("#meSel").addEventListener("change",e=>{me=e.target.value||null;saveUi();render();});','$("#meBtn").addEventListener("click",()=>{ if(PROFILE) openMe(); });')
R('try{const s=JSON.parse(localStorage.getItem("bvi-ui")||"{}"); if(s.me)me=s.me;','try{const s=JSON.parse(localStorage.getItem("bvi-ui")||"{}");')
# libraries
R('<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>','<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>\n<script src="sales-core.js"></script>\n<script src="jobs-core.js"></script>\n<script src="jobs-ui.js"></script>\n<script src="kpi-core.js"></script>\n<script src="kq-ui.js"></script>')
# nhiều doanh nghiệp, superadmin (org-ui.js)
R('<script src="kq-ui.js"></script>','<script src="kq-ui.js"></script>\n<script src="org-ui.js"></script>\n<script src="hd-ui.js"></script>\n<script src="dh-core.js"></script>\n<script src="dh-ui.js"></script>')
# replace claude-based boot + data helpers with core
a=s.index('/* ---------- db ---------- */'); b=s.index('const stamp=()=>')
s=s[:a]+core+'\n'+s[b:]
R('function renderMe(){\n  const ps=Object.entries(S.people).sort((a,b)=>a[1].name.localeCompare(b[1].name,"vi"));\n  $("#meSel").innerHTML=\'<option value="">Chọn tên…</option>\'+ps.map(([k,p])=>\'<option value="\'+k+\'"\'+(k===me?" selected":"")+\'>\'+esc(p.name)+\'</option>\').join("");\n}\n','')
# roles
R('function canManage(){ const p=S.people[me]; return userCan || !!(p&&(p.team==="lead"||p.team==="dieuphoi")); }','function canManage(){ return !!PROFILE&&["owner","manager"].includes(PROFILE.role); }')
# routes: accounts page
R('ui.view=VIEWS.some(v=>v[0]===h)||h==="khach"?h:"tong-quan";','ui.view=VIEWS.some(v=>v[0]===h)||h==="tai-khoan"||h==="nhat-ky"||h==="api"||h==="vung-fb"||h==="viec-fb"||h==="kq-fb"||h==="thuc-dia"||h==="khach-giu"||h==="hd-don-vi"||h==="dieu-hanh"?h:"dieu-hanh";')
# link chia sẻ một công việc: #viec-fb/viec/<mã> (người mở phải đăng nhập, quyền xem do máy chủ kiểm tra). Giữ phần sau để mở đúng việc, thanh địa chỉ về #viec-fb
R('  const h=(location.hash||"").replace("#","");','  let h=(location.hash||"").replace("#","");\n  if(/^viec-fb\\//.test(h)){ window.VJ_DEEP=h.slice(8); h="viec-fb"; history.replaceState(null,"","#viec-fb"); if(ready&&window.JobsUI&&ui.view==="viec-fb"&&document.getElementById("vjRoot")){ const p=window.VJ_DEEP; window.VJ_DEEP=""; JobsUI.go(p); return; } }')
R('  else if(v==="su-kien") el.innerHTML=vCoEv();','  else if(v==="su-kien") el.innerHTML=vCoEv();\n  else if(v==="dieu-hanh") el.innerHTML=vDh();\n  else if(v==="tai-khoan") el.innerHTML=vAccounts();\n  else if(v==="nhat-ky") el.innerHTML=vLog();\n  else if(v==="api") el.innerHTML=vApi();\n  else if(v==="vung-fb") el.innerHTML=vFbUnits();\n  else if(v==="viec-fb") el.innerHTML=vJobs();\n  else if(v==="kq-fb") el.innerHTML=vKq();\n  else if(v==="thuc-dia") el.innerHTML=vFieldWork();\n  else if(v==="khach-giu") el.innerHTML=vClaimsPage();\n  else if(v==="hd-don-vi") el.innerHTML=window.HdUI?HdUI.view():"";')
R('  if(ui.view==="su-kien") bindCoEv(A);','''  if(ui.view==="su-kien") bindCoEv(A);
  if(ui.view==="nhat-ky") bindLog(A);
  if(ui.view==="api") bindApi(A);
  if(ui.view==="vung-fb") bindFbUnits(A);
  if(ui.view==="hd-don-vi"&&window.HdUI) HdUI.bind(A);
  if(window.HdUI) HdUI.after(ui.view);
  if(ui.view==="dieu-hanh") bindDh();
  if(ui.view==="viec-fb") bindJobs();
  if(ui.view==="kq-fb") bindKq();
  if(ui.view==="thuc-dia") bindFieldWork();
  if(ui.view==="khach-giu") bindClaimsPage(A);
  if(ui.view==="tai-khoan"){ $("#accAdd")?.addEventListener("click",()=>openAcc(null)); $("#accBulk")?.addEventListener("click",openBulk); A.querySelectorAll("[data-acc]").forEach(r=>r.addEventListener("click",()=>openAcc(r.dataset.acc))); bindTl(A); bindMenus(A); }''')
# texts that referenced claude.ai
s=s.replace('Hãy mở trang khi đã đăng nhập claude.ai; nếu vẫn vậy, tải lại trang.','Tải lại trang.')
R('Bạn chưa có quyền tải tệp lên trang này. Nhờ quản lý cấp quyền Contributor trở lên.','Tài khoản chỉ xem không tải tệp lên được.')
# Drive direct upload needs Claude connector: hide in app (keep "Dán link")
R('.faqq{','label:has(> input[data-drive]){display:none}\na.btn{color:inherit;text-decoration:none}\n.faqq{')
assert 'claude.use' not in s, [m.start() for m in re.finditer('claude.use',s)]
# Hệ thống: phiên bản (file VERSION; không ghi mã bản dựng để 2 PR ghép không lệch nhau), bắt lỗi giao diện (he-thong.js), mã toàn vẹn cho script ngoài
import os, hashlib as _hl
_root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
_ver=open(os.path.join(_root,'VERSION')).read().strip()
_JSZIP='<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>'
assert s.count(_JSZIP)==1, 'thiếu thẻ script jszip'
# JSZip không còn trang nào dùng (từ bản tinh gọn 2.0): bỏ để trang nhẹ hơn ~95 KB
s=s.replace(_JSZIP,'<script>window.APP_VER="'+_ver+'";</script>\n<script src="he-thong.js"></script>')
# mở sẵn kết nối tới máy chủ dữ liệu, thư viện, phông chữ để lần tải đầu nhanh hơn
R('<link rel="preconnect" href="https://fonts.googleapis.com">','<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>\n<link rel="preconnect" href="https://pkckduidwfcncipwzdxa.supabase.co" crossorigin>')
from sri import add_sri
s=add_sri(s)
import os
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','index.html')
# thêm ?v=<mã nội dung> cho các file js riêng để trình duyệt tải bản mới mỗi lần sửa
import hashlib
for _f in ("he-thong.js","sales-core.js","jobs-core.js","jobs-ui.js","kpi-core.js","kq-ui.js","org-ui.js","hd-ui.js","dh-core.js","dh-ui.js"):
    _p=os.path.join(os.path.dirname(os.path.abspath(out)),_f)
    if os.path.exists(_p) and ('src="'+_f+'"') in s:
        s=s.replace('src="'+_f+'"','src="'+_f+'?v='+hashlib.md5(open(_p,'rb').read()).hexdigest()[:8]+'"')
open(out,'w').write(s); print('built',len(s),'->',os.path.normpath(out))

