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
R('<script src="kq-ui.js"></script>','<script src="kq-ui.js"></script>\n<script src="org-ui.js"></script>\n<script src="hd-ui.js"></script>')
# replace claude-based boot + data helpers with core
a=s.index('/* ---------- db ---------- */'); b=s.index('const stamp=()=>')
s=s[:a]+core+'\n'+s[b:]
R('function renderMe(){\n  const ps=Object.entries(S.people).sort((a,b)=>a[1].name.localeCompare(b[1].name,"vi"));\n  $("#meSel").innerHTML=\'<option value="">Chọn tên…</option>\'+ps.map(([k,p])=>\'<option value="\'+k+\'"\'+(k===me?" selected":"")+\'>\'+esc(p.name)+\'</option>\').join("");\n}\n','')
# roles
R('function canManage(){ const p=S.people[me]; return userCan || !!(p&&(p.team==="lead"||p.team==="dieuphoi")); }','function canManage(){ return !!PROFILE&&["owner","manager"].includes(PROFILE.role); }')
# finance hiding
R('const fmtVnd=n=>(Number(n)||0).toLocaleString("vi-VN")+" đ";','const fmtVnd=n=>canFin()?(Number(n)||0).toLocaleString("vi-VN")+" đ":"••• (ẩn)";')
R('''<input type="number" data-it="'+i+'" data-k="price" value="'+esc(it.price)+'" style="width:110px">''','''<input type="number" data-it="'+i+'" data-k="price" value="'+(canFin()?esc(it.price):"")+'"'+(canFin()?'':' disabled placeholder="Ẩn"')+' style="width:110px">''')
R('''<input type="checkbox" data-pay="'+i+'"'+(p.paid?" checked":"")+'>''','''<input type="checkbox" data-pay="'+i+'"'+(p.paid?" checked":"")+(canFin()?'':' disabled')+'>''')
R('''(pm.paid?'<span class="pill good">Đã thu</span>':ok?''','''(pm.paid&&canFin()?'<span class="pill good">Đã thu</span>':ok?''')
# routes: accounts page
R('ui.view=VIEWS.some(v=>v[0]===h)||h==="khach"?h:"tong-quan";','ui.view=VIEWS.some(v=>v[0]===h)||h==="khach"||h==="tai-khoan"||h==="nhat-ky"||h==="api"||h==="thu-chi"||h==="doi-soat"||h==="nhu-cau"||h==="vung-fb"||h==="viec-fb"||h==="kq-fb"||h==="muc-tieu"||h==="thuc-dia"||h==="khach-giu"||h==="hd-don-vi"?h:"tong-quan";')
R('  else if(v==="thong-ke") el.innerHTML=vStats();','  else if(v==="thong-ke") el.innerHTML=vStats();\n  else if(v==="tai-khoan") el.innerHTML=vAccounts();\n  else if(v==="nhat-ky") el.innerHTML=vLog();\n  else if(v==="api") el.innerHTML=vApi();\n  else if(v==="thu-chi") el.innerHTML=vExp();\n  else if(v==="doi-soat") el.innerHTML=vRecon();\n  else if(v==="nhu-cau") el.innerHTML=vSales();\n  else if(v==="vung-fb") el.innerHTML=vFbUnits();\n  else if(v==="viec-fb") el.innerHTML=vJobs();\n  else if(v==="kq-fb") el.innerHTML=vKq();\n  else if(v==="muc-tieu") el.innerHTML=vGoals();\n  else if(v==="thuc-dia") el.innerHTML=vFieldWork();\n  else if(v==="khach-giu") el.innerHTML=vClaimsPage();\n  else if(v==="hd-don-vi") el.innerHTML=window.HdUI?HdUI.view():"";')
R('  if(ui.view==="thong-ke") bindStats(A);','''  if(ui.view==="thong-ke") bindStats(A);
  if(ui.view==="nhat-ky") bindLog(A);
  if(ui.view==="api") bindApi(A);
  if(ui.view==="vung-fb") bindFbUnits(A);
  if(ui.view==="hd-don-vi"&&window.HdUI) HdUI.bind(A);
  if(window.HdUI) HdUI.after(ui.view);
  if(ui.view==="viec-fb") bindJobs();
  if(ui.view==="kq-fb") bindKq();
  if(ui.view==="muc-tieu") bindGoals(A);
  if(ui.view==="thuc-dia") bindFieldWork();
  if(ui.view==="khach-giu") bindClaimsPage(A);
  if(ui.view==="thu-chi") bindExp(A);
  if(ui.view==="doi-soat") bindRecon(A);
  if(ui.view==="nhu-cau") bindSales(A);
  if(ui.view==="tai-khoan"){ $("#accAdd")?.addEventListener("click",()=>openAcc(null)); $("#accBulk")?.addEventListener("click",openBulk); A.querySelectorAll("[data-acc]").forEach(r=>r.addEventListener("click",()=>openAcc(r.dataset.acc))); $("#impJson")?.addEventListener("change",e=>{ const f=e.target.files[0]; e.target.value=""; if(f) importJson(f); }); bindTl(A); bindMenus(A); }''')
# texts that referenced claude.ai
s=s.replace('Hãy mở trang khi đã đăng nhập claude.ai; nếu vẫn vậy, tải lại trang.','Tải lại trang.')
R('Bạn chưa có quyền tải tệp lên trang này. Nhờ quản lý cấp quyền Contributor trở lên.','Tài khoản chỉ xem không tải tệp lên được.')
# Drive direct upload needs Claude connector: hide in app (keep "Dán link")
R('.faqq{','label:has(> input[data-drive]){display:none}\na.btn{color:inherit;text-decoration:none}\n.faqq{')
# FarmBase import: owner only in app
R("""(canManage()?'<label class="btn" style="cursor:pointer">Nhập từ FarmBase""","""(isOwner()?'<label class="btn" style="cursor:pointer">Nhập từ FarmBase""")
R('async function startImport(file){','async function startImport(file){ if(!isOwner()){ toast("Chỉ owner được nhập từ FarmBase"); return; }')
assert 'claude.use' not in s, [m.start() for m in re.finditer('claude.use',s)]
# link công khai cho khách
R("  const {zs,G,ha,multi}=custData();\n  h+='<div class=\"panel custhead\"","  h+=shPanel(); if(ui.shEdit) return h+shEditor();\n  const {zs,G,ha,multi}=custData();\n  h+='<div class=\"panel custhead\"")
R('    $("#docxRep")?.addEventListener("click",exportCustDocx);','    $("#docxRep")?.addEventListener("click",exportCustDocx); bindShare();')
R('  if(v==="tong-quan") el.innerHTML=vOverview();','  if(v==="tong-quan") el.innerHTML=exQuick()+vOverview();')
R('  if(v==="tong-quan") el.innerHTML=exQuick()+vOverview();','  if(v==="menu-trong") el.innerHTML=vMenuNone();\n  else if(v==="tong-quan") el.innerHTML=exQuick()+vOverview();')
R('  if(ui.view==="tong-quan"){ bindTaskLinks(A); maybeNudge(); }','  if(ui.view==="tong-quan"){ bindTaskLinks(A); maybeNudge(); bindExpFile(A); }')
# Báo cáo khách: không nhắc BVI, thêm phần đăng nhập FarmBase vào file Word
R('    const blob=await buildDocx(custDocxBody());','    const blob=await buildDocx(noBvi(custDocxBody()));')
R('  let sec=0; const H=t=>wH((++sec)+". "+t);\n  b+=H("Tổng quan theo mức ưu tiên");','  b+=fbDocx();\n  let sec=0; const H=t=>wH((++sec)+". "+t);\n  b+=H("Tổng quan theo mức ưu tiên");')
R('  return t+"\\nCác mốc là dự kiến; mã nội địa do cơ quan nhà nước xét duyệt, mã GACC do phía Trung Quốc phê duyệt.";','  const f=shFb(); if(f) t+="\\nXem vùng trồng và truy xuất nguồn gốc (TXNG): https://app.farmbase.vn/\\nMã tổ chức: "+f.org+"\\nEmail đăng nhập: "+f.login+"\\nMật khẩu gửi riêng qua Zalo, vui lòng đổi ở lần đăng nhập đầu.\\n";\n  return noBvi(t+"\\nCác mốc là dự kiến; mã nội địa do cơ quan nhà nước xét duyệt, mã GACC do phía Trung Quốc phê duyệt.");')
# khối FarmBase (đồng bộ từ extension) trong chi tiết hồ sơ vùng
R('+bar("Bản cứng",s.hard)+bar("Lên Drive",s.drive)+bar("FarmBase",s.fb)','+bar("Bản cứng",s.hard)+bar("Lên Drive",s.drive)+bar("FarmBase",s.fb)+fbsLine(z)')
# Hệ thống: phiên bản (file VERSION; không ghi mã bản dựng để 2 PR ghép không lệch nhau), bắt lỗi giao diện (he-thong.js), mã toàn vẹn cho script ngoài
import os, hashlib as _hl
_root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
_ver=open(os.path.join(_root,'VERSION')).read().strip()
_JSZIP='<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>'
assert s.count(_JSZIP)==1, 'thiếu thẻ script jszip'
s=s.replace(_JSZIP,'<script>window.APP_VER="'+_ver+'";</script>\n<script src="he-thong.js"></script>\n'+_JSZIP)
from sri import add_sri
s=add_sri(s)
import os
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','index.html')
# thêm ?v=<mã nội dung> cho các file js riêng để trình duyệt tải bản mới mỗi lần sửa
import hashlib
for _f in ("he-thong.js","sales-core.js","jobs-core.js","jobs-ui.js","kpi-core.js","kq-ui.js","org-ui.js","hd-ui.js"):
    _p=os.path.join(os.path.dirname(os.path.abspath(out)),_f)
    if os.path.exists(_p) and ('src="'+_f+'"') in s:
        s=s.replace('src="'+_f+'"','src="'+_f+'?v='+hashlib.md5(open(_p,'rb').read()).hexdigest()[:8]+'"')
open(out,'w').write(s); print('built',len(s),'->',os.path.normpath(out))

