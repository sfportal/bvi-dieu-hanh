# BVI Điều hành

Ứng dụng quản lý nội bộ của Công ty CP BVI. Bản 2 (tinh gọn) gồm: Điều hành, Vùng đơn vị, Công việc đơn vị, Kết quả tháng đơn vị, Khách đang giữ, Thực địa, Sự kiện công ty, Hướng dẫn đơn vị, và phần quản trị (tài khoản, nhật ký, API đối tác). Bản đầy đủ có thêm công việc cũ, lịch, hồ sơ, hợp đồng, nhân sự, thu chi, sales, báo cáo khách… là tag `v1.10.0` (mục 2.2).

| Thành phần | Địa chỉ |
|---|---|
| Ứng dụng | https://sfportal.github.io/bvi-dieu-hanh/ |
| Báo cáo công khai cho khách | https://sfportal.github.io/bvi-dieu-hanh/bao-cao.html?t=… |
| Hướng dẫn API cho đối tác | https://sfportal.github.io/bvi-dieu-hanh/api.html |
| Mã nguồn | https://github.com/sfportal/bvi-dieu-hanh (nhánh `main`) |
| Dữ liệu, đăng nhập | Supabase, project ref `pkckduidwfcncipwzdxa` |

Đẩy code lên nhánh `main` là GitHub Pages tự xuất bản lại sau khoảng 1 đến 2 phút. Không có bước build trên máy chủ: file `index.html` trong repo chính là file chạy.

---

## 1. Cho tài khoản Claude khác (hoặc người mới) cùng làm

### 1.1 Cấp quyền một lần

1. **GitHub**: owner repo vào *Settings › Collaborators* của `sfportal/bvi-dieu-hanh`, mời tài khoản GitHub của người mới với quyền **Write**.
2. **Claude kết nối GitHub**: người mới đăng nhập claude.ai bằng tài khoản Claude của họ, vào https://claude.ai/connect-github để nối GitHub. Nếu Claude chưa thấy repo, cài Claude GitHub App cho repo tại https://github.com/apps/claude/installations/select_target (chọn `sfportal`, chọn repo `bvi-dieu-hanh`).
3. **Supabase (chỉ khi cần sửa máy chủ, cơ sở dữ liệu)**: owner vào Supabase Dashboard › Organization › Team, mời email người mới. Người mới thêm connector Supabase trong claude.ai (*Settings › Connectors*) và đăng nhập bằng tài khoản đã được mời. Không có quyền này thì Claude vẫn sửa được giao diện web, chỉ không sửa được Edge Function và dữ liệu.

### 1.2 Bắt đầu một phiên làm việc

- **Claude Code trên web** (claude.ai/code): tạo phiên mới, chọn repo `sfportal/bvi-dieu-hanh`. Claude tự đọc `CLAUDE.md` và file này.
- **Claude Code trên máy**:
  ```bash
  git clone https://github.com/sfportal/bvi-dieu-hanh.git
  cd bvi-dieu-hanh
  claude
  ```
- Câu mở đầu gợi ý: *"Đọc README.md và CLAUDE.md. Sau đó: <việc cần làm>. Sửa trong tools/, chạy bash tools/check.sh, commit và push lên main."*

### 1.3 Quy tắc khi nhiều người cùng sửa

- Luôn `git pull origin main` trước khi sửa và trước khi push.
- Mỗi việc một commit nhỏ, thông điệp nói rõ đã đổi gì. Không `push --force` lên `main`.
- **Xung đột ở `index.html`**: đừng sửa tay. Giải quyết xung đột ở `tools/core.js`, `tools/source.html`, `tools/build.py`, rồi chạy lại `bash tools/check.sh` để dựng lại `index.html` và commit.
- Sửa Edge Function: sửa file trong `supabase/functions/<tên>/index.ts`, triển khai, rồi commit cùng lúc để repo luôn khớp với bản đang chạy.

---

## 2. Cấu trúc repo

```
index.html              Ứng dụng (file DỰNG RA, không sửa tay)
bao-cao.html            Trang báo cáo công khai cho khách (sửa trực tiếp)
api.html                Trang hướng dẫn API, MCP cho đối tác (sửa trực tiếp)
huong-dan/              Hướng dẫn cho nhân sự nằm trong app (#hd-don-vi); ba trang *-farmbase.html chỉ chuyển về đó. chay-sql.html: cho owner. PDF 05/11/2026 là bản trước 2.0, đã cũ
                        don-vi/: ảnh cho trang Hướng dẫn đơn vị (hd-ui.js), chụp lại bằng: node tools/anh-huong-dan/chup.js
hd-ui.js                Trang Hướng dẫn đơn vị (#hd-don-vi), hướng dẫn nhanh trên trang (nút ?); sửa nội dung ở GUIDES trong file này; ảnh bước i là don-vi/<id>-<i>.jpg, thêm bước thì thêm luồng chụp cùng id trong chup.js
tools/anh-huong-dan/    Supabase giả + dữ liệu mẫu (HTX Demo) để chụp ảnh hướng dẫn, không gọi máy chủ thật
VERSION, CHANGELOG.md   Phiên bản và nhật ký thay đổi (mục 2.0)
he-thong.js             Bắt lỗi giao diện, khung Hệ thống trong trang Tài khoản
.github/workflows/      Kiểm tra tự động, xác nhận xuất bản, phát hành phiên bản
tools/
  source.html           Bản gốc giao diện: toàn bộ màn hình, CSS, logic chính
  core.js               Lớp Supabase và các tính năng thêm sau: đăng nhập, tài khoản,
                        nhật ký, API đối tác, báo cáo cho khách, thu chi…
  build.py              Ghép source.html + core.js và áp các thay thế R(cũ, mới) -> ../index.html
  check.sh              Dựng lại index.html, kiểm tra cú pháp, kiểm thử, quét bảo mật (scan.py)
  sri.py, scan.py       Mã toàn vẹn script ngoài; quét khóa bí mật và SRI
supabase/
  functions/            Edge Function (Deno), mỗi thư mục một hàm
  *.sql                 SQL đã chạy cho các bảng phụ (tham khảo)
apps-script/Code.gs     Apps Script cầu nối Google Drive (dán vào script.google.com)
extension/farmbase-ho-so-tu-dong/  Extension Chrome kiểm tra hồ sơ vùng, chỉ còn dự phòng: số liệu đã tự lấy qua API FarmBase (mục 4.1)
```

### 2.0 Kiểm tra tự động, phiên bản, nhật ký lỗi

- **Kiểm tra (GitHub Actions, `.github/workflows/kiem-tra.yml`)**: chạy ở mọi lần push và mọi PR. Dựng lại `index.html` và báo lỗi nếu khác bản đã commit (tức là có người sửa tay `index.html` hoặc quên chạy `check.sh`), kiểm tra cú pháp, chạy kiểm thử, quét khóa bí mật và SRI (`tools/scan.py`), `deno check` từng Edge Function, dựng lại trang DaLa khi `dala-src/` đổi. Push lên `main` thì thêm bước "Xác nhận xuất bản": chờ GitHub Pages trả về đúng mã bản dựng vừa push (tối đa 13 phút). Xem kết quả ở tab Actions của repo.
- Nên bật ở *Settings › Branches* quy tắc cho `main`: bắt buộc qua PR và check "Dựng lại, kiểm thử, quét bảo mật" xanh, để bản lỗi không lên web.
- **Phiên bản**: file `VERSION` (dạng `1.2.3`) và `CHANGELOG.md`. `build.py` ghi `window.APP_VER` (từ `VERSION`) vào `index.html`; giờ xuất bản lấy từ GitHub Pages (Last-Modified), nên ghép nhiều PR không làm lệch `index.html`. Ghép xong vẫn phải chạy `bash tools/check.sh` và commit nếu `index.html` đổi. Xuất bản tính năng mới thì tăng số giữa, sửa lỗi tăng số cuối, thêm mục lên đầu `CHANGELOG.md` trong cùng commit. Khi `VERSION` đổi trên `main`, workflow `phat-hanh.yml` tự gắn tag `v<phiên bản>` và tạo bản phát hành. Người dùng xem phiên bản trong khung tài khoản (bấm tên mình); owner xem ở trang Tài khoản › Hệ thống, nút "Kiểm tra" báo trên web đã có bản mới hơn chưa.
- **Nhật ký lỗi giao diện**: `he-thong.js` (nạp trước mọi script) bắt lỗi JavaScript, promise bị từ chối, script không tải được, gửi về Edge Function `nhat-ky-loi` (tối đa 20 lỗi mỗi lần mở trang, bỏ lỗi mất mạng và lỗi tiện ích trình duyệt). Máy chủ che email, chuỗi số từ 9 chữ số, JWT, khóa; bỏ query trên đường dẫn; gộp lỗi trùng; lưu ở `app_secrets` khóa `errlog:YYYY-MM-DD` (tối đa 300 lỗi khác nhau mỗi ngày, giữ 30 ngày). Owner xem, xóa trong trang Tài khoản › Hệ thống. Lỗi máy chủ (Edge Function, cơ sở dữ liệu) xem ở Supabase Dashboard › Logs.
- **Script thư viện ngoài** phải có `integrity` (SRI). Thêm thư viện mới: tính mã như hướng dẫn đầu `tools/sri.py`, thêm vào bảng `SRI`; trang viết tay thì chạy `python3 tools/sri.py <file.html>`.

### 2.1 Sửa giao diện, thêm tính năng

1. Sửa `tools/core.js` (ưu tiên cho tính năng mới) hoặc `tools/source.html`.
2. Nếu cần chèn vào chỗ có sẵn trong `source.html` (thêm trang, thêm nút ở trang cũ), thêm một dòng `R('chuỗi cũ', 'chuỗi mới')` vào `tools/build.py`, **đặt trước** dòng ghi file cuối. `R` báo lỗi nếu chuỗi cũ không xuất hiện đúng 1 lần.
3. Chạy `bash tools/check.sh` (cần `python3` và `node`).
4. Thử: mở `index.html` bằng trình duyệt. Lưu ý trang dùng **dữ liệu thật** trên Supabase sau khi đăng nhập.
5. Commit cả `tools/*` và `index.html`, push.

Thêm một trang mới: thêm mã trang vào `NAV`, `VLAB` và `navOk` trong `source.html`, thêm route trong `build.py` (xem các dòng có `"api"` và `"thu-chi"` làm mẫu), viết `vTenTrang()` và `bindTenTrang(A)` trong `core.js`.

### 2.1a Hiệu năng (từ 2.8.0)

- Danh sách vùng FarmBase (`POST /api/fb`, ~100 KB, máy chủ ~1 giây) chỉ tải qua `window.fbView()` trong `tools/core.js`: dùng chung cho mọi trang, giữ 60 giây, tải trước khi đăng nhập xong. Ghi qua `fbPost` hoặc `fbView(true)` thì tải lại. Trang mới cần vùng FarmBase thì gọi hàm này, đừng tự `fetch`.
- Truy vấn Supabase chỉ chạy khi gọi `.then`/`await`; muốn gửi song song thì gom vào `Promise.all` hoặc gọi `.then(r=>r)` ngay.
- Policy RLS: bọc hàm vai trò trong `(select ...)` (`(select my_role())`, `(select auth.uid())`) để Postgres tính một lần mỗi truy vấn. Gọi hàm theo từng dòng như `job_can(id, …)` từng làm đọc 377 việc mất ~0,5 giây (xem `supabase/tang-toc-quyen.sql`).

### 2.2 Bản đầy đủ (1.10.0) và bản tinh gọn (2.0)

- Từ 2.0.0, `main` là **bản tinh gọn**: chỉ giữ mã các trang đang hiện. Các trang đã ẩn từ 24/12/2026 (Tổng quan, Mục tiêu, Đối soát việc, Thu chi, Công việc cũ, Kế hoạch, Lịch, Hỗ trợ, Báo cáo, Thống kê, Vùng trồng, Hồ sơ, Hợp đồng, Công ty và soạn báo cáo khách, Sales, Nhân sự, Liên hệ, Hướng dẫn cũ, FAQ) chỉ còn ở **bản đầy đủ**: tag `v1.10.0` (trang Releases của repo), commit `1ef04be`.
- **Dữ liệu không bị xóa**: mọi bảng và mọi loại `docs` cũ vẫn trên Supabase. Bản tinh gọn chỉ đọc các loại trong hằng `COLS` của `tools/core.js`. Edge Function, `sales.html`, `thuc-dia.html`, `bao-cao.html`, API, extension không đổi, nên vẫn dùng được dữ liệu cũ.
- Dùng lại một tính năng cũ: lấy mã từ tag (`git show v1.10.0:tools/source.html`, `git show v1.10.0:tools/core.js`, `git show v1.10.0:tools/build.py`), chép phần cần dùng (hàm `vTenTrang`, `bindTenTrang`, dòng `R(...)` liên quan) vào bản hiện tại, thêm vào `NAV`, `navOk`, route trong `build.py`, thêm loại dữ liệu vào `COLS` nếu cần, chạy `bash tools/check.sh`.
- Quay lại toàn bộ bản đầy đủ (khi thật cần): tạo nhánh từ `v1.10.0`, chép đè `index.html` và `tools/` của tag lên `main` qua PR. Dữ liệu vẫn còn nên mở ra thấy đủ như cũ.
- Kiểm tra nhanh mọi trang bằng dữ liệu mẫu: `node tools/anh-huong-dan/thu-trang.js` (báo lỗi JavaScript, cuộn ngang ở 390px).

---

## 3. Máy chủ (Supabase)

### 3.1 Bảng dữ liệu (schema `public`, đều bật RLS)

| Bảng | Nội dung |
|---|---|
| `docs` | Mọi dữ liệu nghiệp vụ dạng JSON: cột `col` (loại), `id`, `data`. Các loại `col` được phép: zones, people, tasks, contracts, daily, units, events, leaves, faqs, supports, contacts, claims, away, goals, goal_links, opp_notes (`supabase/viec-lon-ghi-chu.sql`; ràng buộc `docs_col_check`). Muốn thêm loại mới phải sửa ràng buộc này. |
| `profiles` | Tài khoản đăng nhập: `role` (owner, manager, staff, viewer), `person_id` (gắn nhân sự), `can_finance`, `active`. |
| `contract_fin` | Số tiền hợp đồng, chỉ owner và người có `can_finance` đọc được. |
| `app_secrets` | Khóa, giá trị. Không có policy nên chỉ Edge Function (service role) đọc ghi. Tiền tố khóa: `apikey:` khóa API (chỉ lưu sha256), `apiuse:` lượt dùng, `share:` bản báo cáo đã phát hành, `shareview:` lượt xem, `sharedraft:` bản nháp báo cáo, `exp:` phiếu thu chi. |
| `activity_log` | Nhật ký thao tác. Không ghi số tiền. |

Lead và sales lưu ở bảng riêng (file `supabase/sales.sql`, kiểm thử quyền `supabase/sales_test.sql`):

- `sales_leads`: lead, giai đoạn `stage` 0–7 (0 Cần tìm liên hệ … 6 Đã ký, 7 Không theo), `temp`, `fit`, `owner_id`, bước tiếp `next_*`. Cột `phones` tự chuẩn hóa từ các cột số điện thoại để chống trùng.
- `sales_acts`: mỗi lần gọi, Zalo, gặp, check-in (ảnh trong bucket riêng tư `sales`, đường dẫn `<uid>/<lead>/…`). Trigger cập nhật lại lead (lần chạm, giai đoạn, bước tiếp).
- `sales_claims`: cộng tác viên xin nhận lead đang ở kho chung, quản lý duyệt bằng RPC `sales_claim_decide`.
- RPC `sales_dup` (kiểm tra trùng khi thêm lead), `sales_claim`, `sales_people` (tên người cho trang sales).

Vai trò `ctv` (cộng tác viên) chỉ thấy lead của mình, không đọc được `docs`; đăng nhập app quản trị sẽ bị chuyển sang `sales.html`. Staff thấy mọi lead và tự nhận lead ở kho chung. Trang `sales.html` viết tay (không qua build), dùng chung logic `sales-core.js` với dashboard mục Sales (`#nhu-cau`, chỉ owner, manager, viewer). Nhập danh sách Excel: `python3 tools/sales_import.py`. Bản ghi `docs` loại `contacts` có `type = "lead"` là dữ liệu cũ, API không trả nữa. API gọi lead là `leads`.

Quyền ghi `docs`: owner, manager ghi mọi loại; staff ghi mọi loại trừ people, units, contracts; viewer chỉ đọc.

Quyền tính năng bật theo từng thành viên (từ 2.7.0 gom ở Tài khoản › **Quyền từng thành viên**, `vMenus` trong `tools/core.js`): Phải báo cáo (`sales_settings` key `reporters`), Xem Thực địa, sales (`fw_view`), Quản lý công việc (bảng `job_perms`), Ghi vị trí 15 phút (`fw_gps`, rỗng là mọi người). Thêm quyền mới theo người thì thêm cột vào `PERM_COLS` ở đó, không đặt ô bật tắt ở trang khác. Các cờ cũ trong `docs` loại people (`canPlan`, `canLeave`, `canExpense`, `canRecon`) chỉ dùng ở bản đầy đủ.

Link chia sẻ một việc (từ 2.9.0, nút Copy link ở trang chi tiết việc và khung sửa việc): `#viec-fb/viec/<mã>`. `route()` (dòng `R` trong `tools/build.py`) giữ phần sau vào `window.VJ_DEEP`, đưa thanh địa chỉ về `#viec-fb`; `JobsUI.mount` mở đúng việc. Không có link công khai: người mở phải đăng nhập, quyền xem do RLS `job_tasks` quyết định.

Tab **Nhật ký 14 ngày** ở Công việc đơn vị (từ 2.10.0) đọc qua hàm `job_feed` (`supabase/nhat-ky-14-ngay.sql`, security definer): mọi người dùng Công việc thấy nhật ký `job_logs` 14 ngày của mọi việc trong doanh nghiệp, trừ việc lớn giao cho owner (và việc con của nó) chỉ owner thấy. Gom theo ngày, người ở `JC.feedDays` (`jobs-core.js`).

Việc cha đã `done` nhưng còn việc con đang mở vẫn tính là đang mở ở Công việc đơn vị (`isLive` trong `jobs-ui.js`) và ở tiến độ việc lớn (`rows[].open` trong `DhCore.goal`). Báo cáo nhanh chỉ cho tick từng việc con của những việc này.

Menu (bản 2.0, từ 27/12/2026): ứng dụng chỉ còn nhóm **Đơn vị** (Vùng đơn vị, Công việc đơn vị, Kết quả tháng đơn vị, Khách đang giữ, Thực địa, Sự kiện công ty, Hướng dẫn đơn vị) và nhóm **Quản trị** (Tài khoản, Nhật ký, API đối tác; chỉ owner). Các trang cũ đã bỏ khỏi mã, không còn ô bật/tắt menu; key `ui_menus` trong `sales_settings` không còn dùng. Vào địa chỉ trang không còn sẽ được chuyển về trang đầu tiên được phép. Danh sách trang ở `NAV` trong `tools/source.html`, quyền từng trang ở `navOk`. Thêm trang mới: thêm vào `NAV`, `navOk`, route trong `build.py`. Bản đầy đủ có mọi trang cũ: xem mục 2.2.

*(Chỉ có ở bản đầy đủ 1.10.0)* Mục tiêu công ty (`#muc-tieu`, nhóm Tổng quan): chỉ owner và tài khoản **Quản lý** được owner cấp quyền (nút "Người được xem" trên trang, hoặc ô "Mục tiêu công ty" trong trang Tài khoản). Owner thêm, sửa, xóa mục tiêu (chỉ tiêu, kỳ, hạn, ưu tiên, trạng thái, giao cho quản lý nào); quản lý bấm "Ghi nhận, phân công" để ghi cách sắp xếp, rồi "+ Giao việc" tạo công việc gắn mục tiêu. Dữ liệu ở `app_secrets` khóa `goals:data`, danh sách người được xem ở `goals:access`, đọc ghi qua `POST /api/goals` (JWT, máy chủ kiểm tra quyền), nên nhân viên, chỉ xem và API đối tác không đọc được. Công việc chỉ lưu mã mục tiêu (`tasks.data.goal`), không lưu nội dung. Nhật ký chỉ ghi thao tác, không ghi nội dung mục tiêu.

### Trang Điều hành (`#dieu-hanh`, từ 2.1.0)

Giao diện `dh-ui.js`, logic `dh-core.js` (kiểm thử `tools/dh-core.test.js`), SQL `supabase/tien-do-ma.sql`.

Trang Công việc đơn vị gom thêm hẹn mã vùng trồng, hẹn khách, bước việc lớn: `DhCore.agenda` tính danh sách, `DhUI.openOne` mở khung ghi kết quả. Đây là hiện chung, không tạo bản ghi trong `job_tasks`, nên chưa tính vào Kết quả tháng.

Owner xem app như một nhân viên (`viewAs` trong `tools/core.js`): không đăng nhập thay, trang dựng theo hồ sơ người được chọn, mọi lệnh ghi bị chặn ở `vaClient` và `vaFetch`, dữ liệu đọc lọc lại theo RLS. Đổi RLS của `job_tasks`, `fw_logs`, `fw_tasks`, `crm_contacts`, `profiles` hoặc thêm hàm rpc chỉ đọc thì sửa `vaClient`, `VA_READ` cho khớp.

Từ 2.2.0, dữ liệu thêm trong `docs`: `goals` (việc lớn), `goal_links` (id là mã việc, trỏ tới việc lớn), `opp_notes` (ghi chú khách), và `claims.paid` (tiền đã thu, triệu đồng). `sales_settings`: `teams`, `rules`, `reporters` (ai phải báo cáo). SĐT, Zalo, email của khách nằm riêng ở bảng `crm_contacts` (`supabase/khach-lien-he.sql`, chỉ người giữ khách và quản lý đọc được); không ghi vào `docs` vì mọi nhân sự đọc được `docs`.

- `mvt_state`: tình trạng hiện tại mỗi vùng FarmBase (`stage` 0 Thu giấy tờ, 1 Dân ký, 2 Xuất nộp, 3 Chờ xã, 4 Chờ mã nội địa, 5 Chờ mã Trung Quốc, 6 Đã có mã; người phụ trách, ngày và việc kế tiếp, vướng). Trình duyệt không ghi trực tiếp. `mvt_logs`: mỗi lần ghi (`report`, mọi nhân sự, lên tối đa một bước, bắt buộc có ngày kế tiếp) hoặc quản lý sửa (`edit`); trigger `mvt_logs_bi` cập nhật `mvt_state`. `mvt_undo(id)`: tự hoàn tác trong 10 phút. Mã trên FarmBase thắng `stage` (đuôi `CHN` là đã có mã).
- Trang Khách đang giữ (`#khach-giu`) và mục Sales dùng chung thẻ khách `cCard` và form `ctForm` trong `dh-ui.js`; sửa một nơi là đổi cả hai.
- Cơ hội bán hàng dùng `docs` col `claims`, thêm `stage`, `nextOn`, `nextAct`, `value` (triệu đồng), `src`, `lost`, `hist`.
- Số ngày dự báo mỗi bước: `sales_settings` key `mvt_days` (`{d:[[nhanh,chậm],…]}`), owner sửa trên trang.

### Nhiều doanh nghiệp, superadmin

File `supabase/nhieu-doanh-nghiep.sql`. Bảng `orgs` (mã, tên, đang dùng hay khóa), `super_admins` (không có policy). Mỗi tài khoản thuộc một doanh nghiệp (`profiles.org_id`, mặc định `bvi`). Các bảng `docs`, `contract_fin`, `activity_log`, `job_tasks`, `job_logs`, `job_perms`, `kq_months`, `sales_settings` có cột `org_id` (mặc định là doanh nghiệp người gọi, hàm `org_default()`) và policy RESTRICTIVE `org_iso` (`org_id = my_org()`), nên không cần sửa policy cũ. Khóa chính `docs` là `(org_id, col, id)`, `kq_months` là `(org_id, month)`. Các bảng `sales_*` khác và tính năng chạy qua Edge Function (API đối tác, extension FarmBase, báo cáo khách, thu chi, Drive, tài liệu PIN, tự đánh giá, Trace3) **chỉ dùng cho BVI**; doanh nghiệp khác gọi sẽ nhận lỗi 403. Vùng đơn vị và Mục tiêu lưu `app_secrets` theo doanh nghiệp: BVI giữ khóa cũ, doanh nghiệp khác thêm tiền tố `org:<mã>:` (hàm SQL `org_key`, hàm `okey` trong `api`).

Superadmin (owner BVI) mở khung tài khoản › **Doanh nghiệp (superadmin)** (`org-ui.js`): thêm, sửa tên, khóa doanh nghiệp, tạo owner, "Vào doanh nghiệp" (hàm `admin-users` action `org_*` đổi `org_id` của chính superadmin rồi tải lại trang). Doanh nghiệp bị khóa thì mọi tài khoản trong đó mất quyền (trừ superadmin). Edge Function dùng service role phải tự lọc `org_id` và ghi `org_id` khi thêm nhật ký.

Storage: bucket `files` (công khai, tệp đính kèm thường), bucket `receipts` (riêng tư, ảnh chứng từ thu chi, chỉ xem qua link ký có hạn).

### 3.2 Edge Function

Tất cả đặt `verify_jwt = false` vì mỗi hàm tự kiểm tra đăng nhập và vai trò.

| Hàm | Việc | Secret cần |
|---|---|---|
| `admin-users` | Tạo, sửa, khóa tài khoản (chỉ owner) | không |
| `api` | API REST cho đối tác `/api/v1/...` (chỉ đọc, riêng `POST /api/v1/leads` nhận nhu cầu khách hàng với quyền `leads_write`, `POST /api/v1/farmbase-sync` nhận kết quả từ extension FarmBase với quyền `farmbase_sync`), quản lý khóa `/api/admin`, máy chủ MCP `/api/mcp` (có `bvi_list_leads`, `bvi_create_lead`) | không |
| `share` | Bản nháp, phát hành, thu hồi link báo cáo khách; trang công khai đọc bằng `GET ?t=` | không |
| `expense` | Thu chi: tải ảnh, tự đọc chứng từ, lưu, duyệt | `ANTHROPIC_API_KEY` (đọc ảnh tự động), `OCR_MODEL` (tùy chọn) |
| `tai-lieu` | Trang `tai-lieu.html`: xem tài liệu bằng mã PIN (ảnh từng trang, không có link file). PIN băm PBKDF2 ở `app_secrets` khóa `tailieu:pin`, danh sách tài liệu `tailieu:docs`, ảnh ở bucket riêng tư `tai-lieu`. Owner đổi PIN, ẩn hiện tài liệu trong trang Tài khoản. Sai PIN 8 lần trong 15 phút thì khóa IP 15 phút. Nạp tài liệu mới: chuyển PDF thành ảnh WebP, gọi `upload` và `docs_save` bằng JWT owner hoặc khóa tạm `tailieu:upkey` (băm sha256, có hạn) | không |
| `nhat-ky-loi` | Nhận lỗi giao diện từ trình duyệt (`report`, không cần đăng nhập), owner xem, xóa (`list`, `clear`). Xem mục 2.0 | không |
| `farmbase` | Thử tích hợp FarmBase GraphQL API (`api.farmbase.vn`), chỉ owner, **chỉ đọc**: chỉ gửi các câu query cố định (kiểm tra token `userGetMe`, danh sách vùng trồng `productionUnitList`, một vùng, tra theo mã). Ô "Kết nối FarmBase" ở trang Tài khoản. Token lấy từ secret `PAT_TOKEN`, nếu không có thì lấy token owner dán ở trang Tài khoản, lưu mã hóa AES-GCM ở `app_secrets` khóa `fbpat:enc` (khóa mã hóa dẫn xuất từ service role key, hoặc secret `FB_PAT_KEY` nếu đặt), không bao giờ trả về trình duyệt | `PAT_TOKEN` (tùy chọn) |
| `farmbase-sync` | Tự lấy vùng trồng từ FarmBase vào Vùng đơn vị mỗi giờ (phút 7, `supabase/farmbase-sync.sql`) hoặc khi owner, quản lý bấm "Cập nhật ngay". Chỉ đọc FarmBase. Xem mục 4.1 | `PAT_TOKEN` (token cá nhân FarmBase, chỉ đọc) |
| `fw-push` | Gửi nhắc việc Web Push theo lịch owner đặt; pg_cron gọi 15 phút một lần (mục Trang thực địa). Khoảng 2.900 lượt mỗi tháng, gói miễn phí Supabase có 500.000 | không (khóa VAPID ở `app_secrets`) |
| `drive` | Tải tệp lên Google Drive, đếm tệp hồ sơ qua Apps Script | `DRIVE_GAS_URL`, `DRIVE_GAS_TOKEN` |

Secret đặt ở Supabase Dashboard › Edge Functions › Secrets. **Không bao giờ ghi secret vào repo hay vào chat.**

Triển khai một hàm:
- Bằng Supabase CLI: `supabase functions deploy <tên> --project-ref pkckduidwfcncipwzdxa --no-verify-jwt`
- Hoặc qua connector Supabase trong Claude (công cụ deploy edge function), dán đúng nội dung file trong repo.

### 3.3 Thay đổi cơ sở dữ liệu

Tạo bảng, sửa ràng buộc, policy là thay đổi trên hệ thống thật: **phải được owner đồng ý trước**. Lưu câu SQL đã chạy vào `supabase/<tên>.sql`. Không tạo tài khoản bằng SQL, dùng trang Tài khoản (hàm `admin-users`).

### Trang thực địa (`thuc-dia.html`)

Trang viết tay (không qua build) cho sales, nhân viên thực địa dùng trên điện thoại. SQL: `supabase/thuc-dia.sql` (có lệnh gỡ bỏ ở cuối). Logic: `thuc-dia-core.js`, kiểm thử `tools/thuc-dia-core.test.js`.

- Bảng `fw_tasks` (việc giao kèm địa điểm, bán kính check-in), `fw_logs` (bắt đầu ngày, check-in, ghi việc, kết thúc ngày; chỉ thêm, không sửa xóa), `fw_track` (điểm GPS hành trình). Bucket riêng tư `thuc-dia`, đường dẫn `<uid>/<ngày>/…`.
- Quyền: owner, manager, staff, ctv dùng được; mỗi người chỉ đọc của mình; owner, manager đọc tất cả, giao việc. Nhân viên không sửa được việc quản lý giao (trạng thái đổi qua trigger khi check-in).
- Ghi trên máy trước (IndexedDB), có mạng tự gửi; ảnh đóng dấu giờ, tọa độ, tên người. Cờ tự gắn: ảnh cũ, không có vị trí, sai số lớn, gửi chậm.
- Hành trình chỉ ghi khi trang đang mở (giới hạn của trình duyệt). Owner chọn ai cần ghi vị trí 15 phút ở Giám sát › Nhắc việc, GPS (`sales_settings` key `fw_gps` {users}, rỗng là tất cả); người không chọn chỉ có vị trí lúc bắt đầu ngày, check-in, kết thúc ngày.
- Nhắc việc qua Web Push từ máy chủ (SQL `supabase/nhac-push.sql`, Edge Function `fw-push`, `verify_jwt = false`): owner đặt lịch ở Giám sát › Nhắc việc, GPS (`sales_settings` key `fw_notify` {rules:[{id,on,name,kind,times,days,users,text}]}; kind: `tasks` việc hôm nay, `report` nhắc báo cáo nếu chưa báo cáo, `start` nhắc bắt đầu ngày, `custom` tự viết). pg_cron `fw-push` gọi hàm 15 phút một lần (khóa `app_secrets` `fw_push_cron`), khóa VAPID ở `app_secrets` `vapid`. Máy nhân sự bật ở Thực địa › Hôm nay hoặc nút Bật nhắc việc ở Công việc đơn vị (`push_subs`, hàm `push_sub_save`); service worker `thuc-dia-sw.js` báo đã nhận, đã mở về hàm, ghi `notify_log` (owner xem ai nhận, ai mở 7 ngày). iPhone phải thêm trang ra màn hình chính.
- Công việc đơn vị có Báo cáo nhanh (nhắc đỏ sau 15h30): tick việc xong, hôm nay làm gì, cần hỗ trợ gì, mai làm gì, mai ở đâu; lưu vào `docs` col `daily` (id `<ngày>_<mã nhân sự>`) cùng chỗ với Báo cáo cuối ngày nên trang Báo cáo vẫn thấy.
- DMS (SQL `supabase/thuc-dia-dms.sql`, chạy sau các file trên; trang tự bật khi có bảng `fw_places`): danh bạ điểm `fw_places` (tab Điểm), check-in tự chọn điểm gần nhất trong 300 m, loại ghé, hẹn lần sau (tự tạo việc nhắc), check-out tay hoặc tự khi rời điểm quá 300 m (`fw_logs.kind = 'out'`), báo cáo cuối ngày tự soạn, xếp tuyến (`fw_tasks.seq`), KPI đúng tuyến, phút ở điểm. Check-in bổ sung từ điểm vị trí trong nhật ký (hôm nay, hôm qua), cờ `late`.
- Khách và kế hoạch: `thuc-dia-kh.js` (nạp sau `dh-core.js`). Khách là `docs` col `claims`, chung với Điều hành › Sales. Check-in, ghi liên hệ có chọn khách thì sau khi `fw_logs` gửi xong mới ghi bước, lịch hẹn vào khách bằng `DH.oppApply` và `doc_merge`; mỗi lần ghi có mã `hist[].ci` (= `fw_logs.client_id`) nên gửi lại không bị trùng. Vị trí khách ở `claims.geo`, không đưa vào `fw_places` vì ctv đọc được bảng đó.
- Mọi việc thực địa có một `job_tasks` (`jobLink`, trừ ctv): dòng kế hoạch chỉ tạo `job_tasks`, `fw_tasks` tạo khi check-in. Lần ghi không gắn khách, việc vào việc gom trong ngày (`daySend`, `note` = "Tự tạo từ check-in", id tính từ người và ngày nên gửi lại không trùng); việc gom ẩn khỏi trang này và Giám sát.
- `thuc-dia.html?as=<id>`: owner xem như một nhân sự (mở từ Chỉ xem như). `viewClient` lọc dữ liệu theo người đó, chặn mọi lệnh ghi; không lấy vị trí, không đụng IndexedDB và `localStorage` của máy.
- Hai chế độ trên điện thoại: thanh dưới của app có Đi thực địa, trang này có Về Điều hành; `localStorage` `bvi_mode` nhớ chế độ dùng lần cuối.
- Sửa file của trang này thì tăng `CACHE` trong `thuc-dia-sw.js`.
- Đồng bộ với Công việc đơn vị: `fw_tasks.job_id`. Ở Công việc đơn vị, việc đang mở có khung Thực địa, nút "Gửi đi thực địa" (hàm `fw_task_from_job`). Check-in, ghi việc, check-out ở việc có `job_id` tự thành `job_logs` báo cáo tiến độ (`diff.src = 'field'`, trigger `fw_logs_job`); kết quả Xong chỉ ghi đề nghị, quản lý xác nhận hoàn thành. Trang Công việc đơn vị có khối Hôm nay (hạn hôm nay, quá hạn, đang thực địa, báo cáo hôm nay).

---

## 4. Nghiệp vụ cần biết

Các bước mã vùng trồng (trường `step` của zones, từ 0 đến 8):

0 Mở quan hệ xã · 1 Gom dân, chốt hình thức · 2 Khảo sát từng lô · 3 Thu giấy tờ · 4 Tập huấn, ký hồ sơ · 5 Xã kiểm tra · 6 Nộp DVC, chờ mã nội địa · 7 Phía Trung Quốc bổ sung · 8 Mã GACC, duy trì

### 4.1 Số liệu vùng từ FarmBase

Nguồn chính là hàm `farmbase-sync` (API FarmBase, mỗi giờ). Extension chỉ còn dự phòng; hai nơi ghi chung `fbsync:units`, bản lấy sau thắng, nên không chạy song song.

Extension: một chiều, chỉ owner, `extension/farmbase-ho-so-tu-dong` đọc admin.farmbase.vn (12 tiêu chí đủ/thiếu của từng vùng), hiện trên trang báo cáo của extension. Owner dán khóa API (tạo ở trang API, mẫu "Extension FarmBase", quyền `farmbase_sync`), chọn vùng, bấm "Đồng bộ lên BVI".

- **Từ 27/12/2026 số liệu tự lấy qua API FarmBase** (hàm `farmbase-sync`), không cần mở extension. Cùng quy tắc đủ/thiếu và cùng nơi lưu với extension; extension vẫn dùng được làm dự phòng. Phạm vi: vùng đang hoạt động (ACTIVE) của mọi tổ chức trên FarmBase mà token đọc được; tổ chức mới, vùng mới tự hiện. Vùng chờ duyệt không lấy về. Danh sách tổ chức nằm ở `fbsync:last` › `counts.vendors`. Đọc được dưới 70% số vùng đang có hoặc lỗi nhiều phần thì không ghi, giữ số liệu cũ. Vùng FarmBase không còn trả về thì giữ lại và gắn nhãn "Không còn trên FarmBase". Kết quả lần chạy gần nhất ở `app_secrets` khóa `fbsync:api`; bản lưu trước khi chuyển ở `fbsync:units:truoc-api`. Tắt lịch: `select cron.unschedule('farmbase-sync');`. Thử không ghi: gọi với header `x-cron-key` và body `{"dry":true}`, hoặc `{"dry":"list"}` để chỉ xem tổ chức và số vùng theo trạng thái.
- Từ 24/11/2026 đồng bộ **không ghép** với Vùng trồng: máy chủ chỉ ghi danh sách Vùng đơn vị (`app_secrets` khóa `fbsync:units`), không sửa `zones`. Bản gửi có `ranAt` cũ hơn bản đang lưu thì bỏ qua. Dữ liệu `zones.data.fbId`, `zones.data.fbs` từ lần đồng bộ đầu vẫn còn, chưa xóa.
- `fbsync:last` chỉ giữ thông tin lần gửi gần nhất (`unmatched` luôn rỗng). Hàm ghép tay `fb_pair` còn trong `api/admin` nhưng không dùng.
- Trang Đối soát báo `zone_fb` khi ô F của Flycam, Kho bẫy lệch với FarmBase. Chi tiết hồ sơ vùng hiện dòng "FarmBase (extension)".
- Phạm vi lấy dữ liệu (trên trang báo cáo của extension, lịch tự động dùng chung): trạng thái vùng (chọn nhiều, mặc định Đang hoạt động), tổ chức (chọn nhiều, mặc định Song Toàn Phát, Quyết Tiến, Diệp Minh Anh, Yanning, 37, Greens, Hồng Thuận, Mai Anh Tuấn, so theo tên).
- Bộ lọc trên bảng cũng chọn nhiều doanh nghiệp, trạng thái. Nút "Đồng bộ N vùng sang BVI" gửi đúng các vùng đang lọc. Địa chỉ API và khóa đặt trong "Cài đặt API BVI".
- Kiểm tra nông hộ và lô (bật/tắt): nông hộ thiếu số CCCD, ảnh CCCD; lô thiếu ảnh sổ đỏ, số tờ, số thửa, số cây, diện tích; cảnh báo diện tích bằng 0 và trùng tờ + thửa trong cùng vùng. Chi tiết từng nông hộ, lô chỉ nằm trong extension; sang app chỉ gửi số đếm và mã lô trùng (không tên nông hộ, số CCCD, số tờ, số thửa).
- **Tổ chức FarmBase quản trị** (từ 2.6.0, chỉ owner): Tài khoản › "Tổ chức FarmBase quản trị" hoặc Vùng đơn vị › Thêm › Chọn tổ chức. Lưu ở `app_secrets` khóa `fbsync:orgs` (`{all, ids, names}`, theo doanh nghiệp qua `okey`), ghi qua `POST /api/fb` `{action:"orgs"}`. Chưa có hoặc `all` là mọi tổ chức. `/api/fb` chỉ trả vùng của tổ chức được chọn (so `vendorId` của vùng, rồi tên) và lọc `counts.vendors`; owner nhận thêm `orgList` (mọi tổ chức, số vùng, đã chọn chưa). Hàm `job_fb_units` lọc giống vậy (`supabase/fb-to-chuc.sql`). `farmbase-sync` vẫn lấy mọi tổ chức.
- Trang **Vùng đơn vị** (`#vung-fb`, owner và quản lý): mọi vùng đã đồng bộ, lưu ở `app_secrets` khóa `fbsync:units`, đọc qua `POST /api/fb` (JWT). Owner, quản lý nhập thêm ghi chú, ngày thu hoạch, ngày kết thúc vụ và **bước tiếp theo** (ngày, làm gì, kết quả cần đạt, đã xong) cho từng vùng (nút Sửa). Chế độ xem "Lịch" hiện các bước theo tháng (điện thoại: theo ngày), kèm mục trễ hạn và chưa có ngày; bấm một bước để sửa. Phần này lưu ở `app_secrets` khóa `fbsync:notes` (map id vùng FarmBase → `{harvest, seasonEnd, note, steps, prog, updatedAt}`), ghi qua `POST /api/fb` `{action:"note", id, data}`; máy chủ che chuỗi số từ 9 chữ số. Không dùng `docs` vì ràng buộc `docs_col_check` không có col riêng cho FarmBase. Đồng bộ không ghi đè phần này. Ô lọc "Thiếu gì" lọc theo từng mục (12 mục hồ sơ, file scan, từng lỗi nông hộ, lô), dùng chung với các ô số bấm được. Nút "Xuất PDF" mở bản in các vùng đang lọc: phần 1 tổng quan (ô số, bảng mỗi mục thiếu → số vùng → tên vùng), phần 2 chi tiết từng vùng (đủ hồ sơ chưa, thiếu gì) (tên nông hộ, mã lô, nhóm trùng, bước tiếp theo; không có số CCCD, số tờ, số thửa), người dùng chọn "Lưu thành PDF".
- Cột "Hồ sơ scan" chỉ lấy từ FarmBase qua extension (trường `scan`): Có, Chưa có, Chưa kiểm tra. `prog` (tiến độ nhập từ file của Trinh ngày 24/11/2026) vẫn nằm trong `fbsync:notes` nhưng app không hiện nữa.
- Extension 2.4.0 kiểm tra thư viện vùng (mọi nhóm, kể cả "Khác") có file tên chứa `scan_hoso` (bản scan hồ sơ đã có chữ ký dân và doanh nghiệp), gửi số file trong trường `scan` (-1 lỗi đọc, null chưa kiểm tra).
- Cài extension: Chrome › Tiện ích › Chế độ nhà phát triển › Tải tiện ích đã giải nén › chọn thư mục extension.
- Từ 2.5.0 manifest có `key` cố định nên ID extension luôn là `fljcbcpllohbmamllhknegagekhlocao`, dù giải nén ở thư mục nào. Cập nhật: giải nén đè vào thư mục cũ rồi bấm Tải lại, không gỡ ra; thiết lập và khóa API giữ nguyên. Thiết lập (lịch, phạm vi, bộ lọc, địa chỉ API, không có khóa) còn bản sao trong `chrome.storage.sync`, tự lấy lại khi cài lại. Trang báo cáo có "Sao lưu thiết lập" để tải file JSON và khôi phục (tùy chọn kèm khóa API).
- Từ 2.6.0 lịch tự động có thêm "Mỗi 30 phút", "Mỗi giờ" và ô "Tự đồng bộ sang BVI sau mỗi lần chạy" (gửi toàn bộ vùng trong phạm vi; máy chủ giữ nguyên vùng không đổi). Chạy theo phút thì chỉ báo khi có vùng đổi số mục thiếu hoặc lỗi. Hàm gửi dùng chung `FB.bviPush` trong `lib.js`.
- Từ 2.7.0 extension gửi thêm danh sách nông hộ, lô còn thiếu (tên nông hộ, mã lô, cờ thiếu, số cây, diện tích; không số CCCD, số tờ, số thửa) và nhóm lô trùng; bảng chi tiết trên app hiện ai thiếu gì, lô nào trùng. Chỉ owner, quản lý xem.
- Từ 2.8.0 "Lô: ảnh sổ đỏ" kiểm tra trường `legalImages.medias` của lô (mục "Ảnh sổ đỏ trang tờ thửa và lô đất" trên FarmBase), không còn dùng `cadastreImage`. "DN: GPKD" kiểm tra `businessLicenseImages.medias` có ảnh hay không. Cần đồng bộ lại để số liệu cập nhật.
- Từ 2.9.0 12 mục hồ sơ vùng không còn chỉ dựa vào kết quả "Kiểm tra hồ sơ" của FarmBase (`documentWarnings`, có thể cũ): địa chỉ, thị trường, tiêu chuẩn, nông dân đại diện, ảnh CCCD và GPKD doanh nghiệp đọc trực tiếp dữ liệu hiện tại; 5 nhóm ảnh vùng (bảng tên, flycam, kho thuốc, thu hoạch, bẫy côn trùng) đếm số ảnh trong thư viện vùng theo tên nhóm (`medias.content`/`tags`). Không nhận ra nhóm nào thì giữ kết quả của FarmBase. Đọc thư viện chấp nhận lỗi một phần; từ 2.9.1 nếu truy vấn đầy đủ lỗi thì đọc lại từng phần nhỏ (số ảnh, tên nhóm, nhãn, tên file) để một trường lỗi không làm mất cả thư viện; di chuột vào ô Scan hồ sơ trong báo cáo extension để xem các nhóm và lỗi.
- Từ 2.10.0 đọc thư viện vùng đúng cấu trúc FarmBase: `productionUnit.medias` là một media set gồm `medias` (mọi file) và `tags` = danh sách `{ name, mediaIds }`, `name` là mã nhóm GROWING_AREA (Vùng trồng = ảnh bảng tên), HARVEST_PROCESS (Quy trình thu hoạch), FLYCAM, INSECT_TRAP (Bẫy côn trùng), PESTICIDE_STORAGE (Kho thuốc). Nhóm có ít nhất 1 file thì mục đó đủ. File không thuộc nhóm nào là "Khác"; file scan hồ sơ chỉ tính ở nhóm Khác, tên chứa `scan_hoso`; từ 2.10.1 (và farmbase-sync từ app 2.6.1) chỉ cần tên có chữ `scan`, không phân biệt hoa thường (vd "Scan MVT Đồi núi lửa Cư Suê"). Các bản trước coi `medias` là danh sách nên báo "Lỗi đọc thư viện".

Lịch (`events`): `status` là draft (nháp, tự tạo từ công việc), plan (đã duyệt), done, cancel. Gắn vùng qua `zoneId`, `unitId` hoặc `taskIds`.

---

## 5. Bảo mật dữ liệu (bắt buộc)

- Không đưa CCCD, số sổ đỏ, số điện thoại nông hộ, chi phí nội bộ ra bất kỳ chỗ nào khách hay đối tác thấy (báo cáo khách, API, MCP, file xuất). API, báo cáo khách đều có lớp lọc che chuỗi số dài (`•••`); giữ nguyên lớp lọc này khi sửa.
- Số tiền chỉ hiện cho owner và tài khoản có quyền xem tài chính. Nhật ký không ghi số tiền.
- Mật khẩu (kể cả mật khẩu FarmBase của khách) không lưu trong hệ thống, gửi riêng qua Zalo.
- Không commit dữ liệu thật (bản sao lưu, ảnh hồ sơ, danh sách nông hộ) vào repo. Ảnh minh họa dùng dữ liệu mẫu.
- Khóa `sb_publishable_…` trong `index.html` là khóa công khai được phép; dữ liệu được bảo vệ bằng RLS. Khóa service role chỉ nằm trong Edge Function.

---

## 5. Trang quản lý công việc sự kiện DaLa (`/dala/`)

Trang công khai, **không cần đăng nhập**: https://sfportal.github.io/bvi-dieu-hanh/dala/ . Độc lập hoàn toàn với app điều hành: không dùng `index.html`, `docs`, tài khoản hay Edge Function nào.

- Chức năng: danh sách sự kiện, nhân sự tham gia và vai trò, phân công, cập nhật trạng thái và % tiến độ, nhật ký, tiến độ theo hạng mục và theo người, việc theo người, tải CSV. Nhân sự, công việc, sự kiện đều thêm, sửa, xóa được.
- Mã nguồn Astro ở `dala-src/`, dựng ra `dala/` (file tĩnh, commit cả hai):
  ```bash
  cd dala-src && npm install && npm run build
  ```
  Không sửa tay `dala/`. Kiểm thử ở chế độ thử (`?demo=1`, dữ liệu trong trình duyệt): xem đầu file `dala-src/tests/e2e.mjs`.
- Dữ liệu: bảng `dala_events`, `dala_people`, `dala_event_people`, `dala_tasks`, `dala_task_people`, `dala_task_logs` (SQL ở `supabase/dala_su_kien.sql`, dữ liệu mẫu sự kiện Ea Knuếc ở `supabase/dala_seed_ea_knuec.sql`). Vai trò `anon` được đọc, ghi, xóa **chỉ các bảng này**; trang gọi thẳng REST bằng khóa publishable.
- Mỗi lần sửa, xóa, bản cũ tự lưu vào `dala_history` (anon không đọc được). Khôi phục: owner xem `old_row` trong Supabase rồi chèn lại.
- Vì trang công khai, không ghi số điện thoại, email nhân sự.
- **Khách mời** (tab Khách mời): bảng `dala_guests` (họ tên, đơn vị, số điện thoại, chức vụ, nhóm, trạng thái mời, dự tiệc, người mời). Số điện thoại khách **hiện công khai** theo lựa chọn của Quý khách ngày 11/12/2026. Dán nhiều dòng từ Excel (Họ tên · Đơn vị · SĐT), tải CSV. SQL: `supabase/dala_khach_moi.sql`.
- **Thư viện ảnh, video** (tab Thư viện, và trong trang từng công việc): file ở bucket công khai `dala-media` (tối đa 50 MB/file, ảnh lớn tự thu nhỏ còn 2560px), thông tin ở `dala_media` (gắn sự kiện, tùy chọn gắn công việc). SQL: `supabase/dala_thu_vien.sql`.
- **Dự trù kinh phí** (tab Kinh phí): phần (`dala_budget_sections`) và hạng mục (`dala_budget_items`: đơn vị tính, số lượng, đơn giá, thực chi, người phụ trách). Thành tiền = số lượng × đơn giá, cộng theo phần và tổng; nhập tiền dạng 350.000, 350k, 7tr. Tải CSV. SQL: `supabase/dala_kinh_phi.sql`, khoản mẫu từ biên bản: `supabase/dala_kinh_phi_mau.sql`.
