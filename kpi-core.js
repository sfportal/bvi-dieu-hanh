// Tính thưởng, phát sinh tháng theo "Chính sách thưởng phạt dự kiến" (web-elearning-noi-bo/chinh-sach-thuong-phat.html).
// tinhThuNhap, THAM_SO_MAC_DINH, nv chép nguyên từ trang chính sách để số khớp nhau. Sửa chính sách thì chép lại ở đây.
// fbAuto, blockers: lấy việc đỏ, vàng, đúng hạn từ Công việc FarmBase. Chạy kiểm thử: node tools/kpi-core.test.js
(function (root) {
function tinhThuNhap(P, T, NS) {
  const r = (x) => Math.round(x);
  const r1k = (x) => Math.floor(x / 1000) * 1000; // phần chia làm tròn xuống nghìn đồng
  const f = (x) => Math.round(x).toLocaleString('vi-VN');
  const pc = (v) => String(v).replace('.', ',');
  const doanhThu = T.thuMVT + T.thuTXNG;
  const dsLoaiTru = NS.filter(n => n.khongTinhDSNhom).reduce((s, n) => s + n.banMVT + n.banTXNG, 0);
  const tenLoaiTru = NS.filter(n => n.khongTinhDSNhom).map(n => n.ten).join(', ') || 'không ai';
  const dsNhom = doanhThu - dsLoaiTru;                 // doanh số do nhóm làm ra (không tính Uy)
  const coThuongBanHang = doanhThu >= P.sanThuongBanHang; // dưới 100 tr: không có thưởng chung liên quan bán hàng
  const datKPI = dsNhom >= P.kpiNhom;
  const nhomMatKhieuNai = T.khieuNai >= P.nguongKhieuNai;
  const loiNhom = T.loiHoSoLon + T.loiCSKH; // lỗi hồ sơ lớn + lỗi chăm sóc khách hàng
  const nhomMatLoiHS = loiNhom >= P.nguongLoiNhom;
  const nhomDat = !nhomMatKhieuNai && !nhomMatLoiHS;
  // Các quỹ chia đều
  const quyMa = T.soMaNoiDia * P.thuongMa;
  const quyHD = coThuongBanHang ? T.thuMVT * P.quyMVT / 100 + T.thuTXNG * P.quyTXNG / 100 : 0;
  const quyKPI = (coThuongBanHang && datKPI) ? doanhThu * P.thuongVuotKPI / 100 : 0;
  const quySK = T.skNho * P.skNhoChung + T.skLon * P.skLonChung;
  const rows = NS.map(n => ({ n, caNhanDat: n.taskDo < P.nguongTaskDo, duoc: nhomDat && n.taskDo < P.nguongTaskDo }));
  const soDat = rows.filter(x => x.duoc).length;
  const mau = NS.length; // phần người bị loại luôn trả về công ty
  const chia = q => mau > 0 ? r1k(q / mau) : 0;
  const phanMa = chia(quyMa), phanHD = chia(quyHD), phanKPI = chia(quyKPI), phanSK = chia(quySK);
  // Quản lý
  const qlDatDK = T.tienDoTuanDat && T.treNhom <= P.nguongTre && datKPI;
  const qlList = rows.filter(x => x.n.quanLy && x.caNhanDat && nhomDat);
  const quyQLvuot = qlDatDK ? dsNhom * P.qlPhanTram / 100 : 0;
  const phanQLvuot = qlList.length ? r1k(quyQLvuot / qlList.length) : 0;
  // Marketing (nhóm marketing tự phân bổ; mặc định chia đều cho người phòng Marketing)
  const mktTiepCan = Math.min(T.khachMTSales * P.mktKhachMT, P.mktKhachMTTran);
  const quyMKT = T.skNho * P.skNhoMKT + T.skLon * P.skLonMKT + T.khachGuiHD * P.mktGuiHD + T.khachChotHD * P.mktChotHD + mktTiepCan;
  const mktList = NS.filter(n => n.phong === 'Marketing');
  const phanMKT = mktList.length ? r1k(quyMKT / mktList.length) : 0;

  const ketQua = rows.map(x => {
    const n = x.n;
    const d = x.duoc;
    const thuongMa = d ? phanMa : 0, quyChung = d ? phanHD : 0, vuotKPI = d ? phanKPI : 0, suKien = d ? phanSK : 0;
    const laQL = n.quanLy && x.caNhanDat && nhomDat;
    const qlVuot = laQL && qlDatDK ? phanQLvuot : 0;
    const thuongQL = n.quanLy ? P.qlCoDinh + qlVuot : 0; // 500k tiền quản lý luôn có, dù đạt hay không
    const thuongMKT = n.phong === 'Marketing' ? phanMKT : 0;
    const hhM = n.banMVT * P.hhMVT / 100, hhT = n.banTXNG * P.hhTXNG / 100, hoaHong = hhM + hhT;
    const gioiThieu = n.dsGioiThieu * P.hhGioiThieu / 100;
    const tienBuoi = Math.round((n.luongCanCu || 0) / P.ngayCongChuan / P.gioNgay * P.gioBuoi * P.heSoTangCa), tranBuoi = P.tranTangCaNgay * 2;
    const buoiTinh = Math.min(n.buoiTangCa, tranBuoi), vuotTran = n.buoiTangCa > tranBuoi;
    const tangCaTien = n.tangCaHinhThuc === 'tien' ? buoiTinh * tienBuoi : 0;
    const tangCaNghi = n.tangCaHinhThuc === 'nghi' ? buoiTinh * 0.5 : 0;
    const thuongChung = thuongMa + quyChung + vuotKPI + suKien;
    const rieng = thuongQL + thuongMKT + hoaHong + gioiThieu + tangCaTien;
    const tong = thuongChung + rieng;
    // KPI sales cá nhân
    const dsCaNhan = n.banMVT + n.banTXNG;
    const salesDat = n.phong === 'Sales' ? (n.soBaoGia >= P.salesBaoGia && dsCaNhan >= P.salesDSToiThieu) : null;
    const tt = []; let kkNote = '';
    const chk = (ten, gt, nguong, dat) => tt.push({ ten, gt, nguong, dat });
    chk('Task đỏ', n.taskDo, 'dưới ' + P.nguongTaskDo, n.taskDo < P.nguongTaskDo);
    const kiem = n.tySales > 0 && n.tySales < 100 && (n.phong === 'Sales' || n.phong === 'Thực địa');
    let kiemNote = '';
    if (kiem) {
      const w = n.tySales / 100, w2 = 1 - w, cap = v => Math.min(v, P.ttDiemTran / 100);
      const mBG = Math.ceil(P.salesBaoGia * w), mDS = Math.ceil(P.salesDSToiThieu * w / 1e6) * 1e6, mCG = Math.ceil(P.ttCuocGoi * w);
      const sBG = cap(n.soBaoGia / mBG), sDS = cap(dsCaNhan / mDS), sCG = cap(n.soCuocGoi / mCG);
      const dS = (sBG + sDS + sCG) / 3;
      const sNop = cap(n.tlDungHan / P.ttTDNop), sBC = cap(n.tlBaoCao / P.ttBaoCao);
      const dT = (sNop + sBC) / 2;
      const tong = dS * w + dT * w2;
      const p0 = v => Math.round(v * 100) + '%';
      chk('Điểm Sales (tỷ trọng ' + n.tySales + '%)', p0(dS), '≥ ' + P.ttDiemSan + '%', dS * 100 >= P.ttDiemSan);
      chk('Điểm Thực địa (tỷ trọng ' + (100 - n.tySales) + '%)', p0(dT), '≥ ' + P.ttDiemSan + '%', dT * 100 >= P.ttDiemSan);
      chk('Điểm tổng kiêm nhiệm', p0(tong), '≥ ' + P.ttDiemTong + '%', tong * 100 >= P.ttDiemTong - 1e-9);
      kiemNote = `Kiêm nhiệm ${n.tySales}% Sales / ${100 - n.tySales}% Thực địa. Mức Sales theo tỷ trọng: ${mBG} báo giá, ${f(mDS)} doanh số, ${mCG} cuộc gọi. Điểm Sales = trung bình (báo giá ${n.soBaoGia}/${mBG} = ${p0(sBG)}; doanh số ${f(dsCaNhan)}/${f(mDS)} = ${p0(sDS)}; cuộc gọi ${n.soCuocGoi}/${mCG} = ${p0(sCG)}) = ${p0(dS)}. Điểm Thực địa = trung bình (mã đúng hạn ${n.tlDungHan}%/${P.ttTDNop}% = ${p0(sNop)}; báo cáo ${n.tlBaoCao}%/${P.ttBaoCao}% = ${p0(sBC)}) = ${p0(dT)}. Mỗi chỉ số tối đa ${P.ttDiemTran}%. Điểm tổng = ${p0(dS)} × ${pc(w.toFixed(2))} + ${p0(dT)} × ${pc(w2.toFixed(2))} = ${p0(tong)}; đạt khi từ ${P.ttDiemTong}% và không mảng nào dưới ${P.ttDiemSan}%`;
    }
    if (n.phong === 'Sales' && !kiem) {
      chk('Báo giá', n.soBaoGia, '≥ ' + P.salesBaoGia, n.soBaoGia >= P.salesBaoGia);
      chk('Doanh số cá nhân', f(dsCaNhan), '≥ ' + f(P.salesDSToiThieu), dsCaNhan >= P.salesDSToiThieu);
      chk('Cuộc gọi, buổi gặp khách', n.soCuocGoi, '≥ ' + P.ttCuocGoi, n.soCuocGoi >= P.ttCuocGoi);
    }
    if (n.phong === 'Marketing') {
      const soSK = T.skNho + T.skLon;
      chk('Sự kiện (từ ' + P.skToiThieu + ' người)', soSK, '≥ ' + P.ttSuKien, soSK >= P.ttSuKien);
      chk('Sự kiện đủ ảnh, video', T.skDuAnhVideo + '/' + soSK, 'đủ mọi sự kiện', T.skDuAnhVideo >= soSK);
      kkNote = `Khuyến khích: khách hàng mục tiêu chuyển Sales ${T.khachMTSales}/${P.ttKhachMTKK} ${T.khachMTSales >= P.ttKhachMTKK ? '✔' : '(chưa đạt mức khuyến khích, không tính vào Đạt / Chưa đạt)'}`;
      chk('Đăng bài Facebook, website đúng lịch kế hoạch', T.tlDangDungLich + '%', '≥ ' + P.ttLichDang + '%', T.tlDangDungLich >= P.ttLichDang);
    }
    if (n.quanLy) {
      chk('Tuần đạt tiến độ', T.tuanDatTienDo + '/4', '≥ ' + P.ttTuanDat, T.tuanDatTienDo >= P.ttTuanDat);
      chk('Trễ tiến độ nhóm', pc(T.treNhom) + '%', '≤ ' + P.nguongTre + '%', T.treNhom <= P.nguongTre);
      chk('Doanh số nhóm', f(dsNhom), '≥ ' + f(P.sanThuongBanHang), dsNhom >= P.sanThuongBanHang);
      chk('Khiếu nại / lỗi nhóm', T.khieuNai + ' / ' + loiNhom, 'dưới ' + P.nguongKhieuNai + ' / dưới ' + P.nguongLoiNhom, T.khieuNai < P.nguongKhieuNai && loiNhom < P.nguongLoiNhom);
      chk('Họp nhóm có biên bản', T.hopNhom, '≥ ' + P.ttHopNhom, T.hopNhom >= P.ttHopNhom);
    }
    if (n.phong === 'Thực địa' && !kiem) {
      chk('Mã nộp hồ sơ đúng hạn', n.tlDungHan + '%', '≥ ' + P.ttTDNop + '%', n.tlDungHan >= P.ttTDNop);
      chk('Báo cáo ngày', n.tlBaoCao + '%', '≥ ' + P.ttBaoCao + '%', n.tlBaoCao >= P.ttBaoCao);
    }
    if (n.phong === 'Hồ sơ' || n.phong === 'Công nghệ') chk('Việc đúng deadline', n.tlDungHan + '%', '≥ ' + P.ttDungHan + '%', n.tlDungHan >= P.ttDungHan);
    const toiThieuDat = tt.every(c => c.dat), toiThieuThieu = tt.filter(c => !c.dat).map(c => c.ten);
    const g = [];
    if (d) {
      g.push(`Thưởng mã = (${T.soMaNoiDia} mã × ${f(P.thuongMa)}) / ${mau} người = ${f(thuongMa)}`);
      g.push(coThuongBanHang ? `Quỹ chung = (${f(T.thuMVT)} × ${pc(P.quyMVT)}% + ${f(T.thuTXNG)} × ${pc(P.quyTXNG)}%) / ${mau} người = ${f(quyHD)} / ${mau} = ${f(quyChung)}` : `Quỹ chung = 0 (doanh thu ${f(doanhThu)} dưới ${f(P.sanThuongBanHang)})`);
      g.push(quyKPI ? `Vượt KPI = (${f(doanhThu)} × ${pc(P.thuongVuotKPI)}%) / ${mau} người = ${f(quyKPI)} / ${mau} = ${f(vuotKPI)}` : `Vượt KPI = 0 (doanh số nhóm không tính ${tenLoaiTru} = ${f(dsNhom)}, cần từ ${f(P.kpiNhom)}${coThuongBanHang ? '' : '; doanh thu dưới ' + f(P.sanThuongBanHang)})`);
      if (quySK) g.push(`Sự kiện (phần chung) = (${T.skNho} × ${f(P.skNhoChung)} + ${T.skLon} × ${f(P.skLonChung)}) / ${mau} người = ${f(quySK)} / ${mau} = ${f(suKien)}`);
    } else g.push(`Thưởng chung = 0 (${!nhomDat ? 'nhóm vi phạm điều kiện chung' : n.taskDo + ' task đỏ, từ ' + P.nguongTaskDo + ' task đỏ là mất'})`);
    if (n.quanLy) g.push(qlVuot ? `Quản lý = ${f(P.qlCoDinh)} tiền quản lý cố định + (${f(dsNhom)} × ${pc(P.qlPhanTram)}%) / ${qlList.length} quản lý = ${f(P.qlCoDinh)} + ${f(qlVuot)} = ${f(thuongQL)}`
      : `Quản lý = ${f(P.qlCoDinh)} tiền quản lý cố định; phần ${pc(P.qlPhanTram)}% doanh số = 0 (cần: tiến độ tuần đạt ${T.tienDoTuanDat ? '✔' : '✘'}, trễ tiến độ nhóm ≤ ${pc(P.nguongTre)}% (${pc(T.treNhom)}%) ${T.treNhom <= P.nguongTre ? '✔' : '✘'}, doanh số nhóm ≥ ${f(P.kpiNhom)} (${f(dsNhom)}) ${datKPI ? '✔' : '✘'}${laQL ? '' : ', và bản thân đủ điều kiện thưởng chung'})`);
    if (thuongMKT) g.push(`Marketing = (${T.skNho} sự kiện ${P.skToiThieu}–${P.skNguong - 1} người × ${f(P.skNhoMKT)} + ${T.skLon} sự kiện ≥ ${P.skNguong} người × ${f(P.skLonMKT)} + ${T.khachGuiHD} khách gửi HĐ × ${f(P.mktGuiHD)} + ${T.khachChotHD} khách chốt × ${f(P.mktChotHD)} + min(${T.khachMTSales} khách mục tiêu chuyển Sales × ${f(P.mktKhachMT)}, ${f(P.mktKhachMTTran)})) / ${mktList.length} người = ${f(quyMKT)} / ${mktList.length} = ${f(thuongMKT)}. Lưu ý: quỹ marketing chia theo đầu việc; đại diện nhóm Marketing phân bổ cho các nhân sự hỗ trợ sự kiện`);
    if (hoaHong) g.push(`Hoa hồng = ${f(n.banMVT)} × ${pc(P.hhMVT)}% + ${f(n.banTXNG)} × ${pc(P.hhTXNG)}% = ${f(hoaHong)}`);
    if (gioiThieu) g.push(`Giới thiệu khách = ${f(n.dsGioiThieu)} (thực thu của khách đã giới thiệu, chốt trong ${P.baoLuuNgay} ngày bảo lưu) × ${pc(P.hhGioiThieu)}% = ${f(gioiThieu)}`);
    if (tangCaTien) g.push(`Tăng ca = ${buoiTinh} buổi × (lương ${f(n.luongCanCu)} / ${P.ngayCongChuan} ngày / ${P.gioNgay} giờ × ${P.gioBuoi} giờ × hệ số ${pc(P.heSoTangCa)} = ${f(tienBuoi)}/buổi) = ${f(tangCaTien)}`);
    if (vuotTran) g.push(`Tăng ca khai ${n.buoiTangCa} buổi, vượt trần ${P.tranTangCaNgay} ngày công: chỉ tính ${tranBuoi} buổi, phần vượt trao đổi riêng với quản lý`);
    if (tangCaNghi) g.push(`Tăng ca = ${buoiTinh} buổi × 0,5 ngày = ${pc(tangCaNghi)} ngày nghỉ bù`);
    if (n.doiDeadline > P.doiDeadlineToiDa) g.push(`Cảnh báo: đổi deadline ${n.doiDeadline} lần, vượt ${P.doiDeadlineToiDa} lần cho phép trong tháng (từ lần thứ ${P.doiDeadlineToiDa + 1} task tính theo deadline cũ)`);
    if (kkNote) g.push(kkNote);
    if (kiemNote) g.push(kiemNote);
    g.push(`Kết quả tối thiểu: ${tt.map(c => c.ten + ' ' + c.gt + ' (' + c.nguong + ') ' + (c.dat ? '✔' : '✘')).join('; ')} → ${toiThieuDat ? 'đạt' : 'chưa đạt'}`);
    if (false) g.push(`KPI Sales cá nhân: báo giá ${n.soBaoGia}/${P.salesBaoGia} ${n.soBaoGia >= P.salesBaoGia ? '✔' : '✘'}, doanh số ${f(dsCaNhan)}/${f(P.salesDSToiThieu)} ${dsCaNhan >= P.salesDSToiThieu ? '✔' : '✘'} → ${salesDat ? 'đạt' : 'chưa đạt tối thiểu'}`);
    g.push(`Tổng phát sinh (chịu thuế TNCN) = ${f(thuongChung)} (thưởng chung) + ${f(rieng)} (quản lý, marketing, hoa hồng, giới thiệu, tăng ca) = ${f(tong)}`);
    return { ten: n.ten, phong: n.phong, tySales: kiem ? n.tySales : 0, quanLy: n.quanLy, taskDo: n.taskDo, taskVang: n.taskVang, doiDeadline: n.doiDeadline, canhBaoDeadline: n.doiDeadline > P.doiDeadlineToiDa, caNhanDat: x.caNhanDat, duocThuongChung: d,
      thuongMa, quyChung, vuotKPI, suKien, thuongQL, thuongMKT, hoaHong: r(hoaHong), gioiThieu: r(gioiThieu),
      tangCaTien: r(tangCaTien), tangCaNghi, vuotTran, buoiVuot: Math.max(0, n.buoiTangCa - tranBuoi),
      thuongChung: r(thuongChung), rieng: r(rieng), congThem: r(thuongChung + rieng), tong: r(tong), salesDat, toiThieuDat, toiThieuThieu, toiThieu: tt, dsCaNhan, congThuc: g };
  });
  const sum = k => ketQua.reduce((s, x) => s + x[k], 0);
  const tongChiThuong = sum('congThem');
  const traVe = r(quyMa + quyHD + quyKPI + quySK) - sum('thuongMa') - sum('quyChung') - sum('vuotKPI') - sum('suKien');
  const tyLe = doanhThu > 0 ? tongChiThuong / doanhThu * 100 : 0;
  // Biên tối đa: mọi điều kiện đều đạt, mọi hợp đồng đều có người bán và người giới thiệu, tăng ca đủ trần
  const bienTyLeMVT = P.quyMVT + P.hhMVT + P.thuongVuotKPI + P.qlPhanTram + P.hhGioiThieu;
  const bienTyLeTXNG = P.quyTXNG + P.hhTXNG + P.thuongVuotKPI + P.qlPhanTram + P.hhGioiThieu;
  const soQL = NS.filter(n => n.quanLy).length;
  const coDinhToiDa = quyMa + quySK + quyMKT + soQL * P.qlCoDinh + NS.reduce((a, n) => a + Math.round((n.luongCanCu || 0) / P.ngayCongChuan / P.gioNgay * P.gioBuoi * P.heSoTangCa), 0) * P.tranTangCaNgay * 2;
  // Tháng này: tôn trọng sàn 100 tr và KPI (giả định toàn bộ doanh thu do nhóm làm ra)
  const coQuy = doanhThu >= P.sanThuongBanHang, coKPI = coQuy && doanhThu >= P.kpiNhom;
  const tlM = P.hhMVT + P.hhGioiThieu + (coQuy ? P.quyMVT : 0) + (coKPI ? P.thuongVuotKPI + P.qlPhanTram : 0);
  const tlT = P.hhTXNG + P.hhGioiThieu + (coQuy ? P.quyTXNG : 0) + (coKPI ? P.thuongVuotKPI + P.qlPhanTram : 0);
  const bienThangNay = T.thuMVT * tlM / 100 + T.thuTXNG * tlT / 100 + coDinhToiDa;
  const bienThangNayTL = doanhThu > 0 ? bienThangNay / doanhThu * 100 : 0;
  const congThucChung = [
    `Doanh thu công ty = ${f(T.thuMVT)} (MVT) + ${f(T.thuTXNG)} (TXNG) = ${f(doanhThu)}; mục tiêu công ty ${f(T.mucTieuCongTy)} (đạt ${pc((doanhThu / T.mucTieuCongTy * 100).toFixed(0))}%)`,
    `Doanh số nhóm (không tính ${tenLoaiTru}) = ${f(doanhThu)} − ${f(dsLoaiTru)} = ${f(dsNhom)} → ${datKPI ? 'đạt' : 'chưa đạt'} KPI ${f(P.kpiNhom)}`,
    `Sàn thưởng bán hàng: doanh thu ${f(doanhThu)} ${coThuongBanHang ? '≥' : '<'} ${f(P.sanThuongBanHang)} → ${coThuongBanHang ? 'có' : 'không có'} quỹ chung 3%/10% và thưởng vượt KPI`,
    `Điều kiện nhóm: khiếu nại ${T.khieuNai} (mất khi ≥ ${P.nguongKhieuNai}); lỗi nhóm = ${T.loiHoSoLon} lỗi hồ sơ lớn + ${T.loiCSKH} lỗi chăm sóc khách = ${loiNhom} (mất khi ≥ ${P.nguongLoiNhom}) → ${nhomDat ? 'đạt' : 'không đạt, cả nhóm mất thưởng chung'}`,
    `Quỹ thưởng mã = ${T.soMaNoiDia} × ${f(P.thuongMa)} = ${f(quyMa)} → ${f(phanMa)}/người`,
    `Quỹ chung = ${coThuongBanHang ? `${f(T.thuMVT)} × ${pc(P.quyMVT)}% + ${f(T.thuTXNG)} × ${pc(P.quyTXNG)}% = ${f(quyHD)}` : '0'} → ${f(phanHD)}/người`,
    `Thưởng vượt KPI = ${quyKPI ? `${f(doanhThu)} × ${pc(P.thuongVuotKPI)}% = ${f(quyKPI)}` : '0'} → ${f(phanKPI)}/người`,
    `Sự kiện (phần chung) = ${T.skNho} × ${f(P.skNhoChung)} + ${T.skLon} × ${f(P.skLonChung)} = ${f(quySK)} → ${f(phanSK)}/người (chia đều ${mau} người)`,
    `Quỹ marketing = ${f(quyMKT)} (sự kiện ${f(T.skNho * P.skNhoMKT + T.skLon * P.skLonMKT)} + khách gửi HĐ ${f(T.khachGuiHD * P.mktGuiHD)} + khách chốt ${f(T.khachChotHD * P.mktChotHD)} + khách mục tiêu chuyển Sales ${f(mktTiepCan)}) → chia theo đầu việc, đại diện nhóm Marketing phân bổ (bảng tính tạm chia cho ${mktList.length} người phòng Marketing)`,
    `Quản lý: ${f(P.qlCoDinh)}/quản lý tiền quản lý cố định (luôn có); ${qlDatDK ? `đạt điều kiện → thêm ${f(dsNhom)} × ${pc(P.qlPhanTram)}% = ${f(quyQLvuot)} chia ${qlList.length} quản lý` : 'phần ' + pc(P.qlPhanTram) + '% doanh số chưa đạt điều kiện (tiến độ tuần, trễ nhóm ≤ ' + pc(P.nguongTre) + '%, doanh số nhóm ≥ ' + f(P.kpiNhom) + ')'}`,
    `Người bị loại (từ ${P.nguongTaskDo} task đỏ): ${ketQua.filter(x => !x.caNhanDat).map(x => x.ten).join(', ') || 'không có'}. Phần trả về công ty (người bị loại, số lẻ) = ${f(traVe)}`,
    `Tổng phát sinh / doanh thu = ${f(tongChiThuong)} / ${f(doanhThu)} = ${pc(tyLe.toFixed(1))}%`,
    `Biên tối đa theo tỷ lệ: MVT ${pc(bienTyLeMVT)}% (quỹ ${pc(P.quyMVT)} + hoa hồng ${pc(P.hhMVT)} + vượt KPI ${pc(P.thuongVuotKPI)} + quản lý ${pc(P.qlPhanTram)} + giới thiệu ${pc(P.hhGioiThieu)}), TXNG ${pc(bienTyLeTXNG)}%`,
    `Biên tối đa tháng này (mọi điều kiện đạt, ở mức doanh thu này) = ${f(T.thuMVT)} × ${pc(tlM)}% + ${f(T.thuTXNG)} × ${pc(tlT)}% + khoản theo số lượng ${f(coDinhToiDa)} (thưởng mã, sự kiện, marketing, tiền quản lý, tăng ca đủ trần) = ${f(bienThangNay)} → ${pc(bienThangNayTL.toFixed(1))}% doanh thu`
  ];
  const vnd = v => f(v) + ' đ', ok = b => b ? 'Đạt' : 'Chưa đạt';
  const salesNS = ketQua.filter(x => x.phong === 'Sales');
  const tongHop = [
    { nhom: 'Doanh thu và KPI', muc: [
      ['Doanh thu công ty (MVT + TXNG)', vnd(doanhThu)], ['Thực thu MVT / TXNG', vnd(T.thuMVT) + ' / ' + vnd(T.thuTXNG)],
      ['So với mục tiêu ' + f(T.mucTieuCongTy), pc((doanhThu / T.mucTieuCongTy * 100).toFixed(0)) + '%'],
      ['Doanh số do ' + tenLoaiTru + ' tự bán (không tính KPI nhóm)', vnd(dsLoaiTru)],
      ['Doanh số nhóm', vnd(dsNhom)], ['KPI nhóm ' + f(P.kpiNhom), ok(datKPI)],
      ['Sàn thưởng bán hàng ' + f(P.sanThuongBanHang), coThuongBanHang ? 'Trên sàn' : 'Dưới sàn'] ] },
    { nhom: 'Vận hành và điều kiện', muc: [
      ['Mã nội địa được cấp', T.soMaNoiDia + ' mã'], ['Tổng task đỏ / task vàng', NS.reduce((a, n) => a + n.taskDo, 0) + ' / ' + NS.reduce((a, n) => a + n.taskVang, 0)],
      ['Người mất thưởng chung vì task đỏ', ketQua.filter(x => !x.caNhanDat).map(x => x.ten).join(', ') || 'Không'],
      ['Người chưa đạt kết quả tối thiểu', ketQua.filter(x => !x.toiThieuDat).map(x => x.ten + ' (' + x.toiThieuThieu.join(', ') + ')').join('; ') || 'Không'],
      ['Người đổi deadline quá ' + P.doiDeadlineToiDa + ' lần', ketQua.filter(x => x.canhBaoDeadline).map(x => x.ten).join(', ') || 'Không'],
      ['Lỗi nhóm (hồ sơ + chăm sóc khách)', loiNhom + ' / ' + P.nguongLoiNhom + ' (' + T.loiHoSoLon + ' + ' + T.loiCSKH + ')'],
      ['Khiếu nại khách', T.khieuNai + ' / ' + P.nguongKhieuNai], ['Điều kiện nhóm', nhomDat ? 'Đạt' : 'Mất thưởng chung'],
      ['Tiến độ tuần / trễ tiến độ nhóm', (T.tienDoTuanDat ? 'Đạt' : 'Chưa đạt') + ' / ' + pc(T.treNhom) + '%'] ] },
    { nhom: 'Khách hàng và Sales', muc: [
      ['Khách ký hợp đồng trong tháng', (T.soKhachKy || 0) + ' khách'], ['Báo giá gửi khách (Sales)', salesNS.map(x => x.ten + ' ' + (NS.find(n => n.ten === x.ten).soBaoGia)).join(', ') || '–'],
      ['Sales đạt KPI tối thiểu (' + P.salesBaoGia + ' báo giá, ' + f(P.salesDSToiThieu) + ', ' + P.ttCuocGoi + ' cuộc gọi)', salesNS.map(x => x.ten + ': ' + ok(x.toiThieuDat)).join(', ') || '–'],
      ['Doanh số có người giới thiệu', vnd(NS.reduce((a, n) => a + n.dsGioiThieu, 0))],
      ['Hoa hồng bán hàng / giới thiệu', vnd(sum('hoaHong')) + ' / ' + vnd(sum('gioiThieu'))] ] },
    { nhom: 'Marketing', muc: [
      ['Sự kiện ' + P.skToiThieu + '–' + (P.skNguong - 1) + ' người / từ ' + P.skNguong + ' người (giới thiệu, bán dịch vụ)', T.skNho + ' / ' + T.skLon],
      ['Khách đến khâu gửi hợp đồng / chốt', T.khachGuiHD + ' / ' + T.khachChotHD], ['Khách hàng mục tiêu chuyển Sales liên hệ được', T.khachMTSales + ' khách (khuyến khích từ ' + P.ttKhachMTKK + '; thưởng ' + vnd(mktTiepCan) + ')'],
      ['Thưởng sự kiện chung (chia đều)', vnd(quySK)], ['Quỹ marketing', vnd(quyMKT)] ] },
    { nhom: 'Quỹ thưởng chung (chia đều ' + mau + ' người)', muc: [
      ['Thưởng mã', vnd(quyMa) + ' → ' + vnd(phanMa) + '/người'], ['Quỹ chung 3% / 10%', vnd(quyHD) + ' → ' + vnd(phanHD) + '/người'],
      ['Vượt KPI', vnd(quyKPI) + ' → ' + vnd(phanKPI) + '/người'], ['Sự kiện', vnd(quySK) + ' → ' + vnd(phanSK) + '/người'],
      ['Tiền quản lý và thưởng quản lý', vnd(sum('thuongQL'))], ['Trả về công ty', vnd(traVe)] ] },
    { nhom: 'Phát sinh so với doanh thu', muc: [
      ['Tổng phát sinh (chịu thuế TNCN)', vnd(tongChiThuong)], ['Phát sinh / doanh thu', pc(tyLe.toFixed(1)) + '%'],
      ['Biên tối đa theo tỷ lệ (MVT / TXNG)', pc(bienTyLeMVT) + '% / ' + pc(bienTyLeTXNG) + '%'],
      ['Biên tối đa tháng này', vnd(bienThangNay) + ' (' + pc(bienThangNayTL.toFixed(1)) + '%)'],
      ['Ngày nghỉ bù từ tăng ca', pc(sum('tangCaNghi')) + ' ngày'] ] }
  ];
  return { tongHop, ketQua, doanhThu, dsNhom, datKPI, coThuongBanHang, nhomDat, quyMa: r(quyMa), quyHD: r(quyHD), quyKPI: r(quyKPI), quySK: r(quySK),
    quyMKT: r(quyMKT), quyQL: sum('thuongQL'), bienTyLeMVT, bienTyLeTXNG, bienThangNay: r(bienThangNay), bienThangNayTL,
    tongChiThuong, tongThuNhap: sum('tong'), traVe, tyLe, congThucChung, qlDatDK };
}
const THAM_SO_MAC_DINH = { heSoTangCa: 1, ngayCongChuan: 26, gioNgay: 8, gioBuoi: 4, thuongMa: 300000, quyMVT: 3, quyTXNG: 10,
  kpiNhom: 200000000, sanThuongBanHang: 100000000, thuongVuotKPI: 2,
  chiaLaiPhanBiLoai: false, nguongTre: 20, nguongTaskDo: 5, doiDeadlineToiDa: 3, nguongKhieuNai: 3, nguongLoiNhom: 5,
  qlCoDinh: 500000, qlPhanTram: 0.5,
  skToiThieu: 20, skNguong: 50, skNhoChung: 100000, skLonChung: 300000, skNhoMKT: 200000, skLonMKT: 500000,
  mktGuiHD: 20000, mktChotHD: 100000, mktKhachMT: 10000, mktKhachMTTran: 2000000,
  salesBaoGia: 10, salesDSToiThieu: 24000000,
  ttCuocGoi: 40, ttSuKien: 2, ttLichDang: 100, ttKhachMTKK: 30, ttAnh: 20, ttTuanDat: 3, ttHopNhom: 4, ttTDNop: 80, ttBaoCao: 90, ttDungHan: 90, ttDiemTong: 100, ttDiemSan: 60, ttDiemTran: 120,
  hhMVT: 1.5, hhTXNG: 5, hhGioiThieu: 0.5, baoLuuNgay: 30, tranTangCaNgay: 2 };
function nv(ten, phong, quanLy, o) {
  return Object.assign({ ten, phong, quanLy, khongTinhDSNhom: false, taskDo: 0, taskVang: 0, doiDeadline: 0, banMVT: 0, banTXNG: 0, dsGioiThieu: 0,
    soBaoGia: 0, soCuocGoi: 0, tySales: 0, tlDungHan: 100, tlBaoCao: 100, luongCanCu: 7800000, buoiTangCa: 0, tangCaHinhThuc: 'tien' }, o || {});
}

// ---------- số liệu tự động từ Công việc FarmBase ----------
const vnDate = (iso) => iso ? new Date(Date.parse(iso) + 7 * 3600e3).toISOString().slice(0, 10) : "";
const monthEnd = (m) => { const [y, mo] = m.split("-").map(Number); return m + "-" + String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, "0"); };
// tasks: việc lớn (job_board). Trả về theo người: taskDo, taskVang, đúng hạn, hủy; và trễ nhóm (%)
function fbAuto(tasks, month, now, JC) {
  const from = month + "-01", to = monthEnd(month), cur = JC.vnToday(now).slice(0, 7) === month, by = {};
  const g = (id) => by[id] || (by[id] = { taskDo: 0, taskVang: 0, open: 0, rel: 0, doneOn: 0, doneLate: 0, cancel: 0, tlDungHan: 100 });
  (tasks || []).filter(t => !t.parent_id && t.assignee_id).forEach(t => {
    const s = JC.state(t, now), p = g(t.assignee_id), dIn = !!t.done_at && vnDate(t.done_at) >= from && vnDate(t.done_at) <= to;
    if (s.k === "cancel") { const d = vnDate(t.done_at || t.created_at); if ((t.auto_cancel || t.status === "new") && d >= from && d <= to) p.cancel++; return; }
    const open = JC.isOpen(t), dueIn = !!t.due_on && t.due_on >= from && t.due_on <= to;
    const rel = dueIn || (dIn && t.status === "done") || (cur && open && (!t.due_on || t.due_on < from));
    if (cur && open) p.open++;
    if (!rel) return;
    p.rel++;
    if (t.late || s.k === "red" || s.k === "donelate") p.taskDo++;
    else if (s.k === "yellow") p.taskVang++;
    if (dIn && t.status === "done") { if (t.late) p.doneLate++; else p.doneOn++; }
  });
  let rel = 0, red = 0;
  Object.values(by).forEach(p => { rel += p.rel; red += p.taskDo; const d = p.doneOn + p.doneLate; p.tlDungHan = d ? Math.round(p.doneOn * 100 / d) : 100; });
  return { by, treNhom: rel ? Math.round(red * 1000 / rel) / 10 : 0, rel, red };
}
// việc đang vướng (đỏ trước, vàng sau), theo người
function blockers(tasks, now, JC) {
  const out = {};
  (tasks || []).filter(t => !t.parent_id && t.assignee_id && JC.isOpen(t)).forEach(t => { const s = JC.state(t, now);
    if (s.k === "red" || s.k === "yellow") (out[t.assignee_id] = out[t.assignee_id] || []).push({ t, s }); });
  Object.values(out).forEach(L => L.sort((a, b) => (a.s.k === "red" ? 0 : 1) - (b.s.k === "red" ? 0 : 1) || String(a.t.due_on || "").localeCompare(String(b.t.due_on || ""))));
  return out;
}
const KC = { tinhThuNhap, THAM_SO_MAC_DINH, nv, fbAuto, blockers, vnDate, monthEnd };
if (typeof module !== "undefined") module.exports = KC; else root.KC = KC;
})(typeof window !== "undefined" ? window : this);
