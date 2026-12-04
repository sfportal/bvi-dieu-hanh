// Tab "Kết quả tháng FarmBase" trong trang điều hành: văn phòng của nhóm, KPI tháng, thưởng tạm tính theo
// chính sách thưởng phạt (kpi-core.js), ai đang vướng gì (trễ vàng, trễ đỏ) lấy từ Công việc FarmBase.
// Dữ liệu: bảng kq_months (owner nhập), hàm job_board, job_people (supabase/kq_thang.sql, supabase/jobs.sql).
(function(){
let WHTML="", SB, SBURL="", SBKEY="", ME=null, ROOT=null, MON="", DATA=null, PREVNS={}, BOARD=[], PEOPLE=[], PMAP={}, MGRJ=false, FBCODES=null, UPD=null;
const $=s=>ROOT.querySelector(s), D$=s=>document.querySelector("#layer "+s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=v=>Math.round(+v||0).toLocaleString("vi-VN"), vnd=v=>fmt(v)+"đ";
const trd=v=>{ v=+v||0; return v>=1e9?(Math.round(v/1e8)/10+"").replace(".",",")+" tỷ":v>=1e6?(Math.round(v/1e5)/10+"").replace(".",",")+" tr":fmt(v)+"đ"; };
const toast=t=>{ if(typeof window.toast==="function") window.toast(t); };
const now=()=>new Date(Date.now()), today=()=>JC.vnToday(now());
const isOwner=()=>ME&&ME.role==="owner";
const pname=id=>(PMAP[id]||{}).name||"Người khác";
const errText=e=>{ const m=String((e&&e.message)||e||""); return /kq_months|job_board|does not exist|schema cache/i.test(m)?"Máy chủ chưa bật trang Kết quả tháng (cần chạy file SQL).":m||"Lỗi mạng"; };
const PHONG=["Quản lý","Sales","Marketing","Thực địa","Hồ sơ","Công nghệ"];
const T0={mucTieuCongTy:300000000,soMaNoiDia:0,thuMVT:0,thuTXNG:0,soKhachKy:0,khieuNai:0,loiHoSoLon:0,loiCSKH:0,tuanDatTienDo:0,hopNhom:0,skDuAnhVideo:0,tlDangDungLich:100,skNho:0,skLon:0,khachGuiHD:0,khachChotHD:0,khachMTSales:0};
// ô nhập chung của tháng: [khóa, nhãn, tiền?]
const TF=[["sec","Doanh thu, mã vùng trồng"],["mucTieuCongTy","Mục tiêu doanh thu công ty",1],["thuMVT","Thực thu mã vùng trồng (chưa VAT)",1],["thuTXNG","Thực thu truy xuất nguồn gốc (chưa VAT)",1],["soMaNoiDia","Mã nội địa được cấp trong tháng"],["soKhachKy","Khách ký hợp đồng trong tháng"],
 ["sec","Điều kiện nhóm"],["khieuNai","Khiếu nại của khách (từ 3 là cả nhóm mất thưởng chung)"],["loiHoSoLon","Lỗi hồ sơ lớn"],["loiCSKH","Lỗi chăm sóc khách"],["tuanDatTienDo","Số tuần đạt tiến độ (trên 4)"],["hopNhom","Buổi họp nhóm có biên bản"],
 ["sec","Sự kiện, Marketing"],["skNho","Sự kiện 20 đến 49 người"],["skLon","Sự kiện từ 50 người"],["skDuAnhVideo","Sự kiện đủ ảnh, video"],["tlDangDungLich","% bài Facebook, website đăng đúng lịch"],["khachGuiHD","Khách đến khâu gửi hợp đồng"],["khachChotHD","Khách chốt hợp đồng"],["khachMTSales","Khách mục tiêu chuyển Sales liên hệ được"]];
// ô nhập từng người
const NF=[["banMVT","Bán MVT (thực thu)",1],["banTXNG","Bán TXNG (thực thu)",1],["dsGioiThieu","Doanh số khách giới thiệu",1],["soBaoGia","Số báo giá"],["soCuocGoi","Cuộc gọi, buổi gặp khách"],["tlBaoCao","% ngày có báo cáo"],["tlDungHan","% đúng hạn (để trống: lấy từ Công việc)"],["doiDeadline","Số lần đổi hạn"],["tySales","Tỷ trọng Sales nếu kiêm nhiệm (%)"]];
const CSS=`.kq h1{font-size:18px;margin:4px 2px 4px}.kq .sub{color:var(--muted);font-size:12.5px}
.kq .kbtn{border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:8px 12px;cursor:pointer;font-weight:600;white-space:nowrap;font:inherit;font-weight:600}.kq .kbtn.pri{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}
.kq .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.kq .hero{position:relative;overflow:hidden;background:radial-gradient(120% 140% at 100% 0%,#3f8a63 0%,rgba(63,138,99,0) 55%),linear-gradient(135deg,#16362d 0%,#1e4a3c 60%,#245a47 100%);color:#eef6ea;border-radius:20px;padding:18px 18px 16px;margin:10px 0;box-shadow:0 10px 30px rgba(22,54,45,.25)}
.kq .hero::after{content:"";position:absolute;right:-60px;bottom:-80px;width:220px;height:220px;border-radius:50%;background:rgba(155,224,168,.08);pointer-events:none}
.kq .hero .big{font-size:clamp(28px,8vw,40px);font-weight:800;letter-spacing:-1px;line-height:1.05;background:linear-gradient(90deg,#fff,#c9f2cf);-webkit-background-clip:text;background-clip:text;color:transparent}.kq .hero .sub{color:#b9d3c4}
.kq .htop{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap}.kq .ring{--p:0;width:100px;height:100px;border-radius:50%;background:conic-gradient(#9be0a8 calc(var(--p)*1%),rgba(255,255,255,.12) 0);display:grid;place-items:center;flex:none}.kq .ring.bad{background:conic-gradient(#f5c542 calc(var(--p)*1%),rgba(255,255,255,.12) 0)}
.kq .ring>div{width:84px;height:84px;border-radius:50%;background:#1b4337;display:grid;place-items:center;text-align:center;line-height:1.1}.kq .ring b{font-size:19px}.kq .ring span{font-size:10px;color:#b9d3c4;display:block}
.kq .tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px}@media (max-width:860px){.kq .tiles{grid-template-columns:1fr}}@media (max-width:480px){.kq .ring{width:78px;height:78px}.kq .ring>div{width:64px;height:64px}.kq .ring b{font-size:16px}.kq .ring span{font-size:8.5px}.kq .hero{padding:14px}}
.kq .tile{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:12px 14px;cursor:pointer;min-width:0;display:flex;flex-direction:column;gap:3px;transition:transform .15s,box-shadow .15s;position:relative}.kq .tile:hover{transform:translateY(-2px);box-shadow:0 8px 22px rgba(0,0,0,.08)}
.kq .tile .tt{display:flex;justify-content:space-between;gap:8px;font-weight:700;font-size:13.5px}.kq .tile .more{color:var(--brand);font-size:12px;font-weight:600;white-space:nowrap}
.kq .tile .tn{font-size:28px;font-weight:800;letter-spacing:-.5px;line-height:1.15;margin:2px 0}.kq .tile .tn small{font-size:13px;font-weight:600;color:var(--muted);letter-spacing:0}
.kq .tile .tl{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kq .tile .kbtn{align-self:flex-start;margin-top:6px}.kq .kbtn.sm{padding:5px 10px;font-size:12.5px}
.kq .tile.t-red{border-top:4px solid #d6483b}.kq .tile.t-ok{border-top:4px solid #3aa45c}.kq .tile.t-warn{border-top:4px solid #e0a920}.kq .tile[data-tile=today]{border-top:4px solid #2f6fa8}.kq .tile[data-tile=claims]{border-top:4px solid #7a4fb3}
.kq .awtl{overflow-x:auto;margin-top:6px;border:1px solid var(--line);border-radius:10px}.kq .awtl table{border-collapse:collapse;font-size:11.5px;width:100%}.kq .awtl th,.kq .awtl td{padding:3px 2px;text-align:center;border-bottom:1px solid var(--line);white-space:nowrap;min-width:26px}.kq .awtl th{background:var(--sunk);font-weight:600;line-height:1.2}.kq .awtl .awn{text-align:left;padding-left:8px;position:sticky;left:0;background:var(--surface);min-width:84px;max-width:110px;overflow:hidden;text-overflow:ellipsis}.kq .awtl thead .awn{background:var(--sunk)}.kq .awtl .awt{background:rgba(47,111,168,.12)}.kq .awtl td i{display:block;height:16px;border-radius:4px;margin:0 1px;cursor:help}
.kq .sech{font-size:15px;font-weight:700;margin:16px 2px 0}.kqfull>.card:first-child{margin-top:0}.kqfull>.card>.row>b,.kqfull>.card>b:first-child{display:none}
.kq .bars{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;margin-top:12px}
.kq .bar{font-size:13px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:8px 10px}.kq .bar .l{display:flex;justify-content:space-between;gap:8px}.kq .bar .t{height:7px;background:rgba(255,255,255,.14);border-radius:4px;margin-top:4px;overflow:hidden}.kq .bar .t i{display:block;height:100%;border-radius:4px;background:#9be0a8}.kq .bar.bad .t i{background:#f08a7e}.kq .bar.warn .t i{background:#f5c542}
.kq .chip{display:inline-block;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:600}.kq .c-ok{background:#d9f2df;color:#1d6b38}.kq .c-bad{background:#fde0dc;color:#a8352a}.kq .c-warn{background:#fdf0c8;color:#8a5a00}.kq .c-mute{background:var(--chip);color:var(--muted)}
.kq .office{background:#24584a;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:28px 28px;border-radius:18px;padding:14px;overflow:hidden;display:grid;grid-template-columns:minmax(200px,1fr) 3fr;gap:14px;color:#eef6ea}
@media (max-width:760px){.kq .office{grid-template-columns:1fr}}
.kq .room{border:2px solid rgba(255,255,255,.18);border-radius:14px;padding:8px 10px;background:rgba(255,255,255,.06);min-height:120px}.kq .room b{font-size:13.5px}.kq .room .sub{color:#b9d3c4;font-size:11.5px}
.kq .rooms{display:grid;gap:12px;align-content:start}.kq .ppl{display:flex;flex-wrap:wrap;gap:6px 22px;margin-top:4px;padding:0 10px}
.kq .desks{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:18px 12px;align-content:start}
.kq .desk{display:block;width:100%;background:none;border:0;color:inherit;cursor:pointer;text-align:center;padding:0;font:inherit;min-width:0}.kq .desk .nm{font-size:13px;font-weight:600;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kq .tbl3d{background:#dcebd8;border-radius:10px;height:62px;box-shadow:0 7px 0 #a9c3a4;position:relative;margin:0 6px}.kq .tbl3d::before{content:"";position:absolute;left:50%;top:12px;width:44px;height:26px;margin-left:-22px;background:#2f4a42;border-radius:5px}
.kq .tbl3d.red{box-shadow:0 7px 0 #e07a6c}.kq .tbl3d.yellow{box-shadow:0 7px 0 #e8c04a}
.kq .who{display:inline-flex;flex-direction:column;align-items:center;position:relative;margin-top:-6px;background:none;border:0;color:inherit;cursor:pointer;padding:0;font:inherit}.kq .who svg{display:block}
.kq .who{animation:kqWalk var(--d,7s) ease-in-out var(--dl,0s) infinite alternate}.kq .who .l1,.kq .who .l2{transform-box:fill-box;transform-origin:50% 0;animation:kqLeg .45s ease-in-out infinite alternate}.kq .who .l2{animation-direction:alternate-reverse}
.kq .who .arm{transform-box:fill-box;transform-origin:50% 0;animation:kqLeg .45s ease-in-out infinite alternate-reverse}
@keyframes kqWalk{0%{transform:translateX(calc(var(--r,24px) * -1))}45%{transform:translateX(calc(var(--r,24px) * .2))}55%{transform:translateX(calc(var(--r,24px) * .2))}100%{transform:translateX(var(--r,24px))}}
@keyframes kqLeg{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}
.kq .who .dot{position:absolute;top:0;right:-2px;width:13px;height:13px;border-radius:50%;border:2px solid #fff;background:#5cc47a}.kq .who .dot.red{background:#e2574c}.kq .who .dot.yellow{background:#f2c230}
.kq .who .tag{background:rgba(0,0,0,.45);color:#fff;border-radius:6px;padding:1px 6px;font-size:11.5px;font-weight:600;margin-top:-4px;white-space:nowrap;max-width:110px;overflow:hidden;text-overflow:ellipsis}
.kq .cnt{font-size:11.5px;color:#d8eadf;margin-top:4px;line-height:1.35}
.kq .card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-top:10px;min-width:0}
.kq .bl{border-left:4px solid #e0a920;border-radius:8px;background:#fdf6e3;padding:6px 9px;margin-top:6px;color:#4a3a10;font-size:13px}.kq .bl.red{border-left-color:#d6483b;background:#fdecea;color:#5e1f18}.kq .bl.info{border-left-color:#2f6fa8;background:#e8f1fa;color:#173a5c}.kq .bl b{overflow-wrap:anywhere}
@media (prefers-color-scheme:dark){.kq .bl{background:#3a3220;color:#f2e2b8}.kq .bl.red{background:#3c2422;color:#f6cfc9}.kq .bl.info{background:#1f2f3e;color:#cfe2f5}}
.kq .tw{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:var(--surface);margin-top:8px}.kq table{width:100%;border-collapse:collapse;font-size:13px}.kq th,.kq td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}.kq th{background:var(--sunk);font-weight:600}
.kq tr[data-p]{cursor:pointer}.kq .lines li{margin:3px 0;overflow-wrap:anywhere}
.kqf .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}.kqf label{font-size:12.5px;color:var(--muted);display:block}.kqf input,.kqf select{width:100%;border:1px solid var(--line);border-radius:8px;padding:7px 9px;background:var(--surface);font:inherit;color:var(--fg,inherit)}
.kqf h3{font-size:14px;margin:14px 0 6px}.kqf details{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin-top:8px}.kqf summary{cursor:pointer;font-weight:600}`;
const COL=["#c0532d","#6d3fd6","#2f7d4f","#c42f7a","#2c6aa8","#b7791f","#5a7f1c","#8a3b2e","#1f7a7a","#7a4fb3"];
const hcode=s=>{ let h=0; for(const c of String(s)) h=(h*31+c.charCodeAt(0))|0; return Math.abs(h); };
function avatar(p,st){ const c=COL[hcode(p.id)%COL.length], girl=/^(chị|cô|em gái|bà)\s/i.test(p.name||"");
 return '<svg width="44" height="62" viewBox="0 0 40 56" aria-hidden="true">'+(girl?'<rect x="8" y="10" width="24" height="18" rx="9" fill="#3b2a20"/>':'')
  +'<circle cx="20" cy="14" r="10.5" fill="#f6d7b8"/><path d="M9.5 13a10.5 10.5 0 0 1 21 0c-3-4-7.5-5-10.5-5s-7.5 1-10.5 5z" fill="#3b2a20"/><circle cx="16" cy="15" r="1.3" fill="#222"/><circle cx="24" cy="15" r="1.3" fill="#222"/><circle cx="13.5" cy="18" r="1.6" fill="#f3a7a0" opacity=".7"/><circle cx="26.5" cy="18" r="1.6" fill="#f3a7a0" opacity=".7"/><path d="M16.5 19.5q3.5 2.6 7 0" stroke="#222" fill="none" stroke-width="1.2" stroke-linecap="round"/>'
  +'<path class="arm" d="M12.5 28v9" stroke="'+c+'" stroke-width="3" stroke-linecap="round"/><path class="arm" d="M27.5 28v9" stroke="'+c+'" stroke-width="3" stroke-linecap="round"/><rect x="12" y="25.5" width="16" height="15" rx="4" fill="'+c+'"/><path class="l1" d="M15.5 40.5v12" stroke="#2a2a2a" stroke-width="2.6" stroke-linecap="round"/><path class="l2" d="M24.5 40.5v12" stroke="#2a2a2a" stroke-width="2.6" stroke-linecap="round"/></svg>'; }
function who(p,st,r){ const hc=hcode(p.id); return '<button type="button" class="who" data-p="'+esc(p.id)+'" title="'+esc(p.name)+'" style="--r:'+(r||40)+'px;--d:'+(5+hc%5)+'s;--dl:-'+(hc%7)+'s">'+avatar(p)+'<span class="dot '+st+'"></span><span class="tag">'+esc(p.name)+'</span></button>'; }

// ---------- dữ liệu ----------
const monFrom=m=>m+"-01";
async function load(){
 const pr=await SB.rpc("job_people"); if(pr.error) throw pr.error;
 PEOPLE=(pr.data||[]).sort((a,b)=>String(a.name).localeCompare(String(b.name),"vi")); PMAP={}; PEOPLE.forEach(p=>PMAP[p.id]=p); MGRJ=!!(PMAP[ME.id]&&PMAP[ME.id].mgr);
 const [b,k,pv]=await Promise.all([SB.rpc("job_board",{p_from:monFrom(MON),p_to:KC.monthEnd(MON)}),SB.from("kq_months").select("*").eq("month",MON).maybeSingle(),SB.from("kq_months").select("month,data").lt("month",MON).order("month",{ascending:false}).limit(1)]);
 if(b.error) throw b.error; if(k.error) throw k.error;
 BOARD=b.data||[]; DATA=(k.data&&k.data.data)||{}; UPD=k.data?{at:k.data.updated_at,by:k.data.updated_by}:null; PREVNS=((pv.data||[])[0]||{}).data?.NS||{};
}
function cfgOf(p){ const c=(DATA.NS||{})[p.id]||PREVNS[p.id], d={in:true,phong:p.role==="staff"?"Thực địa":"Quản lý",quanLy:p.role!=="staff",khongTinhDSNhom:p.role==="owner"};
 if(!c) return d; const keep=(DATA.NS||{})[p.id]?c:{in:c.in,phong:c.phong,quanLy:c.quanLy,khongTinhDSNhom:c.khongTinhDSNhom,tySales:c.tySales,khongCheck:c.khongCheck}; return {...d,...keep}; }
const num=v=>v===""||v==null||isNaN(+v)?0:+v;
function compute(){
 const P={...KC.THAM_SO_MAC_DINH,...(DATA.P||{})}, NC=new Set(PEOPLE.filter(p=>cfgOf(p).khongCheck).map(p=>p.id)), B=BOARD.filter(t=>!NC.has(t.assignee_id)), auto=KC.fbAuto(B,MON,now(),JC), bl=KC.blockers(B,now(),JC);
 const team=PEOPLE.filter(p=>cfgOf(p).in);
 const NS=team.map(p=>{ const c=cfgOf(p), a=auto.by[p.id]||{taskDo:0,taskVang:0,tlDungHan:100};
  return KC.nv(p.name,c.phong,!!c.quanLy,{khongTinhDSNhom:!!c.khongTinhDSNhom,taskDo:a.taskDo,taskVang:a.taskVang,doiDeadline:num(c.doiDeadline),banMVT:num(c.banMVT),banTXNG:num(c.banTXNG),dsGioiThieu:num(c.dsGioiThieu),
   soBaoGia:num(c.soBaoGia),soCuocGoi:num(c.soCuocGoi),tySales:num(c.tySales),tlDungHan:c.tlDungHan===""||c.tlDungHan==null?a.tlDungHan:num(c.tlDungHan),tlBaoCao:c.tlBaoCao===""||c.tlBaoCao==null?100:num(c.tlBaoCao),luongCanCu:0,buoiTangCa:0}); });
 const T={...T0,...(DATA.T||{})}; Object.keys(T0).forEach(k=>T[k]=num(T[k])); T.treNhom=auto.treNhom; T.tienDoTuanDat=T.tuanDatTienDo>=P.ttTuanDat;
 const R=KC.tinhThuNhap(P,T,NS); return {P,T,R,auto,bl,team};
}

// ---------- cảnh báo, nhắc nhở theo chính sách phạt (thang 6 mức, mức 1-2 là nhắc nhở) ----------
function warns(P,T,R,auto,bl,team){ const W=[], add=(lv,who,t)=>W.push({lv,who,t}), loi=T.loiHoSoLon+T.loiCSKH, cur=today().slice(0,7)===MON;
 // nhóm
 if(!R.nhomDat) add("red","Cả nhóm","Mất thưởng chung: "+(T.khieuNai>=P.nguongKhieuNai?T.khieuNai+" khiếu nại (ngưỡng "+P.nguongKhieuNai+")":loi+" lỗi nhóm (ngưỡng "+P.nguongLoiNhom+")")+".");
 else { if(T.khieuNai===P.nguongKhieuNai-1) add("yellow","Cả nhóm","Đã có "+T.khieuNai+" khiếu nại, thêm 1 khiếu nại là cả nhóm mất thưởng chung."); if(loi>=P.nguongLoiNhom-2&&loi>0) add("yellow","Cả nhóm","Đã có "+loi+" lỗi nhóm, từ "+P.nguongLoiNhom+" lỗi là cả nhóm mất thưởng chung."); }
 if(T.treNhom>P.nguongTre) add("red","Cả nhóm","Việc trễ của nhóm "+String(T.treNhom).replace(".",",")+"%, vượt "+P.nguongTre+"%: quản lý mất phần thưởng theo doanh số nhóm.");
 else if(T.treNhom>P.nguongTre/2) add("yellow","Cả nhóm","Việc trễ của nhóm "+String(T.treNhom).replace(".",",")+"%, gần ngưỡng "+P.nguongTre+"%.");
 if(R.doanhThu<P.sanThuongBanHang) add(cur?"yellow":"red","Cả nhóm","Doanh thu "+trd(R.doanhThu)+", chưa tới sàn "+trd(P.sanThuongBanHang)+": chưa có quỹ chung 3%/10% và thưởng vượt KPI.");
 else if(!R.datKPI) add("info","Cả nhóm","Doanh số nhóm "+trd(R.dsNhom)+", còn "+trd(P.kpiNhom-R.dsNhom)+" nữa là đạt KPI "+trd(P.kpiNhom)+" (thêm "+P.thuongVuotKPI+"% doanh thu).");
 // từng người
 team.filter(p=>!cfgOf(p).khongCheck).forEach(p=>{ const a=auto.by[p.id]||{taskDo:0,taskVang:0,cancel:0}, k=R.ketQua.find(x=>x.ten===p.name)||{}, L=bl[p.id]||[];
  if(a.taskDo>=P.nguongTaskDo) add("red",p.name,a.taskDo+" việc đỏ trong tháng: mất thưởng chung, nhắc nhở bằng văn bản (mức 2) và kế hoạch cải thiện 30 ngày.");
  else if(a.taskDo>=3) add("red",p.name,a.taskDo+" việc đỏ trong tháng: nhắc nhở bằng văn bản (mức 2). Thêm "+(P.nguongTaskDo-a.taskDo)+" việc đỏ là mất thưởng chung.");
  else if(a.taskDo>0) add("yellow",p.name,a.taskDo+" việc đỏ trong tháng, từ "+P.nguongTaskDo+" việc đỏ là mất thưởng chung.");
  const y=L.filter(x=>x.s.k==="yellow"); if(y.length) add("yellow",p.name,y.length+" việc trễ vàng, nhắc nhở (mức 1): cập nhật tiến độ hoặc xong trước khi chuyển đỏ"+(y[0]?" (gần nhất: "+y[0].t.title+")":"")+".");
  if((a.cancel||0)>=JC.CANCEL_WARN) add("yellow",p.name,a.cancel+" việc tự hủy trong tháng (chờ quá 2 ngày không chuyển sang đang làm), cảnh báo KPI.");
  if(cur){ const g=JC.gapDays(BOARD,p.id,today()); if(g.length) add("info",p.name,(g.length>=6?"Chưa có việc nào trong 7 ngày tới":g.length+" ngày chưa có việc trong 7 ngày tới ("+g.map(JC.dm).join(", ")+")")+": bổ sung việc để không ảnh hưởng KPI."); }
  if(k.canhBaoDeadline) add("yellow",p.name,"Đổi hạn "+k.doiDeadline+" lần, quá "+P.doiDeadlineToiDa+" lần cho phép: từ lần thứ "+(P.doiDeadlineToiDa+1)+" tính theo hạn cũ.");
  if(k.toiThieuThieu&&k.toiThieuThieu.length&&!cur) add("info",p.name,"Chưa đạt kết quả tối thiểu: "+k.toiThieuThieu.join(", ")+".");
 });
 return W.sort((a,b)=>({red:0,yellow:1,info:2}[a.lv]-{red:0,yellow:1,info:2}[b.lv])); }
// Đếm việc của một người trong tháng đang xem: tổng (hạn trong tháng, xong trong tháng hoặc đang mở, không tính hủy), đang chờ, đang làm (hiện tại)
function cnt(pid){ const end=MON+"-31", L=BOARD.filter(t=>t.assignee_id===pid&&t.status!=="cancel");
 const inM=t=>JC.isOpen(t)?String(t.created_at||"").slice(0,10)<=end:((t.due_on||"").startsWith(MON)||(t.done_at?JC.vnToday(new Date(t.done_at)).startsWith(MON):false));
 const live=t=>JC.state(t,now()).k!=="cancel";
 return {tong:L.filter(t=>inM(t)&&(!JC.isOpen(t)||live(t))).length,cho:L.filter(t=>t.status==="new"&&live(t)).length,lam:L.filter(t=>t.status==="doing").length}; }
// ---------- vẽ ----------
const mLab=m=>"Tháng "+(+m.slice(5))+"/"+m.slice(0,4);
const addM=(m,d)=>{ const [y,mo]=m.split("-").map(Number); return new Date(Date.UTC(y,mo-1+d,1)).toISOString().slice(0,7); };
function bar(lab,val,pct,k){ return '<div class="bar '+(k||"")+'"><div class="l"><span>'+lab+'</span><b>'+val+'</b></div><div class="t"><i style="width:'+Math.max(0,Math.min(100,pct||0))+'%"></i></div></div>'; }
function draw(){
 const {P,T,R,auto,bl,team}=compute(), me=team.find(p=>p.id===ME.id), canMoney=isOwner();
 const per=(R.ketQua.find(x=>x.duocThuongChung)||{}).thuongChung||0, mau=team.length;
 const loi=T.loiHoSoLon+T.loiCSKH, st=p=>{ const a=auto.by[p.id]||{}; return (bl[p.id]||[]).some(x=>x.s.k==="red")?"red":(bl[p.id]||[]).length?"yellow":"ok"; };
 const lostWhy=!R.nhomDat?(T.khieuNai>=P.nguongKhieuNai?T.khieuNai+" khiếu nại":"")+(loi>=P.nguongLoiNhom?(T.khieuNai>=P.nguongKhieuNai?", ":"")+loi+" lỗi nhóm":""):"";
 let h='<div class="row" style="justify-content:space-between;align-items:flex-end"><div style="min-width:0"><h1>Kết quả tháng FarmBase</h1><div class="sub">KPI, thưởng tạm tính theo chính sách thưởng phạt. Việc đỏ, vàng lấy trực tiếp từ Công việc FarmBase.'+(UPD?' Số liệu tháng cập nhật '+esc(new Date(UPD.at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"})):' Owner chưa nhập số liệu tháng này.')+'</div></div>'
  +'<div class="row"><button class="kbtn" data-m="-1" aria-label="Tháng trước">‹</button><b style="min-width:110px;text-align:center">'+mLab(MON)+'</b><button class="kbtn" data-m="1" aria-label="Tháng sau">›</button>'+'<a class="kbtn" href="huong-dan/ket-qua-thang-farmbase.html" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">Hướng dẫn</a>'+(isOwner()?'<button class="kbtn pri" id="kqEdit">Nhập kết quả</button>':'')+'</div></div>';
 // thưởng chung, KPI nhóm
 const dt=R.doanhThu;
 const dtp=T.mucTieuCongTy?Math.round(dt*100/T.mucTieuCongTy):0;
 h+='<div class="hero"><div class="htop"><div style="min-width:0;flex:1"><div class="sub">Thưởng chung mỗi người, '+mLab(MON).toLowerCase()+' · tạm tính</div><div class="big">'+vnd(per)+'</div>'
  +'<div style="margin-top:6px">'+(R.nhomDat?'<span class="chip c-ok">Nhóm đạt điều kiện</span>':'<span class="chip c-bad">Cả nhóm mất thưởng chung: '+esc(lostWhy)+'</span>')+'</div><div class="sub" style="margin-top:4px">Chia đều '+mau+' người, ai từ '+P.nguongTaskDo+' việc đỏ trong tháng thì không nhận</div></div>'
  +'<div class="ring'+(dt<P.sanThuongBanHang?' bad':'')+'" style="--p:'+Math.min(100,dtp)+'"><div><span>Doanh thu</span><b>'+dtp+'%</b><span>mục tiêu</span></div></div></div>'
  +'<div class="bars">'
  +bar('Mã nội địa: '+T.soMaNoiDia+' mã × '+trd(P.thuongMa),vnd(R.quyMa),T.soMaNoiDia?100:0)
  +bar('Doanh thu '+trd(dt)+' / mục tiêu '+trd(T.mucTieuCongTy),Math.round(T.mucTieuCongTy?dt*100/T.mucTieuCongTy:0)+'%',T.mucTieuCongTy?dt*100/T.mucTieuCongTy:0,dt<P.sanThuongBanHang?"bad":"")
  +bar('Quỹ chung '+P.quyMVT+'% MVT, '+P.quyTXNG+'% TXNG (cần doanh thu từ '+trd(P.sanThuongBanHang)+')',vnd(R.quyHD),dt*100/P.sanThuongBanHang,R.coThuongBanHang?"":"bad")
  +bar('Doanh số nhóm '+trd(R.dsNhom)+' / KPI '+trd(P.kpiNhom)+' (vượt thêm '+P.thuongVuotKPI+'%)',vnd(R.quyKPI),R.dsNhom*100/P.kpiNhom,R.datKPI?"":"warn")
  +bar('Việc trễ của nhóm '+String(T.treNhom).replace(".",",")+'% (đạt khi ≤ '+P.nguongTre+'%)',auto.red+'/'+auto.rel+' việc đỏ',P.nguongTre?Math.min(100,T.treNhom*100/P.nguongTre):0,T.treNhom>P.nguongTre?"bad":T.treNhom>P.nguongTre/2?"warn":"")
  +bar('Khiếu nại '+T.khieuNai+'/'+P.nguongKhieuNai+' · lỗi nhóm '+loi+'/'+P.nguongLoiNhom,R.nhomDat?'Đạt':'Mất',Math.max(T.khieuNai/P.nguongKhieuNai,loi/P.nguongLoiNhom)*100,R.nhomDat?"warn":"bad")
  +(R.quySK?bar('Sự kiện '+T.skNho+' nhỏ, '+T.skLon+' lớn',vnd(R.quySK),100):'')
  +'</div></div>';
 const W=warns(P,T,R,auto,bl,team), nR=W.filter(x=>x.lv==="red").length, nY=W.filter(x=>x.lv==="yellow").length;
 const WH='<div class="card">'+(W.length?W.map(x=>'<div class="bl '+(x.lv==="red"?"red":x.lv==="info"?"info":"")+'"><b>'+esc(x.who)+':</b> '+esc(x.t)+'</div>').join(""):'<div class="sub">Không có cảnh báo. Cả nhóm đang đúng tiến độ.</div>')
  +'<div class="sub" style="margin-top:6px">Theo chính sách phạt: việc vàng nhắc nhở (mức 1), 3 đến 4 việc đỏ nhắc nhở bằng văn bản (mức 2), từ 5 việc đỏ mất thưởng chung. Không phạt tiền, không trừ lương.</div></div>';
 WHTML=WH;
 h+='<div class="sech">Văn phòng FarmBase</div>';
 // văn phòng
 const red=team.filter(p=>st(p)==="red"), free=team.filter(p=>st(p)!=="red"&&!(auto.by[p.id]||{}).open), atDesk=team.filter(p=>!red.includes(p)&&!free.includes(p));
 h+='<div class="office" style="margin-top:6px"><div class="rooms"><div class="room"><b>Phòng gỡ vướng</b><div class="sub">Người có việc đỏ, cần quản lý hỗ trợ</div><div class="ppl">'+(red.map(p=>who(p,"red",8)).join("")||'<span class="sub">Không ai, tốt lắm</span>')+'</div></div>'
  +'<div class="room"><b>Góc chờ việc</b><div class="sub">Chưa có việc đang làm trong tháng</div><div class="ppl">'+(free.map(p=>who(p,st(p),8)).join("")||'<span class="sub">Ai cũng đang có việc</span>')+'</div></div>'
  +'<div class="sub" style="color:#b9d3c4;font-size:11.5px">Chấm xanh: đúng hạn. Vàng: quá hạn 1 đến 4 ngày hoặc 4 ngày chưa báo cáo. Đỏ: quá hạn hơn 4 ngày hoặc 8 ngày chưa báo cáo, tính là trễ việc.</div></div>'
  +'<div class="desks">'+team.map(p=>{ const a=auto.by[p.id]||{taskDo:0,taskVang:0,open:0}, k=R.ketQua.find(x=>x.ten===p.name)||{}, s=st(p), c=cfgOf(p);
   return '<div style="min-width:0"><button type="button" class="desk" data-p="'+esc(p.id)+'"><div class="nm">'+esc(p.name)+'</div><div class="tbl3d '+(s==="ok"?"":s)+'"></div></button>'
    +'<div style="text-align:center">'+(atDesk.includes(p)?who(p,s,32):'<div style="height:14px"></div>')
    +'<div class="cnt">'+esc(c.phong)+' · '+(a.open||0)+' đang mở<br>'+(a.taskDo?'<b style="color:#ffb3a8">'+a.taskDo+' đỏ</b> · ':'')+(a.taskVang?'<b style="color:#ffe08a">'+a.taskVang+' vàng</b> · ':'')+'đúng hạn '+(a.tlDungHan!=null?a.tlDungHan:100)+'%<br>'
    +(k.duocThuongChung?'<span class="chip c-ok">Nhận thưởng chung</span>':'<span class="chip c-bad">Không nhận thưởng chung</span>')+'</div></div></div>'; }).join("")+'</div></div>';
 h+='<div class="tiles">'+(window.kqTodayMini?window.kqTodayMini():'')+(window.kqClaimsMini?window.kqClaimsMini():'')
  +'<div class="tile '+(nR?"t-red":nY?"t-warn":"t-ok")+'" data-tile="warn" role="button" tabindex="0"><div class="tt"><span>Cảnh báo, nhắc nhở</span><span class="more">Xem đủ ›</span></div><div class="tn">'+nR+'<small> đỏ · </small>'+nY+'<small> nhắc nhở</small></div>'
  +(W.length?W.slice(0,3).map(x=>'<div class="tl"><b'+(x.lv==="red"?' style="color:var(--bad)"':'')+'>'+esc(x.who)+':</b> '+esc(x.t)+'</div>').join(""):'<div class="tl sub">Cả nhóm đang đúng tiến độ</div>')+'</div></div>';
 // vướng mắc
 const BL=team.filter(p=>(bl[p.id]||[]).length);
 h+='<div class="card"><b>Ai đang vướng gì</b> <span class="sub">('+BL.reduce((s,p)=>s+bl[p.id].length,0)+' việc trễ)</span>'
  +(BL.length?BL.map(p=>'<div style="margin-top:10px"><b>'+esc(p.name)+'</b> <span class="sub">'+bl[p.id].filter(x=>x.s.k==="red").length+' đỏ, '+bl[p.id].filter(x=>x.s.k==="yellow").length+' vàng</span>'
    +bl[p.id].map(({t,s})=>'<div class="bl '+s.k+'"><b>'+esc(t.fb_unit_name?t.fb_unit_name.replace(/^v[uù]ng\s+tr[oồ]ng\s+(s[aầ]u\s+ri[eê]ng\s+)?/i,"")+': ':'')+esc(t.title)+'</b>'+(t.due_on?' · hạn '+JC.dm(t.due_on):'')+'<div>'+esc(s.why||s.label)+(t.note?' · cần đạt: '+esc(t.note):'')+'</div>'+(t.memo?'<div style="opacity:.85">Ghi chú: '+esc(t.memo)+'</div>':'')
     +((MGRJ||t.assignee_id===ME.id||t.creator_id===ME.id||["owner","manager"].includes(ME.role))?'<a href="#viec-fb" onclick="vjOpen(\'sua/'+esc(t.id)+'\');return false" style="font-size:12px">Mở việc</a>':'')+'</div>').join("")+'</div>').join(""):'<div class="sub" style="margin-top:6px">Không có việc trễ vàng, trễ đỏ.</div>')+'</div>';
 // kết quả từng người
 h+='<div class="card"><b>Kết quả từng người</b> <span class="sub">Bấm tên để xem chi tiết. '+(canMoney?'Cột phát sinh chỉ owner thấy hết, mỗi người chỉ thấy của mình.':'Phần tiền riêng (hoa hồng, quản lý) chỉ hiện của bạn.')+'</span><div class="tw"><table><thead><tr><th>Người</th><th>Phòng</th><th title="Việc có hạn hoặc xong trong tháng, cộng việc đang mở; không tính việc hủy">Tổng việc</th><th>Chờ</th><th>Đang làm</th><th>Đỏ</th><th>Vàng</th><th>Đúng hạn</th><th>Hủy</th><th>Kết quả tối thiểu</th><th>Thưởng chung</th><th>Phát sinh tạm tính</th></tr></thead><tbody>'
  +team.map(p=>{ const a=auto.by[p.id]||{}, k=R.ketQua.find(x=>x.ten===p.name)||{}, see=canMoney||p.id===ME.id, c=cnt(p.id);
   return '<tr data-p="'+esc(p.id)+'"><td><b>'+esc(p.name)+'</b></td><td>'+esc(cfgOf(p).phong)+(k.quanLy?' (QL)':'')+'</td><td><b>'+c.tong+'</b></td><td'+(c.cho?' style="color:var(--info,#2f5f8a);font-weight:700"':'')+'>'+c.cho+'</td><td>'+c.lam+'</td><td'+(a.taskDo?' style="color:var(--bad);font-weight:700"':'')+'>'+(a.taskDo||0)+'</td><td'+(a.taskVang?' style="color:var(--warn);font-weight:700"':'')+'>'+(a.taskVang||0)+'</td><td>'+(a.tlDungHan!=null?a.tlDungHan:100)+'%</td><td'+((a.cancel||0)>=JC.CANCEL_WARN?' style="color:var(--bad);font-weight:700"':'')+'>'+(a.cancel||0)+'</td>'
    +'<td>'+(k.toiThieuDat?'<span class="chip c-ok">Đạt</span>':today().slice(0,7)<=MON?(a.taskDo?'<span class="chip c-bad">Vướng '+a.taskDo+' việc đỏ</span>':'<span class="chip c-ok" title="Tạm tính, chốt kết quả cuối tháng">Đạt</span>'):'<span class="chip c-warn" title="'+esc((k.toiThieuThieu||[]).join(", "))+'">Thiếu: '+esc((k.toiThieuThieu||[]).join(", "))+'</span>')+'</td><td>'+(k.duocThuongChung?vnd(k.thuongChung):'<span class="chip c-bad">Không</span>')+'</td><td>'+(see?'<b>'+vnd(k.tong)+'</b>':'<span class="sub">–</span>')+'</td></tr>'; }).join("")+'</tbody></table></div></div>';
 const lines=R.congThucChung.slice(0,canMoney?99:10);
 h+='<details class="card"><summary style="cursor:pointer;font-weight:600">Xem cách tính</summary><ul class="lines">'+lines.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul><div class="sub">Mức thưởng, điều kiện theo <a href="https://sfportal.github.io/web-elearning-noi-bo/chinh-sach-thuong-phat.html" target="_blank" rel="noopener">chính sách thưởng phạt</a>. Chưa tính tăng ca. Số tạm tính, chốt khi owner xác nhận cuối tháng.</div></details>';
 ROOT.innerHTML=h; if(window.kqTodayBind) window.kqTodayBind(ROOT);
 ROOT.querySelectorAll("[data-tile]").forEach(t=>{ const go=e=>{ if(e.target.closest("button")) return; const k=t.dataset.tile; if(k==="warn") showDrawer('<div class="dh"><div style="min-width:0"><h2>Cảnh báo, nhắc nhở</h2><div class="sub">'+nR+' cảnh báo đỏ, '+nY+' nhắc nhở</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db kq kqfull">'+WHTML+'</div>'); else if(window.kqTileOpen) window.kqTileOpen(k); };
   t.addEventListener("click",go); t.addEventListener("keydown",e=>{ if(e.key==="Enter"&&e.target===t) go(e); }); });
 ROOT.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{ MON=addM(MON,+b.dataset.m); refresh(); });
 ROOT.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>openPerson(b.dataset.p));
 if($("#kqEdit")) $("#kqEdit").onclick=openEdit;
}
function openPerson(id){ const {R,auto,bl}=compute(), p=PMAP[id]; if(!p) return; const k=R.ketQua.find(x=>x.ten===p.name), a=auto.by[id]||{}, see=isOwner()||id===ME.id;
 let h='<div class="dh"><div style="min-width:0"><h2>'+esc(p.name)+'</h2><div class="sub">'+esc(cfgOf(p).phong)+' · '+mLab(MON)+'</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db kq">'
  +'<div class="row"><span class="chip c-bad">'+(a.taskDo||0)+' đỏ</span><span class="chip c-warn">'+(a.taskVang||0)+' vàng</span><span class="chip c-mute">'+(a.open||0)+' đang mở</span><span class="chip c-ok">Đúng hạn '+(a.tlDungHan!=null?a.tlDungHan:100)+'%</span>'+(a.cancel?'<span class="chip c-mute">'+a.cancel+' tự hủy</span>':'')+'</div>';
 if(k){ h+='<h3 style="font-size:14px;margin:12px 0 4px">Kết quả tối thiểu</h3>'+(today().slice(0,7)<=MON?'<div class="sub">Tạm tính trong tháng, chốt kết quả cuối tháng.</div>':'')+'<ul class="lines">'+k.toiThieu.map(c=>'<li>'+(c.dat?'✔':'✘')+' '+esc(c.ten)+': <b>'+esc(c.gt)+'</b> (cần '+esc(c.nguong)+')</li>').join("")+'</ul>'
   +'<div>Thưởng chung: '+(k.duocThuongChung?'<b>'+vnd(k.thuongChung)+'</b>':'<b style="color:var(--bad)">không nhận</b>')+'</div>';
   if(see) h+='<h3 style="font-size:14px;margin:12px 0 4px">Phát sinh tạm tính: '+vnd(k.tong)+'</h3><ul class="lines">'+k.congThuc.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>'; }
 else h+='<div class="sub" style="margin-top:8px">Người này không tính vào nhóm tháng này.</div>';
 const L=bl[id]||[]; h+='<h3 style="font-size:14px;margin:12px 0 4px">Đang vướng ('+L.length+')</h3>'+(L.map(({t,s})=>'<div class="bl '+s.k+'"><b>'+esc(t.title)+'</b>'+(t.due_on?' · hạn '+JC.dm(t.due_on):'')+'<div>'+esc(s.why)+'</div>'+(t.memo?'<div>Ghi chú: '+esc(t.memo)+'</div>':'')+'</div>').join("")||'<div class="sub">Không có việc trễ.</div>')+'</div>';
 showDrawer(h);
}
// ---------- owner nhập kết quả ----------
const inp=(id,v,money)=>'<input id="'+id+'" inputmode="numeric" value="'+esc(money&&v?fmt(v):(v??""))+'"'+(money?' data-money':'')+'>';
function openEdit(){ const T={...T0,...(DATA.T||{})};
 let h='<div class="dh"><div style="min-width:0"><h2>Nhập kết quả '+mLab(MON).toLowerCase()+'</h2><div class="sub">Việc đỏ, vàng, đúng hạn, trễ nhóm tự lấy từ Công việc FarmBase, không cần nhập.</div></div><button class="btn sm" data-close>Đóng</button></div><div class="db kqf">';
 h+='<h3>Người tham gia</h3><div class="sub">Chỉ người được tick mới hiện ở văn phòng, tính KPI và chia thưởng chung. Giữ cho các tháng sau.</div><div class="g" style="margin-top:6px">'
  +PEOPLE.map(p=>'<label style="color:inherit;display:flex;gap:6px;align-items:center"><input type="checkbox" data-in="'+esc(p.id)+'"'+(cfgOf(p).in?' checked':'')+' style="width:auto"> '+esc(p.name)+'</label>').join("")+'</div>'
  +'<h3>Không theo dõi việc</h3><div class="sub">Người được tick không bị tính việc đỏ, vàng, không bị nhắc nhở và không hiện ở mục Ai đang vướng gì. Giữ cho các tháng sau.</div><div class="g" style="margin-top:6px">'
  +PEOPLE.map(p=>'<label style="color:inherit;display:flex;gap:6px;align-items:center"><input type="checkbox" data-nc="'+esc(p.id)+'"'+(cfgOf(p).khongCheck?' checked':'')+' style="width:auto"> '+esc(p.name)+'</label>').join("")+'</div>';
 let open=false; TF.forEach(([k,l,m])=>{ if(k==="sec"){ h+=(open?'</div>':'')+'<h3>'+esc(l)+'</h3><div class="g">'; open=true; return; } h+='<label>'+esc(l)+inp("kT_"+k,T[k],m)+'</label>'; }); h+='</div>';
 if(FBCODES!=null) h+='<div class="sub" style="margin-top:4px">Vùng FarmBase hiện có '+FBCODES+' vùng đã có mã (tổng, để đối chiếu số mã cấp trong tháng).</div>';
 h+='<h3>Số liệu từng người</h3><div class="sub">Phòng, quản lý giữ cho các tháng sau.</div>';
 PEOPLE.forEach(p=>{ const c=cfgOf(p);
  h+='<details data-np="'+esc(p.id)+'"'+(c.in?'':' style="display:none"')+'><summary>'+esc(p.name)+' <span class="sub">· '+esc(c.phong)+'</span></summary><div class="g" style="margin-top:6px">'
   +'<label><input type="checkbox" data-k="quanLy"'+(c.quanLy?' checked':'')+' style="width:auto"> Quản lý</label><label><input type="checkbox" data-k="khongTinhDSNhom"'+(c.khongTinhDSNhom?' checked':'')+' style="width:auto"> Không tính doanh số nhóm</label>'
   +'<label>Phòng<select data-k="phong">'+PHONG.map(x=>'<option'+(x===c.phong?' selected':'')+'>'+x+'</option>').join("")+'</select></label>'
   +NF.map(([k,l,m])=>'<label>'+esc(l)+'<input data-k="'+k+'" inputmode="numeric" value="'+esc(m&&c[k]?fmt(c[k]):(c[k]??""))+'"'+(m?' data-money':'')+'></label>').join("")+'</div></details>'; });
 h+='<div class="row" style="margin-top:12px"><button class="btn pri" id="kqSave">Lưu</button><span class="sub" id="kqM"></span></div><div class="sub" style="margin-top:6px">Ai cũng xem được trang này. Không ghi số CCCD, số điện thoại nông hộ.</div></div>';
 showDrawer(h);
 document.querySelectorAll("#layer [data-in]").forEach(c=>c.addEventListener("change",()=>{ const d=document.querySelector('#layer details[data-np="'+c.dataset.in+'"]'); if(d) d.style.display=c.checked?"":"none"; }));
 document.querySelectorAll("#layer [data-money]").forEach(i=>i.addEventListener("blur",()=>{ const v=i.value.replace(/[^\d]/g,""); i.value=v?fmt(+v):""; }));
 const val=(el,m)=>{ const s=el.value.trim(); if(s==="") return ""; const v=m?s.replace(/[^\d]/g,""):s.replace(",","."); return v===""||isNaN(+v)?"":+v; };
 D$("#kqSave").onclick=async()=>{ const nT={}; TF.forEach(([k,,m])=>{ if(k!=="sec"){ const v=val(D$("#kT_"+k),m); nT[k]=v===""?0:v; } });
  const NS={}; document.querySelectorAll("#layer [data-np]").forEach(d=>{ const o={}; d.querySelectorAll("[data-k]").forEach(e=>{ const k=e.dataset.k; o[k]=e.type==="checkbox"?e.checked:e.tagName==="SELECT"?e.value:val(e,e.hasAttribute("data-money")); }); o.in=!!(document.querySelector('#layer [data-in="'+d.dataset.np+'"]')||{}).checked; o.khongCheck=!!(document.querySelector('#layer [data-nc="'+d.dataset.np+'"]')||{}).checked; NS[d.dataset.np]=o; });
  const data={...DATA,T:nT,NS}; D$("#kqSave").disabled=true; D$("#kqM").textContent="Đang lưu…";
  const {error}=await SB.from("kq_months").upsert({month:MON,data,updated_by:ME.id,updated_at:new Date().toISOString()});
  if(error){ D$("#kqSave").disabled=false; D$("#kqM").textContent="Chưa lưu được: "+errText(error); return; }
  DATA=data; UPD={at:new Date().toISOString(),by:ME.id}; toast("Đã lưu kết quả tháng"); closeDrawer(); draw(); };
}
async function fbCodes(){ if(!isOwner()||FBCODES!=null) return; try{ const {data}=await SB.auth.getSession(); const r=await fetch(SBURL+"/functions/v1/api/fb",{method:"POST",headers:{"Content-Type":"application/json",apikey:SBKEY,Authorization:"Bearer "+(data.session?.access_token||"")},body:"{}"}); const j=await r.json().catch(()=>null); if(j&&!j.error) FBCODES=(j.units||[]).filter(u=>u.code).length; }catch(e){} }
async function refresh(){ ROOT.innerHTML='<div class="sub" style="padding:30px;text-align:center">Đang tải kết quả '+mLab(MON).toLowerCase()+'…</div>';
 try{ await load(); }catch(e){ ROOT.innerHTML='<div class="msg warn" style="margin:10px 0">'+esc(errText(e))+(isOwner()?' Làm theo <a href="huong-dan/chay-sql.html#ket-qua-thang" target="_blank" rel="noopener"><b>hướng dẫn chạy SQL</b></a> (khoảng 1 phút).':' Báo owner chạy file cập nhật trong Supabase.')+'</div>'; return; }
 if(document.body.contains(ROOT)) draw(); }
let CSS_ON=false;
function mount(el,opt){ if(!CSS_ON){ const s=document.createElement("style"); s.textContent=CSS; document.head.appendChild(s); CSS_ON=true; }
 SB=opt.sb; SBURL=opt.url||""; SBKEY=opt.key||""; ME=opt.me; ROOT=el; ROOT.classList.add("kq"); MON=MON||today().slice(0,7); fbCodes(); refresh(); }
window.KqUI={mount,redraw:()=>{ if(ROOT&&document.body.contains(ROOT)&&DATA) draw(); },reset:()=>{ MON=""; DATA=null; BOARD=[]; FBCODES=null; }};
})();
