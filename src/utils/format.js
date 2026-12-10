/** format.js — hàm thuần của giao diện GT2 (có test: test/format.test.mjs). */

export const fmtNum = (v) => (v === null || v === undefined || v === '' || !isFinite(Number(v)) ? '' : Number(v).toLocaleString('vi-VN', { maximumFractionDigits: 2 }));
export const fmtTien = (v) => (v === null || v === undefined || v === '' || !isFinite(Number(v)) ? '' : Number(v).toLocaleString('vi-VN', { maximumFractionDigits: 0 }) + ' đ');

/** 'YYYY-MM-DD' (hoặc kèm giờ) -> 'dd/mm/yyyy' (giữ phần giờ nếu có). Chuỗi lạ trả nguyên. */
export function fmtNgay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(.*)$/.exec(String(s || '').trim());
  return m ? m[3] + '/' + m[2] + '/' + m[1] + m[4] : String(s || '');
}

export const NHAN_VAI = { partner: 'Đối tác', dealer: 'Đại lý', admin: 'Admin VHKD', planner: 'Kế hoạch', account: 'Kế toán', qc: 'Kho / QC', viewer: 'Chỉ xem' };
export const NHAN_LOAI = { nskx: 'NSKX', '3t': '3T', bht: 'BHT', dai_ly: 'Đại lý BHT' };
export const NHAN_MIEN = { bac: 'Miền Bắc', nam: 'Miền Nam', '': '' };
export const NHAN_DONG = { cho: 'Chờ xác nhận ngày giao', cho_do: 'Chờ tạo DO', co_do: 'Đã có DO', hoan_thanh: 'Hoàn thành', huy: 'Đã huỷ' };

const NOI_BO = ['admin', 'planner', 'account', 'qc', 'viewer'];
export const laNoiBo = (role) => NOI_BO.indexOf(role) >= 0;
export const laKhach = (role) => role === 'partner' || role === 'dealer';

/** Đối tác có sổ công nợ ở GT2 (pha 2): kênh BHT — BHT và đại lý của BHT. */
export const coSoCongNo = (loai) => loai === 'bht' || loai === 'dai_ly';

/** Các mục menu theo vai trò: [{ key, nhan }]. loai = loại đối tác của tài khoản khách (nskx | 3t | bht | dai_ly) — kênh BHT có thêm "Công nợ". */
export function menuTheoVai(role, loai) {
  if (laKhach(role)) {
    const k = [{ key: 'datHang', nhan: 'Đặt hàng' }, { key: 'donCuaToi', nhan: 'Đơn của tôi' }, { key: 'theoMa', nhan: 'Theo mã hàng' }, { key: 'danhMuc', nhan: 'Danh mục & tồn kho' }];
    if (coSoCongNo(loai)) k.splice(2, 0, { key: 'congNo', nhan: 'Công nợ & thanh toán' });
    if (loai === '3t') k.splice(2, 0, { key: 'traHang', nhan: 'Trả hàng' });
    return k;
  }
  const m = [];
  if (role === 'qc') m.push({ key: 'traHang', nhan: 'Hàng trả 3T' });
  if (role === 'admin') m.push({ key: 'hvAdmin', nhan: 'Việc của Admin' });
  if (role === 'admin' || role === 'planner') m.push({ key: 'keHoach', nhan: 'Kế hoạch giao hàng' });
  if (role === 'admin' || role === 'account') m.push({ key: 'keToan', nhan: 'DO, xuất kho & tiền về' });
  if (role === 'admin' || role === 'account' || role === 'viewer') m.push({ key: 'congNo', nhan: 'Công nợ BHT' });
  if (role === 'admin' || role === 'viewer') m.push({ key: 'traHang', nhan: 'Trả hàng 3T' });
  m.push({ key: 'tatCaDon', nhan: 'Tất cả đơn' });
  m.push({ key: 'theoMa', nhan: 'Theo mã hàng' });
  m.push({ key: 'tonKho', nhan: 'Tồn kho' });
  if (role !== 'qc') m.push({ key: 'baoCao', nhan: 'Báo cáo kênh' });
  if (role === 'admin' || role === 'planner') m.push({ key: 'caiDat', nhan: 'Danh mục & cài đặt' });
  return m;
}

/** Màn Tồn kho: lọc theo chữ (mã / tên), nhóm hàng, tình trạng ('coTon' | 'het' | ''). */
export function locTonKho(items, { q, nhom, tinhTrang, truong } = {}) {
  const t = String(q || '').trim().toLowerCase();
  const f = truong || 'tong';   // 10/12/2026: chọn đối tác / nhà máy thì "còn / hết" tính theo tồn của phạm vi đó
  return (items || []).filter((x) => (!t || String(x.sku).toLowerCase().includes(t) || String(x.name || '').toLowerCase().includes(t))
    && (!nhom || (x.category || '') === nhom)
    && (tinhTrang === 'coTon' ? x[f] > 0 : tinhTrang === 'het' ? !(x[f] > 0) : true));
}

/** Giá trị ô "Đối tác" của màn Tồn kho chỉ xem kho nhà máy. */
export const PHAM_VI_NHA_MAY = '__nha_may';

/**
 * Kho thuộc phạm vi đang chọn ở màn Tồn kho (10/12/2026): '' = mọi kho; PHAM_VI_NHA_MAY = kho nhà máy;
 * mã chủ kho của một đối tác = kho nhà máy + kho riêng của chủ kho đó (kể cả kho đang tắt — vẫn hiện cột, nhưng không cộng).
 */
export function khoTheoPhamVi(kho, phamVi) {
  if (!phamVi) return kho || [];
  return (kho || []).filter((k) => k.loai === 'nha_may' || (phamVi !== PHAM_VI_NHA_MAY && k.loai === 'rieng' && k.doiTac === phamVi));
}

/**
 * Mã GẮN với đối tác `code` (danh mục + giá riêng, server trả `dts`) kèm tồn cho đối tác:
 *   dt = cộng các kho riêng ĐANG DÙNG của `chuKho` (đại lý -> BHT cha; 0 nếu chưa khai kho riêng); kd = nhaMay + dt (tồn đối tác có thể lấy).
 * `loc` = false (server không đọc được danh mục) thì không lọc mã, chỉ tính tồn. code rỗng / nhà máy -> trả nguyên.
 */
export function tonTheoDoiTac(items, kho, chuKho, code, loc = true) {
  if (!code || code === PHAM_VI_NHA_MAY) return items || [];
  const keys = (kho || []).filter((k) => k.loai === 'rieng' && k.active && k.doiTac === chuKho).map((k) => k.plant + '|' + k.sloc);
  return (items || []).filter((x) => !loc || (x.dts || []).indexOf(code) >= 0).map((x) => {
    const dt = keys.reduce((a, k) => a + (Number(x.ton[k]) || 0), 0);
    return Object.assign({}, x, { dt, kd: (Number(x.nhaMay) || 0) + dt });
  });
}

/** Nhãn đối tác trong ô chọn: "NSKX · Nước Sạch Khí Xanh (1011827)". */
export function nhanDoiTacKho(d) {
  if (!d) return '';
  const loai = NHAN_LOAI[d.loai] || '';
  return (loai ? loai + ' · ' : '') + (d.ten || 'Đối tác') + ' (' + d.code + ')';
}

/** "cách đây 5 phút" / "2 giờ" / "3 ngày" so với `bay` (ms, mặc định bây giờ); '' nếu không đọc được. */
export function cachDay(iso, bay) {
  const t = new Date(iso).getTime();
  if (!iso || isNaN(t)) return '';
  const phut = Math.max(0, Math.round(((bay === undefined ? Date.now() : bay) - t) / 60000));
  if (phut < 1) return 'vừa xong';
  if (phut < 60) return 'cách đây ' + phut + ' phút';
  if (phut < 48 * 60) return 'cách đây ' + Math.round(phut / 60) + ' giờ';
  return 'cách đây ' + Math.round(phut / 1440) + ' ngày';
}

/** ISO -> 'dd/mm/yyyy HH:mm' giờ Việt Nam ('' nếu rỗng). */
export function gioVN(iso) {
  if (!iso) return '';
  const d = new Date(new Date(iso).getTime() + 7 * 3600 * 1000);
  if (isNaN(d.getTime())) return '';
  return fmtNgay(d.toISOString().slice(0, 10)) + ' ' + d.toISOString().slice(11, 16);
}

/** Tone -> class CSS của huy hiệu trạng thái. */
export const toneClass = (t) => 'tag tag-' + (['amber', 'blue', 'emerald', 'rose'].indexOf(t) >= 0 ? t : 'gray');

/** Số dòng không rỗng của ô dán (chỉ để hiện "n dòng"; bản đọc chính thức do máy chủ làm — previewDon / createDon). */
export const demDongDan = (text) => String(text || '').split('\n').filter((x) => x.trim()).length;

/** Hôm nay 'YYYY-MM-DD' theo giờ Việt Nam. */
export function homNay(now) {
  const d = new Date((now ? new Date(now) : new Date()).getTime() + 7 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

/** Số điện thoại: bỏ khoảng trắng / dấu, kiểm 8–15 chữ số (có thể có + đầu). */
export const sdtHopLe = (s) => /^\+?\d{8,15}$/.test(String(s || '').replace(/[\s.\-()]/g, ''));

/** Người thao tác nhớ ở máy (tài khoản chung nên mỗi máy / mỗi người nhập một lần). */
export function nhoNguoi(storage, nguoi) {
  try { if (nguoi && nguoi.ten) storage.setItem('gt2.nguoi', JSON.stringify({ ten: nguoi.ten, sdt: nguoi.sdt || '' })); } catch { /* bộ nhớ bị chặn */ }
}
export function layNguoi(storage) {
  try { const j = JSON.parse(storage.getItem('gt2.nguoi') || 'null'); return j && j.ten ? { ten: String(j.ten), sdt: String(j.sdt || '') } : { ten: '', sdt: '' }; } catch { return { ten: '', sdt: '' }; }
}

/* ---------- công nợ / thanh toán (pha 2) ---------- */
export const NHAN_TT = { cho: 'Chờ xác nhận', da_xac_nhan: 'Đã xác nhận', tu_choi: 'Bị từ chối', rut: 'Đã rút' };
export const TONE_TT = { cho: 'amber', da_xac_nhan: 'emerald', tu_choi: 'rose', rut: 'gray' };

/** Tình trạng hạn của một đơn / khoản trong sổ: { nhan, tone } — quá hạn N ngày > sắp đến hạn > trong hạn > đã trả đủ. */
export function tinhTrangHan(x) {
  if (!x || !(Number(x.conNo) > 0.004)) return Number(x && x.traTruoc) > 0.004 ? { nhan: 'Trả trước', tone: 'blue' } : { nhan: 'Đã trả đủ', tone: 'emerald' };
  const qh = Number(x.quaHanNgay || x.soNgayQuaHanMax) || 0;
  if (qh > 0) return { nhan: 'Quá hạn ' + qh + ' ngày', tone: 'rose' };
  if (x.sapDenHan === true || Number(x.sapDenHan) > 0) return { nhan: 'Sắp đến hạn', tone: 'amber' };
  return { nhan: 'Trong hạn', tone: 'gray' };
}

/** Hạn gần nhất còn nợ của một đơn trong sổ (khoản đầu tiên còn nợ) — '' nếu đã trả đủ. */
export const hanGanNhat = (don) => { const k = (don && don.khoans || []).find((x) => Number(x.conNo) > 0.004); return k ? k.han : ''; };

/** Số tiền gõ tay -> số (bỏ dấu chấm / phẩy ngăn nghìn kiểu VN, khoảng trắng, chữ đ). '' / sai -> NaN. */
export function docTien(s) {
  const t = String(s == null ? '' : s).replace(/[đ\s]/gi, '').replace(/[.,](?=\d{3}(\D|$))/g, '');
  return /^\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) : NaN;
}

/** Tệp điện chuyển tiền: loại được nhận + kích thước tối đa (máy chủ cũng kiểm theo chữ ký tệp). */
export const TEP_TOI_DA = 4 * 1024 * 1024;
export const laTepHopLe = (mime) => ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].indexOf(String(mime || '')) >= 0;

/* ---------- trả hàng 3T (pha 3) ---------- */
export const TONE_TRA = { moi: 'amber', tu_choi: 'rose', da_duyet: 'blue', da_kiem: 'emerald', huy: 'gray' };
export const NHAN_NGUON_GIA = { sap: 'SAP bình quân 12 tháng', danh_muc: 'Giá danh mục (có thể gồm VAT)', admin: 'Admin sửa', '': 'Chưa có' };

/**
 * Đọc danh sách trả dán từ Excel: mỗi dòng "mã <tab> SL <tab> số HĐ / DO gốc <tab> lý do" (lý do có thể trống; cũng nhận cách bằng khoảng trắng
 * cho 3 cột đầu). Trả { lines: [{ sku, sl, soHd, lyDo }], loi: [dòng sai] }. Bản kiểm chính thức do máy chủ làm.
 */
export function docDongTra(text) {
  const lines = [], loi = [];
  String(text || '').split(/\r?\n/).forEach((raw) => {
    const t = raw.trim();
    if (!t) return;
    let c = t.indexOf('\t') >= 0 ? t.split('\t').map((x) => x.trim()) : null;
    if (!c) { const m = /^(\S+)\s+([\d.,]+)\s+(\S+)\s*(.*)$/.exec(t); c = m ? [m[1], m[2], m[3], m[4]] : [t]; }
    const sl = Number(String(c[1] || '').replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'));
    if (!c[0] || !(sl > 0) || !c[2]) { loi.push(t); return; }
    lines.push({ sku: c[0], sl, soHd: c[2], lyDo: (c[3] || '').trim() });
  });
  return { lines, loi };
}

/* ---------- nhập đơn cũ (đợt 38) ---------- */
/** Cột của mẫu nhập đơn cũ: [khoá gửi máy chủ, tiêu đề trên mẫu, ví dụ]. */
export const COT_DON_CU = [
  ['maCu', 'Mã đơn cũ', 'Asia 07'], ['doiTac', 'Mã đối tác', 'ASIA'], ['ngayDat', 'Ngày đặt', '05/10/2026'], ['sku', 'Mã hàng', '1000101'], ['ten', 'Tên hàng', 'Máy RO'],
  ['sl', 'SL', 10], ['donGia', 'Đơn giá (bỏ trống = giá hiện hành)', ''], ['mien', 'Miền (Bắc/Nam)', ''], ['so', 'Số SO', '1000400007'], ['ngaySo', 'Ngày SO', '05/10/2026'],
  ['soDo', 'Số DO', '6000400007'], ['ngayXuat', 'Ngày xuất kho', '07/10/2026'], ['daThanhToan', 'Đã thanh toán cả đơn (kênh BHT)', ''], ['ghiChu', 'Ghi chú', '']
];
const boDau = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
const nhanDauCot = (s) => boDau(s).replace(/\(.*\)/g, '').trim();

/**
 * Bảng dán / đọc từ Excel (mảng 2 chiều, dòng đầu = tiêu đề) -> [{ maCu, doiTac, ... }] để gửi importDonCu. Tiêu đề so không dấu, bỏ phần trong ngoặc.
 * Ô ngày kiểu Date -> 'YYYY-MM-DD' (theo giờ máy). Bỏ dòng trống. Trả { rows, thieuCot: [tiêu đề bắt buộc chưa có] }.
 */
export function docBangDonCu(aoa) {
  const bang = (aoa || []).filter((r) => r && r.some((c) => String(c == null ? '' : c).trim() !== ''));
  if (!bang.length) return { rows: [], thieuCot: ['Mã đơn cũ'] };
  const dau = bang[0].map(nhanDauCot);
  const viTri = {};
  COT_DON_CU.forEach(([k, nhan]) => { const i = dau.indexOf(nhanDauCot(nhan)); if (i >= 0) viTri[k] = i; });
  const batBuoc = [['maCu', 'Mã đơn cũ'], ['doiTac', 'Mã đối tác'], ['ngayDat', 'Ngày đặt'], ['sku', 'Mã hàng'], ['sl', 'SL']];
  const thieuCot = batBuoc.filter(([k]) => viTri[k] === undefined).map(([, n]) => n);
  const o = (v) => (v instanceof Date ? v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0') : (v == null ? '' : (typeof v === 'number' ? v : String(v).trim())));
  const rows = bang.slice(1).map((r) => { const x = {}; Object.keys(viTri).forEach((k) => { x[k] = o(r[viTri[k]]); }); return x; });
  return { rows, thieuCot };
}

/** Tách văn bản dán từ Excel (tab) thành mảng 2 chiều. */
export const tachBangDan = (text) => String(text || '').split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t'));

/* ---------- báo cáo kênh (pha 4) ---------- */
export const NHAN_NGUON_KH = { approved: 'Bản đã duyệt', final: 'Bản chốt', none: 'Chưa có kế hoạch FC' };
/** % hiển thị: null -> '—'. */
export const fmtPct = (v) => (v === null || v === undefined || !isFinite(Number(v)) ? '—' : Number(v).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%');
