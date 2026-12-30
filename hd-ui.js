/* ---------- Hướng dẫn đơn vị (#hd-don-vi, nhóm Đơn vị, luôn hiện) ----------
   1. Trang hướng dẫn: danh sách theo nhóm việc (GUIDES), mỗi hướng dẫn gồm các bước, bước nào cũng có hình riêng.
   2. Hướng dẫn nhanh: chỉ từng nút ngay trên trang đang mở (khung sáng + thẻ giải thích, Tiếp / Quay lại).
   3. Nút ? nổi ở góc các trang Đơn vị; lần đầu mở một trang thì gợi ý xem hướng dẫn nhanh (nhớ trên máy, localStorage hd_seen).
   Hình trong huong-dan/don-vi/, chụp từ dữ liệu mẫu bằng tools/anh-huong-dan/chup.js (không có dữ liệu thật).
   Không đọc ghi máy chủ. */
(function(){
"use strict";
const IMG="huong-dan/don-vi/", IV="?v=4";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
const isMob=()=>window.matchMedia("(max-width:760px)").matches;
const ls={get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }};

// ---------- nội dung ----------
// Mỗi hướng dẫn: {id, g nhóm, t tiêu đề, v trang liên quan, r vai trò ("mgr" quản lý và owner, "owner"), k từ khóa tìm, s các bước [việc cần làm, chi tiết (HTML được phép: <b>)], n lưu ý}
// Ảnh của bước i (từ 1) là huong-dan/don-vi/<id>-<i>.jpg, chụp bằng tools/anh-huong-dan/chup.js. Thêm hay đổi bước thì sửa cả luồng chụp cùng id.
const GUIDES=[
 {id:"dang-nhap",g:"Bắt đầu",t:"Đăng nhập lần đầu",v:"",k:"mat khau tai khoan man hinh chinh ung dung",s:[
  ["Đăng nhập","Mở <b>sfportal.github.io/bvi-dieu-hanh</b>, nhập email và mật khẩu được cấp. Quên mật khẩu thì nhờ owner đặt lại."],
  ["Đổi mật khẩu","Lần đầu vào, nhập mật khẩu mới (từ 8 ký tự) hai lần rồi bấm <b>Lưu mật khẩu</b>."],
  ["Chọn trang cần dùng","Các trang nằm ở hàng nút đầu trang. Trên điện thoại, kéo ngang để thấy đủ."]],
  n:"Mở nhanh như ứng dụng: Android (Chrome) bấm ⋮ › <b>Thêm vào màn hình chính</b>. iPhone (Safari) bấm Chia sẻ › <b>Thêm vào MH chính</b>."},
 {id:"nut-hoi",g:"Bắt đầu",t:"Xem chỉ dẫn ngay trên trang",v:"viec-fb",k:"tro giup nut hoi",s:[
  ["Bấm nút ?","Nút tròn ở góc dưới bên phải, có ở mọi trang Đơn vị."],
  ["Chọn Hướng dẫn nhanh","Hoặc chọn <b>Các bước có hình</b> để mở phần hướng dẫn của trang đang xem."],
  ["Bấm Tiếp để xem từng nút","Khung vàng chỉ đúng nút đang nói tới. Bấm <b>Bỏ qua</b> để thoát."]]},
 {id:"doi-mat-khau",g:"Bắt đầu",t:"Đổi mật khẩu",v:"",k:"password tai khoan",s:[
  ["Bấm vào tên của bạn","Ở góc trên bên phải."],
  ["Bấm Đổi mật khẩu","Khung này cũng cho biết tài khoản gắn với nhân sự nào."],
  ["Nhập mật khẩu mới hai lần","Rồi bấm <b>Lưu mật khẩu</b>. Không gửi mật khẩu qua Zalo, tin nhắn."]]},

 {id:"viec-nhan",g:"Công việc",t:"Nhận việc mới được giao",v:"viec-fb",k:"xac nhan nhan lam cho",s:[
  ["Mở Việc của tôi","Trong trang <b>Công việc đơn vị</b>. Ở đây có cả hẹn mã vùng trồng, hẹn khách của bạn."],
  ["Bấm Nhận làm ở cuối dòng","Việc chờ nhận có nền xanh dương."],
  ["Muốn xem kỹ thì bấm vào việc","Xem hạn, kết quả cần đạt rồi bấm <b>Nhận làm</b>. Không làm được thì báo người giao ngay."]]},
 {id:"viec-tao",g:"Công việc",t:"Tạo việc, giao việc",v:"viec-fb",k:"them viec moi giao mau viec con",s:[
  ["Bấm + Thêm việc","Ai cũng tạo và giao việc được."],
  ["Ghi làm gì, hoặc bấm một Mẫu","Mẫu điền sẵn kết quả cần đạt và các việc con, sửa lại được."],
  ["Chọn ai làm, hạn xong","Bấm tên người và ngày. Tên vùng có trong việc thì vùng trồng tự chọn."],
  ["Bấm Lưu việc","Người nhận thấy ngay ở Việc của tôi. Tạo nhiều việc liền thì bấm <b>Lưu, thêm việc nữa</b>."]]},
 {id:"viec-tien-do",g:"Công việc",t:"Báo cáo tiến độ, đánh dấu xong",v:"viec-fb",k:"viec con checklist xong hoan thanh bao cao",s:[
  ["Bấm vào việc đang làm","Việc xếp theo hạn, gần nhất ở trên."],
  ["Ghi đã làm gì, vướng gì, bấm Gửi","Báo đều tay: 4 ngày không báo cáo thì việc chuyển vàng."],
  ["Tick việc con đã xong","Lưu ngay khi tick. Thêm việc con ở ô bên dưới."],
  ["Xong cả việc: chọn Xong","Ở ô <b>Trạng thái</b> rồi bấm <b>Lưu</b>. Nhanh hơn: tick ô vuông đầu dòng ở danh sách."]]},
 {id:"bao-cao-nhanh",g:"Công việc",t:"Báo cáo nhanh cuối ngày",v:"viec-fb",k:"15h30 hom nay lam gi mai lam gi",s:[
  ["Bấm Báo cáo nhanh","Sau 15h30 chưa báo cáo thì khung này chuyển đỏ."],
  ["Tick việc đã xong hôm nay","Việc được đánh dấu xong luôn, không phải mở từng việc."],
  ["Ghi 3 ô ngắn","Hôm nay làm gì, cần hỗ trợ gì, mai làm gì. Việc sắp đến hạn đã điền sẵn."],
  ["Bấm Gửi báo cáo","Muốn sửa thì bấm lại nút báo cáo ở đầu trang."]]},
 {id:"viec-xem",g:"Công việc",t:"Xem việc trễ hạn, việc đã xong",v:"viec-fb",k:"loc tim qua han mau do vang danh sach lich",s:[
  ["Bấm Tất cả","Việc của cả nhóm. Khối <b>Hôm nay</b> ở trên cùng."],
  ["Bấm Trễ hạn để mở","Đỏ: trễ hơn 4 ngày. Vàng: trễ 1 đến 4 ngày hoặc lâu chưa báo cáo. Ô <b>Dời</b> để đổi hạn."],
  ["Chọn Lịch hoặc Danh sách","Lọc thêm theo người, theo nhóm việc."],
  ["Bấm Đã xong 30 ngày qua","Mới nhất ở trên, có ngày xong, ai xong, làm mấy ngày."]]},

 {id:"vl-nhan",g:"Việc lớn",t:"Nhận một bước của việc lớn",v:"dieu-hanh",k:"muc tieu nhan lam buoc xong",s:[
  ["Mở Điều hành › Việc lớn","Việc lớn là mục tiêu của công ty, chia thành nhiều bước."],
  ["Tìm bước chưa có người nhận","Bấm <b>Nhận làm</b> ở bước bạn làm được."],
  ["Chọn hạn, bấm Tạo việc","Bước này tự thành một việc của bạn ở Công việc đơn vị."],
  ["Làm xong thì bấm Xong","Ở mục <b>Phần của tôi</b>. Đánh dấu xong ở Công việc đơn vị cũng được, hai nơi là một."]]},
 {id:"vl-gan",g:"Việc lớn",t:"Gắn việc đang có vào việc lớn",v:"dieu-hanh",k:"muc tieu lien ket viec",s:[
  ["Chọn việc ở ô Hoặc gắn việc đang có","Ở cuối mỗi việc lớn. Ô này chỉ hiện việc của bạn, chưa gắn vào đâu."],
  ["Việc hiện trong việc lớn","Không phải tạo lại. Gắn nhầm thì bấm <b>Bỏ khỏi đây</b>, việc vẫn còn ở Công việc đơn vị."]]},
 {id:"vl-tao",g:"Việc lớn",t:"Tạo một việc lớn",v:"dieu-hanh",r:"mgr",k:"muc tieu them mau",s:[
  ["Mở Điều hành › Việc lớn","Chỉ owner, quản lý tạo được việc lớn."],
  ["Bấm + Thêm việc lớn","Ở cạnh tên mục."],
  ["Chọn mẫu gần nhất","Mẫu điền sẵn cách đo và các bước. Không hợp thì chọn <b>Tự viết</b>."],
  ["Sửa tên, hạn, người phụ trách","Tên ghi rõ kết quả, ví dụ: Có 15 mã nội địa."],
  ["Sửa các bước","Mỗi dòng một bước. Bước nào chưa có người thì nhân viên tự nhận."],
  ["Bấm Lưu","Cả nhóm thấy ngay ở mục Việc lớn và ở Công việc đơn vị."]]},
 {id:"vl-giao",g:"Việc lớn",t:"Giao từng bước cho nhân viên",v:"dieu-hanh",r:"mgr",k:"muc tieu giao viec buoc",s:[
  ["Bấm Giao việc ở bước cần giao","Dòng dưới tên bước gợi ý ngày nên xong."],
  ["Chọn người làm, hạn","Cần chia nhỏ thì ghi việc con, mỗi dòng một việc."],
  ["Bấm Tạo việc","Người được giao thấy ở Việc của tôi."],
  ["Theo dõi ngay tại bước đó","Có tên người làm, hạn, ngày dự kiến xong. Bấm tên để mở việc."]]},
 {id:"vl-xem",g:"Việc lớn",t:"Xem tiến độ, việc lớn có nguy cơ trễ",v:"dieu-hanh",k:"muc tieu tien do du kien",s:[
  ["Xem nhãn ở góc thẻ","<b>Nguy cơ trễ</b>: ngày dự kiến xong muộn hơn hạn. Thanh màu là phần đã xong."],
  ["Bấm Xem bước, Thu gọn","Thấy bước nào xong, ai đang làm, bước nào chưa có người."],
  ["Bấm Cách dự kiến ngày xong","Để biết ngày dự kiến tính từ đâu."]]},

 {id:"ma-ghi",g:"Mã vùng trồng",t:"Ghi kết quả một mã vùng trồng",v:"dieu-hanh",k:"mvt buoc tiep theo vuong hen",s:[
  ["Mở Điều hành › Mã vùng trồng","Các ô số cho biết mỗi bước có bao nhiêu mã. Bấm ô để lọc."],
  ["Bấm vào mã cần ghi","Thấy đang chờ ai, hẹn kế tiếp, ngày dự kiến có mã."],
  ["Bấm Ghi kết quả","Phía trên là lịch sử của mã."],
  ["Chọn kết quả","Xong bước thì mã tự chuyển sang bước kế tiếp."],
  ["Chọn vướng ở đâu, lần tới khi nào","Chưa biết ngày thì chọn <b>Chưa hẹn được</b>, hệ thống nhắc lại sau 7 ngày."],
  ["Bấm Gửi","Bấm nhầm thì bấm <b>Hoàn tác</b> ngay sau đó."]],
  n:"Bấm vào mục có nhãn <b>Mã</b> ở Công việc đơn vị, hoặc nút <b>Ghi kết quả</b> ở Vùng đơn vị cũng ra đúng khung này."},
 {id:"vung-thieu",g:"Mã vùng trồng",t:"Xem vùng còn thiếu hồ sơ gì",v:"vung-fb",k:"thieu cccd so do flycam nong ho lo",s:[
  ["Bấm ô số cần xem","Ở trang <b>Vùng đơn vị</b>. Bấm lần nữa để bỏ lọc."],
  ["Lọc đúng một mục ở ô Thiếu gì","Ví dụ Thiếu ảnh flycam, Lô thiếu ảnh sổ đỏ. Số trong ngoặc là số vùng."],
  ["Bấm tên vùng","Mỗi vùng có nhãn thiếu, bước đang làm, việc kế tiếp."],
  ["Xem từng hộ, từng lô còn thiếu","Bổ sung trên FarmBase, trong vòng một giờ nhãn thiếu tự mất. Quản lý bấm <b>Cập nhật ngay</b> để thấy liền."]],
  n:"Số liệu tự lấy từ FarmBase mỗi giờ, không cần extension. Hồ sơ scan chỉ tính file có chữ <b>scan</b> trong tên (không phân biệt hoa thường)."},
 {id:"vung-zalo",g:"Mã vùng trồng",t:"Nhắn Zalo xin bổ sung giấy tờ",v:"vung-fb",k:"tin nhan mau nong ho cccd so do",s:[
  ["Mở chi tiết vùng, chọn nội dung","Kéo xuống mục <b>Tin nhắn Zalo xin bổ sung</b>, chọn CCCD, sổ đỏ hoặc cả hai."],
  ["Bấm Chép tin nhắn","Sửa lời nếu cần, rồi dán vào Zalo gửi nông hộ."]]},
 {id:"vung-lich",g:"Mã vùng trồng",t:"Xem lịch bước tiếp theo của các vùng",v:"vung-fb",k:"lich hen buoc tiep theo",s:[
  ["Bấm Lịch","Ở hàng nút phía trên danh sách vùng."],
  ["Xem theo ngày","Trễ hạn ở trên cùng, rồi tới từng ngày trong tháng."]]},

 {id:"kh-them",g:"Khách hàng",t:"Thêm khách mới",v:"khach-giu",k:"ghi nhan khach dang giu lead doi tac bao luu",s:[
  ["Bấm + Thêm khách","Ở trang <b>Khách đang giữ</b>, hoặc Điều hành › Sales."],
  ["Ghi tên khách ngắn gọn","Chỉ tên người hoặc tổ chức. Khách đã có người giữ thì hệ thống báo."],
  ["Ghi người liên hệ, số điện thoại","Số để đúng ô <b>Số điện thoại</b>: chỉ người giữ khách và quản lý xem được."],
  ["Bấm Lưu","Khách được giữ cho bạn 45 ngày."]]},
 {id:"kh-lien-he",g:"Khách hàng",t:"Ghi lại sau khi gọi, gặp khách",v:"khach-giu",k:"lien he bao gia hen lan toi sales",s:[
  ["Bấm Cần gọi","Ra danh sách khách chưa có ngày hẹn hoặc đã tới hẹn."],
  ["Bấm Ghi liên hệ","Ở thẻ của khách vừa gọi, gặp."],
  ["Chọn kết quả","Khách tự chuyển bước theo kết quả, ví dụ Đã gửi báo giá."],
  ["Chọn lần tới khi nào","Tới ngày hẹn, khách hiện ở Công việc đơn vị của bạn."],
  ["Ghi lần tới làm gì, bấm Gửi","Bấm nhầm thì bấm <b>Hoàn tác</b> ngay sau đó."]]},
 {id:"kh-ghi-chu",g:"Khách hàng",t:"Thêm ghi chú, xem lịch sử khách",v:"khach-giu",k:"note nhieu ghi chu lich su anh check-in",s:[
  ["Bấm Ghi chú, lịch sử","Số trong ngoặc là số lần đã ghi."],
  ["Viết ghi chú, bấm Gửi ghi chú","Ai trong nhóm cũng thêm được. Không ghi số điện thoại, CCCD."],
  ["Ghi chú mới nhất hiện trên thẻ","Kèm tên người ghi, ngày. Lần check-in có ảnh thì bấm <b>Xem ảnh</b>."]]},
 {id:"kh-thong-tin",g:"Khách hàng",t:"Bổ sung số điện thoại, chức vụ, địa chỉ",v:"khach-giu",k:"thong tin lien he sdt to chuc sua",s:[
  ["Bấm Thông tin","Nút chỉ hiện với người giữ khách và quản lý."],
  ["Điền vào đúng ô","Người liên hệ, chức vụ, tổ chức, số điện thoại, Zalo, email, địa chỉ."],
  ["Bấm Lưu","Có số thì thẻ khách hiện thêm nút gọi, nhắn Zalo."]]},
 {id:"kh-gia-han",g:"Khách hàng",t:"Gia hạn giữ khách",v:"khach-giu",r:"mgr",k:"bao luu 45 ngay het han",s:[
  ["Bấm Sắp hết giữ","Khách còn 7 ngày trở xuống. Mở <b>Thông tin</b> của khách cần gia hạn."],
  ["Tick Gia hạn giữ thêm 45 ngày","Tính lại từ hôm nay."],
  ["Bấm Lưu","Ngày hết giữ trên thẻ khách đổi theo."]]},

 {id:"td-mo",g:"Thực địa",t:"Mở trang Thực địa, bắt đầu ngày",v:"thuc-dia",k:"dien thoai di dong gps vi tri",s:[
  ["Bấm Đi thực địa ở thanh dưới","Trên điện thoại, không cần đăng nhập lại. Cho phép trang dùng vị trí và máy ảnh."],
  ["Bấm Bắt đầu ngày","Bấm khi bắt đầu đi. Lần sau mở app trên điện thoại sẽ vào thẳng trang này."],
  ["Về lại Điều hành","Bấm <b>Về Điều hành</b> ở đầu trang, hoặc trong tab <b>Thêm</b>."]]},
 {id:"td-ke-hoach",g:"Thực địa",t:"Lập kế hoạch đi gặp khách",v:"thuc-dia",k:"lich hen khach sales tuan",s:[
  ["Tab Kế hoạch, bấm + Lập kế hoạch","Hàng ngày bên dưới cho biết ngày nào đã có việc."],
  ["Chọn ngày đi","Bấm ngày có sẵn hoặc chọn ngày khác."],
  ["Tick các khách cần gặp","Chọn được nhiều khách, rồi chọn sẽ làm gì với khách."],
  ["Ghi việc khác nếu có","Mỗi dòng một việc. Việc đã giao ở Công việc đơn vị thì mở <b>Đưa việc đơn vị vào lịch đi</b>."],
  ["Bấm Lưu","Từng dòng tự thành việc ở Công việc đơn vị. Xong bên này thì bên kia cũng xong."]]},
 {id:"td-check-in",g:"Thực địa",t:"Check-in tại chỗ khách",v:"thuc-dia",k:"checkin anh chup nhieu gps vi tri ket qua",s:[
  ["Đến nơi, bấm Check-in","Nút lớn ở Hôm nay, nút giữa thanh dưới, hoặc ngay ở khách, ở việc."],
  ["Chọn khách, việc hoặc điểm","Chỗ gần nhất và khách tới hẹn nằm trên cùng. Vị trí tự lấy."],
  ["Chụp ảnh","<b>Chụp liên tiếp</b> để chụp nhiều tấm, cần ít nhất 1, tối đa 12."],
  ["Chọn kết quả với khách","Ghi chú thêm nếu cần: nói gì, chốt gì, vướng gì."],
  ["Chọn ngày hẹn lần sau","Bắt buộc với khách, để không bỏ quên."],
  ["Bấm Lưu","Mất mạng vẫn lưu được, có mạng thì tự gửi. Rời điểm quá 300 m thì tự check-out."]],
  n:"Check-in ghi vào đâu: chọn <b>khách</b> thì vào lịch sử khách kèm ảnh; chọn <b>việc</b> thì thành báo cáo tiến độ của việc đó; không chọn gì thì gom vào việc <b>Đi thực địa ngày…</b> ở Công việc đơn vị."},
 {id:"td-khach",g:"Thực địa",t:"Xem khách trên điện thoại",v:"thuc-dia",k:"goi chi duong khach moi sales",s:[
  ["Mở tab Khách, chọn Cần gặp","Cùng một danh sách với Điều hành › Sales."],
  ["Check-in hoặc Ghi liên hệ","Gặp tại chỗ thì Check-in. Chỉ gọi điện thì Ghi liên hệ."],
  ["Bấm tên khách để xem chi tiết","Sửa thông tin, đặt lịch hẹn, xem các lần liên hệ trước."],
  ["Gặp khách mới: bấm + Khách mới","Khách vào luôn danh sách của bạn."]]},
 {id:"td-ket-thuc",g:"Thực địa",t:"Kết thúc ngày đi",v:"thuc-dia",k:"bao cao cuoi ngay thuc dia",s:[
  ["Bấm Kết thúc","Ở tab Hôm nay."],
  ["Xem lại phần tóm tắt","Máy điền sẵn các điểm đã đi. Sửa, thêm nếu cần."],
  ["Bấm Kết thúc ngày","Trang ngừng ghi hành trình từ lúc này."]]},
 {id:"td-nhac",g:"Thực địa",t:"Bật nhắc việc trên điện thoại",v:"thuc-dia",k:"thong bao push nhac",s:[
  ["Tab Thêm, bấm Bật","Ở mục <b>Nhận thông báo nhắc việc</b>, rồi chọn Cho phép khi điện thoại hỏi."]],
  n:"iPhone phải thêm trang ra màn hình chính trước: Safari › Chia sẻ › <b>Thêm vào MH chính</b>, rồi mở từ biểu tượng đó."},
 {id:"td-giam-sat",g:"Thực địa",t:"Theo dõi cả đội đi thực địa",v:"thuc-dia",r:"mgr",k:"giam sat canh bao hanh trinh ban do",s:[
  ["Mở Thực địa, sales, chọn ngày","Bốn ô đầu: ai đi làm, check-in, việc xong, cảnh báo."],
  ["Bấm vào một người","Bảng có giờ bắt đầu, số check-in, việc xong, số cảnh báo."],
  ["Xem hành trình của người đó","Từng điểm, ảnh, giờ, và việc được giao đã check-in chưa."]]},
 {id:"td-giao",g:"Thực địa",t:"Giao việc thực địa",v:"thuc-dia",r:"mgr",k:"giao viec dia diem tuyen",s:[
  ["Bấm + Giao việc","Trong trang Thực địa, sales."],
  ["Chọn người, ghi việc cần làm","Ghi rõ gặp ai, chốt gì."],
  ["Chọn địa điểm, ngày làm","Lấy từ danh bạ điểm hoặc dán link Google Maps."],
  ["Bấm Lưu việc","Người nhận thấy ở Hôm nay. Check-in của họ tự thành báo cáo tiến độ."]]},
 {id:"td-khung",g:"Thực địa",t:"Xem giao diện điện thoại trên máy tính",v:"thuc-dia",k:"laptop khung dien thoai xem thu",s:[
  ["Bấm Xem trên khung điện thoại","Ở đầu trang Thực địa, sales trên máy tính."],
  ["Dùng thử ngay trong khung","Đây là trang thật, ghi gì là lưu thật bằng tài khoản của bạn. Bấm <b>Đóng</b> để thoát."]]},

 {id:"kq-xem",g:"Kết quả tháng, nghỉ",t:"Xem kết quả tháng",v:"kq-fb",k:"thuong kpi canh bao nhac nho",s:[
  ["Xem thẻ đầu trang","Thưởng chung tạm tính, nhóm đạt điều kiện chưa, doanh thu so với mục tiêu."],
  ["Xem văn phòng đơn vị","Chấm xanh, vàng, đỏ là tình trạng việc. Bấm vào người để xem chi tiết."],
  ["Bấm Xem cách tính","Từ 3 việc đỏ nhắc nhở bằng văn bản, từ 5 việc đỏ mất thưởng chung. Không trừ lương."]]},
 {id:"bao-vang",g:"Kết quả tháng, nghỉ",t:"Báo vắng, nghỉ",v:"kq-fb",k:"nghi phep vang cong tac",s:[
  ["Bấm Báo vắng, nghỉ","Trong trang <b>Kết quả tháng đơn vị</b>, thẻ Hôm nay ở công ty."],
  ["Chọn ngày, lý do","Báo trước ít nhất 1 ngày. Việc đột xuất thì nhờ quản lý báo giúp."],
  ["Bấm Lưu","Cả nhóm thấy ai vắng ngày nào."]]},

 {id:"sk-them",g:"Sự kiện",t:"Thêm sự kiện",v:"su-kien",k:"hoi thao tap huan",s:[
  ["Bấm + Thêm sự kiện","Trong trang <b>Sự kiện công ty</b>."],
  ["Ghi tên, ngày, địa điểm","Thêm chủ đề, đối tác, số người dự kiến nếu có."],
  ["Bấm Lưu","Sự kiện mới có sẵn checklist mẫu để chia việc."]]},
 {id:"sk-lam",g:"Sự kiện",t:"Làm checklist, báo cáo sau sự kiện",v:"su-kien",k:"hoi thao anh bao cao checklist",s:[
  ["Bấm vào sự kiện","Thẻ cho biết đã xong bao nhiêu việc."],
  ["Tick việc đã làm","Checklist chia trước, tại, sau sự kiện. Tick là lưu luôn."],
  ["Sau sự kiện: bấm Thiếu báo cáo","Ra các sự kiện đã qua mà chưa có báo cáo."],
  ["Ghi kết quả, số người dự","Thêm rút kinh nghiệm, tải ảnh rồi bấm <b>Lưu</b>."]]},

 {id:"tk-xem-nhu",g:"Dành cho owner",t:"Xem app như một nhân viên",v:"tai-khoan",r:"owner",k:"goc nhin chi xem nhu",s:[
  ["Bấm vào tên của bạn","Ở góc trên bên phải."],
  ["Chọn người ở Xem như nhân viên","Hoặc Công việc đơn vị › Theo người › <b>Xem như</b>."],
  ["Xem đúng màn hình của người đó","Chỉ xem, không ghi được gì. Đổi người ở thanh vàng, bấm <b>Thoát</b> để về tài khoản của mình."]],
  n:"Trên máy tính, thanh vàng có thêm nút <b>Đi thực địa</b> để xem màn hình thực địa của người đó."},
 {id:"tk-bao-cao",g:"Dành cho owner",t:"Bật tắt quyền từng thành viên",v:"tai-khoan",r:"owner",k:"thiet lap thong ke phan quyen bao cao thuc dia quan ly cong viec gps",s:[
  ["Mở Quản trị › Tài khoản","Kéo xuống mục <b>Quyền từng thành viên</b>. Mọi thiết lập theo người nằm ở đây."],
  ["Tick ô cần bật cho từng người","Phải báo cáo, Xem Thực địa, sales, Quản lý công việc, Ghi vị trí 15 phút. Lưu ngay khi tick, người đó tải lại trang là thấy."]]},
 {id:"tk-gan",g:"Dành cho owner",t:"Gắn tài khoản với nhân sự",v:"tai-khoan",r:"owner",k:"lien ket nhan su",s:[
  ["Mở Quản trị › Tài khoản, bấm một người","Cột Nhân sự trống là chưa gắn."],
  ["Chọn tên ở ô Gắn với nhân sự","Rồi bấm <b>Lưu</b>. Chưa gắn thì khách, báo vắng không nhận ra là của người đó."]]},
 {id:"tk-nhac",g:"Dành cho owner",t:"Đặt lịch nhắc việc",v:"tai-khoan",r:"owner",k:"thong bao gio nhac gps",s:[
  ["Bấm ⚙ Nhắc việc, GPS","Trong trang Thực địa, sales."],
  ["Bấm Thêm lịch nhắc","Hoặc <b>Dùng 3 lịch gợi ý</b> cho nhanh."],
  ["Chọn giờ, ngày, người nhận, bấm Lưu","Người nhận phải bật nhắc việc trên máy của mình."]]}
];
// một ngày làm việc: [buổi, [[việc, mã hướng dẫn]]]
const DAY=[
 ["Đầu ngày",[["Xem Việc của tôi, nhận việc mới","viec-nhan"],["Đi hiện trường: bắt đầu ngày","td-mo"]]],
 ["Trong ngày",[["Báo cáo tiến độ, tick việc con","viec-tien-do"],["Check-in tại chỗ khách","td-check-in"],["Ghi lại sau khi gọi khách","kh-lien-he"]]],
 ["Cuối ngày",[["Báo cáo nhanh sau 15h30","bao-cao-nhanh"],["Lập kế hoạch cho ngày mai","td-ke-hoach"]]]
];
// các trang trong menu Đơn vị: tên và một câu giới thiệu
const PAGES=[
 {v:"dieu-hanh",t:"Điều hành",d:"Tuần này ai xong gì, việc lớn đến đâu, mã vùng trồng ở bước nào, khách nào cần liên hệ."},
 {v:"viec-fb",t:"Công việc đơn vị",d:"Nhận việc, giao việc, báo cáo tiến độ. Hẹn mã vùng trồng, hẹn khách, check-in thực địa đều gom về đây."},
 {v:"vung-fb",t:"Vùng đơn vị",d:"Vùng trồng còn thiếu hồ sơ gì, lô nào thiếu, bước tiếp theo của từng vùng."},
 {v:"kq-fb",t:"Kết quả tháng đơn vị",d:"Thưởng nhóm tạm tính, ai đang vướng việc, hôm nay ai vắng."},
 {v:"khach-giu",t:"Khách đang giữ",d:"Ai đang chăm sóc khách nào, giữ đến ngày nào. Cùng danh sách với Điều hành › Sales và Thực địa."},
 {v:"thuc-dia",t:"Thực địa, sales",d:"Lập kế hoạch, check-in có ảnh và vị trí, xem khách trên điện thoại.",link:"thuc-dia.html"},
 {v:"su-kien",t:"Sự kiện công ty",d:"Lịch sự kiện, checklist, báo cáo và ảnh."}
];
// hướng dẫn nhanh trên trang: s = chỗ cần chỉ (nhiều lựa chọn cách nhau bằng ||, "#khung >>> chọn" là trong khung nhúng), up = lấy khung cha
const TOURS={
 "dieu-hanh":[
  {s:"#dhRoot [data-tab=viec]",t:"Việc lớn",d:"Mục tiêu của công ty, xong bao nhiêu, dự kiến khi nào. Bước chưa có người thì bấm Nhận làm."},
  {s:"#dhRoot [data-tab=mvt]",t:"Mã vùng trồng",d:"Mỗi mã đang ở bước nào, chờ ai, ngày hẹn kế tiếp, dự kiến khi nào có mã."},
  {s:"#dhRoot [data-tab=sales]",t:"Sales",d:"Khách đang theo, bước kế tiếp, ngày hẹn, ghi chú và ảnh check-in."},
  {s:"#dhRoot [data-tab=tuan]",t:"Tuần này",d:"Ai xong gì, ngày nào. Bấm Tuần trước, Tuần sau để xem các tuần khác."}],
 "viec-fb":[
  {s:"#vjRoot .vnav",t:"Chọn danh sách việc",d:"Tất cả: việc cả nhóm. Việc của tôi: việc giao cho bạn. Tôi giao: việc bạn giao. Tôi hỗ trợ: việc bạn cần nắm."},
  {s:"#vjRoot [data-new]",t:"Thêm việc",d:"Ai cũng giao việc được, cho mình hoặc người khác. Ghi rõ hạn và kết quả cần đạt."},
  {s:"#dqB",up:1,t:"Báo cáo nhanh cuối ngày",d:"Tick việc xong, ghi hôm nay làm gì, cần hỗ trợ gì, mai làm gì. Sau 15h30 chưa báo cáo thì khung chuyển đỏ."},
  {s:"#tdB",t:"Hôm nay",d:"Việc hạn hôm nay, việc quá hạn, ai đang ở thực địa, ai đã báo cáo. Bấm Thu gọn để ẩn."},
  {s:"#vjRoot [data-view=list]",up:1,t:"Lịch hoặc danh sách",d:"Lịch: việc theo tháng. Danh sách: tick nhanh việc xong."},
  {s:"#vjRoot button[data-ed]",t:"Mở một việc",d:"Bấm vào việc để xác nhận nhận việc, báo cáo tiến độ, tick việc con. Đỏ, vàng là trễ hạn hoặc lâu chưa báo cáo."}],
 "vung-fb":[
  {s:"#fbuSync||#fbuRe",up:1,t:"Nút chính",d:"Số liệu tự lấy từ FarmBase mỗi giờ. Quản lý bấm Cập nhật ngay để lấy liền. Trong Thêm có Xuất PDF, Tải CSV."},
  {s:"[data-fbk=late]",up:1,t:"Ô số",d:"Số đỏ là số vùng cần xử lý. Bấm vào ô để lọc, bấm lần nữa để bỏ lọc."},
  {s:"#fbuCrit",up:1,t:"Bộ lọc",d:"Tìm theo tên, mã, xã; lọc bước, người phụ trách, tổ chức. Ô Thiếu gì lọc đúng một mục còn thiếu."},
  {s:"[data-fbv=tbl]",up:1,t:"Cách xem",d:"Danh sách: gọn, bấm được ngay. Lịch: việc theo ngày. Bảng đầy đủ: mọi cột."},
  {s:"[data-fbd]||.fbt td.c",t:"Xem chi tiết",d:"Bấm để biết nông hộ nào, lô nào còn thiếu, kèm tin nhắn Zalo mẫu xin bổ sung."},
  {s:"[data-fgq]",t:"Ghi kết quả",d:"Báo tiến độ và đặt ngày kế tiếp ngay tại đây. Không ghi số CCCD, số điện thoại nông hộ."}],
 "kq-fb":[
  {s:"#kqRoot [data-m='1']",up:1,t:"Chọn tháng",d:"Xem tháng trước, tháng sau. Số liệu trong tháng là tạm tính."},
  {s:"#kqRoot .kh||#kqRoot .hero||#kqRoot h1",t:"Thưởng chung, KPI nhóm",d:"Thưởng chung mỗi người tạm tính, nhóm đạt điều kiện chưa, doanh thu so với mục tiêu, việc trễ của nhóm."},
  {s:"#kqRoot .desk",up:2,t:"Văn phòng đơn vị",d:"Phòng gỡ vướng: người có việc đỏ. Góc chờ việc: người chưa có việc. Bấm vào người để xem việc."},
  {s:"#kqAway",t:"Báo vắng, nghỉ",d:"Báo ngày không lên công ty. Báo trước ít nhất 1 ngày."},
  {s:"#kqClaim",t:"Ghi nhận khách",d:"Ghi khách, lead, đối tác bạn đang chăm sóc để được tính doanh thu hoặc thưởng giới thiệu."}],
 "khach-giu":[
  {s:"#khRoot [data-newc]",t:"Thêm khách",d:"Ghi khách bạn đang chăm sóc. Hệ thống báo nếu khách đã có người giữ."},
  {s:"#khRoot .k4",t:"Lọc nhanh",d:"Khách đang giữ, cần gọi, sắp hết giữ trong 7 ngày, đã hết bảo lưu."},
  {s:"#khRoot .kf",t:"Lọc, tìm",d:"Theo người giữ, loại, cách tính; tìm theo tên khách, dịch vụ."},
  {s:"#khRoot [data-c]",t:"Một khách",d:"Đang ở bước nào, hẹn khi nào, ai giữ, còn mấy ngày. Bấm Ghi liên hệ, Ghi chú hoặc Thông tin."}],
 "thuc-dia":[
  {s:"#fwPhone",t:"Xem trên khung điện thoại",d:"Mở đúng màn hình nhân sự dùng khi đi thực địa, ngay trên máy tính."},
  {s:"#fwFrame >>> #mDay",t:"Chọn ngày",d:"Xem hoạt động thực địa của cả đội theo ngày."},
  {s:"#fwFrame >>> #mAssign",up:1,t:"Giao việc, xếp tuyến",d:"Giao việc có địa điểm cho người đi hiện trường, xếp thứ tự ghé trong ngày. Owner có thêm nút Nhắc việc, GPS để chọn ai ghi vị trí 15 phút."},
  {s:"#fwFrame >>> #mBody",t:"Số liệu trong ngày",d:"Bao nhiêu người đi làm, check-in, việc xong, cảnh báo (ảnh cũ, không có vị trí, mất tín hiệu)."},
  {s:"#fwFrame >>> h2",t:"Từng người",d:"Kéo xuống để xem từng người: giờ bắt đầu, các điểm check-in, ảnh, việc xong. Danh sách theo mục Ai phải báo cáo ở trang Tài khoản."}],
 "su-kien":[
  {s:"#coEvNew",t:"Thêm sự kiện",d:"Ghi tên, ngày, địa điểm, chủ đề, đối tác. Sự kiện mới có sẵn checklist mẫu."},
  {s:"[data-cef]",up:1,t:"Lọc",d:"Sắp tới, Đã qua, Thiếu báo cáo (sự kiện đã qua mà chưa có báo cáo)."},
  {s:"button.ev",t:"Mở sự kiện",d:"Bấm để làm checklist, chia người làm, ghi báo cáo và tải ảnh sau sự kiện."}]
};
const DV=["dieu-hanh","vung-fb","viec-fb","kq-fb","khach-giu","thuc-dia","su-kien"];
const pageOf=v=>PAGES.find(p=>p.v===v);
const lab=v=>(pageOf(v)||{}).t||({"tai-khoan":"trang Tài khoản"})[v]||"";

// ---------- trang hướng dẫn ----------
// HD.id = hướng dẫn đang mở, HD.pg = chỉ xem hướng dẫn của một trang, HD.q = chữ đang tìm
const HD={id:"",pg:"",q:""};
const CSS='<style>.hd{display:grid;grid-template-columns:250px minmax(0,1fr);gap:28px;align-items:start}.hd a.hd-l,.hd button.hd-l{font:inherit}'
 +'.hd-toc{position:sticky;top:112px;max-height:calc(100vh - 128px);overflow:auto;padding:2px 6px 20px 2px;font-size:14px}.hd-toc h3{margin:14px 0 4px;font-size:12.5px;color:var(--muted);font-weight:600}.hd-toc h3:first-child{margin-top:0}'
 +'.hd-toc button{display:block;width:100%;text-align:left;border:0;background:none;color:inherit;font:inherit;padding:7px 10px;border-radius:8px;cursor:pointer;line-height:1.35}.hd-toc button:hover{background:color-mix(in srgb,var(--brand) 8%,transparent)}.hd-toc button[aria-current=true]{background:var(--brand);color:#fff;font-weight:600}'
 +'.hd-q{width:100%;max-width:560px;margin:12px 0 18px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;font:inherit;font-size:16px;background:var(--surface);color:inherit;box-sizing:border-box}'
 +'.hd-m h1{margin:0 0 4px}.hd-m h2{font-size:17px;margin:0 0 8px}'
 +'.hd-day{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0 0 24px}.hd-gs{columns:3 270px;column-gap:14px}'
 +'.hd-c{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 8px 8px}.hd-c>h2{padding:0 8px}.hd-gs>.hd-c{break-inside:avoid;margin-bottom:14px}'
 +'.hd-l{display:flex;width:100%;gap:10px;align-items:center;justify-content:space-between;text-align:left;border:0;background:none;color:inherit;padding:9px 8px;min-height:44px;box-sizing:border-box;border-radius:9px;cursor:pointer;line-height:1.4}.hd-l+.hd-l{border-top:1px solid var(--line);border-radius:0}.hd-l:hover{color:var(--brand)}.hd-l small{color:var(--muted);white-space:nowrap;font-size:12.5px}'
 +'.hd-r{display:inline-block;font-size:12px;font-weight:600;border-radius:99px;padding:1px 8px;background:color-mix(in srgb,var(--brand) 12%,var(--surface));color:var(--brand);white-space:nowrap}'
 +'.hd-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0 18px}'
 +'.hd-ss{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}.hd-s{background:var(--surface);border:1px solid var(--line);border-radius:14px;overflow:hidden;display:flex;flex-direction:column;min-width:0}'
 +'.hd-s button{display:block;padding:0;border:0;border-bottom:1px solid var(--line);background:#f3f5ef;cursor:zoom-in;width:100%}.hd-s img{display:block;width:100%;height:auto;aspect-ratio:39/47}'
 +'.hd-tx{display:grid;grid-template-columns:30px minmax(0,1fr);gap:10px;padding:14px}.hd-n{width:28px;height:28px;border-radius:50%;background:var(--brand);color:#fff;display:grid;place-items:center;font-weight:600;font-size:14px}.hd-tx h3{margin:2px 0 4px;font-size:16px;line-height:1.35}.hd-tx p{margin:0;line-height:1.5;font-size:14.5px;color:var(--ink2,inherit)}'
 +'.hd-note{background:color-mix(in srgb,var(--brand) 8%,var(--surface));border-radius:12px;padding:12px 14px;margin:16px 0 0;font-size:14.5px;line-height:1.55;max-width:860px}'
 +'.hd-nx{display:flex;justify-content:space-between;gap:10px;margin-top:22px;border-top:1px solid var(--line);padding-top:14px}.hd-nx .btn{max-width:48%;white-space:normal;text-align:left}'
 +'@media(max-width:900px){.hd{display:block}.hd-toc{display:none}.hd-day{grid-template-columns:1fr}.hd-ss{grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr))}}'
 +'</style>';
const RL={mgr:"Quản lý",owner:"Owner"};
const role=()=>typeof PROFILE!=="undefined"&&PROFILE?PROFILE.role:"";
const canSee=v=>!v||typeof navOk!=="function"||navOk(v);
const may=g=>(!g.r||role()==="owner"||(g.r==="mgr"&&role()==="manager"))&&(canSee(g.v)||g.v==="thuc-dia");
const mine=()=>GUIDES.filter(may);
const byG=L=>{ const m=new Map(); L.forEach(g=>{ if(!m.has(g.g)) m.set(g.g,[]); m.get(g.g).push(g); }); return [...m]; };
const row=g=>'<button type="button" class="hd-l" data-hdid="'+g.id+'"><span>'+esc(g.t)+(g.r==="mgr"?' <span class="hd-r">'+RL.mgr+'</span>':'')+'</span><small>'+g.s.length+' bước</small></button>';
const cards=L=>'<div class="hd-gs">'+byG(L).map(([n,A])=>'<section class="hd-c"><h2>'+esc(n)+'</h2>'+A.map(row).join("")+'</section>').join("")+'</div>';
function listHtml(){
  const q=norm(HD.q).trim();
  if(q){ const L=mine().filter(g=>{ const x=norm([g.g,g.t,g.k,lab(g.v)].concat(...g.s,g.n||"").join(" ").replace(/<[^>]+>/g,"")); return q.split(/\s+/).every(w=>x.includes(w)); });
    return L.length?cards(L):'<div class="empty">Không thấy hướng dẫn khớp "'+esc(HD.q)+'". Thử từ khác, ví dụ: báo cáo, check-in, khách.</div>'; }
  if(HD.pg) return cards(mine().filter(g=>g.v===HD.pg));
  const ok=id=>mine().some(g=>g.id===id);
  return '<h2>Một ngày làm việc</h2><div class="hd-day">'+DAY.map(([t,L])=>'<section class="hd-c"><h2>'+t+'</h2>'+L.filter(x=>ok(x[1])).map(([l,id])=>'<button type="button" class="hd-l" data-hdid="'+id+'"><span>'+esc(l)+'</span><small>Xem</small></button>').join("")+'</section>').join("")+'</div><h2>Tất cả hướng dẫn</h2>'+cards(mine());
}
const btnsOf=v=>(v==="thuc-dia"?'<a class="btn" href="thuc-dia.html" target="_blank" rel="noopener">Mở trang Thực địa</a>':v&&canSee(v)?'<a class="btn" href="#'+v+'">Mở '+esc(lab(v))+'</a>':'')
  +(v&&TOURS[v]&&canSee(v)?'<button class="btn" type="button" data-hdtour="'+v+'">Chỉ từng nút trên trang</button>':'');
function guideHtml(g){
  const L=mine(), i=L.indexOf(g), a=L[i-1], b=L[i+1];
  return '<button class="btn sm" type="button" data-hdid="">‹ Tất cả hướng dẫn</button><h1 style="margin-top:12px">'+esc(g.t)+'</h1><div class="sub">'+esc(g.g)+' · '+g.s.length+' bước'+(g.r?' · <span class="hd-r">'+RL[g.r]+'</span>':'')+'</div>'
   +'<div class="hd-top">'+btnsOf(g.v)+'</div>'
   +'<ol class="hd-ss">'+g.s.map((s,n)=>'<li class="hd-s"><button type="button" data-hdz="'+n+'" aria-label="Phóng to hình bước '+(n+1)+'"><img src="'+IMG+g.id+'-'+(n+1)+'.jpg'+IV+'" alt="'+esc("Bước "+(n+1)+": "+s[0])+'" width="780" height="940" loading="'+(n<3?"eager":"lazy")+'"></button><div class="hd-tx"><span class="hd-n" aria-hidden="true">'+(n+1)+'</span><div><h3>'+esc(s[0])+'</h3><p>'+s[1]+'</p></div></div></li>').join("")+'</ol>'
   +(g.n?'<div class="hd-note">'+g.n+'</div>':'')
   +'<div class="hd-nx">'+(a?'<button class="btn" type="button" data-hdid="'+a.id+'">‹ '+esc(a.t)+'</button>':'<span></span>')+(b?'<button class="btn" type="button" data-hdid="'+b.id+'">'+esc(b.t)+' ›</button>':'')+'</div>';
}
function view(){
  try{ const g=sessionStorage.getItem("hd_go"); if(g){ sessionStorage.removeItem("hd_go"); HD.q=""; const o=GUIDES.find(x=>x.id===g); HD.id=o?g:""; HD.pg=o?"":g; } }catch(e){}
  const g=mine().find(x=>x.id===HD.id), p=!g&&pageOf(HD.pg);
  if(!g) HD.id="";
  if(!g) return CSS+'<div class="hd-m">'+(p?'<button class="btn sm" type="button" data-hdid="">‹ Tất cả hướng dẫn</button><h1 style="margin-top:12px">'+esc(p.t)+'</h1><div class="sub">'+esc(p.d)+'</div><div class="hd-top">'+btnsOf(p.v)+'</div>'
    :'<h1>Hướng dẫn đơn vị</h1><div class="sub">Chọn việc cần làm để xem từng bước có hình.</div>')
    +'<input class="hd-q" id="hdQ" type="search" placeholder="Tìm: báo cáo, check-in, việc lớn" aria-label="Tìm hướng dẫn" value="'+esc(HD.q)+'"><div id="hdL">'+listHtml()+'</div><div class="hd-note">Hình minh họa dùng dữ liệu mẫu. Không ghi số CCCD, số điện thoại nông hộ, mật khẩu vào ghi chú hay tin nhắn chung.</div></div>';
  return CSS+'<div class="hd"><nav class="hd-toc" aria-label="Mục lục hướng dẫn">'+byG(mine()).map(([n,A])=>'<h3>'+esc(n)+'</h3>'+A.map(x=>'<button type="button" data-hdid="'+x.id+'"'+(x===g?' aria-current="true"':'')+'>'+esc(x.t)+'</button>').join("")).join("")+'</nav><article class="hd-m">'+guideHtml(g)+'</article></div>';
}
// mở một hướng dẫn, có ghi vào lịch sử để nút Quay lại của điện thoại về danh sách
function openG(id,noPush){
  if(!noPush){ try{ history.pushState({hd:id},"",location.href); }catch(e){} }
  const y=document.querySelector(".hd-toc")?.scrollTop||0; HD.id=id; HD.pg=""; if(id) HD.q=""; render(); window.scrollTo(0,0); const n=document.querySelector(".hd-toc"); if(n) n.scrollTop=y;
}
window.addEventListener("popstate",e=>{ if(typeof ui==="undefined"||ui.view!=="hd-don-vi"||location.hash!=="#hd-don-vi") return; const z=document.getElementById("hdZoom"); if(z) z.remove(); if(HD.id||(e.state&&e.state.hd)) openG(e.state&&e.state.hd||"",true); });
function bind(A){
  const q=A.querySelector("#hdQ");
  q?.addEventListener("input",()=>{ HD.q=q.value; const b=A.querySelector("#hdL"); b.innerHTML=listHtml(); bindDyn(b); });
  bindDyn(A);
  const t=A.querySelector(".hd-toc"), c=t&&t.querySelector("[aria-current]"); if(c&&(c.offsetTop<t.scrollTop||c.offsetTop>t.scrollTop+t.clientHeight-40)) t.scrollTop=c.offsetTop-t.clientHeight/2;
}
function bindDyn(A){
  A.querySelectorAll("[data-hdtour]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.hdtour)));
  A.querySelectorAll("[data-hdid]").forEach(b=>b.addEventListener("click",()=>openG(b.dataset.hdid)));
  A.querySelectorAll("[data-hdz]").forEach(b=>b.addEventListener("click",()=>zoom(+b.dataset.hdz)));
}
// xem to từng bước, bấm Trước, Tiếp hoặc phím mũi tên
function zoom(i){
  const g=GUIDES.find(x=>x.id===HD.id); if(!g) return; const from=document.activeElement, z=document.createElement("div"); z.id="hdZoom"; z.setAttribute("role","dialog"); z.setAttribute("aria-modal","true"); z.setAttribute("aria-label",g.t);
  const end=()=>{ z.remove(); document.removeEventListener("keydown",key); try{ from.focus({preventScroll:true}); }catch(e){} };
  const mv=d=>{ if(i+d>=0&&i+d<g.s.length){ i+=d; draw(); } }, key=e=>{ if(!z.isConnected){ document.removeEventListener("keydown",key); return; } if(e.key==="Escape") end(); else if(e.key==="ArrowRight") mv(1); else if(e.key==="ArrowLeft") mv(-1); };
  const draw=()=>{ const s=g.s[i], last=i===g.s.length-1;
    z.innerHTML='<style>#hdZoom{position:fixed;inset:0;z-index:97;background:rgba(15,23,20,.88);display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box}#hdZoom .b{background:var(--surface,#fff);border-radius:16px;overflow:hidden;display:flex;max-width:980px;width:100%;max-height:100%}#hdZoom img{display:block;width:auto;max-width:56%;height:min(820px,calc(100vh - 20px));object-fit:contain;background:#f3f5ef;flex:none}#hdZoom .t{padding:22px;display:flex;flex-direction:column;flex:1;min-width:0;overflow:auto}#hdZoom h2{margin:6px 0 8px;font-size:21px}#hdZoom p{margin:0;line-height:1.55;font-size:16px}#hdZoom .f{display:flex;gap:8px;margin-top:auto;padding-top:16px}#hdZoom .f .btn{flex:1;justify-content:center;min-height:44px}#hdZoom .k{display:flex;justify-content:space-between;align-items:center;gap:8px}'
     +'@media(max-width:760px){#hdZoom .b{flex-direction:column}#hdZoom img{width:100%;max-width:100%;height:auto;min-height:0;flex:0 1 auto;max-height:62vh}#hdZoom .t{padding:12px 14px;flex:0 0 auto}#hdZoom h2{font-size:18px;margin:4px 0}#hdZoom p{font-size:15px}#hdZoom .f{padding-top:12px}}</style>'
     +'<div class="b"><img src="'+IMG+g.id+'-'+(i+1)+'.jpg'+IV+'" alt="'+esc(s[0])+'"><div class="t"><div class="k"><span class="sub">Bước '+(i+1)+'/'+g.s.length+'</span><button class="btn sm" type="button" data-x>Đóng</button></div><h2>'+esc(s[0])+'</h2><p>'+s[1]+'</p><div class="f"><button class="btn" type="button" data-p'+(i?'':' disabled')+'>Trước</button><button class="btn pri" type="button" data-n>'+(last?'Xong':'Tiếp')+'</button></div></div></div>';
    z.querySelector("[data-x]").onclick=end; z.querySelector("[data-p]").onclick=()=>mv(-1); const n=z.querySelector("[data-n]"); n.onclick=()=>last?end():mv(1); n.focus({preventScroll:true}); };
  z.addEventListener("click",e=>{ if(e.target===z) end(); }); document.addEventListener("keydown",key); document.body.appendChild(z); draw();
}
// mở trang khác rồi chạy hướng dẫn nhanh khi trang đã vẽ xong
function go(v){ if(!TOURS[v]) return; if(typeof ui!=="undefined"&&ui.view===v){ start(v); return; } PEND=v; location.hash="#"+v; }
let PEND="";

// ---------- hướng dẫn nhanh trên trang ----------
let T=null;
function find(st){
  for(const sel of st.s.split("||")){
    const p=sel.split(" >>> "); let el=null, fr=null;
    try{ if(p.length>1){ fr=document.querySelector(p[0]); const d=fr&&fr.contentDocument; el=d?d.querySelector(p[1]):null; } else el=document.querySelector(sel); }catch(e){ el=null; }
    for(let i=0;el&&i<(st.up||0);i++) el=el.parentElement;
    if(el&&el.getClientRects().length) return {el,fr};
  }
  return null;
}
function rectOf(f){ const r=f.el.getBoundingClientRect(); if(!f.fr) return r; const o=f.fr.getBoundingClientRect(); return {left:r.left+o.left,top:r.top+o.top,width:r.width,height:r.height,right:r.right+o.left,bottom:r.bottom+o.top}; }
function start(v,force){
  const L=(TOURS[v]||[]); if(!L.length) return; stop();
  const root=document.createElement("div"); root.id="hdTour"; root.setAttribute("role","dialog"); root.setAttribute("aria-label","Hướng dẫn nhanh");
  root.innerHTML='<style>#hdTour .hd-sp{position:fixed;border-radius:10px;box-shadow:0 0 0 3px #fbbf24,0 0 0 9999px rgba(15,23,20,.58);transition:all .22s ease;pointer-events:none;z-index:95}#hdTour .hd-bl{position:fixed;inset:0;z-index:94}'
   +'#hdTour .hd-c{position:fixed;z-index:96;background:var(--surface,#fff);color:var(--fg,#1f2937);border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);padding:14px 14px 12px;width:min(360px,calc(100vw - 20px));transition:top .2s,left .2s}'
   +'#hdTour .hd-c h3{margin:0 0 4px;font-size:16px}#hdTour .hd-c p{margin:0;line-height:1.5;font-size:14.5px}#hdTour .hd-k{font-size:12px;color:var(--muted,#6b7280);margin-bottom:2px}'
   +'#hdTour .hd-nv{display:flex;gap:6px;justify-content:space-between;align-items:center;margin-top:12px}#hdTour .hd-dots{display:flex;gap:4px}#hdTour .hd-dots i{width:6px;height:6px;border-radius:50%;background:var(--line,#ddd)}#hdTour .hd-dots i.on{background:var(--brand,#1f5135)}'
   +'@media(max-width:760px){#hdTour .hd-c{left:10px!important;right:10px;width:auto}}</style><div class="hd-bl"></div><div class="hd-sp"></div><div class="hd-c" tabindex="-1"></div>';
  document.body.appendChild(root);
  T={v,i:0,L,root,sp:root.querySelector(".hd-sp"),c:root.querySelector(".hd-c"),f:null};
  const re=()=>place(); T.re=re; window.addEventListener("resize",re); window.addEventListener("scroll",re,true);
  T.key=e=>{ if(!T) return; if(e.key==="Escape") stop(); else if(e.key==="ArrowRight") step(1); else if(e.key==="ArrowLeft") step(-1); };
  document.addEventListener("keydown",T.key);
  root.querySelector(".hd-bl").addEventListener("click",()=>step(1));
  seen(v,true); hint(false); show();
}
function step(d){ if(!T) return; const n=T.i+d; if(n<0) return; if(n>=T.L.length){ stop(); toastHd("Xong hướng dẫn nhanh. Bấm nút ? bất cứ lúc nào để xem lại."); return; } T.i=n; show(); }
function show(){
  const st=T.L[T.i]; T.f=find(st);
  T.c.innerHTML='<div class="hd-k">Hướng dẫn nhanh · '+esc(lab(T.v))+' · '+(T.i+1)+'/'+T.L.length+'</div><h3>'+esc(st.t)+'</h3><p>'+esc(st.d)+'</p>'+(T.f?'':'<p class="sub" style="margin-top:6px;font-size:13px">Phần này chưa hiện trên trang của bạn (có thể do quyền hoặc chưa có dữ liệu).</p>')
   +'<div class="hd-nv"><button class="btn sm" type="button" data-hdx>Bỏ qua</button><span class="hd-dots">'+T.L.map((_,i)=>'<i class="'+(i===T.i?"on":"")+'"></i>').join("")+'</span><span style="display:flex;gap:6px">'+(T.i?'<button class="btn sm" type="button" data-hdp>‹</button>':'')+'<button class="btn sm pri" type="button" data-hdn>'+(T.i===T.L.length-1?"Xong":"Tiếp")+'</button></span></div>';
  T.c.querySelector("[data-hdx]").onclick=stop; T.c.querySelector("[data-hdn]").onclick=()=>step(1); const p=T.c.querySelector("[data-hdp]"); if(p) p.onclick=()=>step(-1);
  if(T.f){ try{ T.f.el.scrollIntoView({block:"center",behavior:"smooth"}); if(T.f.fr) T.f.fr.scrollIntoView&&0; }catch(e){}
    if(T.f.fr){ const r=rectOf(T.f); window.scrollBy({top:r.top-window.innerHeight/2+r.height/2,behavior:"smooth"}); } }
  place(); setTimeout(place,260); setTimeout(place,600);
  setTimeout(()=>T&&T.c.querySelector("[data-hdn]")?.focus({preventScroll:true}),30);
}
function place(){
  if(!T) return; const vw=window.innerWidth, vh=window.innerHeight, c=T.c, ch=c.offsetHeight, cw=c.offsetWidth;
  if(!T.f){ Object.assign(T.sp.style,{left:vw/2+"px",top:vh/2+"px",width:"0px",height:"0px"}); c.style.left=Math.max(10,(vw-cw)/2)+"px"; c.style.top=Math.max(10,(vh-ch)/2)+"px"; return; }
  const r=rectOf(T.f), pad=6, x=Math.max(4,r.left-pad), y=Math.max(4,r.top-pad), w=Math.min(vw-8,r.width+pad*2), h=Math.min(vh-8,r.height+pad*2);
  Object.assign(T.sp.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px"});
  let top; const below=y+h+10, above=y-ch-10;
  if(below+ch<=vh-8) top=below; else if(above>=8) top=above; else top=r.top+r.height/2>vh/2?8:vh-ch-8-(isMob()?60:0);
  c.style.top=Math.max(8,Math.min(top,vh-ch-8))+"px"; c.style.left=Math.max(10,Math.min(x,vw-cw-10))+"px";
}
function stop(){ if(!T) return; window.removeEventListener("resize",T.re); window.removeEventListener("scroll",T.re,true); document.removeEventListener("keydown",T.key); T.root.remove(); T=null; }
function toastHd(m){ if(typeof toast==="function") toast(m); }

// ---------- nút ? nổi, gợi ý lần đầu ----------
const seen=(v,set)=>{ const o=ls.get("hd_seen",{}); if(set){ o[v]=1; ls.set("hd_seen",o); } return !!o[v]; };
let FAB=null;
function fab(){
  if(FAB) return FAB;
  const s=document.createElement("style"); s.textContent='#hdFab{position:fixed;right:16px;bottom:20px;z-index:30;width:46px;height:46px;border-radius:50%;border:0;background:var(--brand,#1f5135);color:#fff;font:600 22px/1 system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}'
   +'#hdMenu{position:fixed;right:16px;bottom:74px;z-index:31;background:var(--surface,#fff);border:1px solid var(--line,#ddd);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.2);padding:6px;display:grid;min-width:230px;max-width:calc(100vw - 32px)}#hdMenu button,#hdMenu a{all:unset;cursor:pointer;padding:10px 12px;border-radius:8px;font-size:14.5px;color:var(--fg,#1f2937)}#hdMenu button:hover,#hdMenu a:hover{background:var(--bg,#f3f4f6)}'
   +'#hdHint{position:fixed;right:16px;bottom:74px;z-index:31;background:var(--fg,#1f2937);color:var(--bg,#fff);border-radius:12px;padding:10px 12px;max-width:min(290px,calc(100vw - 32px));font-size:14px;line-height:1.45;box-shadow:0 8px 24px rgba(0,0,0,.25)}#hdHint .r{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}#hdHint button{border:0;border-radius:8px;padding:6px 10px;font:inherit;cursor:pointer}#hdHint .y{background:#fbbf24;color:#1f2937;font-weight:600}#hdHint .n{background:transparent;color:inherit;opacity:.8}'
   +'@media(max-width:760px){#hdFab{bottom:calc(64px + env(safe-area-inset-bottom,0px));right:12px;width:42px;height:42px;font-size:20px}#hdMenu,#hdHint{right:12px;bottom:calc(114px + env(safe-area-inset-bottom,0px))}}@media print{#hdFab,#hdMenu,#hdHint{display:none}}';
  document.head.appendChild(s);
  FAB=document.createElement("button"); FAB.id="hdFab"; FAB.type="button"; FAB.textContent="?"; FAB.setAttribute("aria-label","Hướng dẫn trang này"); FAB.title="Hướng dẫn";
  FAB.addEventListener("click",e=>{ e.stopPropagation(); menu(); }); document.body.appendChild(FAB);
  document.addEventListener("click",e=>{ const m=document.getElementById("hdMenu"); if(m&&!m.contains(e.target)) m.remove(); });
  return FAB;
}
function menu(){
  const old=document.getElementById("hdMenu"); if(old){ old.remove(); return; } hint(false);
  const v=CUR, m=document.createElement("div"); m.id="hdMenu"; m.setAttribute("role","menu");
  m.innerHTML=(TOURS[v]?'<button type="button" data-a="t">Hướng dẫn nhanh trang này</button>':'')+'<button type="button" data-a="p">Các bước có hình: '+esc(lab(v))+'</button><button type="button" data-a="a">Mọi hướng dẫn đơn vị</button>';
  m.addEventListener("click",e=>{ const a=e.target.closest("[data-a]"); if(!a) return; m.remove();
    if(a.dataset.a==="t") start(v); else { try{ if(a.dataset.a==="p") sessionStorage.setItem("hd_go",v); }catch(_){} HD.q=""; if(a.dataset.a==="a"){ HD.id=""; HD.pg=""; } location.hash="#hd-don-vi"; if(typeof ui!=="undefined"&&ui.view==="hd-don-vi"&&typeof render==="function") render(); } });
  document.body.appendChild(m); m.querySelector("button")?.focus();
}
function hint(on){
  const o=document.getElementById("hdHint"); if(o) o.remove(); if(!on) return;
  const v=CUR, h=document.createElement("div"); h.id="hdHint"; h.setAttribute("role","status");
  h.innerHTML='<b>Mới dùng trang '+esc(lab(v))+'?</b><div>Xem hướng dẫn nhanh, mất khoảng 1 phút.</div><div class="r"><button class="n" type="button">Để sau</button><button class="y" type="button">Xem ngay</button></div>';
  h.querySelector(".n").onclick=()=>{ seen(v,true); hint(false); }; h.querySelector(".y").onclick=()=>{ start(v); };
  document.body.appendChild(h);
}
let CUR="", HT=null;
// gọi sau mỗi lần vẽ trang
function after(v){
  CUR=v; const on=DV.includes(v); if(T&&T.v!==v) stop();
  const f=on?fab():FAB; if(f) f.style.display=on?"":"none";
  if(!on){ hint(false); const m=document.getElementById("hdMenu"); if(m) m.remove(); }
  if(on&&PEND===v){ PEND=""; waitFor(v,()=>start(v)); return; }
  clearTimeout(HT);
  if(on&&TOURS[v]&&!seen(v)&&!ls.get("hd_off",0)) HT=setTimeout(()=>{ if(CUR===v&&!T&&!seen(v)) hint(true); },1800); else hint(false);
}
// chờ phần tử đầu tiên của hướng dẫn xuất hiện (trang tải dữ liệu xong) rồi chạy
function waitFor(v,fn){ const t0=Date.now(); const tick=()=>{ if(CUR!==v) return; const L=TOURS[v]||[]; if(L.some(s=>find(s))||Date.now()-t0>6000) fn(); else setTimeout(tick,250); }; setTimeout(tick,300); }

// liên kết "Hướng dẫn" trong các trang: <a href="#hd-don-vi" data-hdgo="mã trang"> mở đúng phần của trang đó
document.addEventListener("click",e=>{ const a=e.target.closest&&e.target.closest("[data-hdgo]"); if(!a) return; try{ sessionStorage.setItem("hd_go",a.dataset.hdgo); }catch(_){} if(typeof ui!=="undefined"&&ui.view==="hd-don-vi"&&typeof render==="function"){ e.preventDefault(); render(); } },true);
window.HdUI={view,bind,after,start,stop,go,open(v){ try{ sessionStorage.setItem("hd_go",v); }catch(e){} location.hash="#hd-don-vi"; },PAGES,TOURS,GUIDES};
})();
