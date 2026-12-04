// Menu Quản lý hợp đồng KOC: theo dõi hợp đồng dịch vụ KOC/đối tác, tiến độ đăng video,
// vòng đời nghiệm thu - thanh toán và xuất file Word (.docx) kèm Biên bản nghiệm thu.
import { fillDocx, saveBlob, docSo } from './hop-dong/docx.js';
import { attachBankPicker } from './ngan-hang.js';

const MAU_KOC = './menus/koc/HD-koc.docx';
const NOI_DUNG_MAC_DINH = 'Sản xuất video review sản phẩm theo định hướng mà hai Bên đã thống nhất';
const KENH_LIST = ['TikTok', 'Facebook', 'Shopee', 'YouTube', 'Instagram', 'Khác'];
const DON_VI_LIST = ['Video', 'Bài đăng', 'Livestream'];
const NGUONG_THUE = 5000000;

const CONG_TY_MAU = () => ({
  ten: 'CÔNG TY TNHH DƯỢC MỸ PHẨM UMIBIO',
  mst: '0111190571',
  diaChi: 'Biệt thự 8 Lô 1 Khu nhà ở Nam Thắng, Phường Đại Mỗ, Thành phố Hà Nội, Việt Nam',
  sdt: '0888663180',
  daiDien: 'NGUYỄN THỊ THU PHƯƠNG',
  chucVu: 'Giám đốc',
});

// Vòng đời 5 bước của hợp đồng KOC
const STEPS = [
  { key: 'dang_lam', label: 'Đang làm video', next: 'cho_nghiem_thu', nextBtn: 'Chờ NT', nextTitle: 'Chuyển sang Chờ nghiệm thu' },
  { key: 'cho_nghiem_thu', label: 'Chờ nghiệm thu', next: 'da_nghiem_thu', nextBtn: 'Nghiệm thu', nextTitle: 'Xác nhận Đã nghiệm thu' },
  { key: 'da_nghiem_thu', label: 'Đã nghiệm thu', next: 'cho_thanh_toan', nextBtn: 'Chờ TT', nextTitle: 'Chuyển sang Chờ thanh toán' },
  { key: 'cho_thanh_toan', label: 'Chờ thanh toán', next: 'da_thanh_toan', nextBtn: 'Đã TT', nextTitle: 'Xác nhận Đã thanh toán' },
  { key: 'da_thanh_toan', label: 'Đã thanh toán', next: null, nextBtn: '', nextTitle: '' },
];
const STEP_MAP = Object.fromEntries(STEPS.map((s, i) => [s.key, { ...s, idx: i }]));

// ---------- Icon SVG ----------
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>';
const I = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

// ---------- CSS riêng gọn nhẹ theo chuẩn Umibio ----------
function ensureStyle() {
  if (document.getElementById('koc-style')) return;
  const st = document.createElement('style');
  st.id = 'koc-style';
  st.textContent = `
    .koc-tbl td,.koc-tbl th{white-space:nowrap}
    .koc-tbl .koc-who{max-width:220px;min-width:165px}
    .koc-tbl .koc-who .nm,.koc-tbl .koc-who .ds{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .koc-prog{display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}
    .koc-prog b{font-weight:600;color:var(--ink)}
    .koc-p1{height:22px;padding:0 6px;border-radius:6px;border:1px solid var(--btn-bd);background:var(--btn-bg);color:var(--ink);font-size:11.5px;font-weight:700;line-height:1;display:inline-flex;align-items:center}
    .koc-p1:hover{background:var(--ink);border-color:var(--ink);color:var(--ink-inv)}
    .koc-acts{display:inline-flex;align-items:center;gap:5px;flex-wrap:nowrap}
    .koc-acts .btn.sm{height:26px;padding:0 8px;font-size:11.5px;gap:4px;white-space:nowrap}
    .koc-acts .btn.sm svg{width:13px;height:13px}
    .koc-step-btn{background:var(--surface);border-color:var(--line-2)}
    .koc-step-btn:hover{background:var(--ink);border-color:var(--ink);color:var(--ink-inv)}
    .koc-alert-lnk{font-size:13px;font-weight:600;color:var(--ink)}
    .koc-seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:3px;border-radius:8px;background:var(--sunken);border:1px solid var(--line);margin-bottom:12px}
    .koc-seg button{height:30px;border:0;border-radius:6px;background:transparent;color:var(--ink-2);font-size:13px;font-weight:500}
    .koc-seg button.on{background:var(--surface);color:var(--ink);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.08)}
    .koc-chips{display:flex;flex-wrap:wrap;gap:6px}
    .koc-chip{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border-radius:7px;border:1px solid var(--line-2);background:var(--surface);color:var(--ink-2);font-size:12.5px;font-weight:500;cursor:pointer;user-select:none}
    .koc-chip input{display:none}
    .koc-chip.on{background:var(--ink);border-color:var(--ink);color:var(--ink-inv);font-weight:600}
    .koc-steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin:0 0 16px}
    .koc-st{padding:6px 4px;border-radius:6px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink-3);font-size:11px;font-weight:500;text-align:center;line-height:1.25}
    .koc-st.done{border-color:var(--line-2);background:var(--surface);color:var(--ink-2)}
    .koc-st.cur{border-color:var(--ink);background:var(--ink);color:var(--ink-inv);font-weight:600}
    button.koc-st{cursor:pointer}
    button.koc-st:hover:not(.cur){border-color:var(--ink-2);color:var(--ink)}
    .koc-tag{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:5px;background:var(--sunken);color:var(--ink-2);font-size:11.5px;font-weight:600;margin-right:4px}
    .koc-sum{font-size:12.5px;color:var(--ink-2);background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:0 0 10px;display:grid;gap:3px}
    .koc-sum-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .koc-sum b{color:var(--ink)}
    .koc-foot-l{margin-right:auto}
    .koc-link{color:var(--link);word-break:break-all;text-decoration:underline;text-underline-offset:2px}
    @media (max-width:1366px){
      .koc-tbl{font-size:12.5px}
      .koc-tbl th,.koc-tbl td{padding-left:8px;padding-right:8px}
      .koc-tbl .koc-who{max-width:190px;min-width:140px}
    }
  `;
  document.head.appendChild(st);
}

// ---------- Ngày tháng & Tiền ----------
const DAY = 86400000;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (s) => (s ? new Date(s + 'T00:00:00') : null);
const addDaysFromToday = (n) => iso(new Date(today().getTime() + n * DAY));
const addDaysStr = (s, n) => { const d = parse(s); if (!d) return ''; d.setDate(d.getDate() + n); return iso(d); };
const fmt = (s) => { const d = parse(s); return d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : '—'; };
const fmtShort = (s) => { const d = parse(s); return d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}` : '—'; };
const daysUntil = (s) => { const d = parse(s); return d ? Math.round((d - today()) / DAY) : null; };
const num = (v) => Number(String(v ?? '').replace(/\D/g, '')) || 0;
const vnd = (n) => (Number(n) > 0 ? Math.round(Number(n)).toLocaleString('vi-VN') : '');
const money = (n) => (Number(n) > 0 ? vnd(n) + 'đ' : '0đ');
const phanLoaiThue = (tong) => (Number(tong) >= NGUONG_THUE ? 'Trên 5 triệu' : 'Dưới 5 triệu');

function sinhSoHD(ngayStr) {
  const d = parse(ngayStr) || today();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}${mm}/${d.getFullYear()}/HĐDV-UMIBIO`;
}

function unitShort(u) {
  if (u === 'Bài đăng') return 'bài';
  if (u === 'Livestream') return 'live';
  return 'video';
}

function tongGiaTri(hd) {
  if (hd.tongNganSach !== undefined && hd.tongNganSach !== null && hd.tongNganSach !== '') {
    return Number(hd.tongNganSach) || 0;
  }
  const tt = (Number(hd.soLuong) || 0) * (Number(hd.donGia) || 0);
  const bq = (Number(hd.thangBanQuyen) || 0) * (Number(hd.giaBanQuyen) || 0);
  return tt + bq;
}

// ---------- Trạng thái & Cảnh báo ----------
function isSapHetHan(hd) {
  if (hd.trangThai === 'da_thanh_toan') return false;
  const con = daysUntil(hd.ngayHetHan);
  return con !== null && con <= 7;
}

function isChoThanhToanCanhBao(hd) {
  return hd.trangThai === 'da_nghiem_thu' || hd.trangThai === 'cho_thanh_toan';
}

function canChuY(hd) {
  return isSapHetHan(hd) || isChoThanhToanCanhBao(hd);
}

function hieuLucSub(hd) {
  if (hd.trangThai === 'da_thanh_toan') {
    return { text: hd.ngayThanhToan ? `TT ${fmt(hd.ngayThanhToan)}` : 'đã hoàn tất', warn: false };
  }
  const con = daysUntil(hd.ngayHetHan);
  if (con === null) return { text: '', warn: false };
  if (con < 0) return { text: `quá hạn ${Math.abs(con)} ngày`, warn: true };
  if (con === 0) return { text: 'hết hạn hôm nay', warn: true };
  if (con <= 7) return { text: `còn ${con} ngày`, warn: true };
  return { text: `còn ${con} ngày`, warn: false };
}

// ---------- Dữ liệu mẫu giả hoàn toàn ----------
function seed() {
  const k1 = addDaysFromToday(-26);
  const k2 = addDaysFromToday(-19);
  const k3 = addDaysFromToday(-12);
  const k4 = addDaysFromToday(-16);
  const k5 = addDaysFromToday(-8);
  const k6 = addDaysFromToday(-45);

  return [
    {
      id: 'KOC001',
      soHD: sinhSoHD(k1),
      ngayKy: k1,
      ngayHetHan: addDaysFromToday(4),
      ngayDangDuKien: addDaysFromToday(2),
      loaiBenB: 'ca_nhan',
      tenBenB: 'Lê Minh Châu',
      ngaySinh: '1999-04-18',
      gioiTinh: 'Nữ',
      cccd: '001199000112',
      mst: '8492011001',
      nguoiDaiDien: '',
      chucVuDaiDien: '',
      diaChi: 'Số 18 Ngõ 42 Phố Thái Hà, Quận Đống Đa, Hà Nội',
      sdt: '0912 001 122',
      email: 'minhchau.demo@example.com',
      chuTaiKhoan: 'LE MINH CHAU',
      soTaiKhoan: '1903000111222',
      nganHang: 'Techcombank',
      kenh: ['TikTok', 'Shopee'],
      tenKoc: 'Châu Review Xinh',
      linkKenh: 'https://www.tiktok.com/@minhchau.demo',
      noiDung: 'Sản xuất 03 video review bộ chăm sóc da dịu nhẹ Umibio theo định hướng hai Bên đã thống nhất',
      donViTinh: 'Video',
      soLuong: 3,
      donGia: 2000000,
      thangBanQuyen: 1,
      giaBanQuyen: 500000,
      tongNganSach: 6500000,
      daDang: 2,
      trangThai: 'dang_lam',
      ngayNghiemThu: '',
      ngayThanhToan: '',
      ghiChu: 'Còn 1 video chốt lịch đăng trong tuần này.',
    },
    {
      id: 'KOC002',
      soHD: sinhSoHD(k2),
      ngayKy: k2,
      ngayHetHan: addDaysFromToday(11),
      ngayDangDuKien: addDaysFromToday(-2),
      loaiBenB: 'ca_nhan',
      tenBenB: 'Nguyễn Khánh An',
      ngaySinh: '2001-09-05',
      gioiTinh: 'Nữ',
      cccd: '079301000224',
      mst: '8651022004',
      nguoiDaiDien: '',
      chucVuDaiDien: '',
      diaChi: 'Số 25 Đường Hoa Sứ, Quận Phú Nhuận, TP. Hồ Chí Minh',
      sdt: '0938 002 233',
      email: 'khanhan.demo@example.com',
      chuTaiKhoan: 'NGUYEN KHANH AN',
      soTaiKhoan: '0011000222333',
      nganHang: 'Vietcombank',
      kenh: ['TikTok', 'Instagram'],
      tenKoc: 'Khánh An Skincare',
      linkKenh: 'https://www.tiktok.com/@khanhan.demo',
      noiDung: NOI_DUNG_MAC_DINH,
      donViTinh: 'Video',
      soLuong: 2,
      donGia: 1900000,
      thangBanQuyen: 0,
      giaBanQuyen: 0,
      tongNganSach: 3800000,
      daDang: 2,
      trangThai: 'cho_nghiem_thu',
      ngayNghiemThu: '',
      ngayThanhToan: '',
      ghiChu: 'Đã lên đủ 2 video, chờ kiểm tra link và ký nghiệm thu.',
    },
    {
      id: 'KOC003',
      soHD: sinhSoHD(k3),
      ngayKy: k3,
      ngayHetHan: addDaysFromToday(18),
      ngayDangDuKien: addDaysFromToday(-3),
      loaiBenB: 'cong_ty',
      tenBenB: 'Công ty TNHH Truyền thông Sao Mai',
      ngaySinh: '',
      gioiTinh: 'Nữ',
      cccd: '0109988776',
      mst: '0109988776',
      nguoiDaiDien: 'Phạm Quốc Dũng',
      chucVuDaiDien: 'Giám đốc',
      diaChi: 'Tầng 5, Tòa nhà Phương Đông, Quận Cầu Giấy, Hà Nội',
      sdt: '0904 003 344',
      email: 'booking@saomai-demo.vn',
      chuTaiKhoan: 'CONG TY TNHH TRUYEN THONG SAO MAI',
      soTaiKhoan: '102000333444',
      nganHang: 'MB Bank',
      kenh: ['TikTok', 'Facebook', 'YouTube'],
      tenKoc: 'Nhóm KOC Sao Mai (5 video)',
      linkKenh: 'https://www.youtube.com/@saomai.demo',
      noiDung: 'Sản xuất và đăng tải 05 video review chiến dịch ra mắt dòng sữa rửa mặt mới',
      donViTinh: 'Video',
      soLuong: 5,
      donGia: 3200000,
      thangBanQuyen: 2,
      giaBanQuyen: 1000000,
      tongNganSach: 18000000,
      daDang: 5,
      trangThai: 'da_nghiem_thu',
      ngayNghiemThu: addDaysFromToday(-1),
      ngayThanhToan: '',
      ghiChu: 'Đã ký biên bản nghiệm thu, chờ nhận hóa đơn VAT từ đối tác.',
    },
    {
      id: 'KOC004',
      soHD: sinhSoHD(k4),
      ngayKy: k4,
      ngayHetHan: addDaysFromToday(14),
      ngayDangDuKien: addDaysFromToday(-5),
      loaiBenB: 'ca_nhan',
      tenBenB: 'Trần Gia Hân',
      ngaySinh: '1998-11-22',
      gioiTinh: 'Nữ',
      cccd: '001198000445',
      mst: '8389044005',
      nguoiDaiDien: '',
      chucVuDaiDien: '',
      diaChi: 'Số 104 Đường Nguyễn Văn Linh, Quận Hải Châu, Đà Nẵng',
      sdt: '0977 004 455',
      email: 'giahan.demo@example.com',
      chuTaiKhoan: 'TRAN GIA HAN',
      soTaiKhoan: '0977004455',
      nganHang: 'VPBank',
      kenh: ['Facebook', 'TikTok'],
      tenKoc: 'Gia Hân Beauty',
      linkKenh: 'https://www.facebook.com/giahan.demo',
      noiDung: 'Sản xuất video chia sẻ trải nghiệm sử dụng serum dưỡng ẩm và gắn giỏ hàng',
      donViTinh: 'Video',
      soLuong: 2,
      donGia: 2250000,
      thangBanQuyen: 0,
      giaBanQuyen: 0,
      tongNganSach: 4500000,
      daDang: 2,
      trangThai: 'cho_thanh_toan',
      ngayNghiemThu: addDaysFromToday(-3),
      ngayThanhToan: '',
      ghiChu: 'Hạn thanh toán trong 7 ngày làm việc kể từ ngày nghiệm thu.',
    },
    {
      id: 'KOC005',
      soHD: sinhSoHD(k5),
      ngayKy: k5,
      ngayHetHan: addDaysFromToday(22),
      ngayDangDuKien: addDaysFromToday(7),
      loaiBenB: 'ca_nhan',
      tenBenB: 'Vũ Bảo Ngọc',
      ngaySinh: '2000-07-12',
      gioiTinh: 'Nữ',
      cccd: '034300000556',
      mst: '8572055006',
      nguoiDaiDien: '',
      chucVuDaiDien: '',
      diaChi: 'Số 66 Phố Quang Trung, Quận Hà Đông, Hà Nội',
      sdt: '0965 005 566',
      email: 'baongoc.demo@example.com',
      chuTaiKhoan: 'VU BAO NGOC',
      soTaiKhoan: '105000555666',
      nganHang: 'ACB',
      kenh: ['Shopee', 'TikTok'],
      tenKoc: 'Ngọc Bông Review',
      linkKenh: 'https://www.tiktok.com/@baongoc.demo',
      noiDung: 'Sản xuất 04 video ngắn trải nghiệm thực tế và cấp quyền chạy quảng cáo 03 tháng',
      donViTinh: 'Video',
      soLuong: 4,
      donGia: 1500000,
      thangBanQuyen: 3,
      giaBanQuyen: 500000,
      tongNganSach: 7500000,
      daDang: 1,
      trangThai: 'dang_lam',
      ngayNghiemThu: '',
      ngayThanhToan: '',
      ghiChu: 'Video đầu đã lên đúng lịch, 3 video còn lại quay cuối tuần.',
    },
    {
      id: 'KOC006',
      soHD: sinhSoHD(k6),
      ngayKy: k6,
      ngayHetHan: addDaysFromToday(-10),
      ngayDangDuKien: addDaysFromToday(-30),
      loaiBenB: 'cong_ty',
      tenBenB: 'Công ty CP Giải trí Ánh Dương',
      ngaySinh: '',
      gioiTinh: 'Nữ',
      cccd: '0318877665',
      mst: '0318877665',
      nguoiDaiDien: 'Đặng Thu Trang',
      chucVuDaiDien: 'Phó Giám đốc',
      diaChi: 'Số 88 Đường Điện Biên Phủ, Quận Bình Thạnh, TP. Hồ Chí Minh',
      sdt: '0909 006 677',
      email: 'ketoan@anhduong-demo.vn',
      chuTaiKhoan: 'CONG TY CP GIAI TRI ANH DUONG',
      soTaiKhoan: '006000666777',
      nganHang: 'VietinBank',
      kenh: ['TikTok', 'Facebook'],
      tenKoc: 'Talent Ánh Dương',
      linkKenh: 'https://www.tiktok.com/@anhduong.demo',
      noiDung: 'Triển khai 03 phiên livestream giới thiệu sản phẩm và 03 video recap hậu kỳ',
      donViTinh: 'Livestream',
      soLuong: 3,
      donGia: 4000000,
      thangBanQuyen: 0,
      giaBanQuyen: 0,
      tongNganSach: 12000000,
      daDang: 3,
      trangThai: 'da_thanh_toan',
      ngayNghiemThu: addDaysFromToday(-18),
      ngayThanhToan: addDaysFromToday(-12),
      ghiChu: 'Đã nhận đủ hóa đơn và chuyển khoản thanh lý hợp đồng.',
    },
  ];
}

// ---------- Store ----------
let dbStore;
let ctStore;
const getDb = (ctx) => (dbStore ||= ctx.store('hop-dong-koc', seed));
const getCongTy = (ctx) => (ctStore ||= ctx.store('hop-dong:cong-ty', CONG_TY_MAU));

function nextId(list) {
  const max = list.reduce((mx, x) => {
    const m = String(x.id || '').match(/(\d+)/);
    return Math.max(mx, m ? parseInt(m[1], 10) : 0);
  }, 0);
  return 'KOC' + String(max + 1).padStart(3, '0');
}

// ---------- Bộ lọc & trạng thái giao diện ----------
const TABS = [
  { key: 'all', label: 'Tất cả', test: () => true },
  { key: 'dang_chay', label: 'Đang chạy', test: (hd) => ['dang_lam', 'cho_nghiem_thu'].includes(hd.trangThai) },
  { key: 'thanh_toan', label: 'Nghiệm thu & Thanh toán', test: (hd) => ['da_nghiem_thu', 'cho_thanh_toan', 'da_thanh_toan'].includes(hd.trangThai) },
];

const STATS = [
  { key: 'all', label: 'Tổng hợp đồng', hint: 'cá nhân & công ty', test: () => true },
  { key: 'dang_lam', label: 'Đang làm video', hint: 'đang triển khai', test: (hd) => hd.trangThai === 'dang_lam' },
  { key: 'cho_nghiem_thu', label: 'Chờ nghiệm thu', hint: 'đã xong video', test: (hd) => hd.trangThai === 'cho_nghiem_thu' },
  { key: 'cho_thanh_toan', label: 'Chờ thanh toán', hint: 'trong 7 ngày làm việc', test: (hd) => hd.trangThai === 'cho_thanh_toan' || hd.trangThai === 'da_nghiem_thu' },
  { key: 'sap_het', label: 'Sắp hết hạn', hint: 'còn 7 ngày trở xuống', test: (hd) => isSapHetHan(hd) },
];

const ui = { tab: 'all', filter: 'all', q: '' };

function matchSearch(hd, q) {
  if (!q) return true;
  const hay = [
    hd.soHD, hd.id, hd.tenBenB, hd.tenKoc, hd.nguoiDaiDien,
    (hd.kenh || []).join(' '), hd.linkKenh,
    hd.sdt, String(hd.sdt || '').replace(/\s+/g, ''),
    hd.mst, hd.cccd, hd.email,
  ].join(' ').toLowerCase();
  return hay.includes(q);
}

// ---------- Export menu ----------
export default {
  id: 'hop-dong-koc',
  title: 'Hợp đồng KOC',
  icon: ICON,
  count(ctx) {
    return getDb(ctx).get().filter(canChuY).length;
  },
  render(main, ctx) {
    ensureStyle();
    const list = getDb(ctx).get();
    const isAdmin = ctx.role === 'admin';

    main.innerHTML = `
      <header class="top"><div class="top-in">
        <h1>Hợp đồng KOC</h1>
        <div class="tabs">
          ${TABS.map((t) => {
            const cnt = list.filter(t.test).length;
            return `<button class="${ui.tab === t.key ? 'on' : ''}" data-tab="${t.key}">${t.label} <span class="tn">${cnt}</span></button>`;
          }).join('')}
        </div>
        <div class="top-right">
          <label class="search">${I.search}<input id="kocQ" placeholder="Tìm mã HĐ, KOC, kênh, SĐT, MST" value="${ctx.esc(ui.q)}"></label>
          ${isAdmin ? `<button class="btn primary" id="kocAdd">${I.plus} Tạo HĐ KOC</button>` : ''}
        </div>
      </div></header>
      <div class="wrap" id="kocBody"></div>`;

    main.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => {
        ui.tab = b.dataset.tab;
        ui.filter = 'all';
        ctx.refresh();
      };
    });
    const addBtn = main.querySelector('#kocAdd');
    if (addBtn) addBtn.onclick = () => openForm(ctx, null);
    const qInp = main.querySelector('#kocQ');
    if (qInp) {
      qInp.oninput = () => {
        ui.q = qInp.value;
        drawBody(main, ctx);
      };
    }

    drawBody(main, ctx);
  },
};

function drawBody(main, ctx) {
  const body = main.querySelector('#kocBody');
  const list = getDb(ctx).get();
  const isAdmin = ctx.role === 'admin';
  const e = ctx.esc;
  const q = ui.q.trim().toLowerCase();

  const tabDef = TABS.find((t) => t.key === ui.tab) || TABS[0];
  const statDef = STATS.find((s) => s.key === ui.filter) || STATS[0];

  const byTab = list.filter(tabDef.test);
  const bySearch = byTab.filter((hd) => matchSearch(hd, q));
  const shown = bySearch
    .filter(statDef.test)
    .sort((a, b) => {
      const wa = isSapHetHan(a) ? 0 : 1;
      const wb = isSapHetHan(b) ? 0 : 1;
      if (wa !== wb) return wa - wb;
      const sa = STEP_MAP[a.trangThai]?.idx ?? 0;
      const sb = STEP_MAP[b.trangThai]?.idx ?? 0;
      if (sa !== sb) return sa - sb;
      return String(b.ngayKy || '').localeCompare(String(a.ngayKy || ''));
    });

  // Cảnh báo đầu trang
  const warns = list.filter(canChuY).sort((a, b) => {
    const wa = isSapHetHan(a) ? 0 : 1;
    const wb = isSapHetHan(b) ? 0 : 1;
    if (wa !== wb) return wa - wb;
    return (daysUntil(a.ngayHetHan) ?? 999) - (daysUntil(b.ngayHetHan) ?? 999);
  });

  const alertHtml = warns.length ? `
    <div class="nv-alert">
      <div class="nv-alert-t"><b>Cần xử lý (${warns.length}):</b> ${warns.map((hd) => {
        const notes = [];
        if (isSapHetHan(hd)) notes.push(hieuLucSub(hd).text);
        if (hd.trangThai === 'da_nghiem_thu') notes.push('đã nghiệm thu');
        else if (hd.trangThai === 'cho_thanh_toan') notes.push('chờ thanh toán');
        return `<button class="lnk koc-alert-lnk" data-open="${e(hd.id)}">${e(hd.tenBenB)}</button> <span class="sub">(${e(notes.join(' · '))})</span>`;
      }).join(' · ')}</div>
    </div>` : '';

  const tableTitle = ui.filter !== 'all'
    ? statDef.label
    : (ui.tab === 'all' ? 'Danh sách hợp đồng KOC' : tabDef.label);

  body.innerHTML = `
    ${alertHtml}
    <div class="stats">
      ${STATS.map((st) => {
        const cnt = list.filter((hd) => matchSearch(hd, q) && st.test(hd)).length;
        return `<button class="stat ${ui.filter === st.key ? 'on' : ''}" data-f="${st.key}">
          <span class="lb">${st.label}</span>
          <span class="v">${cnt}</span>
          <span class="hint">${st.hint}</span>
        </button>`;
      }).join('')}
    </div>
    <div class="card">
      <div class="tbar">
        <span class="ttl">${tableTitle}</span>
        <span class="cnt">${shown.length} hợp đồng${q ? ` khớp “${e(ui.q)}”` : ''}</span>
        ${ui.filter !== 'all' || ui.tab !== 'all' ? '<button class="btn sm clear" id="kocResetFilter">Xem tất cả</button>' : ''}
      </div>
      ${shown.length ? `<div class="tbl-scroll"><table class="dt soft koc-tbl">
        <thead><tr>
          <th>Mã HĐ</th>
          <th>KOC / Đối tác</th>
          <th>Hiệu lực HĐ</th>
          ${isAdmin ? '<th class="r">Giá trị HĐ</th>' : ''}
          <th>Video đã đăng</th>
          <th>Tình trạng</th>
          ${isAdmin ? '<th class="r">Thao tác</th>' : ''}
        </tr></thead>
        <tbody>${shown.map((hd) => {
          const st = STEP_MAP[hd.trangThai] || STEPS[0];
          const warn = isSapHetHan(hd);
          const hl = hieuLucSub(hd);
          const tong = tongGiaTri(hd);
          const loaiText = hd.loaiBenB === 'cong_ty' ? 'Công ty' : 'Cá nhân';
          const kenhText = (hd.kenh || []).length ? hd.kenh.join(', ') : 'Chưa chọn kênh';
          const daDang = Number(hd.daDang) || 0;
          const soLuong = Number(hd.soLuong) || 0;
          const canPlus1 = isAdmin && hd.trangThai !== 'da_thanh_toan' && (soLuong === 0 || daDang < soLuong);
          const parts = String(hd.soHD || '').split('/HĐDV');
          const maHead = parts[0] || hd.soHD;
          const maTail = parts.length > 1 ? '/HĐDV' + parts.slice(1).join('/HĐDV') : '';
          return `<tr class="click ${warn ? 'row-warn' : ''}" data-id="${e(hd.id)}">
            <td><div class="two"><div class="a num"><span class="nv-code">${e(maHead)}</span></div>${maTail ? `<div class="b" style="font-size:11px">${e(maTail)}</div>` : ''}</div></td>
            <td><div class="koc-who"><div class="nm" title="${e(hd.tenBenB)}">${e(hd.tenBenB)}</div><div class="ds" title="${e(loaiText + ' · ' + kenhText)}">${loaiText} · ${e(kenhText)}</div></div></td>
            <td><div class="two"><div class="a num">${fmtShort(hd.ngayKy)} – ${fmt(hd.ngayHetHan)}</div>${hl.text ? `<div class="b ${hl.warn ? 'when-red' : ''}">${e(hl.text)}</div>` : ''}</div></td>
            ${isAdmin ? `<td class="r"><div class="two"><div class="a num"><b>${money(tong)}</b></div><div class="b">${phanLoaiThue(tong)}</div></div></td>` : ''}
            <td><div class="koc-prog"><span><b>${daDang}</b> / ${soLuong} ${unitShort(hd.donViTinh)}</span>${canPlus1 ? `<button type="button" class="koc-p1" data-plus="${e(hd.id)}" title="Tăng thêm 1 ${unitShort(hd.donViTinh)} đã đăng">+1</button>` : ''}</div></td>
            <td><span class="pill ${warn ? 'warn-red' : 'xam'}"><i></i>${st.label}</span>${warn ? `<div class="when when-red">${e(hl.text)}</div>` : ''}</td>
            ${isAdmin ? `<td class="r"><div class="koc-acts">
              ${st.next ? `<button type="button" class="btn sm koc-step-btn" data-next="${e(hd.id)}" title="${e(st.nextTitle)}">${I.arrow} ${st.nextBtn}</button>` : ''}
              <button type="button" class="btn sm" data-dl="${e(hd.id)}" title="Tải Hợp đồng Word kèm Biên bản nghiệm thu">${I.down} HĐ</button>
            </div></td>` : ''}
          </tr>`;
        }).join('')}</tbody>
      </table></div>` : `<div class="empty-row">${list.length ? 'Không có hợp đồng KOC nào khớp điều kiện lọc.' : 'Chưa có hợp đồng KOC nào. Bấm "+ Tạo HĐ KOC" để thêm mới.'}</div>`}
    </div>`;

  body.querySelectorAll('[data-open]').forEach((b) => {
    b.onclick = () => openDetail(ctx, b.dataset.open);
  });
  body.querySelectorAll('[data-f]').forEach((b) => {
    b.onclick = () => {
      const clicked = b.dataset.f;
      ui.filter = clicked === ui.filter ? 'all' : clicked;
      if (ui.tab !== 'all') {
        ui.tab = 'all';
        ctx.refresh();
        return;
      }
      drawBody(main, ctx);
    };
  });
  const resetBtn = body.querySelector('#kocResetFilter');
  if (resetBtn) {
    resetBtn.onclick = () => {
      ui.tab = 'all';
      ui.filter = 'all';
      ctx.refresh();
    };
  }

  body.querySelectorAll('tr[data-id]').forEach((tr) => {
    tr.onclick = (ev) => {
      const plusBtn = ev.target.closest('[data-plus]');
      if (plusBtn) {
        ev.stopPropagation();
        return tangVideo(ctx, plusBtn.dataset.plus);
      }
      const nextBtn = ev.target.closest('[data-next]');
      if (nextBtn) {
        ev.stopPropagation();
        return chuyenBuocKeTiep(ctx, nextBtn.dataset.next);
      }
      const dlBtn = ev.target.closest('[data-dl]');
      if (dlBtn) {
        ev.stopPropagation();
        return taiHopDong(ctx, dlBtn.dataset.dl);
      }
      openDetail(ctx, tr.dataset.id);
    };
  });
}

// ---------- Thao tác nhanh trên dòng ----------
function capNhat(ctx, id, fn) {
  const list = getDb(ctx).get();
  const hd = list.find((x) => x.id === id);
  if (!hd) return null;
  fn(hd);
  getDb(ctx).set(list);
  return hd;
}

function tangVideo(ctx, id, delta = 1) {
  const hd = capNhat(ctx, id, (x) => {
    const cur = Number(x.daDang) || 0;
    const max = Number(x.soLuong) || 0;
    let next = cur + delta;
    if (next < 0) next = 0;
    if (max > 0 && next > max) next = max;
    x.daDang = next;
  });
  if (!hd) return;
  const u = unitShort(hd.donViTinh);
  const doneMsg = hd.soLuong && hd.daDang >= hd.soLuong && hd.trangThai === 'dang_lam'
    ? `Đã đăng đủ ${hd.daDang}/${hd.soLuong} ${u} — có thể chuyển Chờ nghiệm thu`
    : `Đã cập nhật: ${hd.daDang}/${hd.soLuong} ${u} (${hd.tenBenB})`;
  ctx.toast(doneMsg);
  ctx.refresh();
}

function datTrangThai(ctx, id, nextKey) {
  const step = STEP_MAP[nextKey];
  if (!step) return;
  const hd = capNhat(ctx, id, (x) => {
    x.trangThai = nextKey;
    if (nextKey === 'da_nghiem_thu' && !x.ngayNghiemThu) x.ngayNghiemThu = iso(today());
    if (nextKey === 'da_thanh_toan') {
      if (!x.ngayNghiemThu) x.ngayNghiemThu = iso(today());
      if (!x.ngayThanhToan) x.ngayThanhToan = iso(today());
    }
  });
  if (!hd) return;
  ctx.toast(`${hd.tenBenB}: ${step.label}`);
  ctx.refresh();
}

function chuyenBuocKeTiep(ctx, id) {
  const hd = getDb(ctx).get().find((x) => x.id === id);
  if (!hd) return;
  const st = STEP_MAP[hd.trangThai] || STEPS[0];
  if (!st.next) return;
  datTrangThai(ctx, id, st.next);
}

// ---------- Tờ trượt Chi tiết hợp đồng ----------
function openDetail(ctx, id) {
  const hd = getDb(ctx).get().find((x) => x.id === id);
  if (!hd) return;
  const isAdmin = ctx.role === 'admin';
  const e = ctx.esc;
  const st = STEP_MAP[hd.trangThai] || STEPS[0];
  const warn = isSapHetHan(hd);
  const hl = hieuLucSub(hd);
  const tong = tongGiaTri(hd);
  const thanhTien = (Number(hd.soLuong) || 0) * (Number(hd.donGia) || 0);
  const tienBanQuyen = (Number(hd.thangBanQuyen) || 0) * (Number(hd.giaBanQuyen) || 0);
  const isCty = hd.loaiBenB === 'cong_ty';
  const kv = (k, v) => `<dt>${k}</dt><dd>${v || '—'}</dd>`;
  const linkHtml = hd.linkKenh
    ? (/^https?:\/\//i.test(hd.linkKenh)
      ? `<a class="koc-link" href="${e(hd.linkKenh)}" target="_blank" rel="noopener noreferrer">${e(hd.linkKenh)}</a>`
      : e(hd.linkKenh))
    : '—';

  const stepperHtml = `<div class="koc-steps">${STEPS.map((s, idx) => {
    const cls = idx < st.idx ? 'done' : (idx === st.idx ? 'cur' : '');
    return isAdmin
      ? `<button type="button" class="koc-st ${cls}" data-set-st="${s.key}" title="Chuyển sang: ${s.label}">${s.label}</button>`
      : `<div class="koc-st ${cls}">${s.label}</div>`;
  }).join('')}</div>`;

  const d = ctx.openDrawer(
    `Hợp đồng KOC <span style="font-weight:500;color:var(--ink-3)">${e(hd.soHD)}</span>`,
    `
      <div class="dhead">
        <div>
          <div class="nm">${e(hd.tenBenB)}</div>
          <div class="ds">${isCty ? 'Doanh nghiệp / Công ty' : 'Cá nhân'}${hd.tenKoc && hd.tenKoc !== hd.tenBenB ? ` · ${e(hd.tenKoc)}` : ''}</div>
          <div style="margin-top:6px">
            <span class="pill ${warn ? 'warn-red' : 'xam'}"><i></i>${st.label}</span>
            ${hl.text ? `<span class="when ${hl.warn ? 'when-red' : ''}" style="display:inline;margin-left:6px">${e(hl.text)}</span>` : ''}
          </div>
        </div>
      </div>

      ${stepperHtml}

      <div class="sec-t">Thông tin hợp đồng</div>
      <dl class="kv">
        ${kv('Số hợp đồng', e(hd.soHD))}
        ${kv('Ngày ký', fmt(hd.ngayKy))}
        ${kv('Hiệu lực đến', `${fmt(hd.ngayHetHan)}${hl.text ? ` <span class="${hl.warn ? 'when-red' : 'sub'}">(${e(hl.text)})</span>` : ''}`)}
        ${kv('Ngày đăng dự kiến', fmt(hd.ngayDangDuKien))}
        ${hd.ngayNghiemThu ? kv('Ngày nghiệm thu', fmt(hd.ngayNghiemThu)) : ''}
        ${hd.ngayThanhToan ? kv('Ngày thanh toán', fmt(hd.ngayThanhToan)) : ''}
      </dl>

      <div class="sec-t">Thông tin Bên B (${isCty ? 'Công ty' : 'Cá nhân'})</div>
      <dl class="kv">
        ${isCty ? `
          ${kv('Tên doanh nghiệp', e(hd.tenBenB))}
          ${kv('MST doanh nghiệp', e(hd.mst))}
          ${kv('Người đại diện', e(hd.nguoiDaiDien))}
          ${kv('Chức vụ', e(hd.chucVuDaiDien))}
          ${kv('Số ĐKKD / CCCD', e(hd.cccd))}
          ${kv('Địa chỉ trụ sở', e(hd.diaChi))}
        ` : `
          ${kv('Họ và tên', e(hd.tenBenB))}
          ${kv('Ngày sinh · Giới tính', [hd.ngaySinh ? fmt(hd.ngaySinh) : '', hd.gioiTinh].filter(Boolean).join(' · '))}
          ${kv('CCCD / Định danh', e(hd.cccd))}
          ${kv('MST cá nhân', e(hd.mst))}
          ${kv('Nơi cư trú', e(hd.diaChi))}
        `}
        ${kv('Điện thoại', e(hd.sdt))}
        ${kv('Email', e(hd.email))}
      </dl>

      ${isAdmin ? `
        <div class="sec-t">Tài khoản thanh toán</div>
        <dl class="kv">
          ${kv('Chủ tài khoản', e(hd.chuTaiKhoan || hd.tenBenB))}
          ${kv('Số tài khoản', e(hd.soTaiKhoan))}
          ${kv('Ngân hàng', e(hd.nganHang))}
        </dl>
      ` : ''}

      <div class="sec-t">Kênh & Nội dung công việc</div>
      <dl class="kv">
        ${kv('Kênh quảng cáo', (hd.kenh || []).length ? hd.kenh.map((k) => `<span class="koc-tag">${e(k)}</span>`).join('') : '—')}
        ${kv('Link kênh', linkHtml)}
        ${kv('Nội dung công việc', e(hd.noiDung))}
        ${kv('Khối lượng', `${hd.soLuong || 0} ${e(hd.donViTinh || 'Video')}`)}
        ${kv('Tiến độ đã đăng', `<div class="koc-prog"><span><b>${hd.daDang || 0}</b> / ${hd.soLuong || 0} ${unitShort(hd.donViTinh)}</span>${isAdmin ? `<button type="button" class="koc-p1" id="kocDec" title="Giảm 1">-1</button><button type="button" class="koc-p1" id="kocInc" title="Tăng 1">+1</button>` : ''}</div>`)}
        ${Number(hd.thangBanQuyen) > 0 ? kv('Bản quyền hình ảnh', `${hd.thangBanQuyen} tháng${isAdmin && hd.giaBanQuyen ? ` × ${money(hd.giaBanQuyen)} = ${money(tienBanQuyen)}` : ''}`) : ''}
        ${isAdmin ? `
          ${kv('Đơn giá', `${money(hd.donGia)} / ${e(hd.donViTinh || 'Video')}`)}
          ${kv('Thành tiền SX', money(thanhTien))}
          ${kv('Tổng giá trị HĐ', `<b>${money(tong)}</b> <span class="koc-tag" style="margin-left:6px">${phanLoaiThue(tong)}</span><div class="sub">${tong ? e(docSo(tong) + ' đồng') : ''}</div>`)}
        ` : ''}
        ${kv('Ghi chú', e(hd.ghiChu))}
      </dl>
    `,
    isAdmin
      ? `<button class="btn danger koc-foot-l" id="kocDel">Xoá</button><button class="btn" data-close>Đóng</button><button class="btn" id="kocDl">${I.down} Tải HĐ</button><button class="btn primary" id="kocEdit">Sửa hợp đồng</button>`
      : `<button class="btn" data-close>Đóng</button>`
  );

  if (!isAdmin) return;

  d.querySelectorAll('[data-set-st]').forEach((b) => {
    b.onclick = () => {
      datTrangThai(ctx, id, b.dataset.setSt);
      openDetail(ctx, id);
    };
  });
  d.querySelector('#kocInc')?.addEventListener('click', () => { tangVideo(ctx, id, 1); openDetail(ctx, id); });
  d.querySelector('#kocDec')?.addEventListener('click', () => { tangVideo(ctx, id, -1); openDetail(ctx, id); });
  d.querySelector('#kocDl')?.addEventListener('click', () => taiHopDong(ctx, id));
  d.querySelector('#kocEdit')?.addEventListener('click', () => openForm(ctx, id));
  d.querySelector('#kocDel')?.addEventListener('click', () => {
    if (!confirm(`Xoá hợp đồng "${hd.soHD}" (${hd.tenBenB})? Không khôi phục được.`)) return;
    getDb(ctx).set(getDb(ctx).get().filter((x) => x.id !== id));
    ctx.closeDrawer();
    ctx.toast('Đã xoá hợp đồng KOC');
    ctx.refresh();
  });
}

// ---------- Form Tạo / Sửa hợp đồng KOC ----------
function openForm(ctx, id) {
  const list = getDb(ctx).get();
  const cu = id ? list.find((x) => x.id === id) : null;
  const homNay = iso(today());
  const hd = cu || {
    id: '',
    soHD: sinhSoHD(homNay),
    ngayKy: homNay,
    ngayHetHan: addDaysStr(homNay, 30),
    ngayDangDuKien: addDaysStr(homNay, 10),
    loaiBenB: 'ca_nhan',
    tenBenB: '',
    ngaySinh: '',
    gioiTinh: 'Nữ',
    cccd: '',
    mst: '',
    nguoiDaiDien: '',
    chucVuDaiDien: '',
    diaChi: '',
    sdt: '',
    email: '',
    chuTaiKhoan: '',
    soTaiKhoan: '',
    nganHang: '',
    kenh: ['TikTok'],
    tenKoc: '',
    linkKenh: '',
    noiDung: NOI_DUNG_MAC_DINH,
    donViTinh: 'Video',
    soLuong: 1,
    donGia: 0,
    thangBanQuyen: 0,
    giaBanQuyen: 0,
    tongNganSach: 0,
    daDang: 0,
    trangThai: 'dang_lam',
    ngayNghiemThu: '',
    ngayThanhToan: '',
    ghiChu: '',
  };

  const e = ctx.esc;
  const isCty = hd.loaiBenB === 'cong_ty';
  const kenhSet = new Set(hd.kenh || []);
  const inp = (name, label, val, attrs = '') => `<div class="field"><label>${label}</label><input name="${name}" value="${e(val ?? '')}" ${attrs}></div>`;
  const date = (name, label, val, attrs = '') => `<div class="field"><label>${label}</label><input type="date" name="${name}" value="${val || ''}" ${attrs}></div>`;
  const tien = (name, label, val, attrs = '') => `<div class="field"><label>${label}</label><input name="${name}" inputmode="numeric" data-money value="${vnd(val)}" ${attrs}></div>`;

  const d = ctx.openDrawer(cu ? 'Sửa hợp đồng KOC' : 'Tạo hợp đồng KOC', `
    <form id="kocForm" autocomplete="off">
      <div class="sec-t">1. Thông tin hợp đồng</div>
      <div class="row2">
        ${inp('soHD', 'Số hợp đồng *', hd.soHD, 'required placeholder="ddmm/yyyy/HĐDV-UMIBIO"')}
        ${date('ngayKy', 'Ngày ký *', hd.ngayKy, 'required')}
      </div>
      <div class="row2">
        ${date('ngayHetHan', 'Ngày hết hạn hiệu lực *', hd.ngayHetHan, 'required')}
        ${date('ngayDangDuKien', 'Ngày đăng bài dự kiến', hd.ngayDangDuKien)}
      </div>
      ${cu ? `
        <div class="row2">
          <div class="field"><label>Tình trạng</label><select name="trangThai">
            ${STEPS.map((s) => `<option value="${s.key}" ${s.key === hd.trangThai ? 'selected' : ''}>${s.label}</option>`).join('')}
          </select></div>
          ${date('ngayNghiemThu', 'Ngày nghiệm thu', hd.ngayNghiemThu)}
        </div>
      ` : ''}

      <div class="sec-t">2. Đối tượng ký (Bên B)</div>
      <input type="hidden" name="loaiBenB" value="${isCty ? 'cong_ty' : 'ca_nhan'}">
      <div class="koc-seg" id="kocLoaiSeg">
        <button type="button" class="${!isCty ? 'on' : ''}" data-loai="ca_nhan">Cá nhân</button>
        <button type="button" class="${isCty ? 'on' : ''}" data-loai="cong_ty">Công ty</button>
      </div>

      <div id="kocCaNhan" style="${isCty ? 'display:none' : ''}">
        ${inp('cnTen', 'Họ và tên *', !isCty ? hd.tenBenB : '', !isCty ? 'required' : '')}
        <div class="row2">
          ${date('ngaySinh', 'Ngày sinh', hd.ngaySinh)}
          <div class="field"><label>Giới tính</label><select name="gioiTinh">
            <option value="Nữ" ${hd.gioiTinh !== 'Nam' ? 'selected' : ''}>Nữ</option>
            <option value="Nam" ${hd.gioiTinh === 'Nam' ? 'selected' : ''}>Nam</option>
          </select></div>
        </div>
        <div class="row2">
          ${inp('cnCccd', 'CCCD / Số định danh', !isCty ? hd.cccd : '', 'inputmode="numeric"')}
          ${inp('cnMst', 'MST cá nhân', !isCty ? hd.mst : '', 'inputmode="numeric"')}
        </div>
        ${inp('cnDiaChi', 'Nơi cư trú', !isCty ? hd.diaChi : '')}
      </div>

      <div id="kocCongTy" style="${isCty ? '' : 'display:none'}">
        ${inp('ctTen', 'Tên doanh nghiệp *', isCty ? hd.tenBenB : '', isCty ? 'required' : '')}
        <div class="row2">
          ${inp('ctMst', 'MST doanh nghiệp', isCty ? hd.mst : '', 'inputmode="numeric"')}
          ${inp('ctCccd', 'Số ĐKKD / CCCD', isCty ? hd.cccd : '')}
        </div>
        <div class="row2">
          ${inp('nguoiDaiDien', 'Người đại diện', hd.nguoiDaiDien)}
          ${inp('chucVuDaiDien', 'Chức vụ', hd.chucVuDaiDien, 'placeholder="VD: Giám đốc"')}
        </div>
        ${inp('ctDiaChi', 'Địa chỉ trụ sở', isCty ? hd.diaChi : '')}
      </div>

      <div class="row2">
        ${inp('sdt', 'Số điện thoại', hd.sdt, 'inputmode="tel"')}
        ${inp('email', 'Email', hd.email, 'type="email" placeholder="ten@email.com"')}
      </div>

      <div class="sec-t">3. Tài khoản thanh toán</div>
      ${inp('chuTaiKhoan', 'Chủ tài khoản', hd.chuTaiKhoan, 'placeholder="Tự gợi ý theo tên Bên B"')}
      <div class="row2">
        ${inp('soTaiKhoan', 'Số tài khoản', hd.soTaiKhoan, 'inputmode="numeric"')}
        ${inp('nganHang', 'Ngân hàng', hd.nganHang, 'placeholder="Gõ hoặc chọn ngân hàng (VD: VCB, MB...)"')}
      </div>

      <div class="sec-t">4. Kênh & Nội dung công việc</div>
      <div class="field">
        <label>Kênh quảng cáo (chọn nhiều)</label>
        <div class="koc-chips" id="kocKenhChips">
          ${KENH_LIST.map((k) => `<label class="koc-chip ${kenhSet.has(k) ? 'on' : ''}"><input type="checkbox" name="kenh" value="${k}" ${kenhSet.has(k) ? 'checked' : ''}>${k}</label>`).join('')}
        </div>
      </div>
      <div class="row2">
        ${inp('tenKoc', 'Tên KOC / Kênh (trong bảng Điều 2)', hd.tenKoc, 'placeholder="Để trống sẽ lấy tên Bên B"')}
        ${inp('linkKenh', 'Link kênh', hd.linkKenh, 'placeholder="https://www.tiktok.com/@..."')}
      </div>
      <div class="field">
        <label>Diễn giải nội dung công việc</label>
        <textarea name="noiDung" rows="2">${e(hd.noiDung)}</textarea>
      </div>
      <div class="row2">
        <div class="field"><label>Đơn vị tính</label><select name="donViTinh">
          ${DON_VI_LIST.map((u) => `<option value="${u}" ${u === hd.donViTinh ? 'selected' : ''}>${u}</option>`).join('')}
        </select></div>
        ${inp('soLuong', 'Số lượng', hd.soLuong, 'type="number" min="1" step="1"')}
      </div>
      <div class="row2">
        ${tien('donGia', 'Đơn giá (đồng)', hd.donGia)}
        <div class="field"><label>Thành tiền sản xuất</label><input id="kocThanhTien" disabled value="${vnd((Number(hd.soLuong) || 0) * (Number(hd.donGia) || 0))}"></div>
      </div>
      <div class="row2">
        ${inp('thangBanQuyen', 'Quyền sử dụng hình ảnh (tháng)', hd.thangBanQuyen || 0, 'type="number" min="0" step="1"')}
        ${tien('giaBanQuyen', 'Đơn giá bản quyền / tháng (đồng)', hd.giaBanQuyen)}
      </div>
      <div class="row2">
        ${tien('tongNganSach', 'Tổng giá trị hợp đồng (đồng) *', tongGiaTri(hd), 'required placeholder="Tự tính hoặc nhập trọn gói"')}
        ${inp('daDang', 'Số video / bài đã đăng', hd.daDang || 0, 'type="number" min="0" step="1"')}
      </div>
      <div class="koc-sum" id="kocSumBox"></div>
      <div class="field">
        <label>Ghi chú</label>
        <textarea name="ghiChu" rows="2" placeholder="Ghi chú tiến độ, xuất hóa đơn, lưu ý...">${e(hd.ghiChu)}</textarea>
      </div>
    </form>
  `, `<button class="btn" data-close>Huỷ</button><button class="btn primary" id="kocSave">${cu ? 'Lưu thay đổi' : 'Tạo hợp đồng'}</button>`);

  const form = d.querySelector('#kocForm');
  attachBankPicker(form.elements.nganHang);

  // Chuyển đổi Cá nhân / Công ty
  const loaiInp = form.elements.loaiBenB;
  const cnBox = d.querySelector('#kocCaNhan');
  const ctBox = d.querySelector('#kocCongTy');
  const syncLoai = (loai) => {
    loaiInp.value = loai;
    const cty = loai === 'cong_ty';
    cnBox.style.display = cty ? 'none' : '';
    ctBox.style.display = cty ? '' : 'none';
    form.elements.cnTen.required = !cty;
    form.elements.ctTen.required = cty;
    d.querySelectorAll('#kocLoaiSeg button').forEach((b) => b.classList.toggle('on', b.dataset.loai === loai));
  };
  d.querySelectorAll('#kocLoaiSeg button').forEach((b) => {
    b.onclick = () => syncLoai(b.dataset.loai);
  });

  // Chọn nhiều kênh
  d.querySelectorAll('#kocKenhChips .koc-chip').forEach((lbl) => {
    const cb = lbl.querySelector('input');
    cb.onchange = () => lbl.classList.toggle('on', cb.checked);
  });

  // Tự sinh Số HĐ theo ngày ký khi user chưa sửa tay
  let soHdManual = !!cu;
  form.elements.soHD.addEventListener('input', () => { soHdManual = true; });
  form.elements.ngayKy.addEventListener('change', () => {
    if (!soHdManual && form.elements.ngayKy.value) {
      form.elements.soHD.value = sinhSoHD(form.elements.ngayKy.value);
    }
    if (!cu && form.elements.ngayKy.value && !form.elements.ngayHetHan.value) {
      form.elements.ngayHetHan.value = addDaysStr(form.elements.ngayKy.value, 30);
    }
  });

  // Tự gợi ý Chủ tài khoản theo tên Bên B nếu user chưa sửa tay
  let ctkManual = !!hd.chuTaiKhoan;
  form.elements.chuTaiKhoan.addEventListener('input', () => {
    ctkManual = form.elements.chuTaiKhoan.value.trim().length > 0;
  });
  const toKhongDauUpper = (s) => String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .trim();
  const syncChuTk = () => {
    if (ctkManual) return;
    const ten = loaiInp.value === 'cong_ty' ? form.elements.ctTen.value : form.elements.cnTen.value;
    form.elements.chuTaiKhoan.value = toKhongDauUpper(ten);
  };
  form.elements.cnTen.addEventListener('input', syncChuTk);
  form.elements.ctTen.addEventListener('input', syncChuTk);

  // Format tiền & tự tính Tổng giá trị HĐ (vẫn cho sửa tay)
  const calcAuto = () => {
    const sl = Math.max(0, Number(form.elements.soLuong.value) || 0);
    const dg = num(form.elements.donGia.value);
    const th = Math.max(0, Number(form.elements.thangBanQuyen.value) || 0);
    const gbq = num(form.elements.giaBanQuyen.value);
    return { tt: sl * dg, bq: th * gbq, tong: sl * dg + th * gbq };
  };

  const renderSum = () => {
    const { tt, bq } = calcAuto();
    d.querySelector('#kocThanhTien').value = vnd(tt);
    const tong = num(form.elements.tongNganSach.value);
    const pl = phanLoaiThue(tong);
    const chu = tong ? docSo(tong) + ' đồng' : 'Chưa nhập giá trị';
    d.querySelector('#kocSumBox').innerHTML = `
      <div class="koc-sum-top">
        <span>Phân loại theo dõi thuế: <b>${pl}</b></span>
        ${bq > 0 ? `<span class="sub">Bản quyền: ${money(bq)}</span>` : ''}
      </div>
      <div class="sub">Bằng chữ: <b>${e(chu)}</b></div>`;
  };

  d.querySelectorAll('[data-money]').forEach((inpEl) => {
    inpEl.addEventListener('input', () => {
      const n = num(inpEl.value);
      inpEl.value = n ? vnd(n) : '';
      if (inpEl.name !== 'tongNganSach') {
        const { tong } = calcAuto();
        form.elements.tongNganSach.value = tong ? vnd(tong) : '';
      }
      renderSum();
    });
  });

  ['soLuong', 'thangBanQuyen'].forEach((name) => {
    form.elements[name].addEventListener('input', () => {
      const { tong } = calcAuto();
      form.elements.tongNganSach.value = tong ? vnd(tong) : '';
      renderSum();
    });
  });
  renderSum();

  // Lưu form
  d.querySelector('#kocSave').onclick = () => {
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const get = (k) => String(fd.get(k) ?? '').trim();
    const loai = get('loaiBenB') === 'cong_ty' ? 'cong_ty' : 'ca_nhan';
    const isCongTy = loai === 'cong_ty';
    const tenBenB = isCongTy ? get('ctTen') : get('cnTen');
    if (!tenBenB) return ctx.toast('Vui lòng nhập tên Bên B');

    const soHD = get('soHD') || sinhSoHD(get('ngayKy'));
    const all = getDb(ctx).get();
    if (all.some((x) => x.soHD.toLowerCase() === soHD.toLowerCase() && x.id !== id)) {
      return ctx.toast(`Số hợp đồng "${soHD}" đã tồn tại`);
    }

    const kenh = fd.getAll('kenh').map((x) => String(x));
    const soLuong = Math.max(1, Number(get('soLuong')) || 1);
    const donGia = num(get('donGia'));
    const thangBanQuyen = Math.max(0, Number(get('thangBanQuyen')) || 0);
    const giaBanQuyen = num(get('giaBanQuyen'));
    const tongNganSach = num(get('tongNganSach'));
    const daDang = Math.max(0, Number(get('daDang')) || 0);
    const trangThai = cu ? (get('trangThai') || cu.trangThai) : 'dang_lam';
    const ngayNghiemThu = cu ? get('ngayNghiemThu') : '';

    const rec = {
      id: cu ? cu.id : nextId(all),
      soHD,
      ngayKy: get('ngayKy'),
      ngayHetHan: get('ngayHetHan'),
      ngayDangDuKien: get('ngayDangDuKien'),
      loaiBenB: loai,
      tenBenB,
      ngaySinh: isCongTy ? '' : get('ngaySinh'),
      gioiTinh: isCongTy ? '' : (get('gioiTinh') || 'Nữ'),
      cccd: isCongTy ? get('ctCccd') : get('cnCccd'),
      mst: isCongTy ? get('ctMst') : get('cnMst'),
      nguoiDaiDien: isCongTy ? get('nguoiDaiDien') : '',
      chucVuDaiDien: isCongTy ? get('chucVuDaiDien') : '',
      diaChi: isCongTy ? get('ctDiaChi') : get('cnDiaChi'),
      sdt: get('sdt'),
      email: get('email'),
      chuTaiKhoan: get('chuTaiKhoan') || toKhongDauUpper(tenBenB),
      soTaiKhoan: get('soTaiKhoan'),
      nganHang: get('nganHang'),
      kenh,
      tenKoc: get('tenKoc'),
      linkKenh: get('linkKenh'),
      noiDung: get('noiDung') || NOI_DUNG_MAC_DINH,
      donViTinh: get('donViTinh') || 'Video',
      soLuong,
      donGia,
      thangBanQuyen,
      giaBanQuyen,
      tongNganSach,
      daDang,
      trangThai,
      ngayNghiemThu: ngayNghiemThu || (['da_nghiem_thu', 'cho_thanh_toan', 'da_thanh_toan'].includes(trangThai) ? (cu?.ngayNghiemThu || iso(today())) : ''),
      ngayThanhToan: trangThai === 'da_thanh_toan' ? (cu?.ngayThanhToan || iso(today())) : '',
      ghiChu: get('ghiChu'),
    };

    if (cu) {
      const idx = all.findIndex((x) => x.id === id);
      if (idx >= 0) all[idx] = rec;
    } else {
      all.unshift(rec);
    }
    getDb(ctx).set(all);
    ctx.toast(cu ? 'Đã cập nhật hợp đồng KOC' : `Đã tạo hợp đồng ${rec.soHD}`);
    openDetail(ctx, rec.id);
    ctx.refresh();
  };
}

// ---------- Xuất file Word (.docx) kèm Biên bản nghiệm thu ----------
function buildDocxValues(ctx, hd) {
  const c = { ...CONG_TY_MAU(), ...(getCongTy(ctx).get() || {}) };
  const ky = parse(hd.ngayKy) || today();
  const dd = String(ky.getDate()).padStart(2, '0');
  const mm = String(ky.getMonth() + 1).padStart(2, '0');
  const yyyy = String(ky.getFullYear());

  const daiDienRaw = String(c.daiDien || 'NGUYỄN THỊ THU PHƯƠNG').trim();
  const aDaiDienTen = daiDienRaw.replace(/^(Ông|Bà)[\s/]+/i, '').trim() || 'NGUYỄN THỊ THU PHƯƠNG';
  const aDaiDien = /^(Ông|Bà)[\s/]/i.test(daiDienRaw) ? daiDienRaw : `Bà/${aDaiDienTen}`;

  const isCty = hd.loaiBenB === 'cong_ty';
  const bLienHe = [hd.sdt, hd.email].filter(Boolean).join(' / ');

  const soLuong = Number(hd.soLuong) || 0;
  const donGia = Number(hd.donGia) || 0;
  const thanhTien = soLuong * donGia;
  const thangBanQuyen = Number(hd.thangBanQuyen) || 0;
  const giaBanQuyen = Number(hd.giaBanQuyen) || 0;
  const tienBanQuyen = thangBanQuyen * giaBanQuyen;
  const tong = tongGiaTri(hd);

  const nt = parse(hd.ngayNghiemThu);
  const kenhStr = (hd.kenh || []).join(', ');
  const tomTatParts = [
    `${soLuong} ${hd.donViTinh || 'Video'}${kenhStr ? ` (${kenhStr})` : ''}`,
    hd.linkKenh || '',
  ].filter(Boolean);

  return {
    soHD: hd.soHD,
    ngayKy: dd,
    thangKy: mm,
    namKy: yyyy,
    ngayKyDayDu: `${dd}/${mm}/${yyyy}`,

    aTen: c.ten,
    aMst: c.mst,
    aDiaChi: c.diaChi,
    aDaiDien,
    aDaiDienTen,
    aChucVu: c.chucVu || 'Giám đốc',

    bNhanTen: isCty ? 'Tên doanh nghiệp' : 'Ông/Bà',
    bTen: hd.tenBenB,
    bNhanSinh: isCty ? 'Người đại diện' : 'Ngày sinh',
    bDongSinh: isCty
      ? `${hd.nguoiDaiDien || '..............'}      Chức vụ: ${hd.chucVuDaiDien || '..............'}`
      : `${hd.ngaySinh ? fmt(hd.ngaySinh) : '..............'}      Giới tính: ${hd.gioiTinh || 'Nữ'}`,
    bNhanCccd: isCty ? 'Số ĐKKD / CCCD' : 'Số định danh cá nhân',
    bCccd: hd.cccd,
    bNhanMst: isCty ? 'Mã số thuế doanh nghiệp' : 'Mã số thuế cá nhân',
    bMst: hd.mst,
    bNhanDiaChi: isCty ? 'Địa chỉ trụ sở' : 'Nơi cư trú',
    bDiaChi: hd.diaChi,
    bStk: hd.soTaiKhoan,
    bNganHang: hd.nganHang,
    bLienHe,

    tenKoc: hd.tenKoc || hd.tenBenB,
    noiDung: hd.noiDung || NOI_DUNG_MAC_DINH,
    linkKenh: hd.linkKenh || kenhStr,
    donViTinh: hd.donViTinh || 'Video',
    soLuong: soLuong ? String(soLuong) : '',
    donGia: donGia ? vnd(donGia) : '0',
    thanhTien: thanhTien ? vnd(thanhTien) : '0',
    thangBanQuyen: String(thangBanQuyen),
    giaBanQuyen: giaBanQuyen ? vnd(giaBanQuyen) : '0',
    tienBanQuyen: tienBanQuyen ? vnd(tienBanQuyen) : '0',

    tongNganSach: tong ? vnd(tong) : '0',
    tongBangChu: tong ? `${docSo(tong)} đồng` : '',
    ngayDangDuKien: hd.ngayDangDuKien ? fmt(hd.ngayDangDuKien) : '',
    chuTaiKhoan: hd.chuTaiKhoan || hd.tenBenB,

    tomTatSanPham: tomTatParts.join('\n'),
    soTienThanhToan: tong ? vnd(tong) : '0',
    ngayNt: nt ? String(nt.getDate()).padStart(2, '0') : '',
    thangNt: nt ? String(nt.getMonth() + 1).padStart(2, '0') : '',
    namNt: nt ? String(nt.getFullYear()) : '',
  };
}

function tenFileKoc(hd) {
  const clean = (s) => String(s || '').trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_');
  const ten = clean(hd.tenKoc || hd.tenBenB || 'KOC');
  const so = clean(hd.soHD || hd.id);
  return `HD-KOC_${ten}_${so}.docx`;
}

async function taiHopDong(ctx, id) {
  const hd = getDb(ctx).get().find((x) => x.id === id);
  if (!hd) return;
  try {
    ctx.toast('Đang tạo hợp đồng KOC…');
    const values = buildDocxValues(ctx, hd);
    const fallback = {
      ngayNt: '....',
      thangNt: '....',
      namNt: values.namKy || String(today().getFullYear()),
    };
    const blob = await fillDocx(MAU_KOC, values, fallback);
    saveBlob(blob, tenFileKoc(hd));
    ctx.toast(`Đã tải ${tenFileKoc(hd)}`);
  } catch (err) {
    console.error(err);
    ctx.toast('Không tạo được file Word: ' + err.message);
  }
}
