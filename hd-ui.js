/* ---------- Hướng dẫn đơn vị (#hd-don-vi, nhóm Đơn vị, luôn hiện) ----------
   1. Trang hướng dẫn: Bắt đầu (cho người mới), Từng trang (các bước có hình), Thao tác (tìm theo việc cần làm).
   2. Hướng dẫn nhanh: chỉ từng nút ngay trên trang đang mở (khung sáng + thẻ giải thích, Tiếp / Quay lại).
   3. Nút ? nổi ở góc các trang Đơn vị; lần đầu mở một trang thì gợi ý xem hướng dẫn nhanh (nhớ trên máy, localStorage hd_seen).
   Hình trong huong-dan/don-vi/, chụp từ dữ liệu mẫu bằng tools/anh-huong-dan/chup.js (không có dữ liệu thật).
   Không đọc ghi máy chủ. */
(function(){
"use strict";
const IMG="huong-dan/don-vi/", IV="?v=3";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
const isMob=()=>window.matchMedia("(max-width:760px)").matches;
const ls={get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }};

// ---------- nội dung ----------
// mỗi bước: [tiêu đề, nội dung (HTML được phép: <b>), ảnh (tùy chọn), ghi chú ảnh]
const START=[
 ["Đăng nhập","Mở <b>sfportal.github.io/bvi-dieu-hanh</b>, nhập email và mật khẩu được cấp, bấm <b>Đăng nhập</b>. Quên mật khẩu thì nhờ owner đặt lại.","b-dang-nhap","Màn hình đăng nhập"],
 ["Đổi mật khẩu lần đầu","Lần đầu vào, hệ thống bắt đổi mật khẩu. Nhập mật khẩu mới (từ 8 ký tự) hai lần rồi lưu. Không gửi mật khẩu qua Zalo, tin nhắn.","b-doi-mat-khau","Đổi mật khẩu lần đầu"],
 ["Menu Đơn vị","Mọi trang làm việc nằm ở menu <b>Đơn vị</b>. Trên điện thoại, kéo ngang hàng nút ở đầu trang để thấy đủ các mục.","b-menu","Hàng mục con của menu Đơn vị"],
 ["Mở nhanh như ứng dụng","Trên điện thoại, thêm trang ra màn hình chính. Android (Chrome): menu ⋮ › <b>Thêm vào màn hình chính</b>. iPhone (Safari): nút Chia sẻ › <b>Thêm vào MH chính</b>.",null,""],
 ["Xem hướng dẫn nhanh trên trang","Ở mỗi trang có nút <b>?</b> tròn góc dưới bên phải. Bấm <b>Hướng dẫn nhanh</b> để được chỉ từng nút ngay trên trang.","b-nut-hoi","Nút ? và hướng dẫn nhanh"]
];
const DAY=[
 ["Đầu ngày","Mở <b>Công việc đơn vị › Việc của tôi</b>. Ở đó có đủ việc giao, hẹn mã vùng trồng, hẹn khách của mình: việc hôm nay ở trên cùng, việc trễ bấm <b>Trễ hạn</b> để mở. Bấm vào mục có nhãn Mã, Khách để ghi kết quả. Việc mới giao thì bấm <b>Nhận làm</b> ở cuối dòng. Đi hiện trường thì bấm <b>Đi thực địa</b> ở thanh dưới, rồi <b>Bắt đầu ngày</b>."],
 ["Trong ngày","Làm xong phần nào thì báo cáo tiến độ trong việc đó, tick việc con. Đến nơi thì <b>Check-in</b> có ảnh, chọn đúng khách hoặc việc: lần ghi tự vào lịch sử khách và báo cáo của việc đó, không phải nhập lại."],
 ["Cuối ngày","Sau 15h30 bấm <b>Báo cáo nhanh</b> ở đầu trang Công việc đơn vị: tick việc xong, hôm nay làm gì, cần hỗ trợ gì, mai làm gì. Đi hiện trường thì bấm <b>Kết thúc</b> ngày, lập <b>Kế hoạch</b> cho ngày mai."]
];
// các trang trong menu Đơn vị
const PAGES=[
 {v:"dieu-hanh",t:"Điều hành",who:"Mọi nhân sự",d:"Tuần này ai xong gì, việc lớn đến đâu, mã vùng trồng ở bước nào, khách nào cần liên hệ.",steps:[
   ["Ghi kết quả ngay khi xong","Bấm vào mục <b>Mã</b>, <b>Khách</b> ở trang Công việc đơn vị, hoặc bấm một mã ở mục Mã vùng trồng rồi bấm <b>Ghi kết quả</b>. Chọn kết quả, vướng ở đâu, lần tới khi nào rồi bấm <b>Gửi</b>. Bấm nhầm thì bấm <b>Hoàn tác</b> ngay.",null,""],
   ["Luôn có ngày cho bước kế tiếp","Chưa hẹn được thì chọn <b>Chưa hẹn được</b>, hệ thống đặt ngày hỏi lại sau 7 ngày.",null,""],
   ["Xem mã đang ở bước nào","Mục <b>Mã vùng trồng</b>: bấm một ô để lọc, bấm một mã để xem lịch sử, ngày dự kiến có mã nội địa.","dh-ma","Mã vùng trồng theo bước"],
   ["Theo khách","Mục <b>Sales</b>: bấm <b>Ghi liên hệ</b> sau mỗi lần gọi, gặp. <b>Thông tin</b>: người liên hệ, chức vụ, số điện thoại. <b>Ghi chú, lịch sử</b>: ai cũng thêm được, có cả các lần check-in, bấm <b>Xem ảnh</b> để xem ảnh hiện trường.","dh-sales","Khách đang theo"],
   ["Nhận một bước của việc lớn","Mục <b>Việc lớn</b>: tìm bước <b>Chưa có người nhận</b>, bấm <b>Nhận làm</b>, chọn hạn. Làm xong bấm <b>Xong</b>. Việc đang có thì chọn ở <b>Hoặc gắn việc đang có</b>.","dh-viec-lon","Việc lớn và các bước"],
   ["Xem theo team, quy định","Chọn team ở đầu trang để chỉ xem người của team đó. Bấm <b>Quy định</b> để đọc cách làm việc chung.",null,""]]},
 {v:"viec-fb",t:"Công việc đơn vị",who:"Mọi nhân sự",d:"Nhận việc, giao việc, báo cáo tiến độ và báo cáo nhanh cuối ngày.",steps:[
   ["Chọn danh sách việc","<b>Tất cả</b>: việc cả nhóm. <b>Việc của tôi</b>: việc giao cho bạn. <b>Tôi giao</b>: việc bạn giao người khác. <b>Tôi hỗ trợ</b>: việc bạn cần nắm xong chưa.","cv-tab","Các nút lọc việc"],
   ["Xem khối Hôm nay","Việc hạn hôm nay, ai đang ở thực địa, ai đã báo cáo. Ngay bên dưới là dòng <b>Trễ hạn</b>, bấm để mở danh sách việc trễ.","cv-hom-nay","Khối Hôm nay"],
   ["Hiểu màu của việc","<b>Xanh</b>: còn hạn. <b>Vàng</b>: quá hạn 1 đến 4 ngày hoặc 4 ngày chưa báo cáo. <b>Đỏ</b>: quá hạn hơn 4 ngày hoặc 8 ngày chưa báo cáo, tính là trễ. <b>Chờ</b>: chưa xác nhận nhận việc.","cv-mau","Việc trễ hạn hiện đỏ, vàng"],
   ["Xem theo ngày, tick nhanh","Bấm <b>Danh sách</b> để xem việc xếp theo hạn. Tick vào ô để đánh dấu xong. Cuối dòng có <b>Nhận làm</b> và ô dời hạn.","cv-danh-sach","Danh sách theo ngày"],
   ["Mọi việc nằm chung một chỗ","Hẹn mã vùng trồng, hẹn khách, kế hoạch và check-in thực địa đều hiện ở đây. Check-in không gắn khách, việc nào thì gom vào việc <b>Đi thực địa ngày…</b> của người đi.",null,""],
   ["Xem việc đã xong","Mở <b>Đã xong</b>: mới nhất ở trên, có ngày giờ xong, ai xong, làm mấy ngày.",null,""]]},
 {v:"vung-fb",t:"Vùng đơn vị",who:"Mọi nhân sự",d:"Vùng trồng còn thiếu hồ sơ gì, ai thiếu, lô nào thiếu, bước tiếp theo của từng vùng.",steps:[
   ["Xem nhanh bằng ô số","Trễ hẹn, chưa có ngày, thiếu hồ sơ vùng, thiếu giấy tờ hộ và lô. Bấm vào ô để chỉ hiện các vùng đó, bấm lần nữa để bỏ lọc.","vu-o-so","Các ô số và bộ lọc"],
   ["Lọc theo Thiếu gì","Ô cuối hàng lọc: chọn một mục, ví dụ Thiếu ảnh flycam, Lô thiếu ảnh sổ đỏ. Số trong ngoặc là số vùng.",null,""],
   ["Xem từng vùng","Mỗi vùng một dòng: đang ở bước nào, còn thiếu gì, việc kế tiếp, ai phụ trách. Vùng có hẹn gần nhất ở trên. Bấm <b>Ghi kết quả</b> để báo tiến độ, bấm vào dòng để xem chi tiết.","vu-the","Danh sách vùng trên điện thoại"],
   ["Chi tiết nông hộ, lô","Khung chi tiết: nông hộ thiếu CCCD, lô trùng tờ thửa, lô thiếu ảnh sổ đỏ, số cây, diện tích, kèm tin nhắn Zalo mẫu để xin bổ sung.","vu-chi-tiet","Chi tiết một vùng"],
   ["Lịch bước tiếp theo","Bấm <b>Lịch</b> để xem các bước của mọi vùng theo ngày, kèm bước trễ hạn và chưa có ngày.","vu-lich","Lịch bước tiếp theo"],
   ["Số liệu lấy từ đâu","Tự lấy từ FarmBase mỗi giờ, không cần extension. Bổ sung trên FarmBase xong, quản lý bấm <b>Cập nhật ngay</b> để thấy liền. Mục hồ sơ scan chỉ tính file có chữ <b>scan_hoso</b> trong tên, tải lên thư viện của vùng trên FarmBase.",null,""]]},
 {v:"kq-fb",t:"Kết quả tháng đơn vị",who:"Mọi nhân sự",d:"Thưởng nhóm tạm tính, ai đang vướng việc, hôm nay ai vắng, báo vắng, ghi nhận khách.",steps:[
   ["Thẻ đầu trang","Thưởng chung mỗi người tạm tính, nhóm đạt điều kiện chưa, doanh thu so với mục tiêu, việc trễ của nhóm.","kq-dau-trang","Thẻ thưởng chung, KPI nhóm"],
   ["Văn phòng đơn vị","<b>Phòng gỡ vướng</b>: người có việc đỏ. <b>Góc chờ việc</b>: người chưa có việc đang làm. Chấm xanh, vàng, đỏ là tình trạng việc. Bấm vào người để xem chi tiết.","kq-van-phong","Văn phòng đơn vị"],
   ["Báo vắng, nghỉ","Bấm <b>Báo vắng, nghỉ</b>, chọn ngày, lý do rồi lưu. Báo trước ít nhất 1 ngày.","kq-bao-vang","Khung báo vắng"],
   ["Cảnh báo, nhắc nhở","Tự tính từ Công việc đơn vị: việc vàng là nhắc nhở, từ 3 việc đỏ nhắc nhở bằng văn bản, từ 5 việc đỏ mất thưởng chung. Không trừ lương.",null,""]]},
 {v:"khach-giu",t:"Khách đang giữ",who:"Mọi nhân sự",d:"Ai đang chăm sóc khách nào, giữ đến ngày nào. Cùng danh sách khách với Điều hành › Sales và Đi thực địa.",steps:[
   ["Xem và lọc khách","Bốn nút đầu trang: <b>Đang giữ</b>, <b>Cần gọi</b>, <b>Sắp hết giữ</b>, <b>Hết bảo lưu</b>. Lọc thêm theo người, loại hoặc tìm tên. Mỗi khách được giữ 45 ngày kể từ ngày ghi.","kg-trang","Trang Khách đang giữ"],
   ["Thêm khách, sửa thông tin","Bấm <b>+ Thêm khách</b>, hoặc <b>Thông tin</b> ở thẻ khách. Số điện thoại ghi đúng ô Số điện thoại, không ghi vào tên: chỉ người giữ khách và quản lý xem được. Hệ thống báo nếu khách đã có người giữ.","kg-ghi-nhan","Khung thông tin khách"],
   ["Ghi liên hệ, ghi chú","Bấm <b>Ghi liên hệ</b> sau mỗi lần gọi, gặp để đặt ngày hẹn kế tiếp. <b>Ghi chú, lịch sử</b>: ai cũng thêm được, có cả các lần check-in và ảnh.",null,""]]},
 {v:"thuc-dia",t:"Thực địa, sales",who:"Người đi hiện trường; quản lý xem giám sát",d:"Trên điện thoại: xem việc và khách cần gặp hôm nay, lập kế hoạch, check-in có nhiều ảnh và vị trí. Quản lý giao việc thực địa, xem cả đội.",link:"thuc-dia.html",steps:[
   ["Mở trang Thực địa trên điện thoại","Ở thanh dưới của BVI Điều hành bấm <b>Đi thực địa</b>, không cần đăng nhập lại. Cho phép trang dùng vị trí và máy ảnh. Lần sau mở app trên điện thoại sẽ vào thẳng đây; bấm <b>Về Điều hành</b> để quay lại.",null,""],
   ["Bắt đầu ngày","Bấm <b>Bắt đầu ngày</b> khi bắt đầu đi. Giữ trang mở để ghi hành trình.","td-bat-dau","Chưa bắt đầu ngày"],
   ["Lập kế hoạch","Tab <b>Kế hoạch</b> › <b>＋ Lập kế hoạch</b>: chọn ngày, bấm chọn các khách cần gặp, việc khác ghi mỗi dòng một việc. Kế hoạch tự thành việc ở Công việc đơn vị. Việc trễ dời một lần bằng <b>Dời hết</b>.","td-ke-hoach","Lập kế hoạch gặp khách"],
   ["Check-in tại điểm","Đến nơi, bấm <b>Check-in</b> ở khách, ở việc hoặc nút giữa thanh dưới. Bấm <b>Chụp liên tiếp</b> để chụp nhiều ảnh (tối đa 12), chọn kết quả và ngày hẹn lần sau. Rời điểm quá 300 m thì tự check-out.","td-check-in","Đang làm việc, check-in"],
   ["Check-in được ghi vào đâu","Chọn khách: vào lịch sử khách ở Điều hành › Sales, kèm ảnh và lịch hẹn. Chọn việc: thành báo cáo tiến độ của việc đó. Không chọn gì: gom vào việc <b>Đi thực địa ngày…</b> ở Công việc đơn vị. Quản lý xem tất cả ở Giám sát.",null,""],
   ["Khách của mình","Tab <b>Khách</b>: gọi, chỉ đường, ghi liên hệ, hẹn lần sau, thêm khách mới. Dùng chung danh sách với Điều hành › Sales.","td-khach","Tab Khách"],
   ["Bật nhắc việc","Ở <b>Hôm nay</b> bấm bật nhận thông báo để được nhắc việc, nhắc báo cáo theo giờ quản lý đặt. iPhone phải thêm trang ra màn hình chính trước.",null,""],
   ["Giám sát (quản lý)","Quản lý xem ai đi làm, check-in, việc xong, cảnh báo; bấm <b>+ Giao việc</b> để giao việc có địa điểm, <b>Xếp tuyến</b> để sắp thứ tự. Mục <b>Từng người</b> theo danh sách <b>Ai phải báo cáo</b>; người khác có ghi trong ngày nằm ở dòng riêng.","td-giam-sat","Giám sát cả đội"],
   ["Xem giao diện điện thoại trên máy tính","Bấm <b>Xem trên khung điện thoại</b> ở đầu trang Thực địa, sales.",null,""]]},
 {v:"su-kien",t:"Sự kiện công ty",who:"Mọi nhân sự",d:"Lịch sự kiện, checklist việc cần làm trước, tại, sau sự kiện, báo cáo và ảnh.",steps:[
   ["Xem lịch sự kiện","Lọc <b>Sắp tới</b>, <b>Đã qua</b>, <b>Thiếu báo cáo</b>. Mỗi sự kiện có ngày, địa điểm, tiến độ checklist.","sk-danh-sach","Danh sách sự kiện"],
   ["Làm theo checklist","Bấm vào sự kiện. Checklist chia trước, tại, sau sự kiện, có người làm. Làm xong tick ngay, lưu luôn.","sk-checklist","Checklist trong sự kiện"]]}
];
// hướng dẫn thao tác: [nhóm, tiêu đề, các bước, ảnh, trang, từ khóa]
const TASKS=[
 ["Công việc","Xác nhận nhận việc mới",["Mở Công việc đơn vị › <b>Việc của tôi</b>.","Bấm vào việc đang ghi <b>Chờ</b> để xem hạn, kết quả cần đạt.","Bấm <b>Nhận làm</b>. Không làm được thì báo người giao ngay."],"tt-xac-nhan","viec-fb","nhan viec cho"],
 ["Công việc","Giao việc, tạo việc mới",["Bấm <b>+ Thêm việc</b>.","Ghi làm gì, hoặc bấm một <b>Mẫu</b> để có sẵn kết quả và việc con.","Chọn ai làm, hạn xong.","Bấm <b>Lưu việc</b>. Người nhận thấy ở Việc của tôi. Vùng trồng tự chọn nếu tên vùng có trong việc."],"tt-them-viec","viec-fb","giao tao them"],
 ["Công việc","Báo cáo tiến độ một việc",["Mở việc.","Kéo xuống ô <b>Đã làm gì, vướng gì</b>, ghi ngắn gọn.","Bấm <b>Gửi</b>. Báo cáo đều tay để việc không chuyển vàng vì quá 4 ngày chưa báo."],"tt-bao-cao-tien-do","viec-fb","tien do bao cao"],
 ["Công việc","Báo cáo nhanh cuối ngày",["Ở đầu trang Công việc đơn vị, bấm <b>Báo cáo nhanh</b>. Sau 15h30 chưa báo cáo thì khung chuyển đỏ.","Tick việc đã xong hôm nay.","Ghi hôm nay làm gì, cần hỗ trợ gì, mai làm gì, mai làm ở đâu (đã điền sẵn việc đến hạn).","Bấm <b>Lưu</b>. Muốn sửa thì bấm <b>Sửa báo cáo</b>."],["tt-bao-cao-nhanh-nut","tt-bao-cao-nhanh"],"viec-fb","cuoi ngay 15h30"],
 ["Công việc","Tick việc con, đánh dấu xong",["Mở việc, phần <b>Checklist việc con</b>.","Làm xong mục nào tick mục đó, thêm mục bằng ô <b>Thêm mục</b> rồi Enter.","Xong cả việc: tick <b>Xong</b> cạnh hạn hoặc tick ở danh sách theo ngày."],"tt-viec-con","viec-fb","checklist xong"],
 ["Vùng trồng","Xem vùng còn thiếu gì",["Mở <b>Vùng đơn vị</b>.","Bấm ô <b>Thiếu giấy tờ hộ, lô</b>, hoặc chọn một mục ở ô <b>Thiếu gì</b>.","Bấm vào vùng cần xem: nông hộ nào, lô nào thiếu.","Bổ sung trên FarmBase. Trong vòng một giờ, nhãn thiếu tự mất."],"vu-chi-tiet","vung-fb","thieu ho so cccd so do"],
 ["Vùng trồng","Ghi bước tiếp theo cho vùng",["Ở vùng cần ghi, bấm <b>Ghi kết quả</b>.","Chọn kết quả, điền ngày cho bước kế tiếp rồi gửi.","Cần thêm việc thì bấm vào vùng, chọn <b>+ Thêm việc</b>.","Ngày thu hoạch và ghi chú: bấm <b>Ngày vụ, ghi chú</b>. Không ghi số CCCD, số điện thoại nông hộ."],"tt-buoc-tiep","vung-fb","ghi chu buoc tiep theo thu hoach"],
 ["Vùng trồng","Xin bổ sung giấy tờ qua Zalo",["Mở chi tiết vùng.","Ở mục <b>Tin nhắn Zalo xin bổ sung</b>, chọn nội dung, sửa nếu cần.","Bấm <b>Chép tin nhắn</b>, dán vào Zalo gửi nông hộ."],null,"vung-fb","zalo tin nhan bo sung"],
 ["Nhân sự","Báo vắng, nghỉ",["Mở <b>Kết quả tháng đơn vị</b>.","Bấm <b>Báo vắng, nghỉ</b>.","Chọn từ ngày, đến ngày, lý do, ghi chú, bấm <b>Lưu</b>. Báo trước ít nhất 1 ngày; việc đột xuất nhờ quản lý báo giúp."],"kq-bao-vang","kq-fb","nghi phep vang"],
 ["Khách hàng","Ghi nhận khách đang giữ",["Mở <b>Khách đang giữ</b>, bấm <b>+ Thêm khách</b>.","Ghi tên ngắn gọn, loại, dịch vụ, người liên hệ. Số điện thoại ghi vào ô riêng.","Bấm <b>Lưu</b>. Bảo lưu 45 ngày, quá hạn chưa chốt thì người khác được nhận."],"kg-ghi-nhan","khach-giu","khach lead doi tac bao luu"],
 ["Sự kiện","Thêm sự kiện, chia việc",["Mở <b>Sự kiện công ty</b>, bấm <b>+ Thêm sự kiện</b>.","Ghi tên, ngày giờ, địa điểm, chủ đề, đối tác, số người dự kiến, lưu.","Sự kiện mới có sẵn checklist mẫu: chọn người làm cho từng mục, thêm việc riêng nếu cần."],"sk-checklist","su-kien","hoi thao checklist"],
 ["Sự kiện","Báo cáo sau sự kiện",["Mở sự kiện đã qua (lọc <b>Thiếu báo cáo</b>).","Ghi số người dự, kết quả, đánh giá, rút kinh nghiệm.","Tải ảnh (chọn nhiều ảnh một lần), lưu."],null,"su-kien","anh bao cao"],
 ["Thực địa","Bắt đầu ngày, check-in, kết thúc",["Mở trang Thực địa, bấm <b>Bắt đầu ngày</b>.","Đến nơi bấm <b>Check-in</b> ở khách hoặc ở việc, chụp một hay nhiều ảnh, chọn kết quả, ngày hẹn lần sau.","Hết ngày bấm <b>Kết thúc</b>. Mất mạng vẫn ghi được, có mạng tự gửi."],"td-check-in","thuc-dia","gps vi tri anh"],
 ["Thực địa","Lập kế hoạch gặp khách",["Điện thoại: thanh dưới › <b>Đi thực địa</b> › <b>Kế hoạch</b> › <b>＋ Lập kế hoạch</b>.","Chọn ngày, bấm chọn các khách, việc khác ghi mỗi dòng một việc.","Bấm <b>Lưu</b>. Từng dòng thành việc ở Công việc đơn vị; xong bên này thì bên kia cũng xong.","Khách mới: tab <b>Khách</b> › <b>＋ Khách mới</b>."],"td-ke-hoach","thuc-dia","khach hen lich ke hoach sales di dong"],
 ["Thực địa","Giao việc thực địa (quản lý)",["Thực địa, sales › <b>+ Giao việc</b>: người làm, ngày, địa điểm, việc.","Hoặc trong một việc ở Công việc đơn vị, mục Thực địa, bấm gửi đi thực địa.","Check-in ở việc đó tự thành báo cáo tiến độ. Nhân viên báo xong thì quản lý xác nhận hoàn thành."],"td-giam-sat","thuc-dia","giao viec quan ly tuyen"],
 ["Tài khoản","Owner xem app như một nhân viên",["Bấm vào tên của bạn ở góc trên, chọn người ở phần <b>Xem như nhân viên</b>. Hoặc Công việc đơn vị › Theo người › <b>Xem như</b>.","Màn hình hiện đúng menu và việc của người đó. Chỉ xem, không ghi được gì.","Bấm <b>Đi thực địa</b> ở thanh vàng để xem màn hình thực địa của người đó trong khung điện thoại.","Đổi người ở thanh vàng trên cùng. Bấm <b>Thoát</b> để về tài khoản của mình."],"tk-xem-nhu","tai-khoan","xem nhu goc nhin nhan vien owner"],
 ["Tài khoản","Chọn ai phải báo cáo (owner)",["Mở <b>Quản trị › Tài khoản</b>, kéo xuống mục <b>Ai phải báo cáo công việc</b>.","Tích người cần theo dõi, lưu ngay khi tích.","Người được tích bị nhắc khi chưa báo cáo và hiện trong thống kê ở Điều hành, Thực địa. Người khác vẫn nhận việc như thường."],"tk-bao-cao","tai-khoan","ai phai bao cao thiet lap owner"],
 ["Tài khoản","Gắn tài khoản với nhân sự (owner)",["Mở <b>Quản trị › Tài khoản</b>, bấm vào một người.","Ở ô <b>Gắn với nhân sự</b>, chọn đúng tên rồi lưu. Chưa gắn thì khách, báo vắng không nhận ra là của người đó."],null,"tai-khoan","gan nhan su lien ket owner"],
 ["Tài khoản","Đặt lịch nhắc việc (owner)",["Mở <b>Thực địa, sales</b>, bấm <b>⚙ Nhắc việc, GPS</b>.","Bấm <b>Dùng 3 lịch gợi ý</b> hoặc <b>＋ Thêm lịch nhắc</b>: giờ, ngày, nhắc ai.","Nhân sự phải bật thông báo trên máy của mình thì mới nhận được."],null,"tai-khoan","thong bao nhac lich push owner"],
 ["Tài khoản","Đổi mật khẩu",["Bấm vào tên của bạn ở góc trên.","Bấm <b>Đổi mật khẩu</b>, nhập mật khẩu mới hai lần, lưu."],null,"","mat khau doi"]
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
const HD={tab:"start",q:"",open:""};
const CSS='<style>.hd-wrap{max-width:900px}.hd-h{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:flex-end}'
 +'.hd-q{width:100%;margin:10px 0 4px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;background:var(--surface);color:inherit}'
 +'.hd-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}.hd-st{display:grid;gap:12px}'
 +'.hd-step{display:grid;grid-template-columns:32px minmax(0,1fr);gap:10px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px}'
 +'.hd-n{width:28px;height:28px;border-radius:50%;background:var(--brand);color:#fff;display:grid;place-items:center;font-weight:600;font-size:14px}'
 +'.hd-step h3{margin:2px 0 4px;font-size:16px}.hd-step p{margin:0;line-height:1.55}'
 +'.hd-fig{margin:10px 0 0}.hd-fig img{display:block;width:100%;max-width:420px;height:auto;border:1px solid var(--line);border-radius:10px;cursor:zoom-in;background:#fff}.hd-fig.w img{max-width:100%}'
 +'.hd-fig figcaption{font-size:12.5px;color:var(--muted);margin-top:4px}'
 +'.hd-day{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:6px 0 14px}.hd-day>div{background:var(--surface);border:1px solid var(--line);border-left:4px solid var(--brand);border-radius:10px;padding:10px 12px}.hd-day b.t{display:block;margin-bottom:4px}'
 +'.hd-pg{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px}.hd-pg h2{margin:0 0 2px;font-size:17px}'
 +'.hd-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.hd-pg details>summary{cursor:pointer;margin-top:10px;font-weight:600;color:var(--brand)}.hd-pg details .hd-st{margin-top:10px}'
 +'.hd-grp{margin:14px 0 6px;font-size:13px;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:.3px}'
 +'.hd-task{background:var(--surface);border:1px solid var(--line);border-radius:10px;margin-bottom:8px}.hd-task>summary{padding:11px 12px;cursor:pointer;font-weight:600;list-style:none;display:flex;justify-content:space-between;gap:8px}.hd-task>summary::-webkit-details-marker{display:none}.hd-task>summary:after{content:"+";color:var(--muted);font-weight:400}.hd-task[open]>summary:after{content:"–"}'
 +'.hd-task ol{margin:0;padding:0 14px 4px 34px;line-height:1.6}.hd-task li{margin:3px 0}.hd-task .hd-fig,.hd-task .hd-btns{margin:8px 12px 12px}'
 +'.hd-zoom{position:fixed;inset:0;background:rgba(0,0,0,.86);z-index:90;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:12px;cursor:zoom-out}.hd-zoom img{width:min(900px,100%);height:auto;border-radius:8px}'
 +'.hd-note{background:color-mix(in srgb,var(--brand) 8%,var(--surface));border-left:4px solid var(--brand);border-radius:8px;padding:8px 12px;margin:10px 0;font-size:14px}'
 +'</style>';
const fig=(img,cap,wide)=>img?'<figure class="hd-fig'+(wide?" w":"")+'"><img src="'+IMG+img+'.jpg'+IV+'" alt="'+esc(cap)+'" loading="lazy" data-hdz><figcaption>'+esc(cap)+'</figcaption></figure>':'';
const steps=L=>'<div class="hd-st">'+L.map((s,i)=>'<div class="hd-step"><span class="hd-n">'+(i+1)+'</span><div><h3>'+esc(s[0])+'</h3><p>'+s[1]+'</p>'+fig(s[2],s[3],/^(vu-o-so|kq-dau-trang|kq-van-phong)$/.test(s[2]||""))+'</div></div>').join("")+'</div>';
const canSee=v=>!v||typeof navOk!=="function"||navOk(v);
function tasksHtml(){
  const q=norm(HD.q); const L=TASKS.filter(t=>canSee(t[4])||t[4]==="thuc-dia").filter(t=>!q||norm(t[0]+" "+t[1]+" "+t[2].join(" ")+" "+t[5]).includes(q));
  if(!L.length) return '<div class="empty">Không thấy hướng dẫn khớp "'+esc(HD.q)+'". Thử từ khác, ví dụ: báo cáo, check-in, khách.</div>';
  let g="", h="";
  L.forEach(t=>{ if(t[0]!==g){ g=t[0]; h+='<div class="hd-grp">'+esc(g)+'</div>'; }
    const tour=t[4]&&TOURS[t[4]]&&canSee(t[4]);
    h+='<details class="hd-task"'+(q&&L.length<=3?" open":"")+'><summary>'+esc(t[1])+'</summary><ol>'+t[2].map(x=>'<li>'+x+'</li>').join("")+'</ol>'+[].concat(t[3]||[]).map(x=>fig(x,t[1])).join("")
      +(t[4]?'<div class="hd-btns">'+(t[4]==="thuc-dia"?'<a class="btn sm" href="thuc-dia.html" target="_blank" rel="noopener">Mở trang Thực địa</a>':canSee(t[4])?'<a class="btn sm" href="#'+t[4]+'">Mở '+esc(lab(t[4]))+'</a>':'')+(tour&&t[4]!=="thuc-dia"?'<button class="btn sm" type="button" data-hdtour="'+t[4]+'">▶ Hướng dẫn nhanh</button>':'')+'</div>':'')+'</details>'; });
  return h;
}
function view(){
  try{ const g=sessionStorage.getItem("hd_go"); if(g){ sessionStorage.removeItem("hd_go"); HD.tab="page"; HD.open=g; } }catch(e){}
  let h=CSS+'<div class="hd-wrap"><div class="hd-h"><div style="min-width:0"><h1>Hướng dẫn đơn vị</h1><div class="sub">Cách dùng các trang trong menu Đơn vị, có hình từng bước. Ở mỗi trang, bấm nút <b>?</b> góc dưới để được chỉ từng nút ngay trên trang.</div></div></div>';
  h+='<input class="hd-q" id="hdQ" type="search" placeholder="Tìm cách làm, ví dụ: báo cáo, check-in, báo vắng" aria-label="Tìm hướng dẫn" value="'+esc(HD.q)+'">';
  h+='<div class="focusbar hd-tabs" role="group" aria-label="Phần hướng dẫn">'+[["start","Bắt đầu"],["page","Từng trang"],["task","Thao tác"]].map(([k,l])=>'<button type="button" data-hdtab="'+k+'" aria-pressed="'+(HD.tab===k)+'">'+l+'</button>').join("")+'</div>';
  if(HD.tab==="start"){
    h+='<h2 style="margin:4px 0 6px;font-size:17px">Một ngày làm việc</h2><div class="hd-day">'+DAY.map(d=>'<div><b class="t">'+esc(d[0])+'</b>'+d[1]+'</div>').join("")+'</div>';
    h+='<h2 style="margin:4px 0 8px;font-size:17px">Bắt đầu dùng hệ thống</h2>'+steps(START);
  } else if(HD.tab==="page"){
    PAGES.filter(p=>canSee(p.v)||p.v==="thuc-dia").forEach(p=>{ const ok=canSee(p.v);
      h+='<section class="hd-pg" id="hdp-'+p.v+'"><h2>'+esc(p.t)+'</h2><div class="sub">'+esc(p.who)+'</div><p style="margin:6px 0 0">'+esc(p.d)+'</p><div class="hd-btns">'
       +(ok&&TOURS[p.v]?'<button class="btn sm pri" type="button" data-hdtour="'+p.v+'">▶ Hướng dẫn nhanh</button>':'')+(ok?'<a class="btn sm" href="#'+p.v+'">Mở trang</a>':'')+(p.link?'<a class="btn sm" href="'+p.link+'" target="_blank" rel="noopener">Mở trang Thực địa</a>':'')+'</div>'
       +'<details'+(HD.open===p.v?" open":"")+' data-hdpg="'+p.v+'"><summary>Các bước có hình ('+p.steps.length+')</summary>'+steps(p.steps)+'</details></section>'; });
  } else h+=tasksHtml();
  h+='<div class="hd-note">Hình minh họa dùng dữ liệu mẫu. Không ghi số CCCD, số điện thoại nông hộ, mật khẩu vào ghi chú hay tin nhắn chung.</div>';
  return h+'</div>';
}
function bind(A){
  A.querySelectorAll("[data-hdtab]").forEach(b=>b.addEventListener("click",()=>{ HD.tab=b.dataset.hdtab; HD.open=""; render(); }));
  const q=A.querySelector("#hdQ");
  q?.addEventListener("input",()=>{ HD.q=q.value; if(HD.tab!=="task"){ HD.tab="task"; render(); const n=document.getElementById("hdQ"); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length); } return; }
    const box=A.querySelector(".hd-wrap"); const old=[...box.children].filter(x=>x.matches(".hd-grp,.hd-task,.empty")); const tmp=document.createElement("div"); tmp.innerHTML=tasksHtml();
    const ref=old[0]||box.querySelector(".hd-note"); [...tmp.childNodes].forEach(x=>box.insertBefore(x,ref)); old.forEach(x=>x.remove()); bindDyn(A); });
  bindDyn(A);
  if(HD.open){ const s=A.querySelector("#hdp-"+HD.open); if(s) setTimeout(()=>s.scrollIntoView({block:"start",behavior:"smooth"}),60); }
}
function bindDyn(A){
  A.querySelectorAll("[data-hdtour]").forEach(b=>{ if(b._hd) return; b._hd=1; b.addEventListener("click",()=>go(b.dataset.hdtour)); });
  A.querySelectorAll("img[data-hdz]").forEach(i=>{ if(i._hd) return; i._hd=1; i.addEventListener("click",()=>{ const z=document.createElement("div"); z.className="hd-zoom"; z.innerHTML='<img src="'+esc(i.src)+'" alt="">'; z.addEventListener("click",()=>z.remove()); document.body.appendChild(z); }); });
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
  m.innerHTML=(TOURS[v]?'<button type="button" data-a="t">▶ Hướng dẫn nhanh trang này</button>':'')+'<button type="button" data-a="p">📖 Các bước có hình: '+esc(lab(v))+'</button><button type="button" data-a="a">☰ Mọi hướng dẫn đơn vị</button>';
  m.addEventListener("click",e=>{ const a=e.target.closest("[data-a]"); if(!a) return; m.remove();
    if(a.dataset.a==="t") start(v); else { try{ if(a.dataset.a==="p") sessionStorage.setItem("hd_go",v); }catch(_){} HD.q=""; if(a.dataset.a==="a"){ HD.tab="start"; HD.open=""; } location.hash="#hd-don-vi"; if(typeof ui!=="undefined"&&ui.view==="hd-don-vi"&&typeof render==="function") render(); } });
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
window.HdUI={view,bind,after,start,stop,go,open(v){ try{ sessionStorage.setItem("hd_go",v); }catch(e){} location.hash="#hd-don-vi"; },PAGES,TOURS,TASKS};
})();
