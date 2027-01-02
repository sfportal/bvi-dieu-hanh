# Nhật ký thay đổi

Ghi theo phiên bản trong file `VERSION` (dạng `lớn.vừa.nhỏ`). Mỗi lần xuất bản tính năng mới: tăng số vừa; chỉ sửa lỗi: tăng số nhỏ; thay đổi lớn làm khác cách dùng: tăng số lớn. Thêm mục mới lên đầu file trong cùng commit đổi `VERSION`. Khi `VERSION` đổi trên `main`, GitHub Actions tự gắn tag `v<phiên bản>` và tạo bản phát hành (Releases) với nội dung mục tương ứng ở đây.

Trong app, owner xem phiên bản đang chạy ở trang Tài khoản › khung Hệ thống.




## 2.10.1 (02/01/2027)

- **Nút Copy link có cả trong khung sửa việc** (khung mở ra khi bấm vào một việc trong danh sách), nằm cạnh nút Nhật ký. Trước đây nút chỉ có ở trang chi tiết (bấm Nhật ký mới thấy).

## 2.10.0 (02/01/2027)

- **Nhật ký 14 ngày ở Công việc đơn vị.** Tab mới xem theo từng ngày trong 14 ngày gần nhất ai đã cập nhật việc gì (tạo, sửa, đổi trạng thái, báo cáo tiến độ, việc con), gom theo người, lọc theo người. Mọi thành viên dùng Công việc đều xem được, kể cả việc không giao cho mình. Nhật ký việc giao cho owner chỉ owner thấy, chặn ở máy chủ (hàm `job_feed`, `supabase/nhat-ky-14-ngay.sql`).

## 2.9.0 (02/01/2027)

- **Copy link một công việc để gửi cho thành viên.** Trong trang chi tiết việc (Công việc đơn vị › bấm vào việc) có nút **Copy link** cạnh nút Sửa. Dán link qua Zalo, người nhận bấm vào là mở thẳng việc đó.
- Link không công khai: người mở phải đăng nhập BVI Điều hành, và chỉ xem được khi tài khoản có quyền với việc đó (người giao, người làm, người hỗ trợ, quản lý công việc). Không có quyền thì thấy báo "Không mở được việc này", không lộ nội dung.
- Link dạng `https://sfportal.github.io/bvi-dieu-hanh/#viec-fb/viec/<mã việc>`; chưa đăng nhập thì đăng nhập xong vẫn mở đúng việc.

## 2.8.0 (30/12/2026)

- **Mở app nhanh hơn.** Quyền menu và dữ liệu chung tải cùng lúc thay vì lần lượt; danh sách vùng FarmBase (phần chậm nhất, khoảng 1 giây) bắt đầu tải ngay khi đăng nhập.
- **Chuyển trang nhanh hơn.** Điều hành, Vùng đơn vị, Công việc đơn vị, Kết quả tháng dùng chung một lần tải danh sách vùng FarmBase (giữ 60 giây, sửa ghi chú hay bấm Cập nhật thì tải lại). Trước đây mỗi trang tự tải lại khoảng 100 KB.
- Công việc đơn vị, Kết quả tháng, Điều hành gửi các truy vấn song song thay vì chờ nhau.
- Bỏ thư viện JSZip không còn dùng (nhẹ hơn khoảng 95 KB), mở sẵn kết nối tới máy chủ dữ liệu.
- Máy chủ `/api/fb` đọc 4 khóa dữ liệu trong một lần thay vì bốn lần nối tiếp.
- File `supabase/tang-toc-quyen.sql`: quyền đọc bảng công việc, nhật ký kiểm tra vai trò một lần mỗi truy vấn thay vì mỗi dòng (đo trên dữ liệu thật: từ khoảng 0,5 giây còn khoảng 2 ms; ai thấy gì không đổi).

## 2.7.0 (30/12/2026)

- **Việc không còn biến mất khi việc cha đã bấm xong mà việc con chưa xong.** Việc như vậy vẫn hiện ở Công việc của tôi (ghi "Đã bấm xong nhưng còn N việc con"), ở Việc lớn › Phần của tôi, và không tính là xong khi đo tiến độ việc lớn.
- **Báo cáo nhanh** không cho tick cả việc khi còn việc con đang mở; thay vào đó tick từng việc con đã làm trong ngày. Trước đây tick cả kế hoạch làm ẩn hết các việc con.
- Công việc của tôi hiện cả việc của người khác mà mình có việc con đang làm.
- **Quyền từng thành viên** gom một chỗ: Quản trị › Tài khoản. Mỗi người có các ô Phải báo cáo, Xem Thực địa, sales, Quản lý công việc, Ghi vị trí 15 phút; người chưa gắn nhân sự có nhãn cảnh báo. Ô cấp quyền ở Công việc đơn vị › Theo người chuyển về đây.

## 2.6.1 (30/12/2026)

- **File scan hồ sơ chỉ cần tên có chữ "scan"** (không phân biệt hoa thường), không bắt buộc `scan_hoso` nữa. Ví dụ "Scan MVT Đồi núi lửa Cư Suê" trong nhóm Khác của thư viện vùng giờ được tính. Áp dụng cho đồng bộ FarmBase mỗi giờ và extension 2.10.1.

## 2.6.0 (29/12/2026)

- **Chọn tổ chức FarmBase để quản trị** (owner): Quản trị › Tài khoản › khung "Tổ chức FarmBase quản trị", hoặc Vùng đơn vị › Thêm › Chọn tổ chức. Chọn "Mọi tổ chức" hoặc tích từng tổ chức; có ô tìm, Chọn hết, Bỏ hết.
- Tổ chức không chọn thì vùng của tổ chức đó không hiện ở Vùng đơn vị, Điều hành, Công việc đơn vị và bộ lọc tổ chức. Dữ liệu vẫn lấy đủ từ FarmBase, bỏ chọn không xóa gì, chọn lại là hiện ngay.
- Khi đang ở chế độ chỉ tổ chức được chọn, tổ chức mới trên FarmBase không tự hiện, owner tích thêm.

## 2.5.1 (28/12/2026)

- **Vùng đơn vị lấy đủ mọi tổ chức trên FarmBase**: trước đây chỉ lấy các tổ chức đã có sẵn trong danh sách nên tổ chức mới không bao giờ hiện. Giờ tổ chức mới, vùng mới đang hoạt động tự hiện sau mỗi giờ.
- Bộ lọc tổ chức hiện cả tổ chức chưa có vùng đang hoạt động, xếp ở cuối.

## 2.5.0 (28/12/2026)

- **Trang Hướng dẫn đơn vị làm lại**: danh sách theo việc cần làm, mỗi hướng dẫn mở riêng, có mục lục bên trái trên máy tính. Các bước xếp thành thẻ cùng khổ; bấm hình để xem to, bấm Trước, Tiếp để đi từng bước.
- **39 hướng dẫn, 133 bước, bước nào cũng có hình riêng** khoanh đỏ đúng chỗ bấm, chụp từ dữ liệu mẫu.
- **Bổ sung phần còn thiếu**: Việc lớn (nhận, gắn, tạo, giao, xem tiến độ), Thực địa (mở, kế hoạch, check-in từng bước, kết thúc ngày, bật nhắc, giám sát, giao việc), Khách (liên hệ, ghi chú, thông tin, gia hạn), lịch nhắc việc.
- Hướng dẫn cho quản lý, owner chỉ hiện với đúng vai trò.

## 2.4.0 (28/12/2026)

- **Khách đang giữ** dùng chung thẻ khách với Điều hành › Sales: bước, ngày hẹn, ghi liên hệ, nhiều ghi chú, lịch sử check-in có ảnh, gọi và Zalo. Vẫn giữ hạn bảo lưu 45 ngày, gia hạn, cách tính.
- **Một form khách** cho thêm mới và sửa: tên, loại, người giữ, liên hệ, địa chỉ, giá trị, nguồn, ghi chú.
- **Che số điện thoại** lẫn trong tên khách ở trang Khách đang giữ và Kết quả tháng. Khi lưu thông tin, số được chuyển sang ô riêng.

## 2.3.2 (28/12/2026)

Hướng dẫn, tài liệu theo bản mới.

- **Hướng dẫn đơn vị**: thêm hình trang Điều hành, tab Khách; check-in ghi vào đâu, kế hoạch thành việc, bật nhắc việc, xem trên khung điện thoại. Owner có thêm: chọn ai phải báo cáo, gắn tài khoản với nhân sự, đặt lịch nhắc, xem như nhân viên. Chụp lại toàn bộ hình.
- Ba trang hướng dẫn lẻ trong `huong-dan/` chuyển về Hướng dẫn đơn vị, để chỉ còn một nơi cập nhật.
- **API đối tác**: ghi rõ loại dữ liệu nào không còn cập nhật từ 24/12/2026. API không đổi.
- Sửa lỗi không lưu được việc lớn, việc gắn vào việc lớn và ghi chú khách (máy chủ chưa cho phép ba loại dữ liệu này).
- Trang API: extension FarmBase ghi là dự phòng. Kết quả tháng: sửa câu còn nhắc việc tự hủy.

## 2.3.1 (28/12/2026)

- **Chỉ xem như** mở được trang Thực địa: owner thấy đúng Hôm nay, kế hoạch, khách, lịch sử, giám sát của người được chọn. Nút **Đi thực địa** ở thanh vàng mở khung điện thoại. Không ghi được, không lấy vị trí.

## 2.3.0 (28/12/2026)

Đồng bộ thực địa với Công việc đơn vị và khách hàng.

- **Kế hoạch đi thực địa** tạo thẳng việc ở Công việc đơn vị; việc quản lý giao, tuyến đã xếp, hẹn lần sau tại điểm cũng vậy. Dời ngày thì hạn ở Công việc đơn vị đổi theo; việc đã trễ lâu cần quản lý dời.
- **Xong một nơi, xong cả hai**: việc tự lên kế hoạch check-in xong thì xong ở Công việc đơn vị và ngược lại. Việc người khác giao vẫn chờ quản lý xác nhận.
- **Check-in không gắn khách hay việc nào** gom vào một việc "Đi thực địa ngày…" ở Công việc đơn vị, mỗi lần ghi là một báo cáo, tự xong khi kết thúc ngày.
- **Sales**: lịch sử khách ghi rõ lần nào là check-in, bấm xem ảnh ngay tại thẻ khách.

## 2.2.0 (27/12/2026)

Trang Điều hành: việc lớn, tiền đã thu, team, quy định và chăm khách.

- **Việc lớn**: mục tiêu của công ty đo bằng số việc xong, số mã có mã nội địa, tiền đã thu hoặc số tự nhập; hiện tiến độ, ngày dự kiến xong và nguy cơ trễ. Nhân sự tạo việc ngay trong việc lớn, hoặc chọn **Thuộc việc lớn của công ty** trong form Công việc. Có mẫu kèm sẵn các bước (thêm mã, tìm khách, thu tiền, sự kiện, tài liệu bán hàng); nhân sự bấm **Nhận làm** từng bước, xong bấm **Xong**.
- **Dự kiến ngày xong** của việc đang mở: theo tốc độ việc con, hoặc hạn cộng số ngày người đó thường trễ.
- **Xem như nhân viên**: owner bấm tên mình ở góc trên, chọn một người để thấy đúng menu, màn hình và việc của người đó. Chỉ xem, mọi thao tác ghi đều bị chặn.
- **Công việc đơn vị là nơi gom mọi việc**: hẹn mã vùng trồng, hẹn khách, bước việc lớn chưa ai nhận đều hiện ở lịch, danh sách, Việc của tôi, Theo người. Bấm vào là ghi kết quả ngay trong khung, không phải sang trang Điều hành. Kết quả đã ghi vào Mới báo cáo và điền sẵn vào Báo cáo nhanh.
- **Thêm việc** gọn lại: làm gì, ai làm, hạn chọn nhanh; mẫu việc có sẵn kết quả và việc con; tự chọn vùng, nhóm, trạng thái; lưu rồi thêm việc nữa; lỡ đóng không mất chữ đang nhập.
- **Trang Công việc đơn vị**: mỗi việc một dòng, nhận làm và dời hạn ở cuối dòng; việc hôm nay ở trên cùng, việc trễ gom một dòng, bấm mới mở; bộ lọc một hàng; việc đã xong nhóm theo ngày xong, mới nhất trước, ghi giờ, người làm và số ngày làm; xử lý nhiều việc trễ một lần; lọc theo người đang trễ; việc đã xong gom một dòng trong lịch; nhân sự mở vào Việc của tôi; owner thấy ai chưa gửi báo cáo; Chủ nhật không nhắc báo cáo.
- **Vùng đơn vị**: mỗi vùng một dòng gồm bước hiện tại, còn thiếu gì, việc kế tiếp, người phụ trách; vùng trễ hẹn ở trên cùng. Ghi kết quả, thêm việc, đặt ngày, giao người ngay tại trang. Sáu ô số để lọc nhanh, lọc theo bước và người phụ trách. Bảng đầy đủ và Lịch giữ nguyên.
- **Dữ liệu mẫu**: owner nạp và xóa một lần ở mục Việc lớn; nhân sự không thấy.
- **Sales**: thông tin liên hệ (người, chức vụ, tổ chức, địa chỉ, SĐT, Zalo, email), nút gọi và Zalo, lấy từ kho lead; nhiều ghi chú, ai cũng thêm được; ghi liên hệ ngay trên thẻ khách; lọc khách cần gọi; một form cho cả kết quả và lịch hẹn; số điện thoại nằm trong tên khách hiện thành nút Gọi cho người giữ khách và quản lý; ghi số tiền đã thu, thu nhiều lần.
- Bỏ mục **Ghi việc** ở trang Điều hành: ghi kết quả ngay tại mã, tại khách hoặc ở Công việc đơn vị.
- Bỏ khung Kho lead và đường dẫn tới trang lead khỏi Sales. `sales.html` và dữ liệu lead giữ nguyên.
- **Đi thực địa trên điện thoại**: nút ở thanh dưới của app, không đăng nhập lại; máy nhớ chế độ dùng lần cuối. Hôm nay gom khách đến hẹn, việc được giao, việc đơn vị đến hạn. Thêm tab **Kế hoạch** (chọn nhiều khách, mỗi dòng một việc, dời việc trễ một lần) và tab **Khách** (gọi, chỉ đường, check-in, thêm khách mới).
- **Xem trên khung điện thoại**: nút ở trang Thực địa, sales trên máy tính, mở đúng giao diện nhân sự dùng.
- **Check-in**: chụp liên tiếp tối đa 12 ảnh, chọn kết quả và ngày hẹn, tự ghi vào thẻ khách; quên bấm Bắt đầu ngày thì tự bắt đầu. Mất mạng vẫn mở được trang và ghi được.
- **Giám sát thực địa**: bảng Từng người chỉ gồm người owner chọn ở Ai phải báo cáo; người khác có ghi trong ngày nằm ở một dòng riêng.
- **Ai phải báo cáo**: owner chọn ở trang Tài khoản. Chỉ người được chọn bị nhắc khi chưa báo cáo và hiện trong bảng tuần, bảng Từng người của Thực địa, đầu bảng Theo người. Bảng tuần có thêm cột Báo cáo ngày; bấm vào tên để xem từng kết quả và việc đang trễ.
- **Team**: owner chia team, lọc mọi mục theo team, bảng tổng từng team.
- **Quy định làm việc**: owner sửa nội dung rồi ban hành, nhân sự chỉ thấy sau khi ban hành.
- Máy chủ: đã chạy `supabase/khach-lien-he.sql` (bảng `crm_contacts`, quyền ghi việc lớn), `supabase/nhac-push.sql` và triển khai `fw-push`.

Trang Điều hành: quản lý từ xa theo tuần, theo mã vùng trồng và theo khách.

- **Tuần này**: việc cần quản lý xử lý; bảng từng người (lên bước, việc xong, đúng hạn, đang trễ, ngày có ghi) và lịch người theo ngày, xem được các tuần trước, tuần sau.
- **Mã vùng trồng**: mỗi mã có bước, người phụ trách, ngày và việc kế tiếp, vướng gì, khoảng ngày dự kiến có mã nội địa. Quản lý xác nhận, sửa bước. Mã đã cấp lấy từ FarmBase.
- **Sales**: mỗi khách đang giữ có bước, ngày hẹn, giá trị dự kiến, nguồn, lịch sử liên hệ.
- **Ghi việc**: chọn mã hoặc khách, kết quả, vướng, lần tới; kèm ảnh, vị trí; hoàn tác trong 10 phút. Mã tự chuyển bước, tự vào bảng tuần.
- Nhắc việc trên điện thoại có thêm hẹn mã và khách đến hạn.
- Công việc đơn vị: việc Chờ quá 2 ngày hiện "Chờ lâu", không tự hủy nữa.
- Máy chủ: bảng `mvt_state`, `mvt_logs` (`supabase/tien-do-ma.sql`); khi mở chạy `supabase/dieu-hanh-mo.sql` và triển khai `fw-push`.

## 2.1.0 (28/12/2026)

Vùng đơn vị: số liệu tự lấy từ FarmBase, giao diện gọn hơn.

- **Tự cập nhật từ FarmBase mỗi giờ** qua API, không cần mở extension. Owner, quản lý bấm **Cập nhật ngay** để lấy liền. Lấy lỗi thì giữ số liệu cũ.
- **Mỗi vùng một dòng**: đang ở bước nào, còn thiếu gì, việc kế tiếp, người phụ trách. Vùng trễ hẹn ở trên cùng.
- **Thao tác ngay tại trang**: Ghi kết quả, thêm việc, đặt ngày kế tiếp; quản lý giao người phụ trách, xác nhận hoặc đổi bước. Bấm nhầm thì Hoàn tác.
- Sáu ô số để lọc nhanh: trễ hẹn, chưa có ngày, thiếu hồ sơ vùng, thiếu giấy tờ hộ và lô, đủ giấy tờ. Lọc thêm theo bước, người phụ trách, tổ chức.
- Bước ghi "tạm tính" là hệ thống đoán từ dữ liệu cũ, quản lý bấm **Đúng bước này** để xác nhận.
- Lịch, Bảng đầy đủ, xuất PDF và CSV giữ nguyên.

## 2.0.0 (27/12/2026)

Bản tinh gọn: chỉ còn các trang đang dùng.
- Giữ: nhóm **Đơn vị** (Vùng đơn vị, Công việc đơn vị, Kết quả tháng đơn vị, Khách đang giữ, Thực địa, Sự kiện công ty, Hướng dẫn đơn vị) và nhóm **Quản trị** (Tài khoản, Nhật ký, API đối tác).
- Bỏ khỏi ứng dụng các trang đã ẩn từ 24/12/2026: Tổng quan, Mục tiêu, Đối soát việc, Thu chi, Công việc (cũ), Kế hoạch, Lịch, Hỗ trợ, Báo cáo, Thống kê, Vùng trồng, Hồ sơ, Hợp đồng, Công ty và soạn báo cáo khách, Sales, Nhân sự, Liên hệ, Hướng dẫn cũ, FAQ. Bỏ ô "Menu hiển thị", các quyền Kế hoạch, Duyệt nghỉ, Thu chi, Đối soát, Mục tiêu trong form tài khoản, và ô nhập JSON từ bản cũ.
- **Không xóa dữ liệu**: mọi dữ liệu cũ (công việc cũ, hợp đồng, FAQ, hỗ trợ, lead, mục tiêu, thu chi…) vẫn nằm nguyên trên Supabase. Ứng dụng chỉ đọc các loại đang dùng (people, daily, events, leaves, claims, away, zones, units).
- Không đổi: `sales.html`, `thuc-dia.html`, `bao-cao.html` (link đã gửi khách), API đối tác, extension FarmBase, Edge Function.
- Bản đầy đủ có mọi tính năng cũ là tag `v1.10.0` (Releases). Cách chạy lại: README mục 2.2.
- `index.html` từ khoảng 772 KB còn khoảng 200 KB. Thêm `tools/anh-huong-dan/thu-trang.js` mở từng trang bằng dữ liệu mẫu, báo lỗi và cuộn ngang ở 390px.

## 1.10.0 (25/12/2026)

Thêm:
- Trang **Hướng dẫn đơn vị** (nhóm Đơn vị, luôn hiện với mọi tài khoản): Bắt đầu (một ngày làm việc, đăng nhập, đổi mật khẩu lần đầu, mở nhanh trên điện thoại), Từng trang (các bước có hình cho Vùng đơn vị, Công việc đơn vị, Kết quả tháng đơn vị, Khách đang giữ, Thực địa, Sự kiện công ty), Thao tác (15 việc hay làm, có ô tìm).
- Hướng dẫn nhanh ngay trên trang: nút **?** góc dưới các trang Đơn vị, chỉ từng nút bằng khung sáng kèm giải thích, Tiếp, Quay lại, Bỏ qua. Lần đầu mở một trang thì gợi ý xem (nhớ trên từng máy).
- Nút Hướng dẫn ở Vùng đơn vị, Công việc đơn vị, Kết quả tháng đơn vị mở đúng phần trong trang mới.
- Hình hướng dẫn chụp từ dữ liệu mẫu (`tools/anh-huong-dan/`), không có dữ liệu thật.

## 1.9.0 (24/12/2026)

Thêm:
- Công việc đơn vị: Báo cáo nhanh trong ngày. Sau 15h30 chưa báo cáo thì khung đỏ nhắc. Tick nhanh việc đã xong hôm nay, ghi hôm nay làm gì, cần hỗ trợ gì, mai dự kiến làm gì, mai làm ở đâu (tự điền sẵn việc xong, việc đến hạn mai). Lưu chung với Báo cáo cuối ngày.
- Nhắc việc qua thông báo điện thoại từ máy chủ, gửi cả khi đã đóng trang. Owner đặt lịch ở Thực địa › Giám sát › Nhắc việc, GPS: loại nhắc (việc hôm nay, nhắc báo cáo nếu chưa báo cáo, nhắc bắt đầu ngày, nội dung tự viết), giờ nhắc (nhiều giờ một ngày), ngày trong tuần, người nhận, nội dung. Owner xem ai đã bật thông báo, ai nhận, ai mở, gửi thử từng người.
- Owner chọn ai cần ghi vị trí 15 phút. Người không chọn chỉ lấy vị trí khi bắt đầu ngày, check-in, kết thúc ngày, không bị cảnh báo mất tín hiệu.

Sửa:
- Giám sát thực địa của quản lý (không phải owner) không còn lỗi khi không có hành trình.

## 1.8.0 (24/12/2026)

Thêm:
- Trang **Sự kiện công ty** (nhóm Đơn vị, luôn hiện): lịch sự kiện của công ty, lọc Sắp tới, Đã qua, Thiếu báo cáo.
- Sự kiện có thêm chủ đề, đối tác đồng hành, số người dự kiến; báo cáo có thêm mục đánh giá, rút kinh nghiệm.
- Checklist công việc theo giai đoạn (trước, tại, sau sự kiện), giao người làm, tích xong lưu ngay. Sự kiện mới tự có checklist mẫu.
- Tải nhiều ảnh một lần; ảnh lớn hơn 1,5 MB tự thu nhỏ trước khi tải (trước đây ảnh trên 3 MB bị từ chối).
- Dữ liệu dùng chung với sự kiện ở trang Lịch, không thêm bảng mới.

## 1.7.0 (24/12/2026)

Thêm:
- Tab Khách đang giữ trong nhóm Đơn vị: mọi tài khoản xem được ai đang follow khách hàng, lead, đối tác nào, ghi nhận doanh thu bán hàng hay thưởng giới thiệu, bảo lưu đến ngày nào, còn bao nhiêu ngày. Có số tổng, bảng theo từng người (bấm để lọc), lọc theo người, trạng thái bảo lưu, loại, loại ghi nhận, ô tìm tên. Ghi nhận, sửa, gia hạn ngay trên tab. Ô "Khách, lead, đối tác đang giữ" ở Kết quả tháng đơn vị bấm vào mở tab này.

## 1.6.0 (24/12/2026)

Thêm:
- Công việc đơn vị: khối Hôm nay ở đầu trang, gồm số việc hạn hôm nay, quá hạn, người đang thực địa, báo cáo hôm nay; danh sách việc hạn hôm nay, ai đang ở điểm nào (không hiện tọa độ), báo cáo mới. Thu gọn được, nhớ trên máy.
- Thực địa: check-in bổ sung từ nhật ký. Ở điểm vị trí máy tự ghi (hôm nay, hôm qua) có nút Check-in bổ sung, giờ và vị trí lấy theo điểm đó, ảnh chọn từ thư viện được. Quản lý thấy nhãn "Check-in bổ sung sau".
- Thực địa, DMS đợt 1: danh bạ điểm (tab Điểm, thêm điểm tại chỗ đứng, tự lấy địa chỉ); check-in tự chọn điểm gần nhất, chọn loại ghé (chào mới, chăm sóc, khảo sát vườn, thu hồ sơ, thu tiền), hẹn lần sau có ngày thì tự thêm việc nhắc; check-out tay hoặc tự khi rời điểm quá 300 m; Kết thúc ngày tự soạn sẵn báo cáo; quản lý xếp tuyến (bấm các điểm theo thứ tự ghé), giao việc chọn điểm trong danh bạ, thứ tự tuyến; KPI đúng tuyến, phút ở điểm, loại ghé.
- Đồng bộ thực địa với Công việc đơn vị: việc đang mở có khung Thực địa và nút Gửi đi thực địa; giao việc thực địa gắn được việc ở Công việc đơn vị. Check-in, ghi việc, check-out tại điểm tự thành báo cáo tiến độ của việc đó (ghi "báo cáo từ thực địa"); kết quả Xong chờ quản lý xác nhận.

## 1.5.0 (24/12/2026)

Thêm:
- Bản đồ thực địa có ghim rõ, dễ bấm. Bản đồ cả đội: ghim to có chữ viết tắt tên là vị trí mới nhất của từng người, ghim nhỏ theo loại (check-in, ghi việc, bắt đầu, kết thúc), viền đỏ là có cảnh báo.
- Bấm ghim hoặc chấm vị trí mở khung thông tin: người, giờ, việc, khoảng cách tới điểm giao, kết quả, ghi chú, địa chỉ, ảnh check-in, nút xem cả ngày của người đó.
- Trang từng người: bấm một dòng nhật ký thì bản đồ bay tới chỗ đó; điểm việc giao báo đã hay chưa check-in; nút ⤢ để xem hết; bản đồ cao hơn trên máy tính.

## 1.4.4 (24/12/2026)

Sửa:
- Mục Thực địa, sales trong trang quản lý hiện liền mạch như các mục khác: bỏ khung nhúng có thanh cuộn riêng và nút "Mở trang riêng", bảng và bản đồ dùng hết chiều rộng, khung giao việc, xem ảnh hiện đúng chỗ đang nhìn.

## 1.4.3 (24/12/2026)

Sửa:
- Trang thực địa: nhật ký của từng người (tab Giám sát) và Lịch sử hiện cả các điểm "Vị trí tự ghi" 15 phút, xen theo giờ với check-in, kèm địa chỉ. Trước đây các điểm này chỉ hiện trên bản đồ.
## 1.4.2 (24/12/2026)

Sửa:
- Đổi tên ba mục chính cho mọi doanh nghiệp, HTX: "Vùng FarmBase" thành "Vùng đơn vị", "Công việc FarmBase" thành "Công việc đơn vị", "Kết quả tháng FarmBase" thành "Kết quả tháng đơn vị" (menu, tiêu đề trang, nhật ký, hướng dẫn). Nhóm menu "FarmBase" thành "Đơn vị". Những chỗ nói về nền tảng FarmBase (kết nối API, token, extension, nhập từ FarmBase) giữ nguyên.
## 1.4.1 (24/12/2026)

Sửa:
- Trang thực địa: bản đồ, hành trình 15 phút, số km và địa chỉ của người khác chỉ owner xem được. Người được cấp xem thực địa vẫn thấy check-in, ảnh, đối chiếu việc (đúng điểm hay cách xa bao nhiêu). Máy chủ chặn đọc `fw_track` của người khác trừ owner.
## 1.4.0 (24/12/2026)

Thay đổi trang thực địa:
- Vị trí ghi đều 15 phút một lần khi đã bắt đầu ngày (trước đây theo quãng di chuyển), đỡ tốn pin và dữ liệu.
- Bản đồ có ô "Hiện đường đi" ở góc: nét đứt nối các điểm 15 phút (đường tương đối, không theo đường bộ); chấm nhỏ bấm vào xem giờ, địa chỉ.
- Đổi tọa độ ra địa chỉ (xã, huyện, tỉnh) miễn phí bằng OpenStreetMap, lưu đệm trên máy; hiện trong khung check-in và nhật ký.
## 1.3.0 (24/12/2026)

Thêm mới:
- Trang quản lý có mục "Thực địa, sales" (nhóm FarmBase): xem ngay tab Giám sát của trang thực địa, nút mở trang riêng.
- Phân quyền xem thực địa: owner tích từng tài khoản ở trang Tài khoản › "Xem Thực địa, sales". Người được tích mới thấy mục này, xem được hành trình, ảnh của mọi người và giao việc; máy chủ kiểm tra lại (hàm `fw_mgr`).
- Tab Giám sát có "Bản đồ cả đội" theo ngày: hành trình và check-in của mọi người trên một bản đồ, mỗi người một màu, bấm tên để xem chi tiết.

## 1.2.0 (24/12/2026)

Thêm mới:
- Quản lý nhiều doanh nghiệp trên cùng một hệ thống. Mỗi doanh nghiệp có dữ liệu và owner riêng, không xem được dữ liệu của nhau (bảng `orgs`, cột `org_id`, policy tách doanh nghiệp).
- Superadmin: bấm tên mình › "Doanh nghiệp (superadmin)" để thêm doanh nghiệp, tạo owner, đổi tên, khóa, mở khóa, vào xem từng doanh nghiệp.
- Thử kết nối FarmBase API (chỉ đọc, chỉ owner): ô "Kết nối FarmBase" ở trang Tài khoản, hàm `farmbase`.
- Doanh nghiệp mới dùng được Vùng FarmBase, Công việc, Kết quả tháng, Mục tiêu và tài khoản. Sales, thực địa, thu chi, Drive, tài liệu, API đối tác, Trace3 vẫn chỉ dành cho BVI.

Sửa:
- Bỏ mã bản dựng khỏi `index.html` (làm kiểm tra tự động báo đỏ mỗi khi ghép 2 PR). Bản dựng nay hiện theo giờ xuất bản; bước "Xác nhận xuất bản" so cả file `index.html`.

Không đổi: dữ liệu và cách dùng của BVI giữ nguyên.

## 1.1.0 (24/12/2026)

Thêm mới:
- Trang thực địa `thuc-dia.html` cho sales, nhân viên thực địa: bắt đầu, kết thúc ngày, check-in tại điểm bắt buộc ảnh (ảnh đóng dấu giờ, tọa độ), ghi việc nhanh, tự thêm việc. Mất mạng vẫn lưu trên máy, có mạng tự gửi.
- Ghi hành trình GPS khi trang đang mở; nhắc việc bằng thông báo khi trang đang mở hoặc chạy nền.
- Tab Giám sát (owner, quản lý): bảng từng người trong ngày, bản đồ hành trình, đối chiếu việc giao (đúng điểm, cách xa, thiếu ảnh, chưa check-in), cảnh báo ảnh cũ, mất tín hiệu; giao việc kèm địa điểm.
- Bảng Supabase riêng `fw_tasks`, `fw_logs`, `fw_track`, bucket riêng tư `thuc-dia`.

## 1.0.0 (24/12/2026)

Bản đầu tiên có đánh số phiên bản. Gồm toàn bộ tính năng đã xuất bản đến 11/12/2026 (vùng trồng, Vùng FarmBase, Công việc FarmBase, Kết quả tháng, sales, báo giá, thu chi, API đối tác, báo cáo khách, trang DaLa).

Thêm mới:
- Kiểm tra tự động (GitHub Actions) mỗi lần push và mỗi PR: dựng lại `index.html`, kiểm tra cú pháp, chạy kiểm thử, quét lộ khóa bí mật, kiểm tra Edge Function, kiểm tra script ngoài có mã toàn vẹn (SRI).
- Sau khi push lên `main`: tự kiểm tra GitHub Pages đã chạy đúng bản mới.
- Phiên bản hiện trong app, có báo "có bản mới, tải lại trang".
- Nhật ký lỗi giao diện: lỗi JavaScript trên máy người dùng tự gửi về (hàm `nhat-ky-loi`), owner xem trong trang Tài khoản.
- Script thư viện ngoài (supabase-js, jszip) có mã toàn vẹn SRI.
