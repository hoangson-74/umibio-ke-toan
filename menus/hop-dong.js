// Tab "Hợp đồng" trong menu Nhân sự: hồ sơ nhân sự, theo dõi thử việc, tải hợp đồng Word đã điền sẵn.
// Phụ trách: phiên "Menu Hợp đồng nhân sự". Yêu cầu: Kế toán/Hợp đồng nhân sự/YEU-CAU.md
//
// Dữ liệu: dùng chung danh sách nhân viên `ctx.store('nhan-su')` của menu Nhân sự.
// Phần riêng của hợp đồng nằm trong `nv.hoSo`. Ảnh và file scan ở IndexedDB (hop-dong/tep.js).
// Gắn vào nhan-su.js:  import('./hop-dong.js').then((m) => m.renderHopDong(body, ctx))

import { fillDocx, buildCamKetDocx, saveBlob, docSo } from './hop-dong/docx.js';
import { putFile, getFile, delFile, photoUrl, forgetPhoto, shrinkImage } from './hop-dong/tep.js';
import { napDuLieuThu } from './hop-dong/du-lieu-thu.js'; // dữ liệu thử, bỏ khi có dữ liệu thật
import { attachBankPicker } from './ngan-hang.js';

const MAU_TV = './menus/hop-dong/HD-thu-viec.docx';
const MAU_LD = './menus/hop-dong/HD-lao-dong.docx';
const LUONG_TV = 0.85; // lương thử việc = 85% lương chính thức
const THANG_TV = 2; // thử việc 2 tháng

const GIAY_TO = [
  { key: 'lyLich', ten: 'Sơ yếu lý lịch' },
  { key: 'khamSK', ten: 'Giấy khám sức khoẻ' },
  { key: 'khaiSinh', ten: 'Giấy khai sinh' },
  { key: 'cccd', ten: 'CCCD công chứng' },
  { key: 'bangCap', ten: 'Bằng cấp công chứng', nhieu: true },
];
const QUAN_HE = ['Bố', 'Mẹ', 'Vợ', 'Chồng', 'Anh', 'Chị', 'Em', 'Khác'];
const PHONG_BAN = ['Bán hàng', 'Chăm sóc khách', 'Kho', 'Marketing', 'Kế toán', 'Quản lý'];

const CONG_TY_MAU = () => ({
  ten: 'CÔNG TY TNHH DƯỢC MỸ PHẨM UMIBIO',
  mst: '0111190571',
  diaChi: 'Biệt thự 8 Lô 1 Khu nhà ở Nam Thắng, Phường Đại Mỗ, Thành phố Hà Nội, Việt Nam',
  sdt: '0888663180',
  daiDien: 'NGUYỄN THỊ THU PHƯƠNG',
  chucVu: 'Giám đốc',
  uyQuyenSo: '', uyQuyenNgay: '', uyQuyenCua: '',
});

// ---------- Icon ----------
const I = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V5M7 10l5-5 5 5M5 20h14"/></svg>',
  build: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 20V8l8-4 8 4v12M9 20v-5h6v5M4 20h16"/></svg>',
};

// ---------- Ngày tháng, tiền ----------
const DAY = 86400000;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const parse = (s) => (s ? new Date(s + 'T00:00:00') : null);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmt = (s) => { const d = parse(s); return d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : '—'; };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
function addMonths(s, n) {
  const d = parse(s), day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
}
const daysUntil = (s) => Math.round((parse(s) - today()) / DAY);
const tuoi = (s) => { const b = parse(s); if (!b) return ''; const t = today(); let a = t.getFullYear() - b.getFullYear(); if (t < new Date(t.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
const num = (v) => Number(String(v ?? '').replace(/\D/g, '')) || 0;
const vnd = (n) => (n ? Number(n).toLocaleString('vi-VN') : '');
const money = (n) => (n ? vnd(n) + 'đ' : '—');
const initials = (t) => t.trim().split(/\s+/).slice(-2).map((w) => w[0]).join('').toUpperCase();
const kb = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

// ---------- Dữ liệu ----------
let dsStore, ctStore;
const ds = (ctx) => (dsStore ||= ctx.store('nhan-su', () => []));
const congTy = (ctx) => (ctStore ||= ctx.store('hop-dong:cong-ty', CONG_TY_MAU));

function hoSoMoi(ctx) {
  return {
    ngaySinh: '', quocTich: 'Việt Nam', diaChi: '', cccd: '', cccdNgayCap: '', cccdNoiCap: '', diaChiCCCD: '',
    lienHe: { ten: '', quanHe: 'Bố', sdt: '' }, bhxh: '', ngayBatDauTV: '', soThangThuViec: THANG_TV,
    pcAnTrua: 0, pcXangXe: 0,
    noiKy: '', diaDiem: congTy(ctx).get().diaChi, ldThang: 12,
    gioT2T6: '', gioT7: '', nghiTuan: '', hinhThucTra: 'Chuyển khoản', ngayTra: '10',
    baoTruocNgay: '30', khongCanhTranh: '', khongLoiKeo: '', phatThang: '', nguoiUyQuyenMat: '',
    soHDTV: '', soHDLD: '',
    baoCaoCho: '', congViec: '', mucTieu: '', nhiemVu: '', hocVan: '', kinhNghiem: '', kyNangCM: '', kyNangMem: '', yeuCauKhac: '', quyenHan: '',
    coAnh: false, scans: {},
  };
}
const hs = (nv) => nv.hoSo || {};
const soThangTVOf = (nv) => {
  const n = Number(hs(nv).soThangThuViec ?? nv.soThangThuViec);
  return [1, 2, 3].includes(n) ? n : THANG_TV;
};
function nextMaNV(list) {
  const max = list.reduce((mx, x) => {
    const m = String(x.id || '').match(/(\d+)/);
    return Math.max(mx, m ? parseInt(m[1], 10) : 0);
  }, 0);
  return 'U' + String(max + 1).padStart(3, '0');
}

// Mốc thử việc và hợp đồng lao động của một nhân viên.
function moc(nv) {
  const h = hs(nv);
  const soThangTV = soThangTVOf(nv);
  const tvTu = h.ngayBatDauTV || nv.ngayVao;
  const tvDen = addDays(addMonths(tvTu, soThangTV), -1);
  const ldTu = addDays(tvDen, 1);
  const thang = Number(h.ldThang ?? 12);
  const ldDen = thang > 0 ? addDays(addMonths(ldTu, thang), -1) : '';
  return { tvTu, tvDen, ldTu, ldDen, thang, soThangTV };
}
// Số hợp đồng theo mẫu: 0 & tháng & ngày _ năm. Ví dụ 05/09/2026 -> 0905_2026
const soTheoNgay = (s) => { const d = parse(s); return `0${d.getMonth() + 1}${String(d.getDate()).padStart(2, '0')}_${d.getFullYear()}`; };
const soTV = (nv) => (hs(nv).soHDTV || soTheoNgay(moc(nv).tvTu)) + '/HĐTV_UMIN';
const soLD = (nv) => (hs(nv).soHDLD || soTheoNgay(moc(nv).ldTu)) + '/HĐLĐ_UMIN';

const soGiayDu = (nv) => GIAY_TO.filter((g) => (hs(nv).scans?.[g.key] || []).length).length;

function tinhTrang(nv) {
  if (!nv.hoSo) return { key: 'chuaco', pill: 'xam', text: 'Chưa có hồ sơ' };
  const { tvTu, tvDen } = moc(nv);
  const toi = daysUntil(tvTu), con = daysUntil(tvDen);
  if (toi > 0) return { key: 'sapvao', pill: 'xam', text: 'Sắp vào làm', sub: `còn ${toi} ngày`, con };
  if (con < 0) return { key: 'chinhthuc', pill: 'warn-red', lv: 'row-warn', warn: true, text: 'Hết thử việc', sub: `quá ${Math.abs(con)} ngày · HĐLĐ từ ${fmt(moc(nv).ldTu)}`, con };
  if (con <= 14) return { key: 'saphet', pill: 'warn-red', lv: 'row-warn', warn: true, text: 'Sắp hết thử việc', sub: con === 0 ? 'hết hạn hôm nay' : `còn ${con} ngày`, con };
  return { key: 'thuviec', pill: 'xam', text: 'Đang thử việc', sub: `còn ${con} ngày`, con };
}

const FILTERS = [
  { key: 'all', label: 'Nhân sự', hint: 'đang làm việc', test: () => true },
  { key: 'thuviec', label: 'Đang thử việc', hint: '1–3 tháng, lương 85%', test: (nv, s) => ['thuviec', 'saphet', 'sapvao'].includes(s.key) },
  { key: 'saphet', label: 'Sắp hết thử việc', hint: 'còn 14 ngày trở xuống', test: (nv, s) => s.key === 'saphet' },
  { key: 'thieu', label: 'Thiếu giấy tờ', hint: 'chưa đủ 5 bản scan', test: (nv) => !!nv.hoSo && soGiayDu(nv) < GIAY_TO.length },
  { key: 'chuaco', label: 'Chưa có hồ sơ', hint: 'cần bổ sung', test: (nv, s) => s.key === 'chuaco' },
];
const ui = { filter: 'all', q: '' };

// ---------- Bảng theo dõi ----------
export function renderHopDong(container, ctx) {
  napDuLieuThu(ctx, { ds, hoSoMoi, GIAY_TO, putFile, forgetPhoto })
    .then((moi) => { if (moi && container.isConnected) renderHopDong(container, ctx); })
    .catch((e) => console.error('Dữ liệu thử', e));
  const isAdmin = ctx.role === 'admin';
  const all = ds(ctx).get().filter((nv) => nv.trangThai !== 'nghi');
  const q = ui.q.trim().toLowerCase();
  const rows = all
    .filter((nv) => !q || [nv.ten, nv.id, nv.sdt, hs(nv).cccd].some((v) => String(v || '').toLowerCase().includes(q)))
    .map((nv) => ({ nv, s: tinhTrang(nv) }));
  const f = FILTERS.find((x) => x.key === ui.filter) || FILTERS[0];
  const order = { saphet: 0, thuviec: 1, sapvao: 2, chinhthuc: 3, chuaco: 4 };
  const shown = rows.filter(({ nv, s }) => f.test(nv, s))
    .sort((a, b) => order[a.s.key] - order[b.s.key] || moc(b.nv).tvTu.localeCompare(moc(a.nv).tvTu));

  const allRows = all.map((nv) => ({ nv, s: tinhTrang(nv) }));
  const canhBao = allRows
    .filter(({ s }) => s.key === 'saphet' || s.key === 'chinhthuc')
    .sort((a, b) => a.s.con - b.s.con);
  const alertHtml = canhBao.length ? `
    <div class="nv-alert">
      <div class="nv-alert-t"><b>Cần xử lý thử việc (${canhBao.length}):</b> ${canhBao.map(({ nv, s }) => {
        const tag = s.key === 'saphet' ? (s.con === 0 ? 'hết hôm nay' : `còn ${s.con} ngày`) : `quá hạn ${Math.abs(s.con)} ngày`;
        return `<button class="lnk hd-alert-nv" data-open="${nv.id}">${ctx.esc(nv.ten)}</button> <span class="sub">(${tag})</span>`;
      }).join(' · ')}</div>
    </div>` : '';

  const titles = { all: 'Tất cả nhân sự', thuviec: 'Đang thử việc', saphet: 'Sắp hết thử việc', thieu: 'Thiếu giấy tờ', chuaco: 'Chưa có hồ sơ' };
  container.innerHTML = `
    ${alertHtml}
    <div class="stats">
      ${FILTERS.map((x) => `<button class="stat ${x.key === f.key ? 'on' : ''}" data-f="${x.key}"><span class="lb">${x.dot ? `<i style="background:${x.dot}"></i>` : ''}${x.label}</span><span class="v">${rows.filter(({ nv, s }) => x.test(nv, s)).length}</span><span class="hint">${x.hint}</span></button>`).join('')}
    </div>
    <div class="card">
      <div class="tbar"><span class="ttl">${titles[f.key]}</span><span class="cnt">${shown.length} người</span>
        <div class="hd-tools">
          <label class="search hd-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="hdq" placeholder="Tìm tên, mã, điện thoại, CCCD" value="${ctx.esc(ui.q)}"></label>
          ${isAdmin ? `<button class="btn sm" id="hdCty">${I.build} Công ty</button><button class="btn primary sm" id="hdAdd">${I.plus} Nhân sự mới</button>` : ''}
        </div>
      </div>
      ${shown.length ? `<div class="hd-scroll"><table class="dt soft">
        <thead><tr>
          <th>Mã NV</th><th>Nhân sự</th><th>Ngày bắt đầu làm việc</th><th>Thử việc</th>
          ${isAdmin ? '<th class="r">Lương thử việc · chính thức</th><th class="r">Lương Offer</th>' : ''}
          <th>Giấy tờ</th><th>Tình trạng</th>${isAdmin ? '<th class="r">Tải hợp đồng</th>' : ''}
        </tr></thead>
        <tbody>${shown.map(({ nv, s }) => {
          const m = moc(nv), du = soGiayDu(nv), co = !!nv.hoSo;
          return `<tr class="click ${s.lv || ''}" data-id="${nv.id}">
            <td><span class="nv-code">${ctx.esc(nv.id)}</span></td>
            <td><div class="who"><span class="mono hd-ava" data-photo="${co && hs(nv).coAnh ? nv.id : ''}">${ctx.esc(initials(nv.ten))}</span><div><div class="nm">${ctx.esc(nv.ten)}</div><div class="ds">${ctx.esc(nv.chucVu || '—')} · ${ctx.esc(nv.boPhan || '—')}</div></div></div></td>
            <td class="num">${fmt(nv.ngayVao)}</td>
            <td>${co ? `<div class="two"><div class="a num">${fmt(m.tvTu)} · ${m.soThangTV} tháng</div><div class="b num">đến ${fmt(m.tvDen)}</div></div>` : '<span class="sub">—</span>'}</td>
            ${isAdmin ? `<td class="r"><div class="two"><div class="a num">${money(Math.round(nv.luong * LUONG_TV))}</div><div class="b num">${money(nv.luong)}</div></div></td><td class="r num">${money(nv.luongOffer)}</td>` : ''}
            <td>${co ? `<span class="hd-docs ${du === GIAY_TO.length ? 'ok' : ''}">${du}/${GIAY_TO.length}</span>` : '<span class="sub">—</span>'}</td>
            <td><span class="pill ${s.pill}"><i></i>${s.text}</span>${s.sub ? `<div class="when ${s.warn ? 'when-red' : ''}">${s.sub}</div>` : ''}</td>
            ${isAdmin ? `<td class="r"><div class="hd-dl"><button class="btn sm" data-dl="tv" title="Tải hợp đồng thử việc">${I.down} HĐTV</button><button class="btn sm" data-dl="ld" title="Tải hợp đồng lao động">${I.down} HĐLĐ</button><button class="btn sm" data-dl="ck" title="Tải bản cam kết riêng">${I.down} Cam kết</button></div></td>` : ''}
          </tr>`;
        }).join('')}</tbody>
      </table></div>` : `<div class="empty-row">${all.length ? 'Không có nhân sự nào khớp.' : 'Chưa có nhân sự nào. Bấm "Nhân sự mới" để thêm.'}</div>`}
    </div>`;

  container.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => openHoSo(ctx, b.dataset.open)));

  container.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { ui.filter = b.dataset.f === ui.filter ? 'all' : b.dataset.f; renderHopDong(container, ctx); }));
  const qi = container.querySelector('#hdq');
  qi.oninput = () => { ui.q = qi.value; renderHopDong(container, ctx); const n = container.querySelector('#hdq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  container.querySelector('#hdAdd')?.addEventListener('click', () => openForm(ctx, null));
  container.querySelector('#hdCty')?.addEventListener('click', () => openCongTy(ctx));
  container.querySelectorAll('tr[data-id]').forEach((tr) => {
    tr.onclick = (e) => {
      const id = tr.dataset.id;
      const dl = e.target.closest('[data-dl]');
      if (dl) {
        e.stopPropagation();
        if (!ds(ctx).get().find((x) => x.id === id)?.hoSo) { ctx.toast('Cần bổ sung hồ sơ trước khi tải hợp đồng'); return openForm(ctx, id); }
        return taiHopDong(ctx, id, dl.dataset.dl);
      }
      openHoSo(ctx, id);
    };
  });
  fillPhotos(container);
}

async function fillPhotos(root) {
  for (const el of root.querySelectorAll('[data-photo]')) {
    const id = el.dataset.photo;
    if (!id) continue;
    const u = await photoUrl(id);
    if (u) el.innerHTML = `<img src="${u}" alt="">`;
  }
}

// ---------- Hồ sơ nhân sự ----------
export function openHoSo(ctx, id) {
  const nv = ds(ctx).get().find((x) => x.id === id);
  if (!nv) return;
  if (!nv.hoSo) {
    if (ctx.role === 'admin') return openForm(ctx, id);
    return ctx.toast('Nhân viên này chưa có hồ sơ');
  }
  const h = hs(nv), m = moc(nv), s = tinhTrang(nv), isAdmin = ctx.role === 'admin';
  const e = ctx.esc;
  const kv = (k, v) => `<dt>${k}</dt><dd>${v || '—'}</dd>`;
  const d = ctx.openDrawer(`Hồ sơ nhân sự <span style="font-weight:500;color:var(--ink-3)">${nv.id}</span>`, `
    <div class="dhead hd-head">
      <div class="hd-photo" data-photo="${h.coAnh ? nv.id : ''}">${e(initials(nv.ten))}</div>
      <div><div class="nm">${e(nv.ten)}</div><div class="ds">${e(nv.chucVu || '—')} · ${e(nv.boPhan || '—')}</div>
      <div style="margin-top:6px"><span class="pill ${s.pill}"><i></i>${s.text}</span> <span class="when ${s.warn ? 'when-red' : ''}" style="display:inline">${s.sub || ''}</span></div></div>
    </div>

    <div class="sec-t">Thông tin cá nhân</div>
    <dl class="kv">
      ${kv('Ngày sinh', h.ngaySinh ? `${fmt(h.ngaySinh)} <span class="sub">(${tuoi(h.ngaySinh)} tuổi)</span>` : '')}
      ${kv('Số điện thoại', e(nv.sdt))}
      ${kv('Địa chỉ', e(h.diaChi))}
      ${kv('Số CCCD', e(h.cccd) + (h.cccdNgayCap || h.cccdNoiCap ? `<div class="sub">cấp ${fmt(h.cccdNgayCap)}${h.cccdNoiCap ? ' tại ' + e(h.cccdNoiCap) : ''}</div>` : ''))}
      ${kv('Địa chỉ trên CCCD', e(h.diaChiCCCD))}
      ${kv('Mã số BHXH', e(h.bhxh))}
      ${kv('Người liên hệ', h.lienHe?.ten ? `${e(h.lienHe.ten)} <span class="sub">(${e(h.lienHe.quanHe)})</span><div>${e(h.lienHe.sdt)}</div>` : '')}
    </dl>

    <div class="sec-t">Thử việc và hợp đồng</div>
    <dl class="kv">
      ${kv('Ngày bắt đầu làm việc', fmt(nv.ngayVao))}
      ${kv('Thử việc', `${fmt(m.tvTu)} → ${fmt(m.tvDen)} <span class="sub">(${m.soThangTV} tháng)</span>`)}
      ${isAdmin ? kv('Lương thử việc', `${money(Math.round(nv.luong * LUONG_TV))} <span class="sub">85% × ${money(nv.luong)}</span>`) : ''}
      ${isAdmin ? kv('Lương Offer', money(nv.luongOffer)) : ''}
      ${isAdmin && (h.pcAnTrua || h.pcXangXe) ? kv('Phụ cấp', [h.pcAnTrua && `ăn trưa ${money(h.pcAnTrua)}/ngày`, h.pcXangXe && `xăng xe ${money(h.pcXangXe)}/tháng`].filter(Boolean).join(' · ')) : ''}
      ${kv('Tài khoản nhận lương', nv.soTaiKhoan || nv.nganHang ? `${e(nv.soTaiKhoan || '—')}${nv.nganHang ? ` <span class="sub">(${e(nv.nganHang)})</span>` : ''}` : '')}
      ${kv('HĐ lao động', `từ ${fmt(m.ldTu)} ${m.thang > 0 ? `đến ${fmt(m.ldDen)} <span class="sub">(${m.thang} tháng)</span>` : '<span class="sub">(không xác định thời hạn)</span>'}`)}
      ${kv('Số HĐ thử việc', e(soTV(nv)))}
      ${kv('Số HĐ lao động', e(soLD(nv)))}
      ${kv('Bản cam kết', [
        `báo trước ${e(h.baoTruocNgay || '30')} ngày`,
        h.khongCanhTranh && `không cạnh tranh ${e(h.khongCanhTranh)} tháng`,
        h.khongLoiKeo && `không lôi kéo ${e(h.khongLoiKeo)} tháng`,
        h.phatThang && `phạt ${e(h.phatThang)} tháng lương`,
      ].filter(Boolean).join(' · '))}
    </dl>
    ${isAdmin ? `<div class="hd-dlrow"><button class="btn" data-dl="tv">${I.down} Tải HĐ thử việc</button><button class="btn" data-dl="ld">${I.down} Tải HĐ lao động</button><button class="btn" data-dl="ck">${I.down} Tải bản cam kết</button></div>` : ''}

    <div class="sec-t">Hồ sơ xin việc (bản scan) <span class="hd-docs ${soGiayDu(nv) === GIAY_TO.length ? 'ok' : ''}" style="margin-left:6px">${soGiayDu(nv)}/${GIAY_TO.length}</span></div>
    <div class="hd-scans">${GIAY_TO.map((g) => {
      const fs = h.scans?.[g.key] || [];
      return `<div class="hd-scan">
        <div class="hd-scan-h">
          <span class="hd-tick ${fs.length ? 'ok' : ''}">${fs.length ? '✓' : ''}</span>
          <b>${g.ten}</b>${fs.length ? '' : '<span class="hd-miss">Còn thiếu</span>'}
          ${isAdmin ? `<label class="btn sm hd-up">${I.up} ${fs.length && !g.nhieu ? 'Thay' : 'Tải lên'}<input type="file" accept="image/*,application/pdf" ${g.nhieu ? 'multiple' : ''} data-up="${g.key}" hidden></label>` : ''}
        </div>
        ${fs.map((f) => `<div class="hd-file">
          <span class="hd-fn" title="${e(f.name)}">${e(f.name)}</span><span class="sub">${kb(f.size)} · ${fmt(f.ngay)}</span>
          <button class="lnk" data-view="${g.key}|${f.id}">Xem</button>
          <button class="lnk" data-get="${g.key}|${f.id}">Tải</button>
          ${isAdmin ? `<button class="lnk hd-del" data-del="${g.key}|${f.id}">Xoá</button>` : ''}
        </div>`).join('')}
      </div>`;
    }).join('')}</div>`,
    isAdmin ? `<button class="btn" data-close>Đóng</button><button class="btn primary" id="hdEdit">Sửa thông tin</button>` : `<button class="btn" data-close>Đóng</button>`);

  fillPhotos(d);
  d.querySelector('#hdEdit')?.addEventListener('click', () => openForm(ctx, id));
  d.querySelectorAll('[data-dl]').forEach((b) => (b.onclick = () => taiHopDong(ctx, id, b.dataset.dl)));
  d.querySelectorAll('[data-up]').forEach((inp) => (inp.onchange = () => upScan(ctx, id, inp.dataset.up, [...inp.files])));
  const meta = (v) => { const [k, fid] = v.split('|'); return { k, f: (hs(nv).scans?.[k] || []).find((x) => x.id === fid) }; };
  d.querySelectorAll('[data-view]').forEach((b) => (b.onclick = async () => {
    const { k, f } = meta(b.dataset.view);
    const blob = await getFile(`${id}/${k}/${f.id}`);
    if (!blob) return ctx.toast('Không tìm thấy file trên máy này');
    window.open(URL.createObjectURL(blob), '_blank');
  }));
  d.querySelectorAll('[data-get]').forEach((b) => (b.onclick = async () => {
    const { k, f } = meta(b.dataset.get);
    const blob = await getFile(`${id}/${k}/${f.id}`);
    if (!blob) return ctx.toast('Không tìm thấy file trên máy này');
    saveBlob(blob, f.name);
  }));
  d.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
    const { k, f } = meta(b.dataset.del);
    if (!confirm(`Xoá file "${f.name}"? Không khôi phục được.`)) return;
    await delFile(`${id}/${k}/${f.id}`);
    capNhat(ctx, id, (x) => { x.hoSo.scans[k] = x.hoSo.scans[k].filter((y) => y.id !== f.id); });
    ctx.toast('Đã xoá file');
    openHoSo(ctx, id);
    ctx.refresh();
  }));
}

function capNhat(ctx, id, fn) {
  const list = ds(ctx).get();
  const nv = list.find((x) => x.id === id);
  fn(nv);
  ds(ctx).set(list);
  return nv;
}

async function upScan(ctx, id, key, files) {
  if (!files.length) return;
  const g = GIAY_TO.find((x) => x.key === key);
  const nv = ds(ctx).get().find((x) => x.id === id);
  const old = nv.hoSo.scans?.[key] || [];
  const added = [];
  for (const file of files) {
    if (!/^image\/|application\/pdf/.test(file.type)) { ctx.toast(`${file.name}: chỉ nhận ảnh hoặc PDF`); continue; }
    const fid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await putFile(`${id}/${key}/${fid}`, file);
    added.push({ id: fid, name: file.name, size: file.size, type: file.type, ngay: iso(today()) });
  }
  if (!added.length) return;
  if (!g.nhieu) for (const f of old) await delFile(`${id}/${key}/${f.id}`);
  capNhat(ctx, id, (x) => { x.hoSo.scans ||= {}; x.hoSo.scans[key] = g.nhieu ? [...old, ...added] : added; });
  ctx.toast(`Đã tải lên ${g.ten}`);
  openHoSo(ctx, id);
  ctx.refresh();
}

// ---------- Form nhân sự mới / sửa ----------
function openForm(ctx, id) {
  const list = ds(ctx).get();
  const cu = id ? list.find((x) => x.id === id) : null;
  const nv = cu || { id: nextMaNV(list), ten: '', sdt: '', boPhan: '', chucVu: '', ngayVao: iso(today()), luong: 0, luongOffer: 0, soTaiKhoan: '', nganHang: '' };
  const h = { ...hoSoMoi(ctx), ...(cu?.hoSo || {}) };
  if (!h.ngayBatDauTV) h.ngayBatDauTV = nv.ngayVao;
  h.soThangThuViec = [1, 2, 3].includes(Number(h.soThangThuViec ?? nv.soThangThuViec)) ? Number(h.soThangThuViec ?? nv.soThangThuViec) : THANG_TV;
  const e = ctx.esc;
  const phong = [...new Set([...PHONG_BAN, ...list.map((x) => x.boPhan).filter(Boolean)])];
  const inp = (name, label, val, attrs = '') => `<div class="field"><label>${label}</label><input name="${name}" value="${e(val ?? '')}" ${attrs}></div>`;
  const date = (name, label, val, req = '') => `<div class="field"><label>${label}</label><input type="date" name="${name}" value="${val || ''}" ${req}></div>`;
  const tien = (name, label, val, req = '') => `<div class="field"><label>${label}</label><input name="${name}" inputmode="numeric" data-money value="${vnd(val)}" ${req}></div>`;
  const area = (name, label, val, ph = '') => `<div class="field"><label>${label}</label><textarea name="${name}" rows="2" placeholder="${ph}">${e(val ?? '')}</textarea></div>`;
  const R = 'required';

  const d = ctx.openDrawer(cu ? (cu.hoSo ? 'Sửa hồ sơ nhân sự' : 'Bổ sung hồ sơ nhân sự') : 'Nhân sự mới', `
    <form id="hdf" autocomplete="off">
      <div class="hd-photo-pick">
        <div class="hd-photo" id="hdPhoto" data-photo="${cu && h.coAnh ? cu.id : ''}">${nv.ten ? e(initials(nv.ten)) : 'Ảnh'}</div>
        <label class="btn sm">${I.up} Chọn ảnh chân dung<input type="file" accept="image/*" id="hdAnh" hidden></label>
      </div>

      <div class="sec-t">Thông tin cơ bản</div>
      <div class="row2">
        ${inp('maNV', 'Mã nhân viên *', cu ? cu.id : nv.id, R + ' placeholder="VD: U001"')}
        ${inp('ten', 'Họ và tên *', nv.ten, R)}
      </div>
      <div class="row2">
        <div class="field"><label>Ngày sinh * <span class="sub" id="hdTuoi">${h.ngaySinh ? tuoi(h.ngaySinh) + ' tuổi' : ''}</span></label><input type="date" name="ngaySinh" value="${h.ngaySinh}" required></div>
        ${inp('sdt', 'Số điện thoại *', nv.sdt, R + ' inputmode="tel"')}
      </div>
      ${inp('diaChi', 'Địa chỉ hiện tại *', h.diaChi, R)}
      <div class="row2">
        <div class="field"><label>Phòng ban *</label><input name="boPhan" list="hdPhong" value="${e(nv.boPhan)}" required><datalist id="hdPhong">${phong.map((p) => `<option value="${e(p)}">`).join('')}</datalist></div>
        ${inp('chucVu', 'Chức vụ *', nv.chucVu, R)}
      </div>
      <div class="row2">
        ${date('ngayVao', 'Ngày bắt đầu làm việc *', nv.ngayVao, R)}
        ${date('ngayBatDauTV', 'Ngày bắt đầu thử việc *', h.ngayBatDauTV, R)}
      </div>
      <div class="row2">
        <div class="field"><label>Thời gian thử việc *</label><select name="soThangThuViec">
          ${[1, 2, 3].map((n) => `<option value="${n}" ${Number(h.soThangThuViec) === n ? 'selected' : ''}>${n} tháng</option>`).join('')}
        </select></div>
        <div></div>
      </div>
      <div class="hd-note" id="hdMoc"></div>

      <div class="sec-t">Căn cước công dân</div>
      <div class="row2">
        ${inp('cccd', 'Số CCCD *', h.cccd, R + ' inputmode="numeric"')}
        ${date('cccdNgayCap', 'Ngày cấp', h.cccdNgayCap)}
      </div>
      <div class="row2">
        ${inp('cccdNoiCap', 'Nơi cấp', h.cccdNoiCap, 'placeholder="Cục Cảnh sát QLHC về TTXH"')}
        ${inp('quocTich', 'Quốc tịch', h.quocTich)}
      </div>
      ${inp('diaChiCCCD', 'Địa chỉ trên CCCD (thường trú) *', h.diaChiCCCD, R)}

      <div class="sec-t">Người liên hệ khi cần</div>
      ${inp('lhTen', 'Họ tên *', h.lienHe?.ten, R)}
      <div class="row2">
        <div class="field"><label>Quan hệ *</label><select name="lhQuanHe">${QUAN_HE.map((q) => `<option ${q === h.lienHe?.quanHe ? 'selected' : ''}>${q}</option>`).join('')}</select></div>
        ${inp('lhSdt', 'Số điện thoại *', h.lienHe?.sdt, R + ' inputmode="tel"')}
      </div>

      <div class="sec-t">Bảo hiểm và lương</div>
      <div class="row2">
        ${inp('bhxh', 'Mã số BHXH', h.bhxh, 'inputmode="numeric"')}
        ${tien('luongOffer', 'Lương Offer (đồng/tháng)', nv.luongOffer)}
      </div>
      <div class="row2">
        ${tien('luong', 'Lương chính thức (đồng/tháng) *', nv.luong, R)}
        <div class="field"><label>Lương thử việc (85%)</label><input id="hdLuongTV" disabled value="${vnd(Math.round(nv.luong * LUONG_TV))}"></div>
      </div>
      <div class="row2">
        ${tien('pcAnTrua', 'Phụ cấp ăn trưa (đồng/ngày)', h.pcAnTrua)}
        ${tien('pcXangXe', 'Phụ cấp xăng xe (đồng/tháng)', h.pcXangXe)}
      </div>
      <div class="row2">
        ${inp('soTaiKhoan', 'Số tài khoản nhận lương', nv.soTaiKhoan, 'inputmode="numeric"')}
        ${inp('nganHang', 'Ngân hàng', nv.nganHang, 'placeholder="VD: Techcombank, Vietcombank"')}
      </div>

      <div class="sec-t">Điều khoản hợp đồng</div>
      <div class="row2">
        ${inp('noiKy', 'Nơi ký hợp đồng', h.noiKy, 'placeholder="VD: Hà Nội"')}
        <div class="field"><label>Thời hạn HĐ lao động</label><select name="ldThang">
          ${[12, 24, 36].map((n) => `<option value="${n}" ${Number(h.ldThang) === n ? 'selected' : ''}>${n} tháng</option>`).join('')}
          <option value="0" ${Number(h.ldThang) === 0 ? 'selected' : ''}>Không xác định thời hạn</option>
        </select></div>
      </div>
      ${inp('diaDiem', 'Địa điểm làm việc', h.diaDiem)}
      <div class="row2">
        ${inp('gioT2T6', 'Giờ làm thứ Hai đến thứ Sáu', h.gioT2T6, 'placeholder="VD: 8h00 - 17h30"')}
        ${inp('gioT7', 'Giờ làm thứ Bảy', h.gioT7, 'placeholder="VD: 8h00 - 12h00"')}
      </div>
      <div class="row2">
        ${inp('nghiTuan', 'Nghỉ hằng tuần', h.nghiTuan, 'placeholder="VD: Chủ nhật"')}
        ${inp('hinhThucTra', 'Hình thức trả lương', h.hinhThucTra)}
      </div>
      <div class="row2">
        ${inp('ngayTra', 'Ngày trả lương hằng tháng', h.ngayTra, 'inputmode="numeric"')}
        ${inp('nguoiUyQuyenMat', 'Người duyệt tiết lộ thông tin mật', h.nguoiUyQuyenMat, 'placeholder="VD: Giám đốc"')}
      </div>
      <div class="row2">
        ${inp('soHDTV', 'Số HĐ thử việc', h.soHDTV, 'placeholder="tự động"')}
        ${inp('soHDLD', 'Số HĐ lao động', h.soHDLD, 'placeholder="tự động"')}
      </div>
      <div class="hd-note" id="hdSo"></div>

      <div class="sec-t">Bản cam kết riêng</div>
      <p class="hd-note">Tách riêng khỏi hợp đồng thử việc / lao động để nhân sự ký độc lập.</p>
      <div class="row2">
        ${inp('baoTruocNgay', 'Báo trước khi xin nghỉ (ngày)', h.baoTruocNgay || '30', 'inputmode="numeric" placeholder="30"')}
        ${inp('phatThang', 'Phạt vi phạm (số tháng lương)', h.phatThang, 'inputmode="numeric"')}
      </div>
      <div class="row2">
        ${inp('khongCanhTranh', 'Không cạnh tranh (tháng)', h.khongCanhTranh, 'inputmode="numeric"')}
        ${inp('khongLoiKeo', 'Không lôi kéo (tháng)', h.khongLoiKeo, 'inputmode="numeric"')}
      </div>

      <div class="sec-t">Mô tả công việc (phụ lục HĐ thử việc)</div>
      ${inp('baoCaoCho', 'Báo cáo cho (cấp trên trực tiếp)', h.baoCaoCho)}
      ${area('congViec', 'Công việc cụ thể (in vào HĐ lao động)', h.congViec)}
      ${area('mucTieu', 'Mục tiêu công việc', h.mucTieu, '1-2 câu')}
      ${area('nhiemVu', 'Nhiệm vụ chính (mỗi dòng một ý, tối đa 4 dòng)', h.nhiemVu)}
      <div class="row2">
        ${inp('hocVan', 'Trình độ học vấn', h.hocVan)}
        ${inp('kinhNghiem', 'Kinh nghiệm làm việc', h.kinhNghiem)}
      </div>
      <div class="row2">
        ${inp('kyNangCM', 'Kỹ năng chuyên môn', h.kyNangCM)}
        ${inp('kyNangMem', 'Kỹ năng mềm', h.kyNangMem)}
      </div>
      ${inp('yeuCauKhac', 'Yêu cầu khác', h.yeuCauKhac)}
      ${area('quyenHan', 'Quyền hạn', h.quyenHan)}
      <p class="hd-note">Ô để trống sẽ in dấu chấm để viết tay. File scan tải lên trong hồ sơ sau khi lưu.</p>
    </form>`,
    `<button class="btn" data-close>Huỷ</button><button class="btn primary" id="hdSave">${cu ? 'Lưu hồ sơ' : 'Thêm nhân sự'}</button>`);

  fillPhotos(d);
  const form = d.querySelector('#hdf');
  attachBankPicker(form.elements.nganHang);
  const val = (n) => form.elements[n].value;
  let anhMoi = null;

  d.querySelectorAll('[data-money]').forEach((x) => (x.oninput = () => {
    const n = num(x.value);
    x.value = n ? vnd(n) : '';
    if (x.name === 'luong') d.querySelector('#hdLuongTV').value = vnd(Math.round(n * LUONG_TV));
  }));
  form.elements.ngaySinh.oninput = () => { d.querySelector('#hdTuoi').textContent = val('ngaySinh') ? tuoi(val('ngaySinh')) + ' tuổi' : ''; };
  const veMoc = () => {
    const t = val('ngayBatDauTV');
    if (!t) { d.querySelector('#hdMoc').textContent = ''; d.querySelector('#hdSo').textContent = ''; return; }
    const m = moc({ ngayVao: t, hoSo: { ngayBatDauTV: t, soThangThuViec: val('soThangThuViec'), ldThang: val('ldThang') } });
    d.querySelector('#hdMoc').innerHTML = `Thử việc ${m.soThangTV} tháng: <b>${fmt(m.tvTu)}</b> → <b>${fmt(m.tvDen)}</b>. HĐ lao động từ <b>${fmt(m.ldTu)}</b>${m.thang > 0 ? ` đến <b>${fmt(m.ldDen)}</b>` : ', không xác định thời hạn'}.`;
    d.querySelector('#hdSo').innerHTML = `Số tự động: <b>${val('soHDTV') || soTheoNgay(m.tvTu)}/HĐTV_UMIN</b> và <b>${val('soHDLD') || soTheoNgay(m.ldTu)}/HĐLĐ_UMIN</b>.`;
  };
  ['ngayBatDauTV', 'soThangThuViec', 'ldThang', 'soHDTV', 'soHDLD'].forEach((n) => form.elements[n].addEventListener('input', veMoc));
  form.elements.soThangThuViec.addEventListener('change', veMoc);
  form.elements.ldThang.addEventListener('change', veMoc);
  form.elements.ngayVao.addEventListener('change', () => { if (!val('ngayBatDauTV')) { form.elements.ngayBatDauTV.value = val('ngayVao'); veMoc(); } });
  veMoc();

  d.querySelector('#hdAnh').onchange = async (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    anhMoi = await shrinkImage(f).catch(() => null);
    if (!anhMoi) return ctx.toast('Không đọc được ảnh này');
    d.querySelector('#hdPhoto').innerHTML = `<img src="${URL.createObjectURL(anhMoi)}" alt="">`;
  };

  d.querySelector('#hdSave').onclick = async () => {
    if (!form.reportValidity()) return;
    const v = Object.fromEntries(new FormData(form));
    const trim = (s) => String(s ?? '').trim();
    const all = ds(ctx).get();
    const maNV = trim(v.maNV).toUpperCase() || (cu ? cu.id : nextMaNV(all));
    if (all.some((y) => String(y.id || '').toUpperCase() === maNV && y.id !== id)) {
      return ctx.toast(`Mã nhân viên ${maNV} đã tồn tại`);
    }
    const soThangThuViec = [1, 2, 3].includes(Number(v.soThangThuViec)) ? Number(v.soThangThuViec) : THANG_TV;
    const goc = {
      ten: trim(v.ten), sdt: trim(v.sdt), boPhan: trim(v.boPhan), chucVu: trim(v.chucVu),
      ngayVao: v.ngayVao, luong: num(v.luong), luongOffer: num(v.luongOffer),
      soTaiKhoan: trim(v.soTaiKhoan), nganHang: trim(v.nganHang), soThangThuViec,
    };
    const hoSo = {
      ...h,
      ngaySinh: v.ngaySinh, quocTich: trim(v.quocTich) || 'Việt Nam', diaChi: trim(v.diaChi),
      cccd: trim(v.cccd), cccdNgayCap: v.cccdNgayCap, cccdNoiCap: trim(v.cccdNoiCap), diaChiCCCD: trim(v.diaChiCCCD),
      lienHe: { ten: trim(v.lhTen), quanHe: v.lhQuanHe, sdt: trim(v.lhSdt) },
      bhxh: trim(v.bhxh), ngayBatDauTV: v.ngayBatDauTV, soThangThuViec,
      pcAnTrua: num(v.pcAnTrua), pcXangXe: num(v.pcXangXe), ldThang: Number(v.ldThang),
    };
    for (const k of ['noiKy', 'diaDiem', 'gioT2T6', 'gioT7', 'nghiTuan', 'hinhThucTra', 'ngayTra', 'baoTruocNgay', 'khongCanhTranh', 'khongLoiKeo', 'phatThang', 'nguoiUyQuyenMat', 'soHDTV', 'soHDLD', 'baoCaoCho', 'congViec', 'mucTieu', 'nhiemVu', 'hocVan', 'kinhNghiem', 'kyNangCM', 'kyNangMem', 'yeuCauKhac', 'quyenHan']) hoSo[k] = trim(v[k]);
    hoSo.soHDTV = hoSo.soHDTV.replace(/\/HĐTV_UMIN$/i, '');
    hoSo.soHDLD = hoSo.soHDLD.replace(/\/HĐLĐ_UMIN$/i, '');

    let nvId = maNV;
    const m = moc({ ngayVao: goc.ngayVao, soThangThuViec, hoSo });
    if (cu) {
      const x = all.find((y) => y.id === id);
      Object.assign(x, goc, { id: maNV, hoSo });
      if (x.loaiHD === 'Thử việc') x.hetHanHD = m.tvDen;
    } else {
      // Các trường gốc của menu Nhân sự: nhân sự mới vào là đang thử việc, hết hạn = ngày hết thử việc.
      all.push({ id: nvId, ...goc, loaiHD: 'Thử việc', hetHanHD: m.tvDen, trangThai: 'dang_lam', ngayNghi: '', ghiChu: '', hoSo });
    }
    if (anhMoi) {
      await putFile(nvId + '/anh', anhMoi);
      forgetPhoto(nvId);
      all.find((y) => y.id === nvId).hoSo.coAnh = true;
    }
    ds(ctx).set(all);
    ctx.toast(cu ? 'Đã lưu hồ sơ' : `Đã thêm ${goc.ten} (${nvId})`);
    openHoSo(ctx, nvId);
    ctx.refresh();
  };
}

// ---------- Thông tin công ty (bên A) ----------
function openCongTy(ctx) {
  const c = congTy(ctx).get();
  const e = ctx.esc;
  const inp = (n, l, ph = '') => `<div class="field"><label>${l}</label><input name="${n}" value="${e(c[n] || '')}" placeholder="${ph}"></div>`;
  const d = ctx.openDrawer('Thông tin công ty (bên A)', `
    <p class="hd-note" style="margin-top:0">Dùng chung cho mọi hợp đồng.</p>
    <form id="ctf">
      ${inp('ten', 'Tên doanh nghiệp')}
      <div class="row2">${inp('mst', 'Mã số doanh nghiệp')}${inp('sdt', 'Điện thoại')}</div>
      ${inp('diaChi', 'Địa chỉ trụ sở')}
      <div class="row2">${inp('daiDien', 'Người đại diện')}${inp('chucVu', 'Chức vụ')}</div>
      <div class="sec-t">Giấy ủy quyền (nếu có)</div>
      <div class="row2">${inp('uyQuyenSo', 'Số giấy ủy quyền')}${inp('uyQuyenNgay', 'Ngày ủy quyền', 'dd/mm/yyyy')}</div>
      ${inp('uyQuyenCua', 'Của (người/đơn vị ủy quyền)')}
    </form>`,
    `<button class="btn" data-close>Huỷ</button><button class="btn primary" id="ctSave">Lưu</button>`);
  d.querySelector('#ctSave').onclick = () => {
    const v = Object.fromEntries(new FormData(d.querySelector('#ctf')));
    Object.keys(v).forEach((k) => (v[k] = String(v[k]).trim()));
    congTy(ctx).set({ ...c, ...v });
    ctx.closeDrawer();
    ctx.toast('Đã lưu thông tin công ty');
  };
}

// ---------- Tải hợp đồng ----------
const FALLBACK = { mucTieu: 'Tóm tắt mục đích chính của vị trí công việc này trong 1-2 câu.' };

async function taiHopDong(ctx, id, loai) {
  const nv = ds(ctx).get().find((x) => x.id === id);
  if (!nv?.hoSo) return ctx.toast('Cần bổ sung hồ sơ trước');
  const values = giaTriHopDong(ctx, nv, loai);
  try {
    if (loai === 'ck') {
      ctx.toast('Đang tạo bản cam kết…');
      const blob = buildCamKetDocx(values);
      saveBlob(blob, tenFile(nv, 'ck'));
      ctx.toast('Đã tải bản cam kết');
      return;
    }
    ctx.toast('Đang tạo hợp đồng…');
    const m = moc(nv);
    const transformTV = loai === 'tv' ? (xml) => {
      const soThang = String(m.soThangTV).padStart(2, '0');
      let out = xml.replace('Thời gian thử việc là 02 tháng', `Thời gian thử việc là ${soThang} tháng`);
      // Đổi phụ cấp xăng xe sang VNĐ/tháng trong đoạn chứa {{pcXangXe}}
      out = out.replace(/<w:p[ >](?:(?!<\/w:p>)[\s\S])*?\{\{pcXangXe\}\}[\s\S]*?<\/w:p>/, (para) =>
        para
          .replace('{{pcXangXe}} VNĐ/ngày', '{{pcXangXe}} VNĐ/tháng')
          .replace(/<w:r\b[^>]*>(?:(?!<\/w:r>)[\s\S])*?<w:t[^>]*>(?:,\s*|áp dụng cho số ngày đi làm thực tế\s*)<\/w:t><\/w:r>/g, '')
      );
      return out;
    } : null;
    const blob = await fillDocx(loai === 'tv' ? MAU_TV : MAU_LD, values, FALLBACK, transformTV);
    saveBlob(blob, tenFile(nv, loai));
    ctx.toast('Đã tải hợp đồng ' + (loai === 'tv' ? 'thử việc' : 'lao động'));
  } catch (err) {
    console.error(err);
    ctx.toast('Không tạo được văn bản: ' + err.message);
  }
}

export function tenFile(nv, loai) {
  if (loai === 'ck') {
    const ten = nv.ten.trim().replace(/[\\/:*?"<>|]/g, '-');
    return `Ban-cam-ket_${ten}.docx`;
  }
  const so = (loai === 'tv' ? soTV(nv) : soLD(nv)).replace(/[\\/:*?"<>|]/g, '-');
  return `${loai === 'tv' ? 'HĐ thử việc' : 'HĐ lao động'} - ${nv.ten} - ${so}.docx`;
}

/** Giá trị điền vào từng ô của mẫu hợp đồng ('tv' thử việc, 'ld' lao động, 'ck' bản cam kết). */
export function giaTriHopDong(ctx, nv, loai) {
  const h = hs(nv), m = moc(nv), c = congTy(ctx).get();
  const ky = parse(loai === 'ld' ? m.ldTu : m.tvTu);
  const ldTu = parse(m.ldTu), ldDen = parse(m.ldDen);
  const nhiemVu = h.nhiemVu.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (nhiemVu.length > 4) nhiemVu.splice(3, nhiemVu.length - 3, nhiemVu.slice(3).join('\n'));
  const luongTV = Math.round(nv.luong * LUONG_TV);
  const isCK = loai === 'ck';
  const values = {
    soHD: (loai === 'ld' ? soLD(nv) : soTV(nv)).replace(/\/HĐ(TV|LĐ)_UMIN$/, ''),
    // mẫu HĐTV viết liền "....tháng ....năm" nên thêm dấu cách sau số
    ngayKy: String(ky.getDate()).padStart(2, '0') + (loai === 'tv' ? ' ' : ''), thangKy: String(ky.getMonth() + 1).padStart(2, '0') + (loai === 'tv' ? ' ' : ''), namKy: ky.getFullYear(), noiKy: h.noiKy,
    aTen: c.ten, aMst: c.mst, aDiaChi: c.diaChi, aSdt: c.sdt, aDaiDien: c.daiDien, aChucVu: c.chucVu,
    uyQuyenSo: c.uyQuyenSo, uyQuyenNgay: c.uyQuyenNgay, uyQuyenCua: c.uyQuyenCua,
    ten: nv.ten.toUpperCase(), ngaySinh: h.ngaySinh ? fmt(h.ngaySinh) : '', quocTich: h.quocTich,
    cccd: h.cccd, cccdNgayCap: h.cccdNgayCap ? fmt(h.cccdNgayCap) : '', cccdNoiCap: h.cccdNoiCap,
    diaChiThuongTru: h.diaChiCCCD, diaChiLienHe: h.diaChi, sdt: nv.sdt,
    ngayBatDauLamViec: fmt(nv.ngayVao),
    tvTu: fmt(m.tvTu), tvDen: fmt(m.tvDen), soThangTV: m.soThangTV,
    chucVu: nv.chucVu, boPhan: nv.boPhan, diaDiem: h.diaDiem,
    luong: vnd(nv.luong), luongChu: nv.luong ? docSo(nv.luong) : '',
    luongTV: vnd(luongTV), luongTVChu: luongTV ? docSo(luongTV) : '',
    pcAnTrua: vnd(h.pcAnTrua), pcXangXe: vnd(h.pcXangXe),
    // Điều khoản vi phạm tách riêng sang Bản cam kết, không gộp vào hợp đồng thử việc / lao động
    baoTruocNgay: isCK ? (h.baoTruocNgay || '30') : '',
    khongCanhTranh: isCK ? h.khongCanhTranh : '',
    khongLoiKeo: isCK ? h.khongLoiKeo : '',
    phatThang: isCK ? h.phatThang : '',
    baoCaoCho: h.baoCaoCho, mucTieu: h.mucTieu,
    nhiemVu1: nhiemVu[0], nhiemVu2: nhiemVu[1], nhiemVu3: nhiemVu[2], nhiemVu4: nhiemVu[3],
    hocVan: h.hocVan, kinhNghiem: h.kinhNghiem, kyNangCM: h.kyNangCM, kyNangMem: h.kyNangMem, yeuCauKhac: h.yeuCauKhac, quyenHan: h.quyenHan,
    loaiHDLD: m.thang > 0 ? `Xác định thời hạn ${m.thang} tháng` : 'Không xác định thời hạn',
    ldTuNgay: String(ldTu.getDate()).padStart(2, '0'), ldTuThang: String(ldTu.getMonth() + 1).padStart(2, '0'), ldTuNam: ldTu.getFullYear(),
    ldDenNgay: ldDen ? String(ldDen.getDate()).padStart(2, '0') : '', ldDenThang: ldDen ? String(ldDen.getMonth() + 1).padStart(2, '0') : '', ldDenNam: ldDen ? ldDen.getFullYear() : '',
    congViec: h.congViec, gioT2T6: h.gioT2T6, gioT7: h.gioT7, nghiTuan: h.nghiTuan,
    hinhThucTra: h.hinhThucTra, ngayTra: h.ngayTra, nguoiUyQuyenMat: h.nguoiUyQuyenMat,
  };
  return values;
}
