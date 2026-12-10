import React, { useMemo, useState } from 'react';
import { api } from '../services/api';
import { Field, Spinner, Loi, Tag, useTai } from '../ui';
import { fmtNum, locTonKho, gioVN, cachDay, NHAN_MIEN, PHAM_VI_NHA_MAY, khoTheoPhamVi, tonTheoDoiTac, nhanDoiTacKho } from '../utils/format';
import NutExcel from './XuatExcel';

const TRANG = 300;
const NHAN_LOAI_KHO = { nha_may: 'Nhà máy', rieng: 'Kho riêng', chua_khai: 'Chưa khai' };
const TONE_LOAI_KHO = { nha_may: 'blue', rieng: 'emerald', chua_khai: 'amber' };

/**
 * Tồn kho (04/12/2026): tồn SAP (MB52, máy SAP đẩy) theo mã × kho cho nhân viên nội bộ — trước đây chỉ xem được trong "Danh mục & cài đặt" theo từng đối tác.
 * Nhà máy = cộng các kho loại nhà máy đang dùng; Riêng = cộng kho riêng của các đối tác (NSKX / BHT...). Kho chưa khai chỉ vào cột Tổng.
 * 10/12/2026: ô "Đối tác" (NSKX, 3T, BHT, đại lý) — chọn một đối tác thì chỉ hiện các mã GẮN với đối tác đó (danh mục + giá riêng,
 * server trả `dts`; đại lý gồm cả mã của BHT cha có giá đại lý), với tồn = Nhà máy + kho riêng của đối tác nếu có (đại lý dùng kho của
 * BHT cha — `chuKho`, cùng quy tắc màn đặt hàng). Còn / Hết tính theo tổng đó. "Chỉ kho nhà máy" thì chỉ các kho nhà máy.
 * Ngày giờ cập nhật tồn SAP hiện rõ ở đầu màn (kèm "cách đây …").
 */
export default function TonKho() {
  const [tatCa, setTatCa] = useState(false);
  const [q, setQ] = useState('');
  const [nhom, setNhom] = useState('');
  const [tinhTrang, setTinhTrang] = useState('');
  const [phamVi, setPhamVi] = useState('');   // '' | PHAM_VI_NHA_MAY | mã đối tác
  const [theoKho, setTheoKho] = useState(true);
  const [soDong, setSoDong] = useState(TRANG);
  const t = useTai(() => api('getTonKho', { tatCa }), [tatCa]);
  const d = t.data;

  const doiTacs = (d && d.doiTacs) || [];
  const dtChon = doiTacs.find((x) => x.code === phamVi) || null;
  const laNhaMay = phamVi === PHAM_VI_NHA_MAY;
  // Đối tác đã chọn không còn trong danh sách (vd tải lại sau khi tắt kho) -> coi như "Tất cả kho".
  const pv = laNhaMay || dtChon ? phamVi : '';
  const chu = dtChon ? dtChon.chuKho || dtChon.code : pv;   // mã chủ kho riêng dùng để tính tồn (đại lý -> BHT cha)
  const laDaiLy = !!(dtChon && dtChon.loai === 'dai_ly' && dtChon.cha);
  const coKhoRieng = !!(dtChon && dtChon.soKho > 0);
  const truong = laNhaMay ? 'nhaMay' : dtChon ? 'kd' : 'tong';
  const nhanCot = laNhaMay ? 'Nhà máy' : dtChon ? (coKhoRieng ? 'nhà máy + kho riêng' : 'nhà máy') : '';

  const khoCot = useMemo(() => (d ? khoTheoPhamVi(d.kho, chu).filter((k) => k.coTon) : []), [d, chu]);
  const khoTrong = useMemo(() => (d ? khoTheoPhamVi(d.kho, chu).filter((k) => !k.coTon && k.active) : []), [d, chu]);
  const items = useMemo(() => (d ? tonTheoDoiTac(d.items, d.kho, chu, pv, !d.dtsLoi) : []), [d, chu, pv]);
  const nhoms = useMemo(() => (d ? [...new Set(d.items.map((x) => x.category || ''))].sort() : []), [d]);
  const loc = useMemo(() => locTonKho(items, { q, nhom, tinhTrang, truong }), [items, q, nhom, tinhTrang, truong]);
  const tongLoc = useMemo(() => loc.reduce((a, x) => ({ nhaMay: a.nhaMay + x.nhaMay, rieng: a.rieng + x.rieng, tong: a.tong + x.tong, dt: a.dt + (x.dt || 0) }), { nhaMay: 0, rieng: 0, tong: 0, dt: 0 }), [loc]);
  const soCoTon = items.filter((x) => x[truong] > 0).length;

  const khoKey = (k) => k.plant + '|' + k.sloc;
  const nhanKho = (k) => (k.ten || 'Kho') + ' (' + k.plant + '/' + k.sloc + ')';
  const nhanDt = (k) => (k.doiTacTen ? k.doiTacTen + ' (' + k.doiTac + ')' : k.doiTac);
  const cn = d && d.capNhat;

  const xuat = () => {
    const dau = [{ key: 'sku', nhan: 'Mã' }, { key: 'name', nhan: 'Tên' }, { key: 'category', nhan: 'Nhóm' }, { nhan: 'Trong danh mục GT2', lay: (r) => (r.trongDm ? 'Có' : 'Không') }];
    const tongCot = dtChon ? [{ key: 'nhaMay', nhan: 'Nhà máy', kieu: 'so' }].concat(coKhoRieng ? [{ key: 'dt', nhan: 'Kho riêng', kieu: 'so' }, { key: 'kd', nhan: 'Tổng', kieu: 'so' }] : [])
      : laNhaMay ? [{ key: 'nhaMay', nhan: 'Nhà máy', kieu: 'so' }]
      : [{ key: 'nhaMay', nhan: 'Nhà máy', kieu: 'so' }, { key: 'rieng', nhan: 'Kho riêng', kieu: 'so' }, { key: 'tong', nhan: 'Tổng', kieu: 'so' }];
    return [{
      ten: 'Tồn kho', dong: loc,
      cot: dau.concat(tongCot).concat(khoCot.map((k) => ({ nhan: nhanKho(k), kieu: 'so', lay: (r) => r.ton[khoKey(k)] || 0 })))
    }, {
      ten: 'Danh mục kho', dong: d ? d.kho : [],
      cot: [{ key: 'plant', nhan: 'Plant' }, { key: 'sloc', nhan: 'Sloc' }, { key: 'ten', nhan: 'Tên kho' }, { nhan: 'Loại', lay: (r) => NHAN_LOAI_KHO[r.loai] || r.loai },
        { key: 'doiTac', nhan: 'Mã đối tác' }, { key: 'doiTacTen', nhan: 'Đối tác' }, { nhan: 'Miền', lay: (r) => NHAN_MIEN[r.mien] || r.mien }, { nhan: 'Đang dùng', lay: (r) => (r.active ? 'Có' : 'Không') }, { nhan: 'Có tồn', lay: (r) => (r.coTon ? 'Có' : 'Không') }]
    }, {
      ten: 'Thông tin', dong: [{ k: 'Tồn SAP (MB52) cập nhật lúc', v: gioVN(cn && cn.okLuc) || 'chưa có' }, { k: 'Phạm vi', v: dtChon ? nhanDoiTacKho(dtChon) : laNhaMay ? 'Chỉ kho nhà máy' : 'Tất cả kho' }, { k: 'Xuất lúc', v: gioVN(new Date().toISOString()) }],
      cot: [{ key: 'k', nhan: 'Mục' }, { key: 'v', nhan: 'Giá trị' }]
    }];
  };

  const doiPhamVi = (v) => { setPhamVi(v); setSoDong(TRANG); };
  const soCotCo = 3 + (dtChon ? (coKhoRieng ? 3 : 1) : laNhaMay ? 1 : 3) + (theoKho ? khoCot.length : 0);
  return (
    <div>
      {cn && (cn.trangThai === 'loi'
        ? <div className="notice err">Lần lấy tồn từ SAP gần nhất bị lỗi{cn.luc ? ' (' + gioVN(cn.luc) + ')' : ''}: {cn.loi || 'không rõ'}. Số dưới đây là của lần thành công <b>{cn.okLuc ? 'lúc ' + gioVN(cn.okLuc) : 'trước đó'}</b>{cn.okLuc ? ' (' + cachDay(cn.okLuc) + ')' : ''} — admin / kế hoạch chạy lại ở "Danh mục & cài đặt" → Kết nối SAP.</div>
        : <div className="notice" data-cap-nhat="">🕒 Tồn SAP (MB52) cập nhật lúc <b>{gioVN(cn.okLuc) || 'chưa có'}</b>{cn.okLuc ? <span> · {cachDay(cn.okLuc)}</span> : null}</div>)}

      <div className="row">
        <Field label="Đối tác">
          <select value={pv} onChange={(e) => doiPhamVi(e.target.value)}>
            <option value="">Tất cả kho</option>
            <option value={PHAM_VI_NHA_MAY}>Chỉ kho nhà máy</option>
            {doiTacs.map((x) => <option key={x.code} value={x.code}>{(x.loai === 'dai_ly' && x.cha ? '↳ ' : '') + nhanDoiTacKho(x) + (x.soSp !== undefined ? ' · ' + fmtNum(x.soSp) + ' mã' : '')}</option>)}
          </select>
        </Field>
        <Field label="Tìm mã / tên"><input value={q} onChange={(e) => { setQ(e.target.value); setSoDong(TRANG); }} placeholder="VD: 1001 hoặc lõi" /></Field>
        <Field label="Nhóm hàng"><select value={nhom} onChange={(e) => { setNhom(e.target.value); setSoDong(TRANG); }}><option value="">Tất cả</option>{nhoms.map((n) => <option key={n} value={n}>{n || '(chưa phân nhóm)'}</option>)}</select></Field>
        <Field label={'Tình trạng' + (nhanCot ? ' (' + nhanCot.replace(/^Tồn /, '') + ')' : '')}><select value={tinhTrang} onChange={(e) => { setTinhTrang(e.target.value); setSoDong(TRANG); }}><option value="">Tất cả</option><option value="coTon">Còn hàng</option><option value="het">Hết hàng</option></select></Field>
        <label className="small" style={{ marginBottom: 12 }}><input type="checkbox" checked={theoKho} onChange={(e) => setTheoKho(e.target.checked)} /> Chi tiết từng kho</label>
        <label className="small" style={{ marginBottom: 12 }} title="Gồm cả mã không có trong danh mục GT2 (linh kiện, vật tư ở kho nhà máy...)"><input type="checkbox" checked={tatCa} onChange={(e) => { setTatCa(e.target.checked); setSoDong(TRANG); }} /> Cả mã ngoài danh mục</label>
        <button className="btn" style={{ marginBottom: 8 }} onClick={t.reload}>Tải lại</button>
        {d && <span style={{ marginBottom: 8 }}><NutExcel ten={'Ton-kho-GT2' + (dtChon ? '-' + dtChon.code : laNhaMay ? '-nha-may' : '')} lay={xuat} /></span>}
      </div>
      <p className="small muted">Nhà máy = các kho nhà máy đang dùng; Kho riêng = kho riêng của đối tác (NSKX, 3T…); kho chưa khai trong danh mục kho chỉ cộng vào Tổng. Chọn một đối tác để chỉ xem các mã đang gắn với đối tác đó (theo danh mục + giá riêng) và tồn có thể giao cho đối tác.</p>

      {t.loading && !d ? <Spinner /> : t.error ? <Loi onRetry={t.reload}>{t.error}</Loi> : d && (
        <>
          {d.dtsLoi && dtChon && <div className="notice warn">Không đọc được danh mục sản phẩm của đối tác ({d.dtsLoi}) — đang hiện mọi mã, chưa lọc theo đối tác.</div>}
          {dtChon && !d.dtsLoi && !items.length && <div className="notice warn">{nhanDoiTacKho(dtChon)} chưa gắn sản phẩm nào (chưa nạp danh mục + giá ở "Danh mục & cài đặt").</div>}
          {laDaiLy && <p className="small muted">Đại lý: gồm mã có giá riêng của đại lý và mã của BHT cha {dtChon.chaTen || dtChon.cha} ({dtChon.cha}) có giá đại lý{coKhoRieng ? '; tồn kho riêng là kho của BHT cha' : ''}.</p>}
          <p className="small">
            {dtChon ? <><b>{nhanDoiTacKho(dtChon)}</b> · </> : laNhaMay ? <><b>Chỉ kho nhà máy</b> · </> : null}
            <b>{fmtNum(items.length)}</b> mã{dtChon ? ' gắn với đối tác' : ''} · còn hàng <b>{fmtNum(soCoTon)}</b> · hết <b>{fmtNum(items.length - soCoTon)}</b>
            {loc.length !== items.length && <> · đang lọc <b>{fmtNum(loc.length)}</b> mã</>}
            {' · '}tổng lọc: {dtChon ? <>nhà máy <b>{fmtNum(tongLoc.nhaMay)}</b>{coKhoRieng && <>, kho riêng <b>{fmtNum(tongLoc.dt)}</b></>}</>
              : laNhaMay ? <>nhà máy <b>{fmtNum(tongLoc.nhaMay)}</b></>
              : <>nhà máy <b>{fmtNum(tongLoc.nhaMay)}</b>, kho riêng <b>{fmtNum(tongLoc.rieng)}</b></>}
            {khoTrong.length > 0 && <span className="muted"> · kho đã khai nhưng chưa có tồn: {khoTrong.map((k) => (k.ten ? k.ten + ' ' : '') + k.plant + '/' + k.sloc).join(', ')}</span>}
          </p>
          <div className="tablewrap" style={{ maxHeight: '70vh', overflow: 'auto' }}><table>
            <thead><tr>
              <th>Mã</th><th>Tên</th><th>Nhóm</th>
              {dtChon ? (coKhoRieng ? <><th className="num">Nhà máy</th><th className="num" title={'Kho riêng của ' + (laDaiLy ? 'BHT cha ' + (dtChon.chaTen || dtChon.cha) : dtChon.ten || dtChon.code)}>Kho riêng</th><th className="num">Tổng</th></> : <th className="num">Nhà máy</th>)
                : laNhaMay ? <th className="num">Nhà máy</th>
                : <><th className="num">Nhà máy</th><th className="num">Kho riêng</th><th className="num">Tổng</th></>}
              {theoKho && khoCot.map((k) => (
                <th key={khoKey(k)} className="num" title={nhanKho(k) + (k.doiTac ? ' · đối tác ' + nhanDt(k) : '') + (k.mien ? ' · ' + (NHAN_MIEN[k.mien] || k.mien) : '') + (k.active ? '' : ' · đang tắt')}>
                  <div>{k.ten || k.sloc}</div><div className="muted" style={{ fontWeight: 400 }}>{k.plant}/{k.sloc} <Tag tone={TONE_LOAI_KHO[k.loai]}>{NHAN_LOAI_KHO[k.loai] || k.loai}</Tag></div>
                  {!dtChon && k.doiTacTen && <div className="muted" style={{ fontWeight: 400 }}>{k.doiTacTen}</div>}
                </th>))}
            </tr></thead>
            <tbody>
              {loc.slice(0, soDong).map((x) => (
                <tr key={x.sku}>
                  <td><b>{x.sku}</b>{!x.trongDm && <div><Tag tone="gray">ngoài danh mục</Tag></div>}</td>
                  <td>{x.name}</td><td className="small">{x.category}</td>
                  {dtChon ? (coKhoRieng
                      ? <><td className="num">{fmtNum(x.nhaMay)}</td><td className="num">{fmtNum(x.dt)}</td><td className="num"><b>{x.kd > 0 ? fmtNum(x.kd) : <Tag tone="rose">Hết</Tag>}</b></td></>
                      : <td className="num"><b>{x.nhaMay > 0 ? fmtNum(x.nhaMay) : <Tag tone="rose">Hết</Tag>}</b></td>)
                    : laNhaMay ? <td className="num"><b>{x.nhaMay > 0 ? fmtNum(x.nhaMay) : <Tag tone="rose">Hết</Tag>}</b></td>
                    : <><td className="num">{fmtNum(x.nhaMay)}</td><td className="num">{fmtNum(x.rieng)}</td>
                      <td className="num"><b>{x.tong > 0 ? fmtNum(x.tong) : <Tag tone="rose">Hết</Tag>}</b></td></>}
                  {theoKho && khoCot.map((k) => { const v = x.ton[khoKey(k)]; return <td key={khoKey(k)} className="num">{v ? fmtNum(v) : <span className="muted">·</span>}</td>; })}
                </tr>))}
              {!loc.length && <tr><td colSpan={soCotCo} className="muted">Không có mã nào khớp bộ lọc.</td></tr>}
            </tbody>
          </table></div>
          {loc.length > soDong && <p><button className="btn" onClick={() => setSoDong(soDong + TRANG * 3)}>Hiện thêm ({fmtNum(loc.length - soDong)} mã còn lại)</button> <span className="small muted">Xuất Excel luôn lấy đủ mọi mã đang lọc.</span></p>}
        </>
      )}
    </div>
  );
}
