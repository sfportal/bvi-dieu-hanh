// Trang thực địa: khách đang theo, kế hoạch, máy ảnh chụp liên tiếp, tab Thêm. Dùng chung biến với thuc-dia.html.
// Khách lấy từ docs col "claims" (chung với Điều hành › Sales), quy tắc bước và lịch hẹn ở dh-core.js.
let CUS={}, CT={}, CTL=false, PLAN=[], JOBS=[], CQ="", CF="due", PDAY="";
const CL_DAYS=45, canAll=()=>!!ME&&["owner","manager"].includes(ME.role), canCus=()=>!!ME&&ME.role!=="ctv"&&!!window.DH;
const cusMine=c=>!!c&&!!ME.person_id&&c.person===ME.person_id, cusCan=c=>!!c&&(cusMine(c)||canAll());
const cusName=c=>{ const n=DH.mask(c.name).replace(/\s*\(số đã che\)/g,"").trim()||"Khách chưa có tên"; return n.length>70?n.slice(0,70)+"…":n; };
const cusAll=()=>Object.entries(CUS).map(([id,c])=>Object.assign({},c,{id}));
const cusOpen=()=>cusAll().filter(c=>cusMine(c)&&DH.oppOpen(c,today()));
const cusPhone=c=>{ if(CT[c.id]&&CT[c.id].phone) return CT[c.id].phone; const m=[c.name,c.note,c.svc].map(t=>String(t||"").replace(/[\u202a-\u202e]/g,"").match(/\+?\d(?:[\s.-]?\d){8,}/)).find(Boolean); return m?m[0]:""; };
const telOf=p=>String(p||"").replace(/[^\d+]/g,"");
const wd=d=>["CN","T2","T3","T4","T5","T6","T7"][new Date(d+"T00:00:00Z").getUTCDay()];
const dayLow=d=>dayLab(d).replace(/^[HM]/,x=>x.toLowerCase());
const dayLab=d=>d===today()?"Hôm nay":d===FW.addDays(today(),1)?"Mai":wd(d)+" "+dmy(d);
const mapTo=c=>c.geo&&c.geo.lat!=null?c.geo.lat+","+c.geo.lng:c.addr?encodeURIComponent(c.addr):"";
const goMap=q=>window.open("https://www.google.com/maps/dir/?api=1&destination="+q,"_blank","noopener");
const openTasks=()=>TASKS.filter(t=>t.status==="open"), planTasks=()=>openTasks().concat(PLAN.filter(t=>t.status==="open"&&!TASKS.some(x=>x.id===t.id)));

// ---------- đọc, ghi ----------
async function loadSales(){
 if(!canCus()) return; const c0=LS.get("cus",null); if(c0&&c0.u===ME.id&&!Object.keys(CUS).length){ CUS=c0.c; JOBS=c0.j||[]; PLAN=c0.p||[]; }
 try{
  const [a,b,j,p]=await Promise.all([SB.from("docs").select("id,data").eq("col","claims").limit(1000),SB.from("crm_contacts").select("claim_id,phone,zalo,email"),
   SB.from("job_tasks").select("id,title,due_on,status,note,creator_id").eq("assignee_id",ME.id).in("status",["new","doing"]).is("parent_id",null).order("due_on",{nullsFirst:false}).limit(200),
   SB.from("fw_tasks").select("*").eq("assignee",ME.id).eq("status","open").gt("due",today()).lte("due",FW.addDays(today(),30)).order("due").limit(300)]);
  if(!a.error){ CUS={}; (a.data||[]).forEach(r=>CUS[r.id]=r.data); } if(!j.error){ JOBS=(j.data||[]).filter(x=>x.note!==DAYNOTE); jobsTidy(j.data||[]); } if(!p.error) PLAN=p.data||[];
  CTL=!!b.error&&/crm_contacts|schema cache|does not exist/i.test(b.error.message||""); CT={}; if(CTL){ try{ CT=JSON.parse(localStorage.getItem("dhCrm_"+ME.id)||"{}"); }catch(e){} } else (b.data||[]).forEach(x=>{ if(!VIEW||cusCan(CUS[x.claim_id])) CT[x.claim_id]=x; });
  if(!a.error) LS.set("cus",{u:ME.id,c:Object.fromEntries(Object.entries(CUS).filter(([,c])=>cusMine(c))),j:JOBS,p:PLAN});
 }catch(e){}
}
async function cusUpd(id,patch){ const {error}=await SB.rpc("doc_merge",{p_col:"claims",p_id:id,p_patch:patch}); if(error){ toast("Chưa lưu được: "+(navigator.onLine?error.message:"đang mất mạng")); return false; } CUS[id]=Object.assign({},CUS[id],patch); return true; }
async function cusPhoneSave(id,phone){ if(!phone) return true; const v=Object.assign({zalo:"",email:""},CT[id]||{},{phone}); delete v.claim_id;
 if(CTL){ CT[id]=v; try{ localStorage.setItem("dhCrm_"+ME.id,JSON.stringify(CT)); }catch(e){} return true; }
 const {error}=await SB.from("crm_contacts").upsert(Object.assign({claim_id:id,updated_at:new Date().toISOString()},{phone:v.phone,zalo:v.zalo||"",email:v.email||""})); if(error){ toast("Chưa lưu được số điện thoại"); return false; } CT[id]=v; return true; }
// bước, lịch hẹn của khách sau một lần ghi: áp dụng ngay trên máy, gửi lên khi bản ghi đã tới máy chủ. Ghi lại nhiều lần không bị trùng (theo mã bản ghi).
function cusPatch(c,it){ const o=it.opp, p=DH.oppApply(c,o.r,{today:FW.vnDay(it.at),at:new Date(it.at).toISOString(),by:ME.id,note:it.note||"",nextOn:o.nextOn,nextAct:o.nextAct,amt:o.amt,part:o.part});
 const h=p.hist[p.hist.length-1]; h.ci=it.cid; h.k=it.kind; if((it.blobs||[]).length) h.ph=it.blobs.length;
 if(it.kind==="checkin"&&it.lat!=null&&it.acc<=FW.LOW_ACC_M&&!c.geo) p.geo={lat:it.lat,lng:it.lng}; return p; }
const cusHas=(c,cid)=>(c.hist||[]).some(h=>h.ci===cid);
async function cusSend(it){ // "ok" xong, "wait" mất mạng thì thử lại sau
 try{ const {data,error}=await SB.from("docs").select("data").eq("col","claims").eq("id",it.cus).maybeSingle(); if(error) return "wait"; if(!data) return "ok";
  if(cusHas(data.data,it.cid)){ CUS[it.cus]=data.data; return "ok"; }
  let p; try{ p=cusPatch(data.data,it); }catch(e){ toast("Chưa ghi được vào thẻ khách: "+e.message); return "ok"; }
  const r=await SB.rpc("doc_merge",{p_col:"claims",p_id:it.cus,p_patch:p}); if(r.error){ if(/fetch|network|timeout/i.test(r.error.message||"")) return "wait"; toast("Chưa ghi được vào thẻ khách: "+r.error.message); return "ok"; }
  CUS[it.cus]=Object.assign({},data.data,p); return "ok"; }catch(e){ return "wait"; } }

// ---------- đồng bộ với Công việc đơn vị (job_tasks): mọi việc thực địa đều có một việc ở đó ----------
const DAYNOTE="Tự tạo từ check-in"; // việc gom các lần ghi trong ngày không gắn khách, không gắn việc nào
const jobWho=id=>!!PEOPLE[id]&&["owner","manager","staff"].includes(PEOPLE[id].role);
// tạo việc đơn vị cho các dòng việc thực địa chưa gắn; lỗi thì trả câu báo
async function jobLink(rows){ const R=rows.filter(r=>!r.job_id&&(r.assignee===ME.id?canCus():jobWho(r.assignee))); if(!R.length) return "";
 const J=R.map(r=>({id:crypto.randomUUID(),title:DH.mask(r.title).slice(0,300),note:r.note?DH.mask(r.note):null,grp:"khac",assignee_id:r.assignee,due_on:r.due,status:r.assignee===ME.id?"doing":"new"}));
 const {error}=await SB.from("job_tasks").insert(J); if(error) return navigator.onLine?error.message:"đang mất mạng";
 J.forEach((j,i)=>{ R[i].job_id=j.id; if(j.assignee_id===ME.id) JOBS.push(Object.assign({creator_id:ME.id},j)); }); return ""; }
const jobMine=id=>{ const j=JOBS.find(x=>x.id===id); return !!j&&j.creator_id===ME.id; };
// việc tự lên kế hoạch: làm xong ở thực địa thì xong luôn ở Công việc đơn vị; việc người khác giao thì chờ quản lý xác nhận
async function jobDone(id){ const {error}=await SB.from("job_tasks").update({status:"done"}).eq("id",id); if(error) return /fetch|network|timeout/i.test(error.message||"")?"wait":"no"; JOBS=JOBS.filter(j=>j.id!==id); return "ok"; }
// việc đã xong, hủy ở Công việc đơn vị thì không còn nằm trong lịch đi
async function jobsMatch(){ const L=planTasks().filter(t=>t.job_id&&!JOBS.some(j=>j.id===t.job_id)); if(!L.length) return;
 const {data,error}=await SB.from("job_tasks").select("id,status").in("id",L.map(t=>t.job_id)); if(error) return; const own=[];
 L.forEach(t=>{ const j=(data||[]).find(x=>x.id===t.job_id); if(j&&["done","cancel"].includes(j.status)){ t.status=j.status==="done"?"done":"skip"; if(t.created_by===ME.id) own.push(t); } });
 for(const st of ["done","skip"]){ const ids=own.filter(t=>t.status===st).map(t=>t.id); if(ids.length) await SB.from("fw_tasks").update({status:st}).in("id",ids); } }
function jobsTidy(L){ L.filter(x=>x.note===DAYNOTE&&x.due_on<today()&&!QUEUE.some(q=>q.day&&FW.vnDay(q.at)===x.due_on)).forEach(x=>jobDone(x.id)); }
async function dayId(k,d){ const h=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(k+"|"+ME.id+"|"+d))).slice(0,16); h[6]=h[6]&15|80; h[8]=h[8]&63|128; const s=[...h].map(x=>x.toString(16).padStart(2,"0")).join(""); return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join("-"); }
// lần ghi không gắn khách, việc: gom vào một việc "Đi thực địa ngày…" để đội vẫn thấy ở Công việc đơn vị. Trả false khi cần thử lại.
async function daySend(it){ const d=FW.vnDay(it.at), jid=await dayId("job",d), tid=await dayId("fw",d), t="Đi thực địa "+dmy(d), dup=e=>e&&(e.code==="23505"||/duplicate/i.test(e.message||"")), net=e=>/fetch|network|timeout/i.test(e.message||"");
 const a=await SB.from("job_tasks").insert({id:jid,title:t,note:DAYNOTE,grp:"khac",assignee_id:ME.id,due_on:d,status:"doing"}); if(a.error&&!dup(a.error)) return !net(a.error);
 if(a.error) await SB.from("job_tasks").update({status:"doing"}).eq("id",jid).eq("status","done"); // ghi thêm sau khi đã kết thúc ngày
 const b=await SB.from("fw_tasks").insert({id:tid,title:t,note:DAYNOTE,due:d,assignee:ME.id,radius_m:300,need_photo:false,status:"done",job_id:jid}); if(b.error&&!dup(b.error)) return !net(b.error);
 it.task_id=tid; return true; }

// ---------- thẻ khách ----------
const step5=c=>'<div class="st5">'+[0,1,2,3,4].map(i=>'<i class="'+(i<(c.stage||0)?"d":i===(c.stage||0)?"n":"")+'"></i>').join("")+'</div>';
function cusDue(c){ const d=c.nextOn; return !d?'<span class="pill warn">Chưa hẹn</span>':d<today()?'<span class="pill bad">Trễ, hẹn '+dmy(d)+'</span>':'<span class="pill'+(d===today()?" ok":"")+'">'+dayLab(d)+'</span>'; }
function cusCard(c,plan){ const ph=telOf(cusPhone(c)), q=mapTo(c), can=cusCan(c), dd=POS&&c.geo?FW.dist(POS.lat,POS.lng,c.geo.lat,c.geo.lng):null;
 return '<div class="row kh"><div><button class="nmb" data-kh="'+esc(c.id)+'">'+esc(cusName(c))+'</button><div class="mt">'+cusDue(c)+(c.nextOn?'<span>'+esc(DH.mask(c.nextAct||"Liên hệ lại"))+'</span>':'')+(dd!=null?'<span>cách '+FW.fmtDist(dd)+'</span>':'')+'</div>'
  +(plan?'':step5(c)+'<div class="sub">'+DH.SS[c.stage||0]+(cusMine(c)?'':' · '+esc(c.by||"Người khác")+' ghi')+'</div>')
  +(can?'<div class="acts"><button class="btn pri sm" data-kci="'+esc(c.id)+'">Check-in</button>'+(ph?'<a class="btn sm" href="tel:'+esc(ph)+'">Gọi</a>':'')+(q?'<button class="btn sm" data-kmap="'+esc(q)+'">Chỉ đường</button>':'')+'<button class="btn sm" data-knt="'+esc(c.id)+'">Ghi liên hệ</button></div>':'')+'</div></div>'; }
function cusBind(root){ const R=root||document, on=(s,f)=>R.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));
 on("[data-kh]",b=>openCus(b.dataset.kh)); on("[data-kci]",b=>openSheet({kind:"checkin",cus:b.dataset.kci})); on("[data-knt]",b=>openSheet({kind:"note",cus:b.dataset.knt})); on("[data-kmap]",b=>goMap(b.dataset.kmap)); }

// ---------- tab Khách ----------
function vCus(){
 if(!canCus()){ $("#app").innerHTML='<div class="empty">Tài khoản này không xem danh sách khách.</div>'; return; }
 const T=today(), fs=[["due","Cần gặp"],["mine","Khách của tôi"]].concat(canAll()?[["all","Cả đội"]]:[]); if(!fs.some(f=>f[0]===CF)) CF="due";
 $("#app").innerHTML='<div class="bar"><input class="in" id="kQ" type="search" placeholder="Tìm tên, địa chỉ" value="'+esc(CQ)+'"><button class="btn pri" id="kAdd">＋ Khách mới</button></div><div class="chips" style="margin-bottom:10px">'+fs.map(f=>'<button class="chip'+(CF===f[0]?" on":"")+'" data-kf="'+f[0]+'">'+f[1]+'</button>').join("")+'</div><div id="kL"></div>';
 const paint=()=>{ const n=DH.norm(CQ), key=c=>c.nextOn||"0";
  const L=cusAll().filter(c=>(CF==="all"||cusMine(c))&&DH.oppOpen(c,T)&&(CF!=="due"||n||!c.nextOn||c.nextOn<=T)&&(!n||DH.norm([c.name,c.org,c.cname,c.addr,c.svc].join(" ")).includes(n))).sort((a,b)=>key(a).localeCompare(key(b)));
  $("#kL").innerHTML=(ME.person_id||canAll()?'':'<div class="msg warn">Tài khoản chưa gắn với nhân sự nên chưa giữ được khách. Nhờ owner gắn ở trang Tài khoản.</div>')
   +(L.length?L.slice(0,200).map(c=>cusCard(c)).join(""):'<div class="empty">'+(n?"Không có khách nào khớp.":CF==="due"?"Không có khách nào trễ hẹn hoặc chưa hẹn.":"Chưa có khách. Bấm Khách mới để ghi.")+'</div>'); cusBind($("#kL")); };
 $("#kQ").oninput=e=>{ CQ=e.target.value; paint(); }; $("#kAdd").onclick=()=>openNewCus(); $$("[data-kf]").forEach(b=>b.onclick=()=>{ CF=b.dataset.kf; vCus(); }); paint();
}
function sheetShow(h,kind){ SH={kind}; $("#sheet").innerHTML=h; embedPlace(); $("#sheet").classList.add("open"); $("#sheetBg").classList.add("on"); $("#sheet").scrollTop=0; const x=$("#shX"); if(x) x.onclick=closeSheet; return SH; }
const shHead=t=>'<div class="sh-h"><b>'+t+'</b><button class="btn sm" id="shX" aria-label="Đóng">✕</button></div>';
async function openCus(id){ const c=Object.assign({},CUS[id],{id}), can=cusCan(c), H=(c.hist||[]).slice().reverse(), x=CT[id]||{}, z=telOf(x.zalo||"");
 const info=[["Người liên hệ",[c.cname,c.ctitle].filter(Boolean).join(", ")],["Tổ chức",c.org],["Địa chỉ",c.addr],["Dịch vụ",c.svc],["Ghi chú",c.note],["Bảo lưu đến",c.until?dmy(c.until):""]].filter(r=>r[1]);
 const me=sheetShow(shHead(esc(cusName(c)))+step5(c)+'<div class="sub" style="margin:4px 0 8px">'+DH.SS[c.stage||0]+' · '+cusDue(c)+' '+esc(DH.mask(c.nextAct||""))+'</div>'+cusCard(c,true).replace(/<button class="nmb"[\s\S]*?<\/button><div class="mt">[\s\S]*?<\/div>/,"")
  +(can&&z?'<a class="btn sm" style="margin-bottom:8px" href="https://zalo.me/'+esc(z)+'" target="_blank" rel="noopener">Mở Zalo</a>':'')
  +info.map(r=>'<div class="kv"><span>'+r[0]+'</span><b>'+esc(DH.mask(r[1]))+'</b></div>').join("")
  +(can?'<div class="row2" style="margin:10px 0"><button class="btn" id="kEd" style="flex:1">Sửa thông tin</button>'+(DH.oppOpen(c,today())?'<button class="btn" id="kPl" style="flex:1">Đặt lịch hẹn</button>':'')+'</div>':'')
  +'<h2>Các lần liên hệ <span class="n">'+H.length+'</span></h2>'+(H.length?'<div class="tl">'+H.slice(0,20).map(h=>'<div class="ti"><div class="when">'+FW.hm(h.at)+' '+dmy(FW.vnDay(h.at))+(h.k==="checkin"?" · check-in":"")+'</div><b>'+esc(DH.lab(DH.SRES,h.r))+'</b>'+(h.amt?' · '+h.amt+' triệu':'')+(h.n?'<div style="white-space:pre-wrap">'+esc(DH.mask(h.n))+'</div>':'')+(h.ph?'<div class="ph" data-kph="'+esc(h.ci)+'"><span class="sub">'+h.ph+' ảnh</span></div>':'')+'</div>').join("")+'</div>':'<div class="empty">Chưa ghi lần nào.</div>'),"cus");
 cusBind($("#sheet")); if($("#kEd")) $("#kEd").onclick=()=>openNewCus(id); if($("#kPl")) $("#kPl").onclick=()=>openPlan({cus:id});
 // ảnh các lần check-in: máy chủ chỉ trả ảnh của mình, quản lý thấy tất cả
 const ids=H.slice(0,20).filter(h=>h.ph).map(h=>h.ci); if(!ids.length) return;
 try{ const {data}=await SB.from("fw_logs").select("client_id,photos").in("client_id",ids); const ps=(data||[]).flatMap(l=>l.photos||[]); if(!ps.length||SH!==me) return;
  const u=await SB.storage.from(BUCKET).createSignedUrls(ps,3600), m={}; (u.data||[]).forEach(s=>{ if(s.signedUrl) m[s.path]=s.signedUrl; }); if(SH!==me) return;
  data.forEach(l=>{ const b=$$("[data-kph]").find(e=>e.dataset.kph===l.client_id), k=(l.photos||[]).filter(p=>m[p]); if(b&&k.length) b.innerHTML=k.map(p=>'<a href="'+esc(m[p])+'" target="_blank" rel="noopener"><img src="'+esc(m[p])+'" alt="Ảnh check-in" loading="lazy"></a>').join(""); }); }catch(e){}
}
function openNewCus(id){ const c=id?CUS[id]:null; if(!c&&!ME.person_id){ toast("Tài khoản chưa gắn với nhân sự, nhờ owner gắn"); return; }
 const f=(i,l,v,a)=>'<div class="f"><label for="'+i+'">'+l+'</label><input class="in" id="'+i+'" value="'+esc(v||"")+'" '+(a||"")+'></div>';
 const me=sheetShow(shHead(c?"Sửa thông tin khách":"Khách mới")+f("nN","Tên khách, HTX, công ty *",c&&c.name,'maxlength="160" placeholder="VD: HTX Ea Kiết"')+'<div class="msg bad" id="nDup" style="display:none"></div>'
  +f("nP","Số điện thoại",c?cusPhone(Object.assign({id},c)):"",'type="tel" inputmode="tel" maxlength="20"')+f("nC","Người liên hệ",c&&c.cname,'maxlength="80"')+f("nA","Địa chỉ",c&&c.addr,'maxlength="200"')+f("nS","Cần dịch vụ gì",c&&c.svc,'maxlength="80" placeholder="Mã vùng trồng, truy xuất nguồn gốc…"')+f("nO","Ghi chú",c&&c.note,'maxlength="300"')
  +(!c?'<div class="sub" style="margin-bottom:8px">Khách được giữ tên bạn '+CL_DAYS+' ngày.</div>':'')+(CTL?'<div class="sub" style="margin-bottom:8px">Số điện thoại tạm lưu trên máy này.</div>':'')
  +'<div class="row2"><button class="btn'+(c?" pri":"")+'" id="nSv" style="flex:1">Lưu</button>'+(c?'':'<button class="btn pri" id="nCi" style="flex:1">Lưu và check-in</button>')+'</div>',"newcus");
 const dup=()=>{ const n=DH.norm($("#nN").value), h=n&&Object.entries(CUS).find(([k,x])=>k!==id&&(x.until||"")>=today()&&DH.norm(x.name)===n); $("#nDup").style.display=h?"":"none"; $("#nDup").textContent=h?(cusMine(h[1])?"Bạn đang giữ khách này rồi.":"Khách này đang có người khác giữ đến "+dmy(h[1].until)+". Trao đổi với quản lý trước."):""; return h; };
 $("#nN").oninput=dup;
 const save=async ci=>{ const v=k=>$("#"+k).value.trim(), name=v("nN"); if(!name){ toast("Nhập tên khách"); $("#nN").focus(); return; } if(dup()&&!canAll()) return; const T=today();
  const bs=$$("#nSv,#nCi"), off=o=>bs.forEach(b=>b.disabled=o); off(true); const base={name,cname:v("nC"),addr:v("nA"),svc:v("nS"),note:v("nO")}; let k=id, ok;
  if(c) ok=await cusUpd(id,Object.assign({title:"Giữ khách: "+name},base));
  else { k=T+"_"+ME.person_id+"_"+Math.random().toString(36).slice(2,7); const d=Object.assign({type:"lead",rec:"doanhthu",person:ME.person_id,by:ME.name,byId:ME.person_id,from:T,until:FW.addDays(T,CL_DAYS),at:new Date().toISOString(),title:"Giữ khách: "+name},base);
   const {error}=await SB.from("docs").insert({col:"claims",id:k,data:d}); ok=!error; if(error) toast(navigator.onLine?"Chưa lưu được: "+error.message:"Đang mất mạng, chưa thêm được khách"); else CUS[k]=d; }
  if(!ok){ off(false); return; } await cusPhoneSave(k,v("nP")); if(SH!==me) return; closeSheet(); toast(c?"Đã lưu":"Đã thêm khách"); repaint(); if(ci) openSheet({kind:"checkin",cus:k}); };
 $("#nSv").onclick=()=>save(false); if($("#nCi")) $("#nCi").onclick=()=>save(true); }
function repaint(){ const r=(location.hash||"#hom-nay").slice(1).split("/")[0]; if(r==="khach") vCus(); else if(r==="ke-hoach") vPlan(); else if(r==="hom-nay"||r==="") paintToday(); }

// ---------- tab Kế hoạch ----------
function dayItems(d){ return {k:canCus()?cusOpen().filter(c=>c.nextOn===d):[],t:planTasks().filter(t=>t.due===d),j:JOBS.filter(j=>j.due_on===d&&!planTasks().some(t=>t.job_id===j.id))}; }
function lateItems(){ const T=today(); return {k:canCus()?cusOpen().filter(c=>c.nextOn&&c.nextOn<T):[],t:openTasks().filter(t=>t.due<T),j:JOBS.filter(j=>j.due_on&&j.due_on<T&&!planTasks().some(t=>t.job_id===j.id))}; }
const jobRow=j=>'<div class="row"><div><div class="t">'+esc(j.title)+'</div><div class="mt"><span class="pill" style="background:#e0ecf7;color:#1e4b73">Công việc đơn vị</span>'+(j.due_on?'<span>hạn '+dmy(j.due_on)+'</span>':'')+'</div></div><div style="display:flex;flex-direction:column;gap:6px;flex:none"><button class="btn sm" data-jgo="'+esc(j.id)+'">Check-in</button><button class="btn sm" data-jok="'+esc(j.id)+'">Xong</button></div></div>';
function vPlan(){ const T=today(); if(!PDAY||PDAY<T) PDAY=T; const days=[...Array(14)].map((_,i)=>FW.addDays(T,i)), L=lateItems(), nl=L.k.length+L.t.length+L.j.length, I=dayItems(PDAY), n=I.k.length+I.t.length+I.j.length;
 $("#app").innerHTML='<button class="btn pri full" id="pNew">＋ Lập kế hoạch</button><div class="wk">'+days.map(d=>{ const x=dayItems(d), c=x.k.length+x.t.length+x.j.length; return '<button data-pd="'+d+'" class="'+(d===PDAY?"on":"")+'"><small>'+(d===T?"Nay":wd(d))+'</small><b>'+(+d.slice(8,10))+'</b><i>'+(c||"·")+'</i></button>'; }).join("")+'</div>'
  +(nl?'<div class="card" style="border-color:var(--bad)"><div class="row2" style="justify-content:space-between"><b>'+nl+' việc trễ</b><button class="btn sm" id="pMv">Dời hết sang '+dayLow(PDAY)+'</button></div><div class="sub" style="margin-top:4px">'+esc(L.k.map(cusName).concat(L.t.concat(L.j).map(t=>t.title)).slice(0,4).join("; "))+(nl>4?"…":"")+'</div></div>':'')
  +'<h2>'+dayLab(PDAY)+' <span class="n">'+n+'</span></h2>'+(n?I.k.map(c=>cusCard(c,true)).join("")+I.t.map(taskRow).join("")+I.j.map(jobRow).join(""):'<div class="empty">Chưa có gì. Bấm Lập kế hoạch để chọn khách cần gặp và ghi việc.</div>');
 $("#pNew").onclick=()=>openPlan({day:PDAY}); $$("[data-pd]").forEach(b=>b.onclick=()=>{ const s=$(".wk").scrollLeft; PDAY=b.dataset.pd; vPlan(); $(".wk").scrollLeft=s; });
 if($("#pMv")) $("#pMv").onclick=async e=>{ e.target.disabled=true; let ok=0, no=0; for(const c of L.k) await cusUpd(c.id,{nextOn:PDAY})?ok++:no++;
  // hạn ở Công việc đơn vị đổi trước, đổi được mới dời lịch đi để hai nơi không lệch nhau
  const mvJob=async j=>{ const {error}=await SB.from("job_tasks").update({due_on:PDAY}).eq("id",j.id); if(!error) j.due_on=PDAY; return !error; };
  for(const j of L.j) await mvJob(j)?ok++:no++;
  for(const t of L.t){ const j=t.job_id&&JOBS.find(x=>x.id===t.job_id); let y=t.created_by===ME.id||isMgr(); if(y&&j&&jobMine(j.id)&&j.due_on===t.due) y=await mvJob(j); if(y){ const {error}=await SB.from("fw_tasks").update({due:PDAY}).eq("id",t.id); y=!error; } if(y){ t.due=PDAY; ok++; } else no++; }
  toast("Đã dời "+ok+" việc"+(no?", "+no+" việc cần quản lý dời hạn":"")); vPlan(); };
 cusBind($("#app")); taskBind(); }
// việc ở Công việc đơn vị: tạo việc thực địa gắn kèm rồi mở khung check-in, báo cáo tự về việc đó
async function jobGo(id){ const j=JOBS.find(x=>x.id===id); let t=planTasks().find(x=>x.job_id===id); if(!t){ const {data,error}=await SB.from("fw_tasks").insert({title:j.title.slice(0,200),due:today(),assignee:ME.id,radius_m:300,need_photo:true,job_id:id}).select().single(); if(error){ toast("Chưa tạo được việc: "+(navigator.onLine?error.message:"đang mất mạng")); return; } t=data; TASKS.push(t); } else if(!TASKS.includes(t)) TASKS.push(t); openSheet({kind:"checkin",task:t.id}); }
function openPlan(p){ const T=today(); let day=p.day||FW.addDays(T,1), act="Gặp trực tiếp"; const pick=new Set(p.cus?[p.cus]:[]), jobs=new Set(); let q="", all=false;
 const ds=[...Array(7)].map((_,i)=>FW.addDays(T,i)); const L=canCus()?(p.cus?[Object.assign({},CUS[p.cus],{id:p.cus})]:cusOpen().sort((a,b)=>(a.nextOn||"0").localeCompare(b.nextOn||"0"))):[], J=JOBS.filter(j=>!planTasks().some(t=>t.job_id===j.id));
 const me=sheetShow(shHead(p.cus?"Đặt lịch hẹn":"Lập kế hoạch")+'<div class="f"><label>Ngày nào</label><div class="chips">'+ds.map(d=>'<button type="button" class="chip" data-d="'+d+'">'+dayLab(d)+'</button>').join("")+'<input class="in" type="date" id="plD" min="'+T+'" style="width:150px" aria-label="Chọn ngày khác"></div></div>'
  +(L.length?'<div class="f"><label>'+(p.cus?"Khách":"Gặp khách nào (bấm để chọn nhiều)")+'</label>'+(L.length>8?'<input class="in" id="plQ" type="search" placeholder="Tìm khách" style="margin-bottom:6px">':'')+'<div id="plK"></div></div><div class="f"><label>Làm gì với khách</label><div class="chips">'+["Gặp trực tiếp","Gọi điện","Gửi báo giá","Khảo sát vườn","Thu tiền"].map(a=>'<button type="button" class="chip" data-a="'+a+'">'+a+'</button>').join("")+'</div></div>':'')
  +(!p.cus&&J.length?'<details class="f"><summary>Đưa việc đơn vị vào lịch đi ('+J.length+')</summary><div id="plJ" style="margin-top:6px"></div></details>':'')
  +(p.cus?'':'<div class="f"><label for="plT">Việc khác, mỗi dòng một việc</label><textarea class="in" id="plT" rows="3" placeholder="Thu giấy tờ 3 hộ còn thiếu&#10;Chụp flycam vùng mới"></textarea></div>')
  +'<button class="btn pri full sv" id="plS"></button>',"plan");
 const n=()=>pick.size+jobs.size+($("#plT")?$("#plT").value.split("\n").filter(x=>x.trim()).length:0);
 const row=(on,a,t,s)=>'<button type="button" class="pk'+(on?" on":"")+'" '+a+'><i>'+(on?"✓":"")+'</i><span>'+t+(s?'<small>'+s+'</small>':'')+'</span></button>';
 const paint=()=>{ $$("#sheet [data-d]").forEach(b=>b.classList.toggle("on",b.dataset.d===day)); $("#plD").value=ds.includes(day)?"":day; $$("#sheet [data-a]").forEach(b=>b.classList.toggle("on",b.dataset.a===act));
  if($("#plK")){ const M=L.filter(c=>!q||DH.norm(c.name+" "+(c.addr||"")).includes(DH.norm(q))); $("#plK").innerHTML=(all||q?M:M.slice(0,8)).map(c=>row(pick.has(c.id),'data-pk="'+esc(c.id)+'"',esc(cusName(c)),DH.SS[c.stage||0]+(c.nextOn?(c.nextOn<T?", trễ hẹn ":", đang hẹn ")+dmy(c.nextOn):", chưa hẹn"))).join("")+(!all&&!q&&M.length>8?'<button type="button" class="lnk" id="plA">Xem thêm '+(M.length-8)+' khách</button>':'');
   $$("[data-pk]").forEach(b=>b.onclick=()=>{ const k=b.dataset.pk; if(p.cus) return; pick.has(k)?pick.delete(k):pick.add(k); paint(); }); if($("#plA")) $("#plA").onclick=()=>{ all=true; paint(); }; }
  if($("#plJ")){ $("#plJ").innerHTML=J.map(j=>row(jobs.has(j.id),'data-pj="'+esc(j.id)+'"',esc(j.title),j.due_on?"hạn "+dmy(j.due_on):"")).join(""); $$("[data-pj]").forEach(b=>b.onclick=()=>{ const k=b.dataset.pj; jobs.has(k)?jobs.delete(k):jobs.add(k); paint(); }); } lab(); };
 const lab=()=>{ const c=n(); $("#plS").textContent=c?"Lưu "+c+" việc vào "+dayLow(day):"Chọn khách hoặc ghi việc"; $("#plS").disabled=!c; };
 $$("#sheet [data-d]").forEach(b=>b.onclick=()=>{ day=b.dataset.d; paint(); }); $("#plD").onchange=e=>{ if(e.target.value>=T){ day=e.target.value; paint(); } }; $$("#sheet [data-a]").forEach(b=>b.onclick=()=>{ act=b.dataset.a; paint(); });
 if($("#plQ")) $("#plQ").oninput=e=>{ q=e.target.value; paint(); }; if($("#plT")) $("#plT").oninput=lab; paint();
 $("#plS").onclick=async()=>{ const b=$("#plS"); b.disabled=true; b.textContent="Đang lưu…"; let bad=0, ok=0;
  for(const id of [...pick]) if(await cusUpd(id,{nextOn:day,nextAct:act})){ ok++; pick.delete(id); } else bad++;
  const lines=($("#plT")?$("#plT").value.split("\n"):[]).map(x=>x.trim()).filter(Boolean).slice(0,30), base={due:day,assignee:ME.id,radius_m:300}, fail=(n,m)=>{ bad+=n; toast("Chưa lưu được: "+(navigator.onLine?m:"đang mất mạng")); };
  if(lines.length&&canCus()){ const m=await jobLink(lines.map(t=>Object.assign({title:t},base))); if(m) fail(lines.length,m); else { ok+=lines.length; $("#plT").value=""; } } // việc đơn vị là gốc, lịch đi đọc từ đó
  const rows=(canCus()?[]:lines.map(t=>Object.assign({title:t.slice(0,200),need_photo:false,job_id:null},base))).concat([...jobs].map(id=>Object.assign({title:J.find(j=>j.id===id).title.slice(0,200),need_photo:true,job_id:id},base)));
  if(rows.length){ const {data,error}=await SB.from("fw_tasks").insert(rows).select(); if(error) fail(rows.length,error.message); else { ok+=rows.length; jobs.clear(); if($("#plT")&&!canCus()) $("#plT").value=""; (data||[]).forEach(t=>(t.due<=T?TASKS:PLAN).push(t)); } }
  if(SH!==me) return; if(bad){ paint(); return; } PDAY=day; closeSheet(); toast("Đã lên lịch "+ok+" việc, "+dayLow(day)); repaint(); }; }

// ---------- tab Thêm ----------
function vMore(){ const it=[["#lich-su","Lịch sử, check-in bổ sung"]].concat(DMS?[["#diem","Danh bạ điểm"]]:[]).concat(isMgr()?[["#giam-sat","Giám sát cả đội"]]:[]);
 $("#app").innerHTML='<div class="menu">'+it.map(i=>'<a href="'+i[0]+'">'+i[1]+'<span>›</span></a>').join("")+(ME.role!=="ctv"&&!(VIEW&&window.top!==window)?'<a href="index.html" data-app>Về BVI Điều hành<span>›</span></a>':'')+'</div>'+setupCard()+'<button class="btn full" id="mOut" style="margin-top:12px">Đăng xuất</button>';
 $("#mOut").onclick=logout; bindSetup(); }

// ---------- máy ảnh: chụp liên tiếp nhiều tấm không phải mở lại ----------
async function camera(left,onShot){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia) throw new Error("no camera");
 const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false});
 const d=document.createElement("div"); d.id="cam"; d.innerHTML='<video playsinline muted autoplay></video><div class="cb"><span class="cn"></span><button type="button" class="sh" aria-label="Chụp"></button><button type="button" class="btn ok">Xong</button></div>'; document.body.appendChild(d);
 const v=d.querySelector("video"), nEl=d.querySelector(".cn"); let n=0, busy=false; v.srcObject=st; try{ await v.play(); }catch(e){}
 const lab=()=>nEl.textContent=n?n+" ảnh":"Còn "+left; lab();
 return new Promise(res=>{ const end=()=>{ st.getTracks().forEach(t=>t.stop()); d.remove(); removeEventListener("hashchange",end); res(n); }; addEventListener("hashchange",end);
  d.querySelector(".ok").onclick=end;
  d.querySelector(".sh").onclick=async()=>{ if(busy||!v.videoWidth) return; busy=true; const c=document.createElement("canvas"); c.width=v.videoWidth; c.height=v.videoHeight; c.getContext("2d").drawImage(v,0,0); v.style.opacity=.3; setTimeout(()=>v.style.opacity=1,90);
   const b=await new Promise(ok=>c.toBlob(ok,"image/jpeg",.9)); busy=false; if(b){ onShot(b); n++; lab(); if(n>=left) end(); } }; });
}
