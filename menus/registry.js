// Danh sách menu của hệ thống. Mỗi menu là một file riêng trong thư mục menus/,
// do một phiên con phụ trách. Thêm menu mới: tạo file, rồi khai báo ở đây.
import nhanSu from './nhan-su.js';
import hoSo from './ho-so.js';
import hopDongKoc from './hop-dong-koc.js';

export const MENUS = [
  { group: null, items: [nhanSu, hoSo, hopDongKoc] },
  // Các menu sau sẽ được thêm khi Anh training từng phần
];
