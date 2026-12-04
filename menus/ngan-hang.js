// Danh sách ngân hàng phổ biến tại Việt Nam (chuẩn app ngân hàng / NAPAS)
// kèm bộ chọn tìm kiếm không dấu theo tên viết tắt, tên thường gọi hoặc tên đầy đủ.

export const NGAN_HANG_VN = [
  { code: 'VCB', short: 'Vietcombank', name: 'TMCP Ngoại thương Việt Nam' },
  { code: 'TCB', short: 'Techcombank', name: 'TMCP Kỹ thương Việt Nam' },
  { code: 'BIDV', short: 'BIDV', name: 'TMCP Đầu tư và Phát triển Việt Nam' },
  { code: 'ICB', short: 'VietinBank', name: 'TMCP Công thương Việt Nam' },
  { code: 'VBA', short: 'Agribank', name: 'Nông nghiệp và Phát triển Nông thôn VN' },
  { code: 'MB', short: 'MB Bank', name: 'TMCP Quân đội' },
  { code: 'ACB', short: 'ACB', name: 'TMCP Á Châu' },
  { code: 'VPB', short: 'VPBank', name: 'TMCP Việt Nam Thịnh Vượng' },
  { code: 'TPB', short: 'TPBank', name: 'TMCP Tiên Phong' },
  { code: 'STB', short: 'Sacombank', name: 'TMCP Sài Gòn Thương Tín' },
  { code: 'HDB', short: 'HDBank', name: 'TMCP Phát triển TP.HCM' },
  { code: 'VIB', short: 'VIB', name: 'TMCP Quốc tế Việt Nam' },
  { code: 'SHB', short: 'SHB', name: 'TMCP Sài Gòn - Hà Nội' },
  { code: 'MSB', short: 'MSB', name: 'TMCP Hàng Hải Việt Nam' },
  { code: 'OCB', short: 'OCB', name: 'TMCP Phương Đông' },
  { code: 'EIB', short: 'Eximbank', name: 'TMCP Xuất Nhập khẩu Việt Nam' },
  { code: 'SEAB', short: 'SeABank', name: 'TMCP Đông Nam Á' },
  { code: 'LPB', short: 'LPBank', name: 'TMCP Lộc Phát Việt Nam (Liên Việt)' },
  { code: 'NAB', short: 'Nam A Bank', name: 'TMCP Nam Á' },
  { code: 'BAB', short: 'Bac A Bank', name: 'TMCP Bắc Á' },
  { code: 'ABB', short: 'ABBANK', name: 'TMCP An Bình' },
  { code: 'BVB', short: 'BVBank', name: 'TMCP Bản Việt (VietCapital Bank)' },
  { code: 'VAB', short: 'VietABank', name: 'TMCP Việt Á' },
  { code: 'NCB', short: 'NCB', name: 'TMCP Quốc Dân' },
  { code: 'KLB', short: 'KienlongBank', name: 'TMCP Kiên Long' },
  { code: 'PGB', short: 'PGBank', name: 'TMCP Thịnh vượng và Phát triển' },
  { code: 'SGICB', short: 'Saigonbank', name: 'TMCP Sài Gòn Công Thương' },
  { code: 'BVBANK', short: 'BaoViet Bank', name: 'TMCP Bảo Việt' },
  { code: 'VIETBANK', short: 'VietBank', name: 'TMCP Việt Nam Thương Tín' },
  { code: 'CAKE', short: 'CAKE by VPBank', name: 'Ngân hàng số CAKE by VPBank' },
  { code: 'UBANK', short: 'Ubank by VPBank', name: 'Ngân hàng số Ubank by VPBank' },
  { code: 'TIMO', short: 'Timo by BVBank', name: 'Ngân hàng số Timo' },
  { code: 'SHBVN', short: 'Shinhan Bank', name: 'TNHH MTV Shinhan Việt Nam' },
  { code: 'WVN', short: 'Woori Bank', name: 'TNHH MTV Woori Việt Nam' },
  { code: 'HSBC', short: 'HSBC', name: 'TNHH MTV HSBC Việt Nam' },
  { code: 'SCVN', short: 'Standard Chartered', name: 'TNHH MTV Standard Chartered VN' },
  { code: 'UOB', short: 'UOB', name: 'TNHH MTV United Overseas Bank VN' },
  { code: 'CIMB', short: 'CIMB', name: 'TNHH MTV CIMB Việt Nam' },
  { code: 'PBVN', short: 'Public Bank', name: 'TNHH MTV Public Việt Nam' },
  { code: 'IVB', short: 'Indovina Bank', name: 'TNHH Indovina' },
  { code: 'VRB', short: 'VRB', name: 'Liên doanh Việt - Nga' },
  { code: 'VIKKI', short: 'Vikki Bank', name: 'Ngân hàng số Vikki (Đông Á)' },
  { code: 'MBV', short: 'MBV (OceanBank)', name: 'TNHH MTV Việt Nam Hiện Đại' },
  { code: 'GPB', short: 'GPBank', name: 'TNHH MTV Dầu khí Toàn cầu' },
  { code: 'CBB', short: 'VCBNeo (CBBank)', name: 'TNHH MTV Ngoại thương Công nghệ số' },
  { code: 'SCB', short: 'SCB', name: 'TMCP Sài Gòn' },
  { code: 'HLBVN', short: 'Hong Leong Bank', name: 'TNHH MTV Hong Leong Việt Nam' },
  { code: 'COOPBANK', short: 'Co-opBank', name: 'Ngân hàng Hợp tác xã Việt Nam' },
];

const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

const INDEXED = NGAN_HANG_VN.map((b) => ({
  ...b,
  hay: norm(`${b.code} ${b.short} ${b.name}`),
}));

function ensureStyle() {
  if (document.getElementById('bk-picker-css')) return;
  const st = document.createElement('style');
  st.id = 'bk-picker-css';
  st.textContent = `
    .bk-wrap{position:relative}
    .bk-wrap input{padding-right:28px}
    .bk-chev{position:absolute;right:9px;top:50%;transform:translateY(-50%);width:14px;height:14px;color:var(--ink-3);pointer-events:none}
    .bk-pop{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:80;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r);box-shadow:0 8px 24px rgba(29,38,34,.12);max-height:240px;overflow-y:auto;padding:4px;display:none}
    .bk-pop.open{display:block}
    .bk-opt{display:flex;align-items:baseline;justify-content:space-between;gap:8px;width:100%;text-align:left;border:0;background:none;padding:7px 9px;border-radius:6px;cursor:pointer}
    .bk-opt:hover,.bk-opt.hi{background:var(--surface-2)}
    .bk-opt.sel{background:var(--accent-soft)}
    .bk-main{min-width:0}
    .bk-short{font-size:13px;font-weight:600;color:var(--ink);line-height:1.25}
    .bk-full{font-size:11.5px;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}
    .bk-code{font-size:11px;font-weight:600;color:var(--ink-2);background:var(--sunken);padding:1px 6px;border-radius:4px;flex:none;letter-spacing:.02em}
    .bk-empty{padding:10px;font-size:12.5px;color:var(--ink-3);text-align:center}
  `;
  document.head.appendChild(st);
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function attachBankPicker(input) {
  if (!input || input.dataset.bkBound) return;
  input.dataset.bkBound = '1';
  ensureStyle();

  const wrap = document.createElement('div');
  wrap.className = 'bk-wrap';
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);

  input.setAttribute('autocomplete', 'off');
  if (!input.placeholder) input.placeholder = 'Gõ hoặc chọn ngân hàng (VD: VCB, MB...)';

  const chev = document.createElement('span');
  chev.className = 'bk-chev';
  chev.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  wrap.appendChild(chev);

  const pop = document.createElement('div');
  pop.className = 'bk-pop';
  wrap.appendChild(pop);

  let items = INDEXED;
  let hi = 0;

  const renderList = (query) => {
    const q = norm(query);
    items = q ? INDEXED.filter((b) => b.hay.includes(q)) : INDEXED;
    hi = 0;
    const cur = norm(input.value);
    if (!items.length) {
      pop.innerHTML = `<div class="bk-empty">Không thấy ngân hàng khớp — anh/chị có thể giữ tên vừa gõ</div>`;
      return;
    }
    pop.innerHTML = items
      .map(
        (b, i) => `
      <button type="button" class="bk-opt ${i === hi ? 'hi' : ''} ${norm(b.short) === cur ? 'sel' : ''}" data-i="${i}">
        <span class="bk-main">
          <div class="bk-short">${esc(b.short)}</div>
          <div class="bk-full">${esc(b.name)}</div>
        </span>
        <span class="bk-code">${esc(b.code)}</span>
      </button>`,
      )
      .join('');
    pop.querySelectorAll('.bk-opt').forEach((btn) => {
      btn.onmousedown = (e) => {
        e.preventDefault();
        pick(Number(btn.dataset.i));
      };
    });
  };

  const open = (showAll = false) => {
    renderList(showAll ? '' : input.value);
    pop.classList.add('open');
  };
  const close = () => pop.classList.remove('open');

  const pick = (idx) => {
    const b = items[idx];
    if (!b) return;
    input.value = b.short;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    close();
  };

  const updateHi = () => {
    pop.querySelectorAll('.bk-opt').forEach((el, i) => {
      el.classList.toggle('hi', i === hi);
      if (i === hi) el.scrollIntoView({ block: 'nearest' });
    });
  };

  input.addEventListener('focus', () => open(true));
  input.addEventListener('click', () => { if (!pop.classList.contains('open')) open(true); });
  input.addEventListener('input', () => {
    renderList(input.value);
    pop.classList.add('open');
  });
  input.addEventListener('keydown', (e) => {
    if (!pop.classList.contains('open')) {
      if (e.key === 'ArrowDown') { open(false); e.preventDefault(); }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length) { hi = (hi + 1) % items.length; updateHi(); }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length) { hi = (hi - 1 + items.length) % items.length; updateHi(); }
    } else if (e.key === 'Enter' && items.length) {
      e.preventDefault();
      pick(hi);
    } else if (e.key === 'Escape') {
      close();
    }
  });
  input.addEventListener('blur', () => setTimeout(close, 120));
}
