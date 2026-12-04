// Tab "Chấm công" và "Theo dõi ngày phép" trong menu Nhân sự.
// Dữ liệu nhân sự dùng chung từ `ctx.store('nhan-su')`.
// Chấm công lưu tại `ctx.store('cham-cong')` theo khóa YYYY-MM.
// Định mức phép năm riêng lưu tại `ctx.store('ngay-phep-dinh-muc')`.

const SEARCH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;
const DOWN_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>`;
const UP_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V5M7 10l5-5 5 5M5 20h14"/></svg>`;

const DEFAULT_PHEP_NAM = 12;

// Tính số ngày công chuẩn theo lịch làm việc hành chính (Thứ 2 – Thứ 7, nghỉ Chủ nhật)
function tinhCongChuan(year, month) {
  const days = new Date(year, month, 0).getDate();
  let count = 0;
  for (let d = 1; d <= days; d++) {
    if (new Date(year, month - 1, d).getDay() !== 0) count++;
  }
  return count;
}

const now = new Date();
const ui = {
  ccYear: now.getFullYear(),
  ccMonth: now.getMonth() + 1,
  ccQ: '',
  ccFilter: 'all', // all | phep | khongluong
  npYear: now.getFullYear(),
  npQ: '',
  npFilter: 'all', // all | dadung | saphet | vuotphep
};

// ---------- CSS riêng gọn nhẹ ----------
function ensureStyle() {
  if (document.getElementById('cc-style')) return;
  const s = document.createElement('style');
  s.id = 'cc-style';
  s.textContent = `
    .cc-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .cc-bar-right{margin-left:auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .cc-sel{height:32px;border:1px solid var(--line-2);border-radius:8px;background:var(--surface);padding:0 10px;font-size:13px;font-weight:500;color:var(--ink);outline:none;cursor:pointer}
    .cc-sel:focus{border-color:var(--focus);box-shadow:0 0 0 3px color-mix(in srgb,var(--focus) 18%,transparent)}
    .cc-search{width:260px}
    .cc-search input{height:32px}
    .cc-stats-4{grid-template-columns:repeat(4,minmax(0,1fr))}
    @media (max-width:1000px){.cc-stats-4{grid-template-columns:repeat(2,minmax(0,1fr))}}
    .cc-stat-edit{display:flex;align-items:center;gap:6px;margin-top:2px}
    .cc-stat-edit input{width:70px;height:30px;border:1px solid var(--line-2);border-radius:6px;padding:0 8px;font-size:15px;font-weight:600;background:var(--surface);font-variant-numeric:tabular-nums}
    .cc-stat-edit input:focus{outline:none;border-color:var(--focus)}
    .cc-note-cell{max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink-2)}
    .cc-dim{color:var(--ink-3)}
    .cc-sum3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:16px}
    .cc-sum3-box{background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:10px 12px}
    .cc-sum3-box .lb{font-size:11.5px;color:var(--ink-3);font-weight:500}
    .cc-sum3-box .v{font-size:20px;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;margin-top:2px}
    .cc-mgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:14px}
    .cc-mcell{border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--surface);display:flex;justify-content:space-between;align-items:center;font-size:13px}
    .cc-mcell.has{background:var(--surface-2);border-color:var(--line-2)}
    .cc-mcell .m{color:var(--ink-2);font-weight:500}
    .cc-mcell .d{font-weight:600;font-variant-numeric:tabular-nums;color:var(--ink)}
    .cc-mcell.zero .d{color:var(--ink-3);font-weight:400}
    .cc-tabs-sm{display:flex;gap:6px;margin-bottom:12px}
    .cc-tabs-sm button{height:30px;padding:0 12px;border-radius:8px;border:1px solid var(--line-2);background:var(--surface);color:var(--ink-2);font-size:12.5px;font-weight:600}
    .cc-tabs-sm button.on{background:var(--ink);border-color:var(--ink);color:var(--ink-inv)}
    .cc-drop{border:1px dashed var(--line-2);border-radius:8px;padding:16px;text-align:center;background:var(--surface-2);margin-bottom:10px}
    .cc-drop input[type=file]{display:none}
    .cc-prev-wrap{max-height:240px;overflow:auto;border:1px solid var(--line);border-radius:8px;margin-top:8px}
    .cc-prev{width:100%;border-collapse:collapse;font-size:12px}
    .cc-prev th,.cc-prev td{padding:6px 8px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}
    .cc-prev th{background:var(--surface-2);color:var(--ink-3);font-weight:600;position:sticky;top:0}
    .cc-prev .r{text-align:right;font-variant-numeric:tabular-nums}
    .cc-prev tr:last-child td{border-bottom:0}
    .cc-meta{font-size:12px;color:var(--ink-2);margin:6px 0}
    .cc-miss{font-size:12px;color:var(--ink-2);background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin-top:8px}
  `;
  document.head.appendChild(s);
}

// ---------- Tiện ích chung ----------
const ymKey = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
const parseDate = (s) => (s ? new Date(s + 'T00:00:00') : null);
const fmtDate = (s) => {
  const d = parseDate(s);
  return d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : '—';
};
const initials = (ten) => {
  const p = String(ten || '').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '?';
  return ((p.length > 1 ? p[p.length - 2][0] : '') + p[p.length - 1][0]).toUpperCase();
};
const roundDay = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.round(v * 1000) / 1000;
};
const fmtNum = (n) => {
  const v = roundDay(n);
  return String(v);
};
const fmtZero = (n) => {
  const v = roundDay(n);
  return v === 0 ? '—' : String(v);
};
function parseDecimalInput(raw) {
  const s = String(raw ?? '').trim();
  if (!s || s === '-' || s === '—') return { ok: true, value: 0 };
  const norm = s.replace(/\s+/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(norm)) return { ok: false, value: 0 };
  const v = parseFloat(norm);
  if (!Number.isFinite(v) || v < 0) return { ok: false, value: 0 };
  return { ok: true, value: roundDay(v) };
}
function normalizeEmpId(id) {
  const s = String(id || '').trim();
  const m = /^NV(\d+)$/i.exec(s);
  return m ? 'U' + m[1].padStart(3, '0') : s;
}
const stripAccents = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const normText = (s) => stripAccents(s).toLowerCase().replace(/\s+/g, ' ').trim();

function shiftYM(y, m, delta) {
  const d = new Date(y, m - 1 + delta, 1);
  return { y: d.getFullYear(), m: d.getMonth() + 1 };
}

function yearOptions(selectedYear) {
  const cur = new Date().getFullYear();
  const years = new Set([cur - 1, cur, cur + 1, selectedYear]);
  return [...years].sort((a, b) => b - a);
}

// ---------- Dữ liệu & Seed mẫu ----------
function getNhanSuList(ctx) {
  return ctx.store('nhan-su', () => []).get();
}

function activeEmployees(ctx) {
  return getNhanSuList(ctx).filter((nv) => nv.trangThai !== 'nghi');
}

function seedChamCong(ctx) {
  const active = activeEmployees(ctx);
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const data = {};

  // Tạo dữ liệu mẫu hợp lý cho tháng hiện tại và 2 tháng trước đó
  // Đủ đa dạng để xem ngay ở Chấm công và tự liên kết sang Theo dõi ngày phép
  const samplePatterns = [
    // [tháng hiện tại, tháng -1, tháng -2] -> { phep, kl, muon, note }
    [
      { phep: 1, kl: 0, muon: 0, note: 'Nghỉ phép gia đình' },
      { phep: 1, kl: 0, muon: 0, note: '' },
      { phep: 0, kl: 0, muon: 0, note: '' },
    ],
    [
      { phep: 0, kl: 0, muon: 1, note: '' },
      { phep: 2, kl: 0, muon: 0, note: 'Nghỉ phép cuối tuần' },
      { phep: 1, kl: 0, muon: 0, note: '' },
    ],
    [
      // Người sắp hết phép năm (tổng 10.5 ngày nếu cùng năm)
      { phep: 2.5, kl: 0, muon: 0, note: 'Nghỉ phép việc gia đình' },
      { phep: 4, kl: 0, muon: 0, note: 'Nghỉ phép dài ngày' },
      { phep: 4, kl: 0, muon: 1, note: 'Nghỉ phép du lịch' },
    ],
    [
      { phep: 0, kl: 1, muon: 2, note: 'Nghỉ việc riêng không lương' },
      { phep: 1, kl: 0, muon: 1, note: '' },
      { phep: 1, kl: 1, muon: 0, note: 'Nghỉ ốm không giấy' },
    ],
    [
      { phep: 1, kl: 0, muon: 0, note: '' },
      { phep: 0.5, kl: 0, muon: 0, note: 'Nghỉ nửa ngày chiều' },
      { phep: 1, kl: 0, muon: 0, note: '' },
    ],
    [
      { phep: 0.5, kl: 0, muon: 1, note: 'Khám sức khỏe buổi sáng' },
      { phep: 1, kl: 0, muon: 0, note: '' },
      { phep: 0, kl: 0, muon: 0, note: '' },
    ],
    [
      { phep: 0, kl: 0, muon: 0, note: '' },
      { phep: 1, kl: 0, muon: 0, note: '' },
      { phep: 2, kl: 0, muon: 0, note: '' },
    ],
    [
      { phep: 0, kl: 2, muon: 0, note: 'Lịch cộng tác viên linh hoạt' },
      { phep: 0, kl: 1, muon: 0, note: '' },
      { phep: 0, kl: 0, muon: 0, note: '' },
    ],
  ];

  [0, -1, -2].forEach((offset, idx) => {
    const t = shiftYM(y, m, offset);
    const key = ymKey(t.y, t.m);
    const congChuan = tinhCongChuan(t.y, t.m);
    const items = {};
    active.forEach((nv, i) => {
      const pat = samplePatterns[i]?.[idx] || { phep: 0, kl: 0, muon: 0, note: '' };
      const congThucTe = Math.max(0, roundDay(congChuan - pat.phep - pat.kl));
      items[nv.id] = {
        congThucTe,
        nghiPhep: pat.phep,
        nghiKhongLuong: pat.kl,
        diMuon: pat.muon,
        ghiChu: pat.note,
      };
    });
    data[key] = { congChuan, congChuanTuyChinh: false, items };
  });

  return data;
}

function getCCStore(ctx) {
  const raw = ctx.store('cham-cong', () => seedChamCong(ctx));
  return {
    get() {
      const data = raw.get();
      let changed = false;
      Object.values(data).forEach((md) => {
        if (!md || typeof md !== 'object' || !md.items) return;
        Object.keys(md.items).forEach((k) => {
          const nk = normalizeEmpId(k);
          if (nk !== k) {
            if (!md.items[nk]) md.items[nk] = md.items[k];
            delete md.items[k];
            changed = true;
          }
        });
      });
      if (changed) raw.set(data);
      return data;
    },
    set(v) { raw.set(v); },
  };
}

function getDinhMucStore(ctx) {
  const raw = ctx.store('ngay-phep-dinh-muc', () => ({}));
  return {
    get() {
      const data = raw.get();
      let changed = false;
      Object.keys(data).forEach((k) => {
        const nk = normalizeEmpId(k);
        if (nk !== k) {
          if (data[nk] === undefined) data[nk] = data[k];
          delete data[k];
          changed = true;
        }
      });
      if (changed) raw.set(data);
      return data;
    },
    set(v) { raw.set(v); },
  };
}

function getMonthData(allCC, key, y, m) {
  const autoChuan = tinhCongChuan(y, m);
  const rec = allCC[key];
  if (rec && typeof rec === 'object') {
    const isCustom = rec.congChuanTuyChinh === true && Number.isFinite(Number(rec.congChuan)) && Number(rec.congChuan) > 0;
    return {
      congChuan: isCustom ? roundDay(Number(rec.congChuan)) : autoChuan,
      congChuanTuyChinh: isCustom,
      items: rec.items && typeof rec.items === 'object' ? rec.items : {},
    };
  }
  return { congChuan: autoChuan, congChuanTuyChinh: false, items: {} };
}

function getEmpRecord(monthData, nvId) {
  const rec = monthData.items[nvId];
  if (rec) {
    return {
      congThucTe: roundDay(rec.congThucTe ?? 0),
      nghiPhep: roundDay(rec.nghiPhep ?? 0),
      nghiKhongLuong: roundDay(rec.nghiKhongLuong ?? 0),
      diMuon: Math.max(0, parseInt(rec.diMuon ?? 0, 10) || 0),
      ghiChu: String(rec.ghiChu || ''),
    };
  }
  return { congThucTe: 0, nghiPhep: 0, nghiKhongLuong: 0, diMuon: 0, ghiChu: '' };
}

function getEmpDinhMuc(dmMap, nvId) {
  const raw = dmMap[nvId];
  if (typeof raw === 'number' && Number.isFinite(raw)) return { dinhMuc: roundDay(raw), ghiChu: '' };
  if (raw && typeof raw === 'object') {
    return {
      dinhMuc: Number.isFinite(Number(raw.dinhMuc)) ? roundDay(Number(raw.dinhMuc)) : DEFAULT_PHEP_NAM,
      ghiChu: String(raw.ghiChu || ''),
    };
  }
  return { dinhMuc: DEFAULT_PHEP_NAM, ghiChu: '' };
}

// ---------- Xuất CSV mẫu ----------
function csvCell(v) {
  const s = String(v ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadTemplateCsv(ctx, y, m) {
  const key = ymKey(y, m);
  const allCC = getCCStore(ctx).get();
  const monthData = getMonthData(allCC, key, y, m);
  const active = activeEmployees(ctx);
  const hasMonth = Boolean(allCC[key]);

  const header = ['Mã NV', 'Họ tên', 'Bộ phận', 'Công thực tế', 'Nghỉ phép có lương', 'Nghỉ không lương', 'Đi muộn/về sớm', 'Ghi chú'];
  const lines = [header.map(csvCell).join(',')];

  active.forEach((nv) => {
    const rec = hasMonth ? getEmpRecord(monthData, nv.id) : {
      congThucTe: monthData.congChuan,
      nghiPhep: 0,
      nghiKhongLuong: 0,
      diMuon: 0,
      ghiChu: '',
    };
    lines.push([
      nv.id,
      nv.ten,
      nv.boPhan,
      fmtNum(rec.congThucTe),
      fmtNum(rec.nghiPhep),
      fmtNum(rec.nghiKhongLuong),
      rec.diMuon,
      rec.ghiChu,
    ].map(csvCell).join(','));
  });

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cham-cong-${key}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  ctx.toast(`Đã tải file mẫu cham-cong-${key}.csv`);
}

// ---------- Phân tích CSV / TSV từ file hoặc dán từ Excel ----------
function parseDelimitedLine(line, delim) {
  if (delim === '\t') return line.split('\t').map((c) => c.trim());
  const out = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === delim) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function detectDelimiter(text) {
  const first = text.split(/\r?\n/).find((l) => l.trim()) || '';
  const tabs = (first.match(/\t/g) || []).length;
  const semis = (first.match(/;/g) || []).length;
  const commas = (first.match(/,/g) || []).length;
  if (tabs >= commas && tabs >= semis && tabs > 0) return '\t';
  if (semis > commas && semis > 0) return ';';
  return ',';
}

function parseNumberVal(raw) {
  const s = String(raw ?? '').trim();
  if (!s || s === '-' || s === '—') return 0;
  const norm = s.replace(/\s+/g, '').replace(',', '.');
  const v = parseFloat(norm.replace(/[^\d.-]/g, ''));
  return Number.isFinite(v) ? Math.max(0, roundDay(v)) : 0;
}

function parseImportText(rawText, employees) {
  const clean = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!clean) return { matched: [], unmatched: [] };

  const delim = detectDelimiter(clean);
  const rawLines = clean.split(/\r?\n/).filter((l) => l.trim());
  if (!rawLines.length) return { matched: [], unmatched: [] };

  const rows = rawLines.map((l) => parseDelimitedLine(l, delim));

  // Xây bảng tra cứu nhanh nhân sự theo mã (hỗ trợ cả U001 lẫn mã cũ NV001) và họ tên
  const byId = new Map();
  const byName = new Map();
  employees.forEach((nv) => {
    const idUp = String(nv.id || '').toUpperCase();
    byId.set(idUp, nv);
    byId.set(normalizeEmpId(idUp).toUpperCase(), nv);
    const m = /^U(\d+)$/i.exec(idUp);
    if (m) byId.set('NV' + m[1].padStart(3, '0'), nv);
    byName.set(normText(nv.ten), nv);
  });

  // Kiểm tra dòng đầu có phải tiêu đề không
  const firstNorm = rows[0].map(normText);
  const isHeader = firstNorm.some((c) =>
    c.includes('ma nv') || c === 'ma' || c.includes('ho ten') || c.includes('nhan vien') || c.includes('cong thuc te')
  );

  // Xác định vị trí cột
  let idx = { id: -1, ten: -1, cong: -1, phep: -1, kl: -1, muon: -1, note: -1 };
  if (isHeader) {
    firstNorm.forEach((c, i) => {
      if (idx.id < 0 && (c.includes('ma nv') || c === 'ma' || c === 'id' || c.includes('ma nhan vien'))) idx.id = i;
      else if (idx.ten < 0 && (c.includes('ho ten') || c.includes('ho va ten') || c.includes('nhan vien') || c === 'ten')) idx.ten = i;
      else if (idx.cong < 0 && (c.includes('cong thuc') || c === 'cong' || c.includes('ngay cong'))) idx.cong = i;
      else if (idx.phep < 0 && (c.includes('nghi phep') || c.includes('co luong') || c === 'phep')) idx.phep = i;
      else if (idx.kl < 0 && (c.includes('khong luong') || c === 'kl')) idx.kl = i;
      else if (idx.muon < 0 && (c.includes('muon') || c.includes('ve som'))) idx.muon = i;
      else if (idx.note < 0 && (c.includes('ghi chu') || c === 'note')) idx.note = i;
    });
  }

  const dataRows = isHeader ? rows.slice(1) : rows;
  const matched = [];
  const unmatched = [];

  dataRows.forEach((cols, rowIdx) => {
    if (cols.every((c) => !c)) return;

    let nv = null;
    let idCol = idx.id;
    let tenCol = idx.ten;

    if (idCol >= 0 && cols[idCol]) nv = byId.get(cols[idCol].toUpperCase()) || null;
    if (!nv && tenCol >= 0 && cols[tenCol]) nv = byName.get(normText(cols[tenCol])) || null;

    // Nếu không có header hoặc chưa khớp, thử dò tự động ở cột 0 và cột 1
    let offset = 0;
    if (!isHeader) {
      const c0Id = byId.get((cols[0] || '').toUpperCase());
      const c0Name = byName.get(normText(cols[0] || ''));
      const c1Name = byName.get(normText(cols[1] || ''));
      if (c0Id) { nv = c0Id; offset = cols.length >= 8 ? 3 : 2; }
      else if (c1Name) { nv = c1Name; offset = cols.length >= 8 ? 3 : 2; }
      else if (c0Name) { nv = c0Name; offset = 1; }
    } else if (!nv) {
      // Fallback: thử tìm cột đầu tiên khớp ID hoặc tên
      for (let i = 0; i < Math.min(3, cols.length); i++) {
        nv = byId.get((cols[i] || '').toUpperCase()) || byName.get(normText(cols[i] || '')) || null;
        if (nv) break;
      }
    }

    if (!nv) {
      unmatched.push({ line: rowIdx + (isHeader ? 2 : 1), text: cols.slice(0, 2).filter(Boolean).join(' · ') || '(dòng trống)' });
      return;
    }

    const congVal = idx.cong >= 0 ? cols[idx.cong] : cols[offset];
    const phepVal = idx.phep >= 0 ? cols[idx.phep] : cols[offset + 1];
    const klVal = idx.kl >= 0 ? cols[idx.kl] : cols[offset + 2];
    const muonVal = idx.muon >= 0 ? cols[idx.muon] : cols[offset + 3];
    const noteVal = idx.note >= 0 ? cols[idx.note] : cols[offset + 4];

    matched.push({
      nv,
      congThucTe: parseNumberVal(congVal),
      nghiPhep: parseNumberVal(phepVal),
      nghiKhongLuong: parseNumberVal(klVal),
      diMuon: Math.round(parseNumberVal(muonVal)),
      ghiChu: String(noteVal || '').trim(),
    });
  });

  return { matched, unmatched };
}

// =========================================================================
// TAB 1: CHẤM CÔNG
// =========================================================================
export function renderChamCong(body, ctx) {
  ensureStyle();
  const isAdmin = ctx.role === 'admin';
  const active = activeEmployees(ctx);
  const store = getCCStore(ctx);
  const allCC = store.get();
  const key = ymKey(ui.ccYear, ui.ccMonth);
  const monthData = getMonthData(allCC, key, ui.ccYear, ui.ccMonth);
  const hasMonth = Boolean(allCC[key]);

  const rowsAll = active.map((nv) => ({ nv, rec: getEmpRecord(monthData, nv.id) }));

  const tongPhep = roundDay(rowsAll.reduce((s, r) => s + r.rec.nghiPhep, 0));
  const tongKL = roundDay(rowsAll.reduce((s, r) => s + r.rec.nghiKhongLuong, 0));

  const q = ui.ccQ.trim().toLowerCase();
  const matchQ = (nv) => !q || [nv.ten, nv.id, nv.boPhan, nv.chucVu].some((v) => String(v || '').toLowerCase().includes(q));

  let rows = rowsAll.filter(({ nv }) => matchQ(nv));
  if (ui.ccFilter === 'phep') rows = rows.filter(({ rec }) => rec.nghiPhep > 0);
  if (ui.ccFilter === 'khongluong') rows = rows.filter(({ rec }) => rec.nghiKhongLuong > 0);

  const monthOpts = Array.from({ length: 12 }, (_, i) => i + 1)
    .map((m) => `<option value="${m}" ${m === ui.ccMonth ? 'selected' : ''}>Tháng ${m}</option>`).join('');
  const yearOpts = yearOptions(ui.ccYear)
    .map((y) => `<option value="${y}" ${y === ui.ccYear ? 'selected' : ''}>Năm ${y}</option>`).join('');

  const filterTitle = ui.ccFilter === 'phep'
    ? `Nhân sự nghỉ phép tháng ${ui.ccMonth}/${ui.ccYear}`
    : ui.ccFilter === 'khongluong'
      ? `Nhân sự nghỉ không lương tháng ${ui.ccMonth}/${ui.ccYear}`
      : `Bảng chấm công tháng ${ui.ccMonth}/${ui.ccYear}`;

  body.innerHTML = `
    <div class="cc-bar">
      <select class="cc-sel" id="cc-month" aria-label="Chọn tháng">${monthOpts}</select>
      <select class="cc-sel" id="cc-year" aria-label="Chọn năm">${yearOpts}</select>
      <label class="search cc-search">${SEARCH_ICON}<input id="cc-q" placeholder="Tìm tên, mã NV, bộ phận" value="${ctx.esc(ui.ccQ)}"></label>
      <div class="cc-bar-right">
        <button class="btn" id="cc-dl">${DOWN_ICON} Tải file mẫu (.csv)</button>
        ${isAdmin ? `<button class="btn primary" id="cc-import">${UP_ICON} Nhập file chấm công</button>` : ''}
      </div>
    </div>

    <div class="stats cc-stats-4">
      <button class="stat ${ui.ccFilter === 'all' ? 'on' : ''}" data-ccf="all">
        <span class="lb">Nhân sự đang làm</span>
        <span class="v">${active.length}</span>
        <span class="hint">nhân viên</span>
      </button>
      <div class="stat" id="cc-chuan-card" ${isAdmin ? 'style="cursor:pointer"' : ''}>
        <span class="lb">Công chuẩn tháng</span>
        <span class="v" id="cc-chuan-val">${fmtNum(monthData.congChuan)}</span>
        <span class="hint" id="cc-chuan-hint">${monthData.congChuanTuyChinh ? (isAdmin ? 'đã sửa tay · bấm sửa' : 'ngày công chuẩn') : (isAdmin ? 'tự động T2–T7 · bấm sửa' : 'ngày · tự động T2–T7')}</span>
      </div>
      <button class="stat ${ui.ccFilter === 'phep' ? 'on' : ''}" data-ccf="phep">
        <span class="lb">Nghỉ phép có lương</span>
        <span class="v">${fmtNum(tongPhep)}</span>
        <span class="hint">ngày trong tháng</span>
      </button>
      <button class="stat ${ui.ccFilter === 'khongluong' ? 'on' : ''}" data-ccf="khongluong">
        <span class="lb">Nghỉ không lương</span>
        <span class="v">${fmtNum(tongKL)}</span>
        <span class="hint">ngày trong tháng</span>
      </button>
    </div>

    <div class="card">
      <div class="tbar">
        <span class="ttl">${filterTitle}</span>
        <span class="cnt">${rows.length} người${q ? ` khớp “${ctx.esc(ui.ccQ)}”` : ''}${!hasMonth ? ' · chưa nhập số liệu' : ''}</span>
        ${ui.ccFilter !== 'all' ? '<button class="btn sm clear" data-ccf="all">Xem tất cả</button>' : ''}
      </div>
      ${rows.length ? `<table class="dt soft">
        <thead><tr>
          <th style="width:76px">Mã NV</th>
          <th>Họ tên nhân viên</th>
          <th class="r">Công thực tế</th>
          <th class="r">Nghỉ phép có lương</th>
          <th class="r">Nghỉ không lương</th>
          <th class="r">Đi muộn / về sớm</th>
          <th>Ghi chú</th>
        </tr></thead>
        <tbody>${rows.map(({ nv, rec }) => `
          <tr class="click" data-id="${nv.id}">
            <td class="num"><span class="nv-code">${ctx.esc(nv.id)}</span></td>
            <td><div class="who"><div><div class="nm">${ctx.esc(nv.ten)}</div><div class="ds">${ctx.esc(nv.chucVu)} · ${ctx.esc(nv.boPhan)}</div></div></div></td>
            <td class="r num">${hasMonth ? `<b>${fmtNum(rec.congThucTe)}</b>` : '<span class="cc-dim">—</span>'}</td>
            <td class="r num">${rec.nghiPhep ? `<b>${fmtNum(rec.nghiPhep)}</b>` : '<span class="cc-dim">—</span>'}</td>
            <td class="r num">${rec.nghiKhongLuong ? `<b>${fmtNum(rec.nghiKhongLuong)}</b>` : '<span class="cc-dim">—</span>'}</td>
            <td class="r num">${rec.diMuon ? `${rec.diMuon} lần` : '<span class="cc-dim">—</span>'}</td>
            <td class="cc-note-cell" title="${ctx.esc(rec.ghiChu)}">${ctx.esc(rec.ghiChu) || '<span class="cc-dim">—</span>'}</td>
          </tr>`).join('')}</tbody>
      </table>` : `<div class="empty-row">Không có nhân sự nào khớp điều kiện lọc.</div>`}
    </div>`;

  // Sự kiện thanh điều khiển
  body.querySelector('#cc-month').onchange = (e) => { ui.ccMonth = Number(e.target.value); renderChamCong(body, ctx); };
  body.querySelector('#cc-year').onchange = (e) => { ui.ccYear = Number(e.target.value); renderChamCong(body, ctx); };
  const qEl = body.querySelector('#cc-q');
  qEl.oninput = () => {
    const pos = qEl.selectionStart;
    ui.ccQ = qEl.value;
    renderChamCong(body, ctx);
    const nextQ = body.querySelector('#cc-q');
    if (nextQ) { nextQ.focus(); nextQ.setSelectionRange(pos, pos); }
  };

  body.querySelector('#cc-dl').onclick = () => downloadTemplateCsv(ctx, ui.ccYear, ui.ccMonth);
  const impBtn = body.querySelector('#cc-import');
  if (impBtn) impBtn.onclick = () => openImportDrawer(body, ctx, ui.ccYear, ui.ccMonth);

  // Bộ lọc thẻ số liệu
  body.querySelectorAll('[data-ccf]').forEach((btn) => {
    btn.onclick = () => {
      const f = btn.dataset.ccf;
      ui.ccFilter = (f !== 'all' && ui.ccFilter === f) ? 'all' : f;
      renderChamCong(body, ctx);
    };
  });

  // Sửa công chuẩn tháng (Admin)
  if (isAdmin) {
    const card = body.querySelector('#cc-chuan-card');
    card.onclick = (e) => {
      if (e.target.closest('input, button')) return;
      const valEl = card.querySelector('#cc-chuan-val');
      if (valEl.querySelector('input')) return;
      valEl.innerHTML = `<div class="cc-stat-edit">
        <input type="text" inputmode="decimal" id="cc-chuan-in" value="${fmtNum(monthData.congChuan)}">
        <button class="btn sm primary" id="cc-chuan-save" type="button">Lưu</button>
      </div>`;
      const inp = valEl.querySelector('#cc-chuan-in');
      inp.focus();
      inp.select();
      const saveChuan = () => {
        const parsed = parseDecimalInput(inp.value);
        if (!parsed.ok || parsed.value < 1 || parsed.value > 31) {
          ctx.toast('Công chuẩn phải từ 1 đến 31 ngày');
          renderChamCong(body, ctx);
          return;
        }
        const cur = store.get();
        const md = getMonthData(cur, key, ui.ccYear, ui.ccMonth);
        const autoChuan = tinhCongChuan(ui.ccYear, ui.ccMonth);
        md.congChuan = parsed.value;
        md.congChuanTuyChinh = parsed.value !== autoChuan;
        cur[key] = md;
        store.set(cur);
        ctx.toast(`Đã cập nhật công chuẩn tháng ${ui.ccMonth}/${ui.ccYear}: ${fmtNum(parsed.value)} ngày`);
        renderChamCong(body, ctx);
      };
      valEl.querySelector('#cc-chuan-save').onclick = saveChuan;
      inp.onkeydown = (ev) => {
        if (ev.key === 'Enter') saveChuan();
        if (ev.key === 'Escape') renderChamCong(body, ctx);
      };
    };
  }

  // Bấm dòng mở tờ trượt chỉnh sửa / xem chấm công
  body.querySelectorAll('tr[data-id]').forEach((tr) => {
    tr.onclick = () => openChamCongDrawer(body, ctx, tr.dataset.id, ui.ccYear, ui.ccMonth);
  });
}

function openChamCongDrawer(body, ctx, nvId, y, m) {
  const isAdmin = ctx.role === 'admin';
  const nv = getNhanSuList(ctx).find((x) => x.id === nvId);
  if (!nv) return;
  const key = ymKey(y, m);
  const store = getCCStore(ctx);
  const allCC = store.get();
  const monthData = getMonthData(allCC, key, y, m);
  const rec = getEmpRecord(monthData, nvId);

  if (!isAdmin) {
    ctx.openDrawer(`Chấm công tháng ${m}/${y}`, `
      <div class="dhead"><span class="mono">${ctx.esc(initials(nv.ten))}</span><div><div class="nm">${ctx.esc(nv.ten)}</div><div class="ds">${ctx.esc(nv.id)} · ${ctx.esc(nv.chucVu)} · ${ctx.esc(nv.boPhan)}</div></div></div>
      <dl class="kv">
        <dt>Công chuẩn tháng</dt><dd>${fmtNum(monthData.congChuan)} ngày</dd>
        <dt>Công thực tế</dt><dd>${fmtNum(rec.congThucTe)} ngày</dd>
        <dt>Nghỉ phép có lương</dt><dd>${fmtNum(rec.nghiPhep)} ngày</dd>
        <dt>Nghỉ không lương</dt><dd>${fmtNum(rec.nghiKhongLuong)} ngày</dd>
        <dt>Đi muộn / về sớm</dt><dd>${rec.diMuon} lần</dd>
        <dt>Ghi chú</dt><dd>${ctx.esc(rec.ghiChu) || '—'}</dd>
      </dl>`,
      `<button class="btn" data-close>Đóng</button>`);
    return;
  }

  const d = ctx.openDrawer(`Chấm công tháng ${m}/${y}`, `
    <div class="dhead"><span class="mono">${ctx.esc(initials(nv.ten))}</span><div><div class="nm">${ctx.esc(nv.ten)}</div><div class="ds">${ctx.esc(nv.id)} · ${ctx.esc(nv.chucVu)} · ${ctx.esc(nv.boPhan)}</div></div></div>
    <form id="cc-edit-form" novalidate>
      <div class="row2">
        <div class="field">
          <label>Công thực tế (ngày)</label>
          <input type="text" inputmode="decimal" name="congThucTe" placeholder="VD: 25 hoặc 23,947" value="${fmtNum(rec.congThucTe)}">
        </div>
        <div class="field">
          <label>Nghỉ phép có lương (ngày)</label>
          <input type="text" inputmode="decimal" name="nghiPhep" placeholder="VD: 1 hoặc 0,5" value="${fmtNum(rec.nghiPhep)}">
        </div>
      </div>
      <div class="row2">
        <div class="field">
          <label>Nghỉ không lương (ngày)</label>
          <input type="text" inputmode="decimal" name="nghiKhongLuong" placeholder="VD: 0 hoặc 1,5" value="${fmtNum(rec.nghiKhongLuong)}">
        </div>
        <div class="field">
          <label>Đi muộn / về sớm (lần)</label>
          <input type="number" name="diMuon" step="1" min="0" max="99" value="${rec.diMuon}">
        </div>
      </div>
      <div class="field">
        <label>Ghi chú</label>
        <textarea name="ghiChu" rows="3" placeholder="Lý do nghỉ, điều chỉnh công...">${ctx.esc(rec.ghiChu)}</textarea>
      </div>
    </form>`,
    `<button class="btn" data-close>Huỷ</button><button class="btn primary" id="cc-save">Lưu chấm công</button>`);

  d.querySelector('#cc-save').onclick = () => {
    const f = d.querySelector('#cc-edit-form');
    const v = Object.fromEntries(new FormData(f));
    const cong = parseDecimalInput(v.congThucTe);
    const phep = parseDecimalInput(v.nghiPhep);
    const kl = parseDecimalInput(v.nghiKhongLuong);
    if (!cong.ok || cong.value > 31) { ctx.toast('Công thực tế không hợp lệ (0 – 31, dùng dấu . hoặc ,)'); return; }
    if (!phep.ok || phep.value > 31) { ctx.toast('Nghỉ phép có lương không hợp lệ (0 – 31)'); return; }
    if (!kl.ok || kl.value > 31) { ctx.toast('Nghỉ không lương không hợp lệ (0 – 31)'); return; }
    const cur = store.get();
    const md = getMonthData(cur, key, y, m);
    md.items[nvId] = {
      congThucTe: cong.value,
      nghiPhep: phep.value,
      nghiKhongLuong: kl.value,
      diMuon: Math.max(0, parseInt(v.diMuon, 10) || 0),
      ghiChu: String(v.ghiChu || '').trim(),
    };
    cur[key] = md;
    store.set(cur);
    ctx.closeDrawer();
    ctx.toast(`Đã lưu chấm công ${nv.ten}`);
    renderChamCong(body, ctx);
  };
}

function openImportDrawer(body, ctx, y, m) {
  const key = ymKey(y, m);
  const employees = getNhanSuList(ctx);
  let parsed = { matched: [], unmatched: [] };
  let mode = 'file';

  const d = ctx.openDrawer(`Nhập chấm công tháng ${m}/${y}`, `
    <div class="cc-tabs-sm">
      <button type="button" class="on" data-mode="file">Chọn file .csv / .tsv</button>
      <button type="button" data-mode="paste">Dán từ Excel</button>
    </div>

    <div id="cc-mode-file">
      <div class="cc-drop">
        <input type="file" id="cc-file-in" accept=".csv,.tsv,.txt">
        <button type="button" class="btn" id="cc-pick-btn">${UP_ICON} Chọn file từ máy</button>
        <div class="cc-meta" id="cc-file-name">Hỗ trợ UTF-8 từ Excel. Khớp tự động theo Mã NV hoặc Họ tên.</div>
      </div>
    </div>

    <div id="cc-mode-paste" style="display:none">
      <div class="field">
        <label>Dán bảng từ Excel (Mã NV / Họ tên, Công thực tế, Nghỉ phép, Không lương, Đi muộn, Ghi chú)</label>
        <textarea id="cc-paste-in" rows="6" placeholder="Bôi đen dữ liệu trong Excel rồi dán vào đây..."></textarea>
      </div>
    </div>

    <div id="cc-preview"></div>`,
    `<button class="btn" data-close>Huỷ</button><button class="btn primary" id="cc-apply" disabled>Áp dụng vào tháng ${m}/${y}</button>`);

  const prevEl = d.querySelector('#cc-preview');
  const applyBtn = d.querySelector('#cc-apply');
  const fileIn = d.querySelector('#cc-file-in');
  const fileNameEl = d.querySelector('#cc-file-name');
  const pasteIn = d.querySelector('#cc-paste-in');

  function updatePreview(text) {
    parsed = parseImportText(text, employees);
    applyBtn.disabled = parsed.matched.length === 0;
    if (!text.trim()) {
      prevEl.innerHTML = '';
      return;
    }
    const { matched, unmatched } = parsed;
    prevEl.innerHTML = `
      <div class="sec-t">Xem trước dữ liệu (${matched.length} nhân sự khớp${unmatched.length ? `, ${unmatched.length} dòng chưa khớp` : ''})</div>
      ${matched.length ? `<div class="cc-prev-wrap"><table class="cc-prev">
        <thead><tr>
          <th>Nhân viên</th><th class="r">Công</th><th class="r">Phép</th><th class="r">KL</th><th class="r">Muộn</th><th>Ghi chú</th>
        </tr></thead>
        <tbody>${matched.map((r) => `<tr>
          <td><b>${ctx.esc(r.nv.ten)}</b> <span class="cc-dim">${ctx.esc(r.nv.id)}</span></td>
          <td class="r">${fmtNum(r.congThucTe)}</td>
          <td class="r">${fmtZero(r.nghiPhep)}</td>
          <td class="r">${fmtZero(r.nghiKhongLuong)}</td>
          <td class="r">${r.diMuon || '—'}</td>
          <td>${ctx.esc(r.ghiChu) || '—'}</td>
        </tr>`).join('')}</tbody>
      </table></div>` : `<div class="cc-miss">Chưa khớp được nhân sự nào. Kiểm tra lại cột Mã NV hoặc Họ tên.</div>`}
      ${unmatched.length ? `<div class="cc-miss"><b>Chưa khớp (${unmatched.length} dòng):</b> ${unmatched.slice(0, 5).map((u) => `dòng ${u.line} (${ctx.esc(u.text)})`).join(', ')}${unmatched.length > 5 ? '…' : ''}</div>` : ''}`;
  }

  d.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.onclick = () => {
      mode = btn.dataset.mode;
      d.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
      d.querySelector('#cc-mode-file').style.display = mode === 'file' ? '' : 'none';
      d.querySelector('#cc-mode-paste').style.display = mode === 'paste' ? '' : 'none';
      if (mode === 'paste') updatePreview(pasteIn.value);
    };
  });

  d.querySelector('#cc-pick-btn').onclick = () => fileIn.click();
  fileIn.onchange = () => {
    const file = fileIn.files?.[0];
    if (!file) return;
    fileNameEl.textContent = file.name;
    const reader = new FileReader();
    reader.onload = () => updatePreview(String(reader.result || ''));
    reader.readAsText(file, 'UTF-8');
  };

  pasteIn.oninput = () => updatePreview(pasteIn.value);

  applyBtn.onclick = () => {
    if (!parsed.matched.length) return;
    const store = getCCStore(ctx);
    const cur = store.get();
    const md = getMonthData(cur, key, y, m);
    parsed.matched.forEach((r) => {
      md.items[r.nv.id] = {
        congThucTe: r.congThucTe,
        nghiPhep: r.nghiPhep,
        nghiKhongLuong: r.nghiKhongLuong,
        diMuon: r.diMuon,
        ghiChu: r.ghiChu,
      };
    });
    cur[key] = md;
    store.set(cur);
    ctx.closeDrawer();
    ctx.toast(`Đã nhập chấm công cho ${parsed.matched.length} nhân sự`);
    renderChamCong(body, ctx);
  };
}

// =========================================================================
// TAB 2: THEO DÕI NGÀY PHÉP
// =========================================================================
function calcYearLeave(allCC, year, nvId) {
  const months = [];
  let total = 0;
  for (let m = 1; m <= 12; m++) {
    const key = ymKey(year, m);
    const rec = allCC[key]?.items?.[nvId];
    const days = rec ? roundDay(rec.nghiPhep ?? 0) : 0;
    total = roundDay(total + days);
    months.push({ month: m, days, ghiChu: rec?.ghiChu || '' });
  }
  return { total, months };
}

function leaveStatus(conLai) {
  if (conLai < 0) return { key: 'vuotphep', text: 'Vượt phép năm' };
  if (conLai === 0) return { key: 'saphet', text: 'Đã dùng hết' };
  if (conLai <= 2) return { key: 'saphet', text: 'Sắp hết phép' };
  return { key: 'binhthuong', text: 'Bình thường' };
}

export function renderNgayPhep(body, ctx) {
  ensureStyle();
  const active = activeEmployees(ctx);
  const allCC = getCCStore(ctx).get();
  const dmMap = getDinhMucStore(ctx).get();
  const year = ui.npYear;

  const allRows = active.map((nv) => {
    const dm = getEmpDinhMuc(dmMap, nv.id);
    const { total, months } = calcYearLeave(allCC, year, nv.id);
    const conLai = roundDay(dm.dinhMuc - total);
    const st = leaveStatus(conLai);
    return { nv, dinhMuc: dm.dinhMuc, dmGhiChu: dm.ghiChu, daNghi: total, conLai, months, st };
  });

  const tongDaDung = roundDay(allRows.reduce((s, r) => s + r.daNghi, 0));
  const cntSapHet = allRows.filter((r) => r.conLai >= 0 && r.conLai <= 2).length;
  const cntVuot = allRows.filter((r) => r.conLai < 0).length;

  const q = ui.npQ.trim().toLowerCase();
  const matchQ = (nv) => !q || [nv.ten, nv.id, nv.boPhan, nv.chucVu].some((v) => String(v || '').toLowerCase().includes(q));

  let rows = allRows.filter(({ nv }) => matchQ(nv));
  if (ui.npFilter === 'dadung') rows = rows.filter((r) => r.daNghi > 0);
  if (ui.npFilter === 'saphet') rows = rows.filter((r) => r.conLai >= 0 && r.conLai <= 2);
  if (ui.npFilter === 'vuotphep') rows = rows.filter((r) => r.conLai < 0);

  const yearOpts = yearOptions(year)
    .map((y) => `<option value="${y}" ${y === year ? 'selected' : ''}>Năm ${y}</option>`).join('');

  const titles = {
    all: `Theo dõi ngày phép năm ${year}`,
    dadung: `Nhân sự đã dùng phép năm ${year}`,
    saphet: `Sắp hết phép năm ${year}`,
    vuotphep: `Vượt phép năm ${year}`,
  };

  body.innerHTML = `
    <div class="cc-bar">
      <select class="cc-sel" id="np-year" aria-label="Chọn năm">${yearOpts}</select>
      <label class="search cc-search">${SEARCH_ICON}<input id="np-q" placeholder="Tìm tên, mã NV, bộ phận" value="${ctx.esc(ui.npQ)}"></label>
    </div>

    <div class="stats cc-stats-4">
      <button class="stat ${ui.npFilter === 'all' ? 'on' : ''}" data-npf="all">
        <span class="lb">Nhân sự đang làm</span>
        <span class="v">${active.length}</span>
        <span class="hint">nhân viên</span>
      </button>
      <button class="stat ${ui.npFilter === 'dadung' ? 'on' : ''}" data-npf="dadung">
        <span class="lb">Tổng phép đã dùng</span>
        <span class="v">${fmtNum(tongDaDung)}</span>
        <span class="hint">ngày trong năm ${year}</span>
      </button>
      <button class="stat ${ui.npFilter === 'saphet' ? 'on' : ''}" data-npf="saphet">
        <span class="lb">Sắp hết phép</span>
        <span class="v">${cntSapHet}</span>
        <span class="hint">còn ≤ 2 ngày</span>
      </button>
      <button class="stat ${ui.npFilter === 'vuotphep' ? 'on' : ''}" data-npf="vuotphep">
        <span class="lb">Vượt phép năm</span>
        <span class="v">${cntVuot}</span>
        <span class="hint">còn &lt; 0 ngày</span>
      </button>
    </div>

    <div class="card">
      <div class="tbar">
        <span class="ttl">${titles[ui.npFilter]}</span>
        <span class="cnt">${rows.length} người${q ? ` khớp “${ctx.esc(ui.npQ)}”` : ''} · tự động cộng từ Chấm công</span>
        ${ui.npFilter !== 'all' ? '<button class="btn sm clear" data-npf="all">Xem tất cả</button>' : ''}
      </div>
      ${rows.length ? `<table class="dt soft">
        <thead><tr>
          <th style="width:76px">Mã NV</th>
          <th>Họ tên nhân viên</th>
          <th>Ngày bắt đầu làm việc</th>
          <th class="r">Phép năm tiêu chuẩn</th>
          <th class="r">Đã nghỉ</th>
          <th class="r">Còn lại</th>
          <th>Tình trạng</th>
        </tr></thead>
        <tbody>${rows.map((r) => `
          <tr class="click" data-id="${r.nv.id}">
            <td class="num"><span class="nv-code">${ctx.esc(r.nv.id)}</span></td>
            <td><div class="who"><div><div class="nm">${ctx.esc(r.nv.ten)}</div><div class="ds">${ctx.esc(r.nv.chucVu)} · ${ctx.esc(r.nv.boPhan)}</div></div></div></td>
            <td class="num">${fmtDate(r.nv.ngayVao)}</td>
            <td class="r num">${fmtNum(r.dinhMuc)} ngày</td>
            <td class="r num">${r.daNghi ? `<b>${fmtNum(r.daNghi)}</b> ngày` : '<span class="cc-dim">0 ngày</span>'}</td>
            <td class="r num"><b>${fmtNum(r.conLai)}</b> ngày</td>
            <td><span class="pill xam"><i></i>${r.st.text}</span></td>
          </tr>`).join('')}</tbody>
      </table>` : `<div class="empty-row">Không có nhân sự nào khớp điều kiện lọc.</div>`}
    </div>`;

  body.querySelector('#np-year').onchange = (e) => { ui.npYear = Number(e.target.value); renderNgayPhep(body, ctx); };
  const qEl = body.querySelector('#np-q');
  qEl.oninput = () => {
    const pos = qEl.selectionStart;
    ui.npQ = qEl.value;
    renderNgayPhep(body, ctx);
    const nextQ = body.querySelector('#np-q');
    if (nextQ) { nextQ.focus(); nextQ.setSelectionRange(pos, pos); }
  };

  body.querySelectorAll('[data-npf]').forEach((btn) => {
    btn.onclick = () => {
      const f = btn.dataset.npf;
      ui.npFilter = (f !== 'all' && ui.npFilter === f) ? 'all' : f;
      renderNgayPhep(body, ctx);
    };
  });

  body.querySelectorAll('tr[data-id]').forEach((tr) => {
    tr.onclick = () => openNgayPhepDrawer(body, ctx, tr.dataset.id, year);
  });
}

function openNgayPhepDrawer(body, ctx, nvId, year) {
  const isAdmin = ctx.role === 'admin';
  const nv = getNhanSuList(ctx).find((x) => x.id === nvId);
  if (!nv) return;

  const allCC = getCCStore(ctx).get();
  const dmStore = getDinhMucStore(ctx);
  const dmMap = dmStore.get();
  const dm = getEmpDinhMuc(dmMap, nvId);
  const { total, months } = calcYearLeave(allCC, year, nvId);
  const conLai = roundDay(dm.dinhMuc - total);

  const monthCells = months.map((x) => `
    <div class="cc-mcell ${x.days > 0 ? 'has' : 'zero'}" title="${ctx.esc(x.ghiChu)}">
      <span class="m">T${x.month}</span>
      <span class="d">${x.days > 0 ? `${fmtNum(x.days)} ngày` : '—'}</span>
    </div>`).join('');

  const d = ctx.openDrawer(`Chi tiết ngày phép năm ${year}`, `
    <div class="dhead"><span class="mono">${ctx.esc(initials(nv.ten))}</span><div><div class="nm">${ctx.esc(nv.ten)}</div><div class="ds">${ctx.esc(nv.id)} · ${ctx.esc(nv.chucVu)} · Vào làm ${fmtDate(nv.ngayVao)}</div></div></div>

    <div class="cc-sum3">
      <div class="cc-sum3-box"><div class="lb">Tiêu chuẩn năm</div><div class="v">${fmtNum(dm.dinhMuc)}</div></div>
      <div class="cc-sum3-box"><div class="lb">Đã nghỉ</div><div class="v">${fmtNum(total)}</div></div>
      <div class="cc-sum3-box"><div class="lb">Còn lại</div><div class="v">${fmtNum(conLai)}</div></div>
    </div>

    <div class="sec-t">Ngày nghỉ phép theo tháng (lấy tự động từ Chấm công)</div>
    <div class="cc-mgrid">${monthCells}</div>

    ${isAdmin ? `
      <div class="sec-t">Điều chỉnh định mức phép năm</div>
      <form id="np-dm-form" novalidate>
        <div class="field">
          <label>Phép năm tiêu chuẩn (ngày/năm)</label>
          <input type="text" inputmode="decimal" name="dinhMuc" placeholder="VD: 12 hoặc 12,5" value="${fmtNum(dm.dinhMuc)}">
        </div>
        <div class="field">
          <label>Ghi chú định mức</label>
          <input name="ghiChu" placeholder="VD: Thâm niên, vào giữa năm..." value="${ctx.esc(dm.ghiChu)}">
        </div>
      </form>` : (dm.ghiChu ? `<dl class="kv"><dt>Ghi chú định mức</dt><dd>${ctx.esc(dm.ghiChu)}</dd></dl>` : '')}`,
    `<button class="btn" data-close>Đóng</button>${isAdmin ? '<button class="btn primary" id="np-save">Lưu định mức</button>' : ''}`);

  const saveBtn = d.querySelector('#np-save');
  if (saveBtn) {
    saveBtn.onclick = () => {
      const f = d.querySelector('#np-dm-form');
      const v = Object.fromEntries(new FormData(f));
      const dmVal = parseDecimalInput(v.dinhMuc);
      if (!dmVal.ok || dmVal.value > 60) { ctx.toast('Định mức phép năm không hợp lệ (0 – 60 ngày)'); return; }
      const next = dmStore.get();
      next[nvId] = {
        dinhMuc: dmVal.value,
        ghiChu: String(v.ghiChu || '').trim(),
      };
      dmStore.set(next);
      ctx.closeDrawer();
      ctx.toast(`Đã lưu định mức phép năm cho ${nv.ten}`);
      renderNgayPhep(body, ctx);
    };
  }
}
