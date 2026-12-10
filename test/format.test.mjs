/** format.test.mjs — hàm thuần giao diện GT2.   Chạy: node test/format.test.mjs */
import * as F from '../src/utils/format.js';

let pass = 0, fail = 0;
const check = (t, ok, them) => { if (ok) { pass++; console.log('  OK   ' + t); } else { fail++; console.log('  FAIL ' + t + (them !== undefined ? ' → ' + JSON.stringify(them) : '')); } };

check('fmtNgay đổi YYYY-MM-DD sang dd/mm/yyyy', F.fmtNgay('2026-11-11') === '11/11/2026');
check('fmtNgay giữ giờ', F.fmtNgay('2026-11-11 08:30') === '11/11/2026 08:30');
check('fmtNgay chuỗi lạ / rỗng', F.fmtNgay('abc') === 'abc' && F.fmtNgay('') === '' && F.fmtNgay(null) === '');
check('fmtTien rỗng khi không phải số', F.fmtTien('') === '' && F.fmtTien(null) === '' && F.fmtTien('x') === '');
check('fmtTien có đơn vị', /đ$/.test(F.fmtTien(1500)) && /1[.,\s]?500/.test(F.fmtTien(1500)), F.fmtTien(1500));
check('fmtNum 0 vẫn hiện', F.fmtNum(0) === '0');
check('menu khách: đặt hàng, đơn, theo mã, danh mục', F.menuTheoVai('partner', 'nskx').map((m) => m.key).join() === 'datHang,donCuaToi,theoMa,danhMuc' && F.menuTheoVai('partner', '3t').length === 5);
check('menu khách kênh BHT (BHT / đại lý): thêm Công nợ sau Đơn của tôi', F.menuTheoVai('dealer', 'dai_ly').map((m) => m.key).join() === 'datHang,donCuaToi,congNo,theoMa,danhMuc' && F.menuTheoVai('partner', 'bht').some((m) => m.key === 'congNo'));
check('menu Công nợ BHT: admin / kế toán / viewer có; planner không', ['admin', 'account', 'viewer'].every((r) => F.menuTheoVai(r).some((m) => m.key === 'congNo')) && !F.menuTheoVai('planner').some((m) => m.key === 'congNo'));
check('tinhTrangHan: quá hạn > sắp đến hạn > trong hạn > đã trả đủ / trả trước', F.tinhTrangHan({ conNo: 5, quaHanNgay: 3 }).nhan === 'Quá hạn 3 ngày' && F.tinhTrangHan({ conNo: 5, soNgayQuaHanMax: 2, sapDenHan: 9 }).tone === 'rose' &&
  F.tinhTrangHan({ conNo: 5, sapDenHan: 5 }).nhan === 'Sắp đến hạn' && F.tinhTrangHan({ conNo: 5, sapDenHan: false }).nhan === 'Trong hạn' && F.tinhTrangHan({ conNo: 0 }).nhan === 'Đã trả đủ' && F.tinhTrangHan({ conNo: 0, traTruoc: 9 }).nhan === 'Trả trước');
check('hanGanNhat: khoản đầu còn nợ', F.hanGanNhat({ khoans: [{ han: '2026-11-01', conNo: 0 }, { han: '2026-11-09', conNo: 10 }] }) === '2026-11-09' && F.hanGanNhat({ khoans: [] }) === '');
check('docTien: 1.250.000 / 1,250,000 / 1250000đ / 1250,5', F.docTien('1.250.000') === 1250000 && F.docTien('1,250,000') === 1250000 && F.docTien('1 250 000 đ') === 1250000 && F.docTien('1250,5') === 1250.5 && isNaN(F.docTien('abc')) && isNaN(F.docTien('')));
check('menu 3T có Trả hàng; đại lý không', F.menuTheoVai('partner', '3t').some((m) => m.key === 'traHang') && !F.menuTheoVai('dealer', 'dai_ly').some((m) => m.key === 'traHang'));
check('menu nội bộ Trả hàng 3T: admin / qc / viewer; kế toán / planner không', ['admin', 'qc', 'viewer'].every((r) => F.menuTheoVai(r).some((m) => m.key === 'traHang')) && !['account', 'planner'].some((r) => F.menuTheoVai(r).some((m) => m.key === 'traHang')));
const dt = F.docDongTra('1000101\t10\tHD001\tRò nước\n\n2000201 5 HD002 Hết hạn dùng\n3000301\t1.000\tDO9\t\nsai dòng\n4000401\t0\tHD1');

check('docDongTra: tab / khoảng trắng, lý do trống được, SL 1.000, dòng sai + SL 0 báo lỗi', dt.lines.length === 3 && dt.lines[0].lyDo === 'Rò nước' && dt.lines[1].soHd === 'HD002' && dt.lines[1].lyDo === 'Hết hạn dùng' &&
  dt.lines[2].sl === 1000 && dt.lines[2].lyDo === '' && dt.loi.length === 2, dt);
check('laTepHopLe: ảnh + PDF', F.laTepHopLe('image/png') && F.laTepHopLe('application/pdf') && !F.laTepHopLe('text/plain'));
check('menu admin có việc admin + kế hoạch + kế toán + cài đặt', ['hvAdmin', 'keHoach', 'keToan', 'caiDat'].every((k) => F.menuTheoVai('admin').some((m) => m.key === k)));
check('menu planner: kế hoạch + cài đặt, không có việc admin / kế toán', (() => { const k = F.menuTheoVai('planner').map((m) => m.key); return k.includes('keHoach') && k.includes('caiDat') && !k.includes('hvAdmin') && !k.includes('keToan'); })());
check('menu kế toán: DO, không có kế hoạch', (() => { const k = F.menuTheoVai('account').map((m) => m.key); return k.includes('keToan') && !k.includes('keHoach'); })());
check('menu viewer chỉ xem: công nợ + trả hàng + tất cả đơn + theo mã + báo cáo kênh', F.menuTheoVai('viewer').map((m) => m.key).join() === 'congNo,traHang,tatCaDon,theoMa,tonKho,baoCao');
check('menu Báo cáo kênh: nội bộ trừ Kho / QC; khách không có', ['admin', 'planner', 'account', 'viewer'].every((r) => F.menuTheoVai(r).some((m) => m.key === 'baoCao'))
  && !F.menuTheoVai('qc').some((m) => m.key === 'baoCao') && !F.menuTheoVai('partner', 'nskx').some((m) => m.key === 'baoCao'));
check('laNoiBo / laKhach', F.laNoiBo('planner') && !F.laNoiBo('partner') && F.laKhach('dealer') && !F.laKhach('admin'));
check('toneClass: tone lạ -> gray', F.toneClass('xyz') === 'tag tag-gray' && F.toneClass('amber') === 'tag tag-amber');
check('demDongDan bỏ dòng trống', F.demDongDan('a 1\n\n b 2\n  \n') === 2);
check('homNay theo giờ Việt Nam (17:30 UTC = sang ngày kế)', F.homNay('2026-11-11T17:30:00Z') === '2026-11-12' && F.homNay('2026-11-11T16:30:00Z') === '2026-11-11');
check('sdtHopLe', F.sdtHopLe('0901 234 567') && F.sdtHopLe('+84901234567') && !F.sdtHopLe('abc') && !F.sdtHopLe('123'));
const kho = (() => { const m = new Map(); return { setItem: (k, v) => m.set(k, v), getItem: (k) => (m.has(k) ? m.get(k) : null) }; })();
F.nhoNguoi(kho, { ten: 'Nguyễn A', sdt: '0901234567' });
check('nhớ / đọc người thao tác', F.layNguoi(kho).ten === 'Nguyễn A' && F.layNguoi(kho).sdt === '0901234567');
check('đọc người khi chưa có / hỏng', F.layNguoi({ getItem: () => 'rác{' }).ten === '' && F.layNguoi({ getItem: () => { throw new Error('x'); } }).ten === '');

// ---- đợt 38: nhập đơn cũ, báo cáo, Excel ----
const bd = F.docBangDonCu([['Mã đơn cũ', 'Mã đối tác', 'Ngày đặt', 'Mã hàng', 'SL', 'Đơn giá (bỏ trống = giá hiện hành)', 'Ngày xuất kho'], ['Asia 07', 'ASIA', new Date(2026, 9, 5), '1000101', 3, '', '07/10/2026'], ['', '', '', '', '', '', '']]);
check('docBangDonCu: khớp tiêu đề không dấu / bỏ ngoặc, ngày Date -> ISO, bỏ dòng trống', bd.thieuCot.length === 0 && bd.rows.length === 1 && bd.rows[0].ngayDat === '2026-10-05' && bd.rows[0].sl === 3 && bd.rows[0].donGia === '' && bd.rows[0].ngayXuat === '07/10/2026', bd);
check('docBangDonCu: báo thiếu cột bắt buộc', F.docBangDonCu([['ma don cu', 'SL'], ['x', 1]]).thieuCot.join() === 'Mã đối tác,Ngày đặt,Mã hàng', F.docBangDonCu([['ma don cu', 'SL'], ['x', 1]]));
check('tachBangDan: tách tab, bỏ dòng trống', JSON.stringify(F.tachBangDan('a\tb\n\nc\td\r\n')) === JSON.stringify([['a', 'b'], ['c', 'd']]));
check('fmtPct', F.fmtPct(30) === '30%' && F.fmtPct(null) === '—' && F.fmtPct(12.34).startsWith('12,3'));
const X = await import('../src/utils/excel.js');
const bx = X.bangXuat([{ key: 'ma', nhan: 'Mã' }, { key: 'sl', nhan: 'SL', kieu: 'so' }, { key: 'ngay', nhan: 'Ngày', kieu: 'ngay' }, { nhan: 'Tính', lay: (r) => r.sl * 2 }],
  [{ ma: 'A', sl: '3', ngay: '2026-11-16 08:30' }, { ma: 'B', sl: '', ngay: 'lạ' }]);
check('bangXuat: tiêu đề, số, ngày -> Date, ô rỗng, cột tính', bx.aoa[0].join() === 'Mã,SL,Ngày,Tính' && bx.aoa[1][1] === 3 && bx.aoa[1][2] instanceof Date && bx.aoa[1][2].getHours() === 8 && bx.aoa[1][2].getDate() === 16
  && bx.aoa[2][1] === null && bx.aoa[2][2] === 'lạ' && bx.aoa[1][3] === 6 && bx.kieu[1] === 'so');
check('menu Tồn kho: mọi vai nội bộ có, khách không', ['admin', 'planner', 'account', 'qc', 'viewer'].every((r) => F.menuTheoVai(r).some((m) => m.key === 'tonKho'))
  && !F.menuTheoVai('partner', 'nskx').some((m) => m.key === 'tonKho') && !F.menuTheoVai('dealer', 'dai_ly').some((m) => m.key === 'tonKho'));
{
  const ds = [{ sku: '1001', name: 'Máy lọc A', category: 'Máy', tong: 5 }, { sku: '2002', name: 'Lõi B', category: 'Lõi', tong: 0 }, { sku: '3003', name: 'Lõi C', category: 'Lõi', tong: 2 }];
  check('locTonKho theo chữ (mã / tên, không phân biệt hoa thường)', F.locTonKho(ds, { q: 'lõi' }).length === 2 && F.locTonKho(ds, { q: '1001' })[0].sku === '1001');
  check('locTonKho theo nhóm + tình trạng', F.locTonKho(ds, { nhom: 'Lõi', tinhTrang: 'coTon' }).map((x) => x.sku).join() === '3003' && F.locTonKho(ds, { tinhTrang: 'het' }).map((x) => x.sku).join() === '2002');
  check('gioVN: đổi sang giờ Việt Nam', F.gioVN('2026-12-02T05:41:32Z') === '02/12/2026 12:41' && F.gioVN('') === '');
  // 10/12/2026: Tồn kho chọn theo đối tác + 'cách đây'
  const KHO = [{ plant: 'P1', sloc: 'NM', loai: 'nha_may', doiTac: '', active: true }, { plant: 'P2', sloc: 'A1', loai: 'rieng', doiTac: 'D1', active: true },
    { plant: 'P2', sloc: 'A2', loai: 'rieng', doiTac: 'D1', active: false }, { plant: 'P2', sloc: 'B1', loai: 'rieng', doiTac: 'D2', active: true }, { plant: 'X', sloc: 'X', loai: 'chua_khai', doiTac: '', active: false }];
  check('khoTheoPhamVi: tất cả / nhà máy / nhà máy + kho riêng của một đối tác (kể cả kho tắt)', F.khoTheoPhamVi(KHO, '').length === 5 && F.khoTheoPhamVi(KHO, F.PHAM_VI_NHA_MAY).map((k) => k.sloc).join() === 'NM' && F.khoTheoPhamVi(KHO, 'D1').map((k) => k.sloc).join() === 'NM,A1,A2' && F.khoTheoPhamVi(KHO, 'D9').map((k) => k.sloc).join() === 'NM');
  const IT = [{ sku: 'a', nhaMay: 5, tong: 12, dts: ['D1', 'DL'], ton: { 'P1|NM': 5, 'P2|A1': 3, 'P2|A2': 1, 'P2|B1': 3 } }, { sku: 'b', nhaMay: 0, tong: 2, dts: ['D1'], ton: { 'P2|B1': 2 } }, { sku: 'c', nhaMay: 9, tong: 9, dts: ['D2'], ton: { 'P1|NM': 9 } }];
  const D1 = F.tonTheoDoiTac(IT, KHO, 'D1', 'D1');
  check('tonTheoDoiTac: chỉ mã gắn với đối tác; dt = kho riêng ĐANG DÙNG (A1 = 3, bỏ A2 tắt); kd = nhà máy + dt; không sửa mảng gốc', D1.map((x) => x.sku).join() === 'a,b' && D1[0].dt === 3 && D1[0].kd === 8 && D1[1].dt === 0 && D1[1].kd === 0 && IT[0].dt === undefined, D1);
  const DL = F.tonTheoDoiTac(IT, KHO, 'D1', 'DL');
  check('đại lý: lọc theo mã của đại lý, tính tồn ở kho của chủ kho (BHT cha D1)', DL.map((x) => x.sku).join() === 'a' && DL[0].dt === 3, DL);
  const D9 = F.tonTheoDoiTac(IT, KHO, 'D9', 'D2');
  check('đối tác không có kho riêng: dt = 0, kd = tồn nhà máy', D9.map((x) => x.sku + ':' + x.dt + ':' + x.kd).join() === 'c:0:9');
  check('locTonKho theo tồn đối tác (kd): còn hàng a, hết b', F.locTonKho(D1, { tinhTrang: 'coTon', truong: 'kd' }).map((x) => x.sku).join() === 'a' && F.locTonKho(D1, { tinhTrang: 'het', truong: 'kd' }).map((x) => x.sku).join() === 'b');
  check('tonTheoDoiTac: không chọn / nhà máy -> trả nguyên; loc=false (server lỗi danh mục) -> không lọc mã', F.tonTheoDoiTac(IT, KHO, '', '') === IT && F.tonTheoDoiTac(IT, KHO, '', F.PHAM_VI_NHA_MAY) === IT && F.tonTheoDoiTac(IT, KHO, 'D1', 'D1', false).length === 3);
  check('nhanDoiTacKho', F.nhanDoiTacKho({ code: '1011827', ten: 'Nước Sạch', loai: 'nskx' }) === 'NSKX · Nước Sạch (1011827)' && F.nhanDoiTacKho({ code: 'X1', ten: '', loai: '' }) === 'Đối tác (X1)');
  const B = Date.parse('2026-12-10T07:00:00Z');
  check('cachDay: vừa xong / phút / giờ / ngày', F.cachDay('2026-12-10T06:59:50Z', B) === 'vừa xong' && F.cachDay('2026-12-10T06:50:00Z', B) === 'cách đây 10 phút' && F.cachDay('2026-12-10T04:00:00Z', B) === 'cách đây 3 giờ' && F.cachDay('2026-12-07T07:00:00Z', B) === 'cách đây 3 ngày' && F.cachDay('', B) === '');
}
check('tenTepExcel: bỏ ký tự cấm, thêm ngày', X.tenTepExcel('Đơn: GT2/11', '2026-11-16') === 'Đơn- GT2-11_2026-11-16.xlsx');

console.log('\n' + (fail ? 'THẤT BẠI' : 'ĐẠT') + ': ' + pass + ' đạt, ' + fail + ' lỗi');
process.exit(fail ? 1 : 0);
