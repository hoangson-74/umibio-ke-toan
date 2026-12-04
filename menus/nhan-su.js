// Menu Nhân sự: danh sách nhân viên, hợp đồng, chấm công và theo dõi ngày phép.
import { attachBankPicker } from './ngan-hang.js';

const ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .6 3.2 2.3 3.5 5.2"/></svg>`;
const PLUS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`;
const SEARCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;

const BO_PHAN = ['Bán hàng', 'Chăm sóc khách', 'Kho', 'Marketing', 'Kế toán', 'Quản lý'];
const LOAI_HD = ['Thử việc', 'Có thời hạn 1 năm', 'Có thời hạn 3 năm', 'Không thời hạn', 'Cộng tác viên'];

const DAY = 86400000;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const addDays = (n) => new Date(today().getTime() + n * DAY).toISOString().slice(0, 10);
const parse = (s) => (s ? new Date(s + 'T00:00:00') : null);
const fmt = (s) => { const d = parse(s); return d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : '—'; };
const fmtShort = (s) => fmt(s).slice(0, 5);
const daysUntil = (s) => Math.round((parse(s) - today()) / DAY);
const money = (n) => (n ? Number(n).toLocaleString('vi-VN') + 'đ' : '—');

function seed() {
  const rows = [
    ['Nguyễn Thu Hà', '0912 345 678', 'Quản lý', 'Quản lý cửa hàng', -1460, 'Không thời hạn', null, 18000000, 20000000, '19036811223344', 'Techcombank'],
    ['Trần Minh Khoa', '0987 112 233', 'Kế toán', 'Kế toán tổng hợp', -900, 'Có thời hạn 3 năm', 195, 14000000, 15000000, '0011004567890', 'Vietcombank'],
    ['Lê Thảo Vy', '0903 556 677', 'Bán hàng', 'Trưởng ca bán hàng', -700, 'Có thời hạn 1 năm', 12, 11000000, 12000000, '102938475601', 'MB Bank'],
    ['Phạm Gia Bảo', '0938 221 990', 'Kho', 'Nhân viên kho', -420, 'Có thời hạn 1 năm', -3, 8500000, 9000000, '0938221990', 'VPBank'],
    ['Võ Ngọc Ánh', '0977 448 120', 'Chăm sóc khách', 'Chăm sóc khách hàng', -380, 'Có thời hạn 1 năm', 25, 9000000, 9500000, '190377448120', 'Techcombank'],
    ['Đặng Quốc Huy', '0909 818 272', 'Marketing', 'Chạy quảng cáo', -300, 'Có thời hạn 1 năm', 65, 13000000, 15000000, '0909818272', 'ACB'],
    ['Bùi Khánh Linh', '0916 707 303', 'Bán hàng', 'Nhân viên bán hàng', -210, 'Có thời hạn 1 năm', 155, 8000000, 8500000, '0916707303', 'TPBank'],
    ['Hoàng Mai Anh', '0935 600 411', 'Marketing', 'Thiết kế, quay dựng', -150, 'Cộng tác viên', 30, 6000000, 7000000, '1035600411', 'VietinBank'],
    ['Ngô Tuấn Kiệt', '0962 090 818', 'Kho', 'Đóng gói', -40, 'Thử việc', 20, 6500000, 7500000, '0962090818', 'MB Bank'],
    ['Đỗ Phương Nhi', '0948 515 626', 'Chăm sóc khách', 'Trực page', -18, 'Thử việc', 42, 6500000, 7500000, '0948515626', 'Vietcombank'],
    ['Mai Hoài Thương', '0973 123 404', 'Bán hàng', 'Nhân viên bán hàng', -6, 'Thử việc', 54, 6500000, 7500000, '0973123404', 'Techcombank'],
  ];
  const list = rows.map((r, i) => ({
    id: 'U' + String(i + 1).padStart(3, '0'),
    ten: r[0], sdt: r[1], boPhan: r[2], chucVu: r[3], ngayVao: addDays(r[4]),
    loaiHD: r[5], hetHanHD: r[6] === null ? '' : addDays(r[6]), luong: r[7], luongOffer: r[8],
    soTaiKhoan: r[9], nganHang: r[10], trangThai: 'dang_lam', ngayNghi: '', ghiChu: '',
  }));
  list.push({ id: 'U012', ten: 'Lý Hải Đăng', sdt: '0921 404 505', boPhan: 'Kho', chucVu: 'Nhân viên kho', ngayVao: addDays(-520), loaiHD: 'Có thời hạn 1 năm', hetHanHD: addDays(-90), luong: 8000000, luongOffer: 8500000, soTaiKhoan: '', nganHang: '', trangThai: 'nghi', ngayNghi: addDays(-60), ghiChu: '' });
  return list;
}

// Chuyển đổi mã cũ NV001 -> U001 đồng bộ để giữ dữ liệu trình duyệt cũ của kế toán
function migrateMaNV(list) {
  let changed = false;
  for (const nv of list) {
    if (typeof nv.id === 'string' && /^NV(\d+)$/i.test(nv.id)) {
      nv.id = 'U' + nv.id.slice(2).padStart(3, '0');
      changed = true;
    }
  }
  return changed;
}

// Tình trạng của một nhân viên: nhãn màu, vạch cảnh báo, bộ lọc, số đếm.
function status(nv) {
  if (nv.trangThai === 'nghi') return { key: 'nghi', lv: 'off', pill: 'xam', text: 'Đã nghỉ', sub: nv.ngayNghi ? 'từ ' + fmt(nv.ngayNghi) : '' };
  const tv = nv.loaiHD === 'Thử việc';
  const d = nv.hetHanHD ? daysUntil(nv.hetHanHD) : null;
  if (d !== null && d < 0) return { key: 'quahan', lv: 'lv-do', pill: 'do', text: tv ? 'Hết thử việc' : 'Quá hạn HĐ', sub: `quá ${-d} ngày` };
  if (d !== null && d <= 30) return { key: 'saphet', lv: 'lv-cam', pill: 'cam', text: tv ? 'Sắp hết thử việc' : 'Sắp hết HĐ', sub: `còn ${d} ngày` };
  if (tv) return { key: 'thuviec', lv: '', pill: 'tim', text: 'Thử việc', sub: '' };
  return { key: 'danglam', lv: '', pill: 'xanh', text: 'Đang làm', sub: '' };
}

const initials = (ten) => { const p = ten.trim().split(/\s+/); return ((p.length > 1 ? p[p.length - 2][0] : '') + p[p.length - 1][0]).toUpperCase(); };

const addMonths = (iso, months) => {
  const d = parse(iso);
  if (!d) return '';
  const end = new Date(d.getFullYear(), d.getMonth() + Number(months || 2), d.getDate() - 1);
  return `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
};


const FILTERS = [
  { key: 'all', test: (st) => st.key !== 'nghi' },
  { key: 'thuviec', label: 'Thử việc', dot: 'var(--p-dot)', hint: 'đang trong thời gian thử', test: (st, nv) => st.key !== 'nghi' && nv.loaiHD === 'Thử việc' },
  { key: 'saphet', label: 'Sắp hết hạn', dot: 'var(--c-dot)', hint: 'trong 30 ngày tới', test: (st) => st.key === 'saphet' },
  { key: 'quahan', label: 'Quá hạn', dot: 'var(--r-dot)', hint: 'cần ký lại ngay', test: (st) => st.key === 'quahan' },
  { key: 'nghi', label: 'Đã nghỉ', dot: 'var(--ink-3)', hint: 'lưu hồ sơ', test: (st) => st.key === 'nghi' },
];

const ui = { tab: 'nhanvien', filter: 'all', q: '' };
let db;

export default {
  id: 'nhan-su',
  title: 'Nhân sự',
  icon: ICON,
  count(ctx) {
    return getDb(ctx).get().filter((nv) => ['quahan', 'saphet'].includes(status(nv).key)).length;
  },
  render(main, ctx) {
    const list = getDb(ctx).get();
    const isAdmin = ctx.role === 'admin';
    const active = list.filter((nv) => nv.trangThai !== 'nghi').length;

    main.innerHTML = `
      <header class="top"><div class="top-in">
        <h1>Nhân sự</h1>
        <div class="tabs">
          <button class="${ui.tab === 'nhanvien' ? 'on' : ''}" data-tab="nhanvien">Nhân viên <span class="tn">${active}</span></button>
          <button class="${ui.tab === 'hopdong' ? 'on' : ''}" data-tab="hopdong">Hợp đồng</button>
          <button class="${ui.tab === 'chamcong' ? 'on' : ''}" data-tab="chamcong">Chấm công</button>
          <button class="${ui.tab === 'ngayphep' ? 'on' : ''}" data-tab="ngayphep">Theo dõi ngày phép</button>
        </div>
        ${ui.tab !== 'nhanvien' ? '' : `<div class="top-right">
          <label class="search">${SEARCH}<input id="q" placeholder="Tìm tên, mã nhân viên, số điện thoại" value="${ctx.esc(ui.q)}"></label>
          ${isAdmin ? `<button class="btn primary" id="add">${PLUS} Thêm nhân viên</button>` : ''}
        </div>`}
      </div></header>
      <div class="wrap" id="body"></div>`;

    main.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { ui.tab = b.dataset.tab; ctx.refresh(); }));
    const add = main.querySelector('#add');
    if (add) add.onclick = () => openForm(ctx, null);
    const q = main.querySelector('#q');
    if (q) q.oninput = () => { ui.q = q.value; drawBody(main, ctx); };

    drawBody(main, ctx);
  },
};

function getDb(ctx) {
  if (!db) {
    db = ctx.store('nhan-su', seed);
    const list = db.get();
    if (migrateMaNV(list)) db.set(list);
  }
  return db;
}

function drawBody(main, ctx) {
  const body = main.querySelector('#body');
  if (ui.tab === 'hopdong') {
    // Phần Hợp đồng do phiên con hop-dong-nhan-su phụ trách
    import('./hop-dong.js').then((m) => m.renderHopDong(body, ctx));
    return;
  }
  if (ui.tab === 'chamcong') {
    // Phần Chấm công do phiên con cham-cong-ngay-phep phụ trách
    import('./cham-cong.js').then((m) => m.renderChamCong(body, ctx));
    return;
  }
  if (ui.tab === 'ngayphep') {
    // Phần Theo dõi ngày phép do phiên con cham-cong-ngay-phep phụ trách
    import('./cham-cong.js').then((m) => m.renderNgayPhep(body, ctx));
    return;
  }
  const isAdmin = ctx.role === 'admin';
  const list = getDb(ctx).get();
  const q = ui.q.trim().toLowerCase();
  const matchQ = (nv) => !q || [nv.ten, nv.id, nv.sdt.replace(/\s/g, ''), nv.sdt].some((v) => v.toLowerCase().includes(q));
  const withS = list.map((nv) => ({ nv, s: status(nv) })).filter(({ nv }) => matchQ(nv));
  const f = FILTERS.find((x) => x.key === ui.filter);
  const order = { quahan: 0, saphet: 1, thuviec: 2, danglam: 3, nghi: 4 };
  const rows = withS.filter(({ nv, s }) => f.test(s, nv)).sort((a, b) => order[a.s.key] - order[b.s.key] || a.nv.id.localeCompare(b.nv.id));

  const all = list.map((nv) => ({ nv, s: status(nv) }));
  const total = all.filter(({ s }) => s.key !== 'nghi').length;
  const titles = { all: 'Tất cả nhân viên đang làm', thuviec: 'Đang thử việc', saphet: 'Sắp hết hạn hợp đồng', quahan: 'Quá hạn hợp đồng', nghi: 'Đã nghỉ việc' };

  const warnTv = all.filter(({ nv, s }) => nv.loaiHD === 'Thử việc' && (s.key === 'saphet' || s.key === 'quahan'));

  body.innerHTML = `
    ${warnTv.length ? `<div class="nv-alert">
      <div class="nv-alert-t"><b>Nhắc thử việc (${warnTv.length}):</b> ${warnTv.map(({ nv, s }) => `${ctx.esc(nv.ten)} (${s.sub || s.text})`).join(' · ')}</div>
      <button class="btn sm" id="nv-alert-go" style="height:28px;font-size:12px">Xem tab Hợp đồng</button>
    </div>` : ''}
    <div class="stats">
      <button class="stat ${ui.filter === 'all' ? 'on' : ''}" data-f="all"><span class="lb">Đang làm</span><span class="v">${total}</span><span class="hint">nhân viên</span></button>
      ${FILTERS.slice(1).map((x) => `<button class="stat ${x.key === ui.filter ? 'on' : ''}" data-f="${x.key}"><span class="lb">${x.label}</span><span class="v">${all.filter(({ nv, s }) => x.test(s, nv)).length}</span><span class="hint">${x.hint}</span></button>`).join('')}
    </div>
    <div class="card">
      <div class="tbar"><span class="ttl">${titles[ui.filter]}</span><span class="cnt">${rows.length} người${q ? ` khớp “${ctx.esc(ui.q)}”` : ''}</span>
        ${ui.filter !== 'all' ? '<button class="btn sm clear" data-f="all" style="height:28px;font-size:12px">Xem tất cả</button>' : ''}</div>
      ${rows.length ? `<div class="tbl-scroll"><table class="dt soft">
        <thead><tr>
          <th style="width:70px">Mã NV</th><th>Họ tên nhân viên</th><th>Điện thoại</th><th>Ngày bắt đầu làm việc</th><th>Hợp đồng</th><th>Tình trạng</th>
          ${isAdmin ? '<th class="r">Lương cơ bản</th><th class="r">Lương Offer</th>' : ''}
        </tr></thead>
        <tbody>${rows.map(({ nv, s }) => {
          const isWarn = s.key === 'saphet' || s.key === 'quahan';
          return `
          <tr class="click ${s.lv === 'off' ? 'off' : ''} ${isWarn ? 'row-warn' : ''}" data-id="${nv.id}">
            <td class="num"><span class="nv-code">${ctx.esc(nv.id)}</span></td>
            <td><div class="who"><div><div class="nm">${ctx.esc(nv.ten)}</div><div class="ds">${ctx.esc(nv.chucVu)} · ${ctx.esc(nv.boPhan)}</div></div></div></td>
            <td class="num">${ctx.esc(nv.sdt)}</td>
            <td class="num">${fmt(nv.ngayVao)}</td>
            <td><div class="two"><div class="a">${ctx.esc(nv.loaiHD)}</div><div class="b num">${nv.hetHanHD ? 'đến ' + fmt(nv.hetHanHD) : 'không thời hạn'}</div></div></td>
            <td><span class="pill ${isWarn ? 'warn-red' : 'xam'}"><i></i>${s.text}</span>${s.sub ? `<div class="when ${isWarn ? 'when-red' : ''}">${s.sub}</div>` : ''}</td>
            ${isAdmin ? `<td class="r num">${money(nv.luong)}</td><td class="r num">${money(nv.luongOffer)}</td>` : ''}
          </tr>`;
        }).join('')}</tbody>
      </table></div>` : `<div class="empty-row">Không có nhân viên nào khớp.</div>`}
    </div>`;

  const goHd = body.querySelector('#nv-alert-go');
  if (goHd) goHd.onclick = () => { ui.tab = 'hopdong'; ctx.refresh(); };

  body.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { ui.filter = b.dataset.f === ui.filter ? 'all' : b.dataset.f; drawBody(main, ctx); }));
  body.querySelectorAll('tr[data-id]').forEach((tr) => (tr.onclick = () => openDetail(ctx, tr.dataset.id)));
}

function openDetail(ctx, id) {
  const nv = getDb(ctx).get().find((x) => x.id === id);
  const s = status(nv);
  const isAdmin = ctx.role === 'admin';
  const d = ctx.openDrawer('Hồ sơ nhân viên', `
    <div class="dhead"><span class="mono">${ctx.esc(initials(nv.ten))}</span><div><div class="nm">${ctx.esc(nv.ten)}</div><div class="ds">${nv.id} · ${ctx.esc(nv.chucVu)}</div></div></div>
    <dl class="kv">
      <dt>Tình trạng</dt><dd><span class="pill xam"><i></i>${s.text}</span> <span class="when" style="display:inline">${s.sub}</span></dd>
      <dt>Bộ phận</dt><dd>${ctx.esc(nv.boPhan)}</dd>
      <dt>Chức vụ</dt><dd>${ctx.esc(nv.chucVu)}</dd>
      <dt>Số điện thoại</dt><dd>${ctx.esc(nv.sdt)}</dd>
      <dt>Ngày bắt đầu làm việc</dt><dd>${fmt(nv.ngayVao)}</dd>
      <dt>Loại hợp đồng</dt><dd>${ctx.esc(nv.loaiHD)}</dd>
      <dt>Hết hạn hợp đồng</dt><dd>${nv.hetHanHD ? fmt(nv.hetHanHD) : 'Không thời hạn'}</dd>
      ${isAdmin ? `<dt>Lương cơ bản</dt><dd>${money(nv.luong)}</dd><dt>Lương Offer</dt><dd>${money(nv.luongOffer)}</dd>` : ''}
      <dt>Tài khoản nhận lương</dt><dd>${nv.soTaiKhoan ? `${ctx.esc(nv.soTaiKhoan)}${nv.nganHang ? ' · ' + ctx.esc(nv.nganHang) : ''}` : '—'}</dd>
      ${nv.trangThai === 'nghi' ? `<dt>Ngày nghỉ</dt><dd>${fmt(nv.ngayNghi)}</dd>` : ''}
      <dt>Ghi chú</dt><dd>${ctx.esc(nv.ghiChu) || '—'}</dd>
    </dl>`,
    `<button class="btn" data-close>Đóng</button><button class="btn" id="hoso">Hồ sơ & hợp đồng</button>${isAdmin ? '<button class="btn primary" id="edit">Sửa thông tin</button>' : ''}`);
  d.querySelector('#hoso').onclick = () => import('./hop-dong.js').then((m) => m.openHoSo(ctx, id));
  const e = d.querySelector('#edit');
  if (e) e.onclick = () => openForm(ctx, id);
}

function openForm(ctx, id) {
  const all = getDb(ctx).get();
  const nv = id ? all.find((x) => x.id === id) : { id: '', ten: '', sdt: '', boPhan: BO_PHAN[0], chucVu: '', ngayVao: addDays(0), loaiHD: 'Thử việc', soThangThuViec: 2, hetHanHD: addMonths(addDays(0), 2), luong: '', luongOffer: '', soTaiKhoan: '', nganHang: '', trangThai: 'dang_lam', ngayNghi: '', ghiChu: '' };
  const nextMa = () => {
    const max = all.reduce((m, x) => Math.max(m, parseInt(String(x.id).replace(/\D/g, ''), 10) || 0), 0);
    return 'U' + String(max + 1).padStart(3, '0');
  };
  const maMacDinh = id ? nv.id : nextMa();
  const tvThang = Number(nv.soThangThuViec || nv.hoSo?.soThangThuViec || 2);
  const opt = (arr, v) => arr.map((x) => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
  const d = ctx.openDrawer(id ? 'Sửa nhân viên' : 'Thêm nhân viên', `
    <form id="f">
      <div class="sec-t">Thông tin</div>
      <div class="row2">
        <div class="field"><label>Mã nhân viên *</label><input name="maNV" required value="${ctx.esc(maMacDinh)}" placeholder="VD: U001"></div>
        <div class="field"><label>Họ và tên *</label><input name="ten" required value="${ctx.esc(nv.ten)}"></div>
      </div>
      <div class="row2">
        <div class="field"><label>Số điện thoại</label><input name="sdt" value="${ctx.esc(nv.sdt)}"></div>
        <div class="field"><label>Ngày bắt đầu làm việc</label><input type="date" name="ngayVao" value="${nv.ngayVao}"></div>
      </div>
      <div class="row2">
        <div class="field"><label>Bộ phận</label><select name="boPhan">${opt(BO_PHAN, nv.boPhan)}</select></div>
        <div class="field"><label>Chức vụ</label><input name="chucVu" value="${ctx.esc(nv.chucVu)}"></div>
      </div>
      <div class="sec-t">Hợp đồng và lương</div>
      <div class="row2">
        <div class="field"><label>Loại hợp đồng</label><select name="loaiHD">${opt(LOAI_HD, nv.loaiHD)}</select></div>
        <div class="field" id="tv-wrap" style="${nv.loaiHD === 'Thử việc' ? '' : 'display:none'}"><label>Thời gian thử việc</label>
          <select name="soThangThuViec">
            <option value="1" ${tvThang === 1 ? 'selected' : ''}>1 tháng</option>
            <option value="2" ${tvThang === 2 ? 'selected' : ''}>2 tháng</option>
            <option value="3" ${tvThang === 3 ? 'selected' : ''}>3 tháng</option>
          </select>
        </div>
      </div>
      <div class="field"><label>Hết hạn hợp đồng</label><input type="date" name="hetHanHD" value="${nv.hetHanHD}"></div>
      <div class="row2">
        <div class="field"><label>Lương cơ bản (đồng)</label><input name="luong" inputmode="numeric" value="${nv.luong ? Number(nv.luong).toLocaleString('vi-VN') : ''}"></div>
        <div class="field"><label>Lương Offer (đồng)</label><input name="luongOffer" inputmode="numeric" value="${nv.luongOffer ? Number(nv.luongOffer).toLocaleString('vi-VN') : ''}"></div>
      </div>
      <div class="row2">
        <div class="field"><label>Số tài khoản nhận lương</label><input name="soTaiKhoan" value="${ctx.esc(nv.soTaiKhoan || '')}" placeholder="Số tài khoản ngân hàng"></div>
        <div class="field"><label>Ngân hàng</label><input name="nganHang" value="${ctx.esc(nv.nganHang || '')}" placeholder="Gõ hoặc chọn ngân hàng (VD: VCB, MB...)"></div>
      </div>
      <div class="sec-t">Tình trạng</div>
      <div class="row2">
        <div class="field"><label>Tình trạng</label><select name="trangThai"><option value="dang_lam" ${nv.trangThai === 'dang_lam' ? 'selected' : ''}>Đang làm</option><option value="nghi" ${nv.trangThai === 'nghi' ? 'selected' : ''}>Đã nghỉ</option></select></div>
        <div class="field"><label>Ngày nghỉ</label><input type="date" name="ngayNghi" value="${nv.ngayNghi}"></div>
      </div>
      <div class="field"><label>Ghi chú</label><textarea name="ghiChu" rows="3">${ctx.esc(nv.ghiChu)}</textarea></div>
    </form>`,
    `<button class="btn" data-close>Huỷ</button><button class="btn primary" id="save">${id ? 'Lưu thay đổi' : 'Thêm nhân viên'}</button>`);

  const fmtMoneyInput = (el) => { el.oninput = () => { const n = el.value.replace(/\D/g, ''); el.value = n ? Number(n).toLocaleString('vi-VN') : ''; }; };
  fmtMoneyInput(d.querySelector('[name=luong]'));
  fmtMoneyInput(d.querySelector('[name=luongOffer]'));
  attachBankPicker(d.querySelector('[name=nganHang]'));
  const loaiEl = d.querySelector('[name=loaiHD]');
  const tvWrap = d.querySelector('#tv-wrap');
  const tvEl = d.querySelector('[name=soThangThuViec]');
  const ngayVaoEl = d.querySelector('[name=ngayVao]');
  const hetHanEl = d.querySelector('[name=hetHanHD]');
  const syncHetHan = () => {
    const isTv = loaiEl.value === 'Thử việc';
    tvWrap.style.display = isTv ? '' : 'none';
    if (loaiEl.value === 'Không thời hạn') { hetHanEl.value = ''; return; }
    if (isTv && ngayVaoEl.value) hetHanEl.value = addMonths(ngayVaoEl.value, tvEl.value);
  };
  loaiEl.onchange = syncHetHan;
  tvEl.onchange = syncHetHan;
  ngayVaoEl.onchange = () => { if (loaiEl.value === 'Thử việc') syncHetHan(); };

  d.querySelector('#save').onclick = () => {
    const form = d.querySelector('#f');
    if (!form.reportValidity()) return;
    const v = Object.fromEntries(new FormData(form));
    const maNV = (v.maNV || '').trim().toUpperCase() || maMacDinh;
    delete v.maNV;
    if (all.some((x) => x.id === maNV && x.id !== id)) {
      ctx.toast(`Mã nhân viên ${maNV} đã tồn tại`);
      return;
    }
    v.ten = v.ten.trim();
    v.luong = Number(String(v.luong).replace(/\D/g, '')) || 0;
    v.luongOffer = Number(String(v.luongOffer).replace(/\D/g, '')) || 0;
    v.soTaiKhoan = (v.soTaiKhoan || '').trim();
    v.nganHang = (v.nganHang || '').trim();
    v.soThangThuViec = Number(v.soThangThuViec) || 2;
    if (v.trangThai === 'nghi' && !v.ngayNghi) v.ngayNghi = addDays(0);
    if (v.trangThai !== 'nghi') v.ngayNghi = '';
    if (id) {
      nv.id = maNV;
      Object.assign(nv, v);
      if (nv.hoSo) nv.hoSo.soThangThuViec = v.soThangThuViec;
    } else {
      all.push({ id: maNV, ...v });
    }
    getDb(ctx).set(all);
    ctx.closeDrawer();
    ctx.toast(id ? 'Đã lưu thay đổi' : `Đã thêm ${v.ten}`);
    ctx.refresh();
  };
}
