import React, { useMemo, useState } from 'react';
import { api } from '../services/api';
import { Field, Spinner, Loi, Tag, useTai } from '../ui';
import { fmtNum, locTonKho, gioVN, NHAN_MIEN } from '../utils/format';
import NutExcel from './XuatExcel';

const TRANG = 300;
const NHAN_LOAI_KHO = { nha_may: 'Nhà máy', rieng: 'Kho riêng', chua_khai: 'Chưa khai' };
const TONE_LOAI_KHO = { nha_may: 'blue', rieng: 'emerald', chua_khai: 'amber' };

/**
 * Tồn kho (04/12/2026): tồn SAP (MB52, máy SAP đẩy) theo mã × kho cho nhân viên nội bộ — trước đây chỉ xem được trong "Danh mục & cài đặt" theo từng đối tác.
 * Nhà máy = cộng các kho loại nhà máy đang dùng; Riêng = cộng kho riêng của các đối tác (NSKX / BHT...). Kho chưa khai chỉ vào cột Tổng.
 */
export default function TonKho() {
  const [tatCa, setTatCa] = useState(false);
  const [q, setQ] = useState('');
  const [nhom, setNhom] = useState('');
  const [tinhTrang, setTinhTrang] = useState('');
  const [theoKho, setTheoKho] = useState(true);
  const [soDong, setSoDong] = useState(TRANG);
  const t = useTai(() => api('getTonKho', { tatCa }), [tatCa]);
  const d = t.data;

  const khoCot = useMemo(() => (d ? d.kho.filter((k) => k.coTon) : []), [d]);
  const khoTrong = useMemo(() => (d ? d.kho.filter((k) => !k.coTon && k.active) : []), [d]);
  const nhoms = useMemo(() => (d ? [...new Set(d.items.map((x) => x.category || ''))].sort() : []), [d]);
  const loc = useMemo(() => (d ? locTonKho(d.items, { q, nhom, tinhTrang }) : []), [d, q, nhom, tinhTrang]);
  const tongLoc = useMemo(() => loc.reduce((a, x) => ({ nhaMay: a.nhaMay + x.nhaMay, rieng: a.rieng + x.rieng, tong: a.tong + x.tong }), { nhaMay: 0, rieng: 0, tong: 0 }), [loc]);
  const soCoTon = d ? d.items.filter((x) => x.tong > 0).length : 0;

  const khoKey = (k) => k.plant + '|' + k.sloc;
  const nhanKho = (k) => (k.ten || 'Kho') + ' (' + k.plant + '/' + k.sloc + ')';
  const xuat = () => [{
    ten: 'Tồn kho', dong: loc,
    cot: [{ key: 'sku', nhan: 'Mã' }, { key: 'name', nhan: 'Tên' }, { key: 'category', nhan: 'Nhóm' }, { nhan: 'Trong danh mục GT2', lay: (r) => (r.trongDm ? 'Có' : 'Không') },
      { key: 'nhaMay', nhan: 'Nhà máy', kieu: 'so' }, { key: 'rieng', nhan: 'Kho riêng', kieu: 'so' }, { key: 'tong', nhan: 'Tổng', kieu: 'so' }]
      .concat(khoCot.map((k) => ({ nhan: nhanKho(k), kieu: 'so', lay: (r) => r.ton[khoKey(k)] || 0 })))
  }, {
    ten: 'Danh mục kho', dong: d ? d.kho : [],
    cot: [{ key: 'plant', nhan: 'Plant' }, { key: 'sloc', nhan: 'Sloc' }, { key: 'ten', nhan: 'Tên kho' }, { nhan: 'Loại', lay: (r) => NHAN_LOAI_KHO[r.loai] || r.loai },
      { key: 'doiTac', nhan: 'Đối tác' }, { nhan: 'Miền', lay: (r) => NHAN_MIEN[r.mien] || r.mien }, { nhan: 'Đang dùng', lay: (r) => (r.active ? 'Có' : 'Không') }, { nhan: 'Có tồn', lay: (r) => (r.coTon ? 'Có' : 'Không') }]
  }];

  const cn = d && d.capNhat;
  return (
    <div>
      <div className="row">
        <Field label="Tìm mã / tên"><input value={q} onChange={(e) => { setQ(e.target.value); setSoDong(TRANG); }} placeholder="VD: 1001 hoặc lõi" /></Field>
        <Field label="Nhóm hàng"><select value={nhom} onChange={(e) => { setNhom(e.target.value); setSoDong(TRANG); }}><option value="">Tất cả</option>{nhoms.map((n) => <option key={n} value={n}>{n || '(chưa phân nhóm)'}</option>)}</select></Field>
        <Field label="Tình trạng"><select value={tinhTrang} onChange={(e) => { setTinhTrang(e.target.value); setSoDong(TRANG); }}><option value="">Tất cả</option><option value="coTon">Còn hàng</option><option value="het">Hết hàng</option></select></Field>
        <label className="small" style={{ marginBottom: 12 }}><input type="checkbox" checked={theoKho} onChange={(e) => setTheoKho(e.target.checked)} /> Chi tiết từng kho</label>
        <label className="small" style={{ marginBottom: 12 }} title="Gồm cả mã không có trong danh mục GT2 (linh kiện, vật tư ở kho nhà máy...)"><input type="checkbox" checked={tatCa} onChange={(e) => { setTatCa(e.target.checked); setSoDong(TRANG); }} /> Cả mã ngoài danh mục</label>
        <button className="btn" style={{ marginBottom: 8 }} onClick={t.reload}>Tải lại</button>
        {d && <span style={{ marginBottom: 8 }}><NutExcel ten="Ton-kho-GT2" lay={xuat} /></span>}
      </div>

      {cn && (cn.trangThai === 'loi'
        ? <div className="notice err">Lần lấy tồn từ SAP gần nhất bị lỗi{cn.luc ? ' (' + gioVN(cn.luc) + ')' : ''}: {cn.loi || 'không rõ'}. Số dưới đây là của lần thành công {cn.okLuc ? 'lúc ' + gioVN(cn.okLuc) : 'trước đó'} — admin / kế hoạch chạy lại ở "Danh mục & cài đặt" → Kết nối SAP.</div>
        : <p className="small muted">Tồn SAP (MB52) cập nhật lúc <b>{gioVN(cn.okLuc) || 'chưa có'}</b>. Nhà máy = các kho nhà máy đang dùng; Kho riêng = kho riêng của đối tác (NSKX, BHT…); kho chưa khai trong danh mục kho chỉ cộng vào Tổng.</p>)}

      {t.loading && !d ? <Spinner /> : t.error ? <Loi onRetry={t.reload}>{t.error}</Loi> : d && (
        <>
          <p className="small">
            <b>{fmtNum(d.items.length)}</b> mã · còn hàng <b>{fmtNum(soCoTon)}</b> · hết <b>{fmtNum(d.items.length - soCoTon)}</b>
            {loc.length !== d.items.length && <> · đang lọc <b>{fmtNum(loc.length)}</b> mã</>}
            {' · '}tổng lọc: nhà máy <b>{fmtNum(tongLoc.nhaMay)}</b>, kho riêng <b>{fmtNum(tongLoc.rieng)}</b>
            {khoTrong.length > 0 && <span className="muted"> · kho đã khai nhưng chưa có tồn: {khoTrong.map((k) => k.plant + '/' + k.sloc).join(', ')}</span>}
          </p>
          <div className="tablewrap" style={{ maxHeight: '70vh', overflow: 'auto' }}><table>
            <thead><tr>
              <th>Mã</th><th>Tên</th><th>Nhóm</th><th className="num">Nhà máy</th><th className="num">Kho riêng</th><th className="num">Tổng</th>
              {theoKho && khoCot.map((k) => (
                <th key={khoKey(k)} className="num" title={nhanKho(k) + (k.doiTac ? ' · đối tác ' + k.doiTac : '') + (k.mien ? ' · ' + (NHAN_MIEN[k.mien] || k.mien) : '') + (k.active ? '' : ' · đang tắt')}>
                  <div>{k.ten || k.sloc}</div><div className="muted" style={{ fontWeight: 400 }}>{k.plant}/{k.sloc} <Tag tone={TONE_LOAI_KHO[k.loai]}>{NHAN_LOAI_KHO[k.loai] || k.loai}</Tag></div>
                </th>))}
            </tr></thead>
            <tbody>
              {loc.slice(0, soDong).map((x) => (
                <tr key={x.sku}>
                  <td><b>{x.sku}</b>{!x.trongDm && <div><Tag tone="gray">ngoài danh mục</Tag></div>}</td>
                  <td>{x.name}</td><td className="small">{x.category}</td>
                  <td className="num">{fmtNum(x.nhaMay)}</td><td className="num">{fmtNum(x.rieng)}</td>
                  <td className="num"><b>{x.tong > 0 ? fmtNum(x.tong) : <Tag tone="rose">Hết</Tag>}</b></td>
                  {theoKho && khoCot.map((k) => { const v = x.ton[khoKey(k)]; return <td key={khoKey(k)} className="num">{v ? fmtNum(v) : <span className="muted">·</span>}</td>; })}
                </tr>))}
              {!loc.length && <tr><td colSpan={6 + (theoKho ? khoCot.length : 0)} className="muted">Không có mã nào khớp bộ lọc.</td></tr>}
            </tbody>
          </table></div>
          {loc.length > soDong && <p><button className="btn" onClick={() => setSoDong(soDong + TRANG * 3)}>Hiện thêm ({fmtNum(loc.length - soDong)} mã còn lại)</button> <span className="small muted">Xuất Excel luôn lấy đủ mọi mã đang lọc.</span></p>}
        </>
      )}
    </div>
  );
}
