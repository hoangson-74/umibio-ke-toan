// Menu Quản lý hồ sơ đi - về: theo dõi chứng từ, hợp đồng đến/đi và luồng trình ký.

const ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 13h7m-2.5-2.5L15.5 13 13 15.5"/><path d="M15.5 17h-7m2.5-2.5L8.5 17 11 19.5"/></svg>`;
const PLUS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`;
const SEARCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;

const DAY = 86400000;
const OVERDUE_DAYS = 7;

const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const addDays = (n) => new Date(today().getTime() + n * DAY).toISOString().slice(0, 10);
const parse = (s) => (s ? new Date(s + 'T00:00:00') : null);
const fmt = (s) => {
  const d = parse(s);
  return d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : '—';
};
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

const FLOW_STEPS = [
  { key: 'chua_trinh', label: 'Chưa trình ký', short: 'Chưa trình' },
  { key: 'dang_trinh', label: 'Đang trình ký', short: 'Đang trình' },
  { key: 'sep_ky', label: 'Sếp đang ký / duyệt', short: 'Sếp ký' },
  { key: 'gui_doi_tac', label: 'Gửi lại đối tác', short: 'Gửi đối tác' },
  { key: 'hoan_tat', label: 'Hoàn tất', short: 'Hoàn tất' },
];

const STATUS_META = {
  chua_trinh:  { label: 'Chưa trình ký',       step: 0, order: 2, next: 'dang_trinh',  btn: 'Trình ký →' },
  dang_trinh:  { label: 'Đang trình ký',       step: 1, order: 3, next: 'sep_ky',      btn: 'Sếp ký →' },
  sep_ky:      { label: 'Sếp đang ký / duyệt', step: 2, order: 4, next: 'gui_doi_tac', btn: 'Gửi đối tác →' },
  gui_doi_tac: { label: 'Gửi lại đối tác',     step: 3, order: 5, next: 'hoan_tat',    btn: 'Hoàn tất ✓' },
  hoan_tat:    { label: 'Hoàn tất',            step: 4, order: 6, next: null,          btn: '' },
  can_sua:     { label: 'Cần sửa / bổ sung',   step: -1, order: 1, next: 'dang_trinh', btn: 'Trình lại →' },
};

const TRINH_KY_STATES = new Set(['chua_trinh', 'dang_trinh', 'sep_ky']);

const TABS = [
  { key: 'all', label: 'Tất cả', test: () => true },
  { key: 'den', label: 'Hồ sơ đến', test: (r) => r.chieu === 'den' },
  { key: 'di', label: 'Hồ sơ đi', test: (r) => r.chieu === 'di' },
  { key: 'trinhky', label: 'Trình ký', test: (r) => TRINH_KY_STATES.has(r.trangThai) },
];

function waitDays(r) {
  if (!r || r.trangThai === 'hoan_tat') return 0;
  const ref = parse(r.ngayNhan || r.ngayHD);
  if (!ref) return 0;
  return Math.max(0, Math.round((today() - ref) / DAY));
}

function isOverdue(r) {
  return r.trangThai !== 'hoan_tat' && waitDays(r) > OVERDUE_DAYS;
}

function needsAttention(r) {
  return isOverdue(r) || r.trangThai === 'can_sua';
}

const STAT_FILTERS = [
  {
    key: 'all',
    label: 'Tổng chứng từ',
    hint: 'trong mục đang xem',
    title: 'Tất cả hồ sơ',
    test: () => true,
  },
  {
    key: 'chua_trinh',
    label: 'Chưa trình ký',
    hint: 'cần trình sếp',
    title: 'Hồ sơ chưa trình ký',
    test: (r) => r.trangThai === 'chua_trinh',
  },
  {
    key: 'dang_trinh',
    label: 'Đang trình ký',
    hint: 'cần follow',
    title: 'Hồ sơ đang trình ký / chờ sếp duyệt',
    test: (r) => r.trangThai === 'dang_trinh' || r.trangThai === 'sep_ky',
  },
  {
    key: 'qua_han',
    label: 'Chờ ký quá 7 ngày',
    hint: 'cần nhắc ký',
    title: 'Hồ sơ chờ ký quá 7 ngày',
    test: (r) => isOverdue(r),
  },
  {
    key: 'can_sua',
    label: 'Cần sửa / bổ sung',
    hint: 'sai thông tin / thiếu',
    title: 'Hồ sơ cần sửa / bổ sung',
    test: (r) => r.trangThai === 'can_sua',
  },
];

// Dữ liệu mẫu giả hoàn toàn phục vụ dùng thử quy trình đi - về & trình ký.
function seed() {
  return [
    {
      id: 'HS001',
      chieu: 'den',
      donVi: 'Công ty TNHH Dược phẩm An Khang',
      mst: '0108234561',
      loaiGiayTo: 'HĐ nguyên tắc cung ứng số 18/2026/HĐNT',
      soBan: '4 bản cứng đóng dấu',
      ngayHD: addDays(-16),
      ngayNhan: addDays(-12),
      tinhTrangHoSo: 'du',
      trangThai: 'sep_ky',
      ngayHoanTat: '',
      ghiChu: 'Đã kiểm tra điều khoản thanh toán, chờ sếp ký đóng dấu để gửi lại đối tác.',
    },
    {
      id: 'HS002',
      chieu: 'den',
      donVi: 'Công ty CP Bao bì Minh Phát',
      mst: '0314567892',
      loaiGiayTo: 'HĐ gia công in ấn hộp giấy số 09/MP-UM',
      soBan: '2 bản cứng đóng dấu',
      ngayHD: addDays(-14),
      ngayNhan: addDays(-10),
      tinhTrangHoSo: 'du',
      trangThai: 'dang_trinh',
      ngayHoanTat: '',
      ghiChu: 'Kèm bảng báo giá đã duyệt, cần nhắc trình ký sớm trong tuần.',
    },
    {
      id: 'HS003',
      chieu: 'den',
      donVi: 'Công ty TNHH Sinh học Nam Việt',
      mst: '0109456123',
      loaiGiayTo: 'Phụ lục điều chỉnh đơn giá số 02/PL-NV',
      soBan: '2 bản cứng đóng dấu',
      ngayHD: addDays(-6),
      ngayNhan: addDays(-4),
      tinhTrangHoSo: 'chua_du',
      trangThai: 'can_sua',
      ngayHoanTat: '',
      ghiChu: 'Sai địa chỉ xuất hóa đơn và thiếu bảng chi tiết quy cách kèm theo.',
    },
    {
      id: 'HS004',
      chieu: 'di',
      donVi: 'NPP Hoàng Lan',
      mst: '0201987654',
      loaiGiayTo: 'HĐ đại lý phân phối miền Bắc số 24/2026',
      soBan: '2 bản cứng + 1 bản scan',
      ngayHD: addDays(-5),
      ngayNhan: addDays(-4),
      tinhTrangHoSo: 'du',
      trangThai: 'dang_trinh',
      ngayHoanTat: '',
      ghiChu: 'Đã đối chiếu hạn mức công nợ với bộ phận kinh doanh.',
    },
    {
      id: 'HS005',
      chieu: 'di',
      donVi: 'Công ty TNHH Vận tải Đông Đô',
      mst: '0107654321',
      loaiGiayTo: 'HĐ dịch vụ vận chuyển số 11/2026/ĐĐ',
      soBan: '2 bản cứng đóng dấu',
      ngayHD: addDays(-3),
      ngayNhan: addDays(-2),
      tinhTrangHoSo: 'du',
      trangThai: 'chua_trinh',
      ngayHoanTat: '',
      ghiChu: 'Mới tiếp nhận từ bộ phận kho, chuẩn bị trình sếp duyệt.',
    },
    {
      id: 'HS006',
      chieu: 'den',
      donVi: 'Công ty CP Thiết bị Y tế Hải Đăng',
      mst: '0316234890',
      loaiGiayTo: 'Biên bản nghiệm thu & thanh lý đợt 1',
      soBan: '3 bản cứng đóng dấu',
      ngayHD: addDays(-7),
      ngayNhan: addDays(-5),
      tinhTrangHoSo: 'du',
      trangThai: 'sep_ky',
      ngayHoanTat: '',
      ghiChu: 'Đủ hóa đơn GTGT và biên bản giao nhận hai bên.',
    },
    {
      id: 'HS007',
      chieu: 'di',
      donVi: 'Nhà thuốc Minh Tâm',
      mst: '0401876234',
      loaiGiayTo: 'HĐ mua bán hàng hóa số 31/2026/MT',
      soBan: '2 bản cứng đóng dấu',
      ngayHD: addDays(-6),
      ngayNhan: addDays(-3),
      tinhTrangHoSo: 'du',
      trangThai: 'gui_doi_tac',
      ngayHoanTat: '',
      ghiChu: 'Sếp đã ký, đã gửi chuyển phát nhanh cho đối tác ký đóng dấu lại.',
    },
    {
      id: 'HS008',
      chieu: 'den',
      donVi: 'Công ty TNHH Thương mại Tân Tiến',
      mst: '0106123987',
      loaiGiayTo: 'HĐ thuê kho lưu trữ quý IV/2026',
      soBan: '2 bản cứng đóng dấu',
      ngayHD: addDays(-25),
      ngayNhan: addDays(-22),
      tinhTrangHoSo: 'du',
      trangThai: 'hoan_tat',
      ngayHoanTat: addDays(-14),
      ghiChu: 'Đã lưu bản gốc vào tủ hồ sơ kế toán.',
    },
    {
      id: 'HS009',
      chieu: 'di',
      donVi: 'Công ty CP Truyền thông Ánh Dương',
      mst: '0315908712',
      loaiGiayTo: 'HĐ dịch vụ quảng cáo số 05/2026/AD',
      soBan: '2 bản cứng đóng dấu',
      ngayHD: addDays(-19),
      ngayNhan: addDays(-18),
      tinhTrangHoSo: 'du',
      trangThai: 'hoan_tat',
      ngayHoanTat: addDays(-9),
      ghiChu: 'Đã nhận đủ 2 bản đóng dấu hai bên và lưu hồ sơ.',
    },
  ];
}

function ensureStyle() {
  if (document.getElementById('hs-style')) return;
  const st = document.createElement('style');
  st.id = 'hs-style';
  st.textContent = `
    .hs-alert{margin-bottom:0}
    .hs-alert-items{display:inline}
    .hs-alert-link{background:none;border:0;padding:0;font:inherit;color:var(--ink);font-weight:500;text-decoration:underline;text-decoration-color:var(--line-2);text-underline-offset:2px}
    .hs-alert-link:hover{color:var(--accent);text-decoration-color:var(--accent)}

    .hs-table{table-layout:fixed;min-width:990px}
    .hs-col-ma{width:68px}
    .hs-col-chieu{width:62px}
    .hs-col-ngay{width:128px}
    .hs-col-hoso{width:76px}
    .hs-col-tt{width:174px}
    .hs-col-act{width:126px}
    .hs-ellip{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

    .hs-dir{display:inline-block;padding:2px 7px;border-radius:6px;font-size:11.5px;font-weight:600;border:1px solid var(--line-2);background:var(--surface-2);color:var(--ink-2);line-height:1.35}
    .hs-dir.di{background:var(--sunken);color:var(--ink)}
    .hs-doc-ok{font-size:12.5px;font-weight:500;color:var(--ink)}
    .hs-doc-miss{font-size:12.5px;font-weight:600;color:var(--accent)}

    .hs-step-btn{height:26px;padding:0 8px;font-size:11.5px;white-space:nowrap}
    .hs-done-date{font-size:12px;color:var(--ink-3);font-variant-numeric:tabular-nums}
    .hs-row-done td .who .nm,.hs-row-done td .two .a{color:var(--ink-2)}

    .hs-dhead{margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--line)}
    .hs-dhead-top{display:flex;align-items:center;gap:8px;margin-bottom:6px}
    .hs-dhead .nm{font-size:16px;font-weight:700;line-height:1.3;color:var(--ink)}
    .hs-dhead .ds{font-size:12.5px;color:var(--ink-3);margin-top:2px}

    .hs-steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;background:var(--surface-2);border:1px solid var(--line);border-radius:var(--r);padding:12px 6px 10px;margin-bottom:12px}
    .hs-step{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:5px}
    .hs-step::before{content:"";position:absolute;top:10px;left:calc(-50% + 12px);right:calc(50% + 12px);height:1.5px;background:var(--line-2)}
    .hs-step:first-child::before{display:none}
    .hs-step.done::before,.hs-step.cur::before{background:var(--ink)}
    .hs-step-dot{position:relative;z-index:1;width:20px;height:20px;border-radius:50%;border:1.5px solid var(--line-2);background:var(--surface);color:var(--ink-3);font-size:11px;font-weight:700;display:grid;place-items:center}
    .hs-step.done .hs-step-dot{background:var(--ink);border-color:var(--ink);color:var(--ink-inv)}
    .hs-step.cur .hs-step-dot{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
    .hs-step-lb{font-size:11px;line-height:1.25;color:var(--ink-3);font-weight:500}
    .hs-step.done .hs-step-lb{color:var(--ink-2)}
    .hs-step.cur .hs-step-lb{color:var(--accent);font-weight:600}

    .hs-fix-banner{background:#FDF5F5;border:1px solid #F0CACA;border-left:3px solid var(--accent);border-radius:var(--r);padding:8px 10px;font-size:12.5px;color:var(--ink);margin-bottom:12px}
    .hs-fix-banner b{color:var(--accent)}

    .hs-flow-actions{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
    .hs-kv-note{white-space:pre-wrap;word-break:break-word}
  `;
  document.head.appendChild(st);
}

const ui = { tab: 'all', filter: 'all', q: '' };
let db;

function getDb(ctx) {
  if (!db) db = ctx.store('ho-so-di-ve', seed);
  return db;
}

function advanceStatus(ctx, id, targetStatus) {
  const list = getDb(ctx).get();
  const r = list.find((x) => x.id === id);
  if (!r) return null;
  const next = targetStatus || STATUS_META[r.trangThai]?.next;
  if (!next || !STATUS_META[next]) return null;
  r.trangThai = next;
  if (next === 'hoan_tat' && !r.ngayHoanTat) {
    r.ngayHoanTat = addDays(0);
  }
  if (next !== 'hoan_tat') {
    r.ngayHoanTat = '';
  }
  getDb(ctx).set(list);
  ctx.toast(`${r.id}: chuyển sang "${STATUS_META[next].label}"`);
  ctx.refresh();
  return r;
}

export default {
  id: 'ho-so',
  title: 'Hồ sơ đi - về',
  icon: ICON,
  count(ctx) {
    return getDb(ctx).get().filter((r) => needsAttention(r)).length;
  },
  render(main, ctx) {
    ensureStyle();
    const list = getDb(ctx).get();
    const isAdmin = ctx.role === 'admin';

    main.innerHTML = `
      <header class="top"><div class="top-in">
        <h1>Hồ sơ đi - về</h1>
        <div class="tabs">
          ${TABS.map((t) => `<button class="${ui.tab === t.key ? 'on' : ''}" data-tab="${t.key}">${t.label}${t.key === 'all' ? ` <span class="tn">${list.length}</span>` : ''}</button>`).join('')}
        </div>
        <div class="top-right">
          <label class="search">${SEARCH}<input id="q" placeholder="Tìm mã, đơn vị, MST, số HĐ, ghi chú" value="${ctx.esc(ui.q)}"></label>
          ${isAdmin ? `<button class="btn primary" id="add">${PLUS} Thêm hồ sơ</button>` : ''}
        </div>
      </div></header>
      <div class="wrap" id="body"></div>`;

    main.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => {
        ui.tab = b.dataset.tab;
        ui.filter = 'all';
        ctx.refresh();
      };
    });
    const add = main.querySelector('#add');
    if (add) add.onclick = () => openForm(ctx, null);
    const q = main.querySelector('#q');
    if (q) q.oninput = () => { ui.q = q.value; drawBody(main, ctx); };

    drawBody(main, ctx);
  },
};

function drawBody(main, ctx) {
  const body = main.querySelector('#body');
  const isAdmin = ctx.role === 'admin';
  const list = getDb(ctx).get();
  const activeTab = TABS.find((t) => t.key === ui.tab) || TABS[0];
  const tabList = list.filter((r) => activeTab.test(r));

  const qRaw = ui.q.trim();
  const qLower = qRaw.toLowerCase();
  const qNorm = norm(qRaw);
  const matchQ = (r) => {
    if (!qRaw) return true;
    const fields = [r.id, r.donVi, r.mst, r.loaiGiayTo, r.soBan, r.ghiChu];
    return fields.some((v) => {
      const s = String(v || '');
      return s.toLowerCase().includes(qLower) || norm(s).includes(qNorm);
    });
  };

  const activeFilter = STAT_FILTERS.find((f) => f.key === ui.filter) || STAT_FILTERS[0];

  const rows = tabList
    .filter((r) => matchQ(r) && activeFilter.test(r))
    .sort((a, b) => {
      const oa = isOverdue(a) ? 0 : (STATUS_META[a.trangThai]?.order ?? 9);
      const ob = isOverdue(b) ? 0 : (STATUS_META[b.trangThai]?.order ?? 9);
      if (oa !== ob) return oa - ob;
      if (oa === 0) return waitDays(b) - waitDays(a);
      return a.id.localeCompare(b.id);
    });

  const warnList = tabList
    .filter((r) => needsAttention(r))
    .sort((a, b) => waitDays(b) - waitDays(a) || a.id.localeCompare(b.id));

  body.innerHTML = `
    ${warnList.length ? `<div class="nv-alert hs-alert">
      <div class="nv-alert-t">
        <b>Cần chú ý (${warnList.length}):</b>
        <span class="hs-alert-items">${warnList.map((r) => {
          const d = waitDays(r);
          const tag = r.trangThai === 'can_sua'
            ? (d > OVERDUE_DAYS ? `cần sửa, chờ ${d} ngày` : `cần sửa${d > 0 ? ` · ${d} ngày` : ''}`)
            : `chờ ${d} ngày`;
          return `<button type="button" class="hs-alert-link" data-open="${ctx.esc(r.id)}">${ctx.esc(r.donVi)} (${tag})</button>`;
        }).join(' · ')}</span>
      </div>
    </div>` : ''}

    <div class="stats">
      ${STAT_FILTERS.map((f) => `
        <button class="stat ${ui.filter === f.key ? 'on' : ''}" data-f="${f.key}">
          <span class="lb">${f.label}</span>
          <span class="v">${tabList.filter((r) => f.test(r)).length}</span>
          <span class="hint">${f.hint}</span>
        </button>`).join('')}
    </div>

    <div class="card">
      <div class="tbar">
        <span class="ttl">${activeFilter.title}${ui.tab !== 'all' ? ` · ${activeTab.label}` : ''}</span>
        <span class="cnt">${rows.length} hồ sơ${qRaw ? ` khớp “${ctx.esc(qRaw)}”` : ''}</span>
        ${ui.filter !== 'all' ? '<button class="btn sm clear" data-f="all" style="height:28px;font-size:12px">Xem tất cả</button>' : ''}
      </div>
      ${rows.length ? `<div class="tbl-scroll"><table class="dt soft hs-table">
        <thead><tr>
          <th class="hs-col-ma">Mã</th>
          <th class="hs-col-chieu">Chiều</th>
          <th class="hs-col-donvi">Đơn vị liên quan</th>
          <th class="hs-col-giayto">Loại giấy tờ / Số HĐ</th>
          <th class="hs-col-ngay">Ngày HĐ / Nhận</th>
          <th class="hs-col-hoso">Hồ sơ</th>
          <th class="hs-col-tt">Trạng thái</th>
          ${isAdmin ? '<th class="hs-col-act r">Thao tác</th>' : ''}
        </tr></thead>
        <tbody>${rows.map((r) => renderRow(r, ctx, isAdmin)).join('')}</tbody>
      </table></div>` : `<div class="empty-row">Không có hồ sơ nào khớp.</div>`}
    </div>`;

  body.querySelectorAll('[data-f]').forEach((b) => {
    b.onclick = () => {
      ui.filter = b.dataset.f === ui.filter ? 'all' : b.dataset.f;
      drawBody(main, ctx);
    };
  });
  body.querySelectorAll('[data-open]').forEach((b) => {
    b.onclick = () => openDetail(ctx, b.dataset.open);
  });
  body.querySelectorAll('tr[data-id]').forEach((tr) => {
    tr.onclick = () => openDetail(ctx, tr.dataset.id);
  });
  body.querySelectorAll('[data-next]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      advanceStatus(ctx, btn.dataset.next);
    };
  });
}

function renderRow(r, ctx, isAdmin) {
  const meta = STATUS_META[r.trangThai] || STATUS_META.chua_trinh;
  const d = waitDays(r);
  const overdue = isOverdue(r);
  const isFix = r.trangThai === 'can_sua';
  const isWarn = overdue || isFix;
  const isDone = r.trangThai === 'hoan_tat';

  const chieuLabel = r.chieu === 'di' ? 'Đi' : 'Đến';
  const hosoHtml = r.tinhTrangHoSo === 'chua_du'
    ? '<span class="hs-doc-miss">Chưa đủ</span>'
    : '<span class="hs-doc-ok">Đủ</span>';

  const actHtml = !isAdmin ? '' : `<td class="r">${
    meta.next
      ? `<button type="button" class="btn sm hs-step-btn" data-next="${ctx.esc(r.id)}">${meta.btn}</button>`
      : `<span class="hs-done-date">${r.ngayHoanTat ? fmt(r.ngayHoanTat) : 'Đã xong'}</span>`
  }</td>`;

  return `
    <tr class="click ${overdue ? 'row-warn' : ''} ${isDone ? 'hs-row-done' : ''}" data-id="${ctx.esc(r.id)}">
      <td class="num"><span class="nv-code">${ctx.esc(r.id)}</span></td>
      <td><span class="hs-dir ${r.chieu === 'di' ? 'di' : ''}">${chieuLabel}</span></td>
      <td>
        <div class="who"><div style="min-width:0;width:100%">
          <div class="nm hs-ellip" title="${ctx.esc(r.donVi)}">${ctx.esc(r.donVi)}</div>
          <div class="ds hs-ellip num">${r.mst ? 'MST: ' + ctx.esc(r.mst) : 'Chưa có MST'}</div>
        </div></div>
      </td>
      <td>
        <div class="two" style="min-width:0;width:100%">
          <div class="a hs-ellip" title="${ctx.esc(r.loaiGiayTo)}">${ctx.esc(r.loaiGiayTo)}</div>
          <div class="b hs-ellip" title="${ctx.esc(r.soBan || '')}">${ctx.esc(r.soBan) || '—'}</div>
        </div>
      </td>
      <td>
        <div class="two">
          <div class="a num">${fmt(r.ngayHD)}</div>
          <div class="b num">Nhận ${fmt(r.ngayNhan)}</div>
        </div>
      </td>
      <td>${hosoHtml}</td>
      <td>
        <span class="pill ${isWarn ? 'warn-red' : 'xam'}"><i></i>${meta.label}</span>
        ${overdue ? `<div class="when when-red">chờ ${d} ngày</div>` : ''}
      </td>
      ${actHtml}
    </tr>`;
}

function renderProgressBar(trangThai) {
  const curIdx = STATUS_META[trangThai]?.step ?? -1;
  return `
    <div class="hs-steps">
      ${FLOW_STEPS.map((st, idx) => {
        let cls = '';
        let dot = String(idx + 1);
        if (curIdx >= 0) {
          if (trangThai === 'hoan_tat' || idx < curIdx) {
            cls = 'done';
            dot = '✓';
          } else if (idx === curIdx) {
            cls = 'cur';
          }
        }
        return `<div class="hs-step ${cls}"><span class="hs-step-dot">${dot}</span><span class="hs-step-lb">${st.short}</span></div>`;
      }).join('')}
    </div>`;
}

function openDetail(ctx, id) {
  const r = getDb(ctx).get().find((x) => x.id === id);
  if (!r) return;
  const isAdmin = ctx.role === 'admin';
  const meta = STATUS_META[r.trangThai] || STATUS_META.chua_trinh;
  const d = waitDays(r);
  const overdue = isOverdue(r);
  const isFix = r.trangThai === 'can_sua';
  const isWarn = overdue || isFix;

  const flowActionsHtml = !isAdmin ? '' : `
    <div class="hs-flow-actions">
      ${meta.next ? `<button type="button" class="btn primary sm" id="hs-step-next">${meta.btn}</button>` : ''}
      ${!isFix && r.trangThai !== 'hoan_tat' ? '<button type="button" class="btn danger sm" id="hs-mark-fix">Đánh dấu cần sửa / bổ sung</button>' : ''}
    </div>`;

  const bodyHtml = `
    <div class="hs-dhead">
      <div class="hs-dhead-top">
        <span class="nv-code">${ctx.esc(r.id)}</span>
        <span class="hs-dir ${r.chieu === 'di' ? 'di' : ''}">${r.chieu === 'di' ? 'Hồ sơ đi' : 'Hồ sơ đến'}</span>
        <span class="pill ${isWarn ? 'warn-red' : 'xam'}" style="margin-left:auto"><i></i>${meta.label}</span>
      </div>
      <div class="nm">${ctx.esc(r.donVi)}</div>
      <div class="ds">${r.mst ? 'MST: ' + ctx.esc(r.mst) : 'Chưa cập nhật MST'}</div>
    </div>

    ${renderProgressBar(r.trangThai)}

    ${isFix ? `<div class="hs-fix-banner"><b>Cần sửa / bổ sung:</b> Hồ sơ đang tạm dừng ở bước kiểm tra thông tin. Sau khi đối tác bổ sung đủ, bấm <b>Trình lại →</b> để tiếp tục luồng trình ký.</div>` : ''}

    ${flowActionsHtml}

    <dl class="kv">
      <dt>Loại giấy tờ / Số HĐ</dt><dd>${ctx.esc(r.loaiGiayTo)}</dd>
      <dt>Số bản</dt><dd>${ctx.esc(r.soBan) || '—'}</dd>
      <dt>Ngày hợp đồng</dt><dd class="num">${fmt(r.ngayHD)}</dd>
      <dt>Ngày nhận hồ sơ</dt><dd class="num">${fmt(r.ngayNhan)}</dd>
      <dt>Thời gian chờ</dt><dd>${r.trangThai === 'hoan_tat'
        ? 'Đã hoàn tất'
        : `<span class="num ${overdue ? 'when-red' : ''}">${d} ngày${overdue ? ' (quá 7 ngày — cần nhắc ký)' : ''}</span>`}</dd>
      <dt>Tình trạng chứng từ</dt><dd>${r.tinhTrangHoSo === 'chua_du' ? '<span class="hs-doc-miss">Chưa đủ</span>' : '<span class="hs-doc-ok">Đủ</span>'}</dd>
      <dt>Ngày hoàn tất</dt><dd class="num">${r.ngayHoanTat ? fmt(r.ngayHoanTat) : '—'}</dd>
      <dt>Ghi chú</dt><dd class="hs-kv-note">${ctx.esc(r.ghiChu) || '—'}</dd>
    </dl>`;

  const footHtml = `<button class="btn" data-close>Đóng</button>${isAdmin ? '<button class="btn primary" id="hs-edit">Sửa thông tin</button>' : ''}`;
  const drawer = ctx.openDrawer(`Chi tiết hồ sơ ${r.id}`, bodyHtml, footHtml);

  const nextBtn = drawer.querySelector('#hs-step-next');
  if (nextBtn) {
    nextBtn.onclick = () => {
      advanceStatus(ctx, r.id);
      openDetail(ctx, r.id);
    };
  }
  const fixBtn = drawer.querySelector('#hs-mark-fix');
  if (fixBtn) {
    fixBtn.onclick = () => {
      advanceStatus(ctx, r.id, 'can_sua');
      openDetail(ctx, r.id);
    };
  }
  const editBtn = drawer.querySelector('#hs-edit');
  if (editBtn) editBtn.onclick = () => openForm(ctx, r.id);
}

function openForm(ctx, id) {
  const all = getDb(ctx).get();
  const nextMa = () => {
    const max = all.reduce((m, x) => Math.max(m, parseInt(String(x.id).replace(/\D/g, ''), 10) || 0), 0);
    return 'HS' + String(max + 1).padStart(3, '0');
  };
  const r = id ? all.find((x) => x.id === id) : {
    id: nextMa(),
    chieu: ui.tab === 'di' ? 'di' : 'den',
    donVi: '',
    mst: '',
    loaiGiayTo: '',
    soBan: '2 bản cứng đóng dấu',
    ngayHD: addDays(0),
    ngayNhan: addDays(0),
    tinhTrangHoSo: 'du',
    trangThai: 'chua_trinh',
    ngayHoanTat: '',
    ghiChu: '',
  };
  if (!r) return;

  const statusOpts = ['chua_trinh', 'dang_trinh', 'sep_ky', 'gui_doi_tac', 'hoan_tat', 'can_sua']
    .map((k) => `<option value="${k}" ${r.trangThai === k ? 'selected' : ''}>${STATUS_META[k].label}</option>`)
    .join('');

  const d = ctx.openDrawer(id ? `Sửa hồ sơ ${r.id}` : 'Thêm hồ sơ mới', `
    <form id="hs-form">
      <div class="sec-t">Thông tin đối tác</div>
      <div class="row2">
        <div class="field"><label>Mã hồ sơ *</label><input name="maHS" required value="${ctx.esc(r.id)}" placeholder="VD: HS010"></div>
        <div class="field"><label>Chiều hồ sơ</label>
          <select name="chieu">
            <option value="den" ${r.chieu === 'den' ? 'selected' : ''}>Hồ sơ đến</option>
            <option value="di" ${r.chieu === 'di' ? 'selected' : ''}>Hồ sơ đi</option>
          </select>
        </div>
      </div>
      <div class="field"><label>Tên đơn vị / Pháp nhân *</label><input name="donVi" required value="${ctx.esc(r.donVi)}" placeholder="VD: Công ty TNHH Dược phẩm An Khang"></div>
      <div class="field"><label>Mã số thuế</label><input name="mst" value="${ctx.esc(r.mst)}" placeholder="VD: 0108234561"></div>

      <div class="sec-t">Thông tin chứng từ</div>
      <div class="field"><label>Loại giấy tờ / Số hợp đồng *</label><input name="loaiGiayTo" required value="${ctx.esc(r.loaiGiayTo)}" placeholder="VD: HĐ nguyên tắc cung ứng số 18/2026"></div>
      <div class="field"><label>Số bản</label><input name="soBan" value="${ctx.esc(r.soBan)}" placeholder="VD: 4 bản cứng đóng dấu"></div>
      <div class="row2">
        <div class="field"><label>Ngày hợp đồng</label><input type="date" name="ngayHD" value="${ctx.esc(r.ngayHD)}"></div>
        <div class="field"><label>Ngày nhận hồ sơ</label><input type="date" name="ngayNhan" value="${ctx.esc(r.ngayNhan)}"></div>
      </div>

      <div class="sec-t">Tiến độ xử lý</div>
      <div class="row2">
        <div class="field"><label>Tình trạng chứng từ</label>
          <select name="tinhTrangHoSo">
            <option value="du" ${r.tinhTrangHoSo === 'du' ? 'selected' : ''}>Đủ</option>
            <option value="chua_du" ${r.tinhTrangHoSo === 'chua_du' ? 'selected' : ''}>Chưa đủ</option>
          </select>
        </div>
        <div class="field"><label>Trạng thái xử lý</label>
          <select name="trangThai">${statusOpts}</select>
        </div>
      </div>
      <div class="field"><label>Ngày hoàn tất <span class="sub">(tự điền hôm nay khi chọn Hoàn tất)</span></label><input type="date" name="ngayHoanTat" value="${ctx.esc(r.ngayHoanTat)}"></div>
      <div class="field"><label>Ghi chú bổ sung</label><textarea name="ghiChu" rows="3" placeholder="Ghi chú nội dung cần lưu ý, thiếu chứng từ...">${ctx.esc(r.ghiChu)}</textarea></div>
    </form>`,
    `<button class="btn" data-close>Huỷ</button><button class="btn primary" id="hs-save">${id ? 'Lưu thay đổi' : 'Thêm hồ sơ'}</button>`);

  const ttEl = d.querySelector('[name=trangThai]');
  const doneEl = d.querySelector('[name=ngayHoanTat]');
  ttEl.onchange = () => {
    if (ttEl.value === 'hoan_tat' && !doneEl.value) {
      doneEl.value = addDays(0);
    } else if (ttEl.value !== 'hoan_tat') {
      doneEl.value = '';
    }
  };

  d.querySelector('#hs-save').onclick = () => {
    const form = d.querySelector('#hs-form');
    if (!form.reportValidity()) return;
    const v = Object.fromEntries(new FormData(form));
    const maHS = (v.maHS || '').trim().toUpperCase() || r.id;
    delete v.maHS;

    if (all.some((x) => x.id === maHS && x.id !== id)) {
      ctx.toast(`Mã hồ sơ ${maHS} đã tồn tại`);
      return;
    }

    v.donVi = v.donVi.trim();
    v.mst = (v.mst || '').trim();
    v.loaiGiayTo = v.loaiGiayTo.trim();
    v.soBan = (v.soBan || '').trim();
    v.ghiChu = (v.ghiChu || '').trim();
    if (v.trangThai === 'hoan_tat' && !v.ngayHoanTat) v.ngayHoanTat = addDays(0);
    if (v.trangThai !== 'hoan_tat') v.ngayHoanTat = '';

    if (id) {
      r.id = maHS;
      Object.assign(r, v);
    } else {
      all.push({ id: maHS, ...v });
    }
    getDb(ctx).set(all);
    ctx.closeDrawer();
    ctx.toast(id ? `Đã cập nhật ${maHS}` : `Đã thêm hồ sơ ${maHS}`);
    ctx.refresh();
  };
}
