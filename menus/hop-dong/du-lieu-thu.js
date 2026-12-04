// Dữ liệu thử cho tab Hợp đồng: hồ sơ giả của 3 nhân viên đang thử việc trong dữ liệu mẫu,
// kèm ảnh và bản scan giả vẽ bằng canvas. Chạy một lần trên mỗi trình duyệt.
// Xoá file này (và dòng gọi trong hop-dong.js) khi Anh gửi thông tin thật.

const HO_SO = {
  'Mai Hoài Thương': {
    _id: 'U011',
    ngaySinh: '2003-08-12', diaChi: 'Số 12 ngõ 45 Trần Duy Hưng, Cầu Giấy, Hà Nội', cccd: '001303004512', cccdNgayCap: '2021-04-20', cccdNoiCap: 'Cục Cảnh sát QLHC về TTXH', diaChiCCCD: 'Thôn Đông, xã Vân Côn, huyện Hoài Đức, Hà Nội',
    lienHe: { ten: 'Mai Văn Hùng', quanHe: 'Bố', sdt: '0912 456 789' }, bhxh: '0123456781', soThangThuViec: 2, pcAnTrua: 30000, pcXangXe: 500000,
    noiKy: 'Hà Nội', gioT2T6: '8h00 - 17h30', gioT7: '8h00 - 12h00', nghiTuan: 'Chủ nhật', baoTruocNgay: '30', khongCanhTranh: '12', khongLoiKeo: '12', phatThang: '3', nguoiUyQuyenMat: 'Giám đốc',
    baoCaoCho: 'Trưởng ca bán hàng', congViec: 'Tư vấn, chốt đơn và chăm sóc khách hàng tại cửa hàng và trên kênh online.', mucTieu: 'Đạt doanh số bán hàng được giao và giữ trải nghiệm tốt cho khách.',
    nhiemVu: 'Tư vấn sản phẩm cho khách tại cửa hàng\nChốt đơn qua tin nhắn fanpage và Zalo\nNhập đơn và theo dõi giao hàng\nBáo cáo doanh số cuối ngày',
    hocVan: 'Tốt nghiệp THPT trở lên', kinhNghiem: 'Ưu tiên 6 tháng bán hàng mỹ phẩm', kyNangCM: 'Tư vấn sản phẩm, chốt đơn', kyNangMem: 'Giao tiếp, làm việc nhóm', yeuCauKhac: 'Ngoại hình ưa nhìn, chịu khó', quyenHan: 'Đề xuất ưu đãi nhỏ cho khách trong phạm vi chính sách',
    _scans: ['lyLich', 'khamSK', 'khaiSinh', 'cccd', 'bangCap'], _bg: '#efe9e1',
  },
  'Đỗ Phương Nhi': {
    _id: 'U010',
    ngaySinh: '2002-02-03', diaChi: 'Phòng 304, toà B, KĐT Mỹ Đình 2, Nam Từ Liêm, Hà Nội', cccd: '036302001234', cccdNgayCap: '2022-01-15', cccdNoiCap: 'Cục Cảnh sát QLHC về TTXH', diaChiCCCD: 'Xóm 3, xã Hải Anh, huyện Hải Hậu, Nam Định',
    lienHe: { ten: 'Nguyễn Thị Lan', quanHe: 'Mẹ', sdt: '0983 222 444' }, soThangThuViec: 1, pcAnTrua: 30000,
    noiKy: 'Hà Nội', gioT2T6: '8h30 - 17h30', nghiTuan: 'Thứ Bảy, Chủ nhật', baoTruocNgay: '30', khongCanhTranh: '6', khongLoiKeo: '6', phatThang: '2', nguoiUyQuyenMat: 'Giám đốc',
    baoCaoCho: 'Trưởng nhóm chăm sóc khách', congViec: 'Trực fanpage, trả lời tin nhắn và bình luận, chăm sóc khách sau mua.',
    nhiemVu: 'Trả lời tin nhắn fanpage trong 5 phút\nGhi nhận phản hồi và khiếu nại của khách\nGọi chăm sóc khách sau mua',
    hocVan: 'Cao đẳng trở lên', kyNangCM: 'Sử dụng Pancake, Facebook Business', kyNangMem: 'Kiên nhẫn, viết rõ ràng',
    _scans: ['lyLich', 'cccd', 'khamSK'], _bg: '#e6ebef',
  },
  'Ngô Tuấn Kiệt': {
    _id: 'U009',
    ngaySinh: '1999-11-25', diaChi: 'Số 8 ngách 20 Phùng Khoang, Đại Mỗ, Hà Nội', cccd: '001099009876', cccdNgayCap: '2021-09-05', cccdNoiCap: 'Cục Cảnh sát QLHC về TTXH', diaChiCCCD: 'Phường Đại Mỗ, quận Nam Từ Liêm, Hà Nội',
    lienHe: { ten: 'Ngô Thị Hoa', quanHe: 'Chị', sdt: '0904 333 555' }, bhxh: '0198765432', soThangThuViec: 2, pcAnTrua: 25000, pcXangXe: 500000,
    noiKy: 'Hà Nội', gioT2T6: '8h00 - 17h00', gioT7: '8h00 - 17h00', nghiTuan: 'Chủ nhật', baoTruocNgay: '30', nguoiUyQuyenMat: 'Giám đốc',
    baoCaoCho: 'Quản lý kho', congViec: 'Đóng gói, kiểm hàng xuất nhập kho.', mucTieu: 'Đóng gói đúng, đủ, kịp giờ giao vận chuyển.',
    nhiemVu: 'Đóng gói đơn hàng theo phiếu\nKiểm đếm hàng nhập kho\nSắp xếp kệ hàng gọn gàng', kyNangMem: 'Cẩn thận',
    _scans: ['cccd'], _bg: '#e9efe6',
  },
};

function canvasBlob(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
}
const anh = (bg) => canvasBlob(400, 400, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#d9d6cf';
  g.beginPath(); g.arc(200, 160, 80, 0, 7); g.fill();
  g.beginPath(); g.ellipse(200, 400, 150, 130, 0, 0, 7); g.fill();
});
const scan = (title, ten) => canvasBlob(1240, 1754, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.textAlign = 'center';
  g.font = 'bold 56px sans-serif'; g.fillText(title.toUpperCase(), w / 2, 220);
  g.font = '36px sans-serif'; g.fillText(ten, w / 2, 300);
  g.fillStyle = '#bbb'; for (let y = 420; y < 1500; y += 60) g.fillRect(150, y, w - 300, 8);
  g.fillStyle = '#888'; g.font = 'bold 40px sans-serif'; g.fillText('BẢN SCAN MẪU ĐỂ THỬ', w / 2, 1650);
});

/** Gắn hồ sơ thử nếu trình duyệt này chưa có. Trả về true nếu vừa thêm. */
export async function napDuLieuThu(ctx, { ds, hoSoMoi, GIAY_TO, putFile, forgetPhoto }) {
  const flag = ctx.store('hop-dong:du-lieu-thu', () => ({ da: false }));
  if (flag.get().da) return false;
  flag.set({ da: true });
  const list = ds(ctx).get();
  const files = [];
  for (const [ten, d] of Object.entries(HO_SO)) {
    const nv = list.find((x) => x.id === d._id || x.ten === ten);
    if (!nv || nv.hoSo) continue;
    const { _id, _scans, _bg, ...rest } = d;
    nv.hoSo = { ...hoSoMoi(ctx), ...rest, ngayBatDauTV: nv.ngayVao, coAnh: true, scans: {} };
    nv.soThangThuViec = nv.hoSo.soThangThuViec || 2;
    files.push([nv, _scans, _bg]);
  }
  if (!files.length) return false;
  const today = new Date().toISOString().slice(0, 10);
  for (const [nv, keys, bg] of files) {
    await putFile(nv.id + '/anh', await anh(bg));
    forgetPhoto(nv.id);
    for (const k of keys) {
      const g = GIAY_TO.find((x) => x.key === k);
      const blob = await scan(g.ten, nv.ten);
      const fid = 'thu' + k;
      await putFile(`${nv.id}/${k}/${fid}`, blob);
      nv.hoSo.scans[k] = [{ id: fid, name: `${g.ten} - ${nv.ten}.jpg`, size: blob.size, type: 'image/jpeg', ngay: today }];
    }
  }
  // ghi lại danh sách mới nhất để không đè thay đổi xảy ra trong lúc tạo ảnh
  const cur = ds(ctx).get();
  for (const [nv] of files) { const x = cur.find((y) => y.id === nv.id); if (x && !x.hoSo) { x.hoSo = nv.hoSo; x.soThangThuViec = nv.soThangThuViec; } }
  ds(ctx).set(cur);
  return true;
}
