// Điền mẫu hợp đồng Word ngay trên trình duyệt, không cần thư viện.
// Mẫu đã được chuẩn bị bằng `Hợp đồng nhân sự/cong-cu/chuan-bi-mau.py`: mỗi chỗ trống là một ô {{ten_o}}.
// Ô để trống thì giữ lại dấu chấm "..............", để còn viết tay.

const DOTS = '..............';

// ---------- Đọc / ghi file zip (docx là file zip) ----------
const u16 = (v, o) => v.getUint16(o, true);
const u32 = (v, o) => v.getUint32(o, true);

async function inflate(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

async function unzip(buf) {
  const v = new DataView(buf);
  let e = buf.byteLength - 22;
  while (e >= 0 && u32(v, e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('File mẫu hỏng');
  const n = u16(v, e + 10);
  let p = u32(v, e + 16);
  const files = [];
  const dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const method = u16(v, p + 10), csize = u32(v, p + 20);
    const nl = u16(v, p + 28), xl = u16(v, p + 30), cl = u16(v, p + 32), lo = u32(v, p + 42);
    const name = dec.decode(new Uint8Array(buf, p + 46, nl));
    const start = lo + 30 + u16(v, lo + 26) + u16(v, lo + 28);
    const raw = new Uint8Array(buf, start, csize);
    files.push({ name, data: method === 0 ? raw.slice() : await inflate(raw) });
    p += 46 + nl + xl + cl;
  }
  return files;
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; }
  return t;
})();
function crc32(d) { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

function zip(files) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
    h.setUint16(8, 0, true); h.setUint16(10, 0, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true); h.setUint32(18, size, true); h.setUint32(22, size, true);
    h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), name, f.data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
    c.setUint16(10, 0, true); c.setUint16(12, 0, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true); c.setUint32(20, size, true); c.setUint32(24, size, true);
    c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + size;
  }
  const cdSize = central.reduce((s, a) => s + a.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

// ---------- Điền ô ----------
const xmlEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** values: { ten_o: 'giá trị' }. fallback: { ten_o: 'chữ giữ lại khi trống' } (mặc định là dấu chấm). */
export async function fillDocx(url, values, fallback = {}, transformXml = null) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('Không tải được mẫu ' + url);
  const files = await unzip(await res.arrayBuffer());
  const doc = files.find((f) => f.name === 'word/document.xml');
  let xml = new TextDecoder().decode(doc.data);
  if (typeof transformXml === 'function') xml = transformXml(xml);
  xml = xml.replace(/\{\{(\w+)\}\}/g, (_, k) => {
    const v = values[k];
    const s = v === undefined || v === null || String(v).trim() === '' ? (fallback[k] ?? DOTS) : String(v);
    // xuống dòng trong ô nhiều dòng
    return xmlEsc(s).split(/\r?\n/).join('</w:t><w:br/><w:t xml:space="preserve">');
  });
  doc.data = new TextEncoder().encode(xml);
  return zip(files);
}

// ---------- Tạo file Word Bản cam kết riêng ----------
export function buildCamKetDocx(d) {
  const enc = new TextEncoder();
  const val = (v, fb = DOTS) => (v === undefined || v === null || String(v).trim() === '' ? fb : String(v).trim());
  const run = (text, { b = false, i = false, sz = 26 } = {}) =>
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${b ? '<w:b/>' : ''}${i ? '<w:i/>' : ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${xmlEsc(text)}</w:t></w:r>`;
  const p = (runs, { align = 'both', before = 0, after = 120, line = 276, indent = 0 } = {}) =>
    `<w:p><w:pPr><w:jc w:val="${align}"/><w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>${indent ? `<w:ind w:left="${indent}"/>` : ''}</w:pPr>${Array.isArray(runs) ? runs.join('') : runs}</w:p>`;
  const kv = (label, value) => p([run(label, { b: true }), run(val(value))], { after: 80 });
  const heading = (text) => p(run(text, { b: true, sz: 26 }), { align: 'left', before: 160, after: 100 });

  const ngay = val(d.ngayKy, '....'), thang = val(d.thangKy, '....'), nam = val(d.namKy, '2026');
  const noiKy = val(d.noiKy, 'Hà Nội');
  const baoTruoc = val(d.baoTruocNgay, '30');
  const khongCT = val(d.khongCanhTranh);
  const khongLK = val(d.khongLoiKeo);
  const phat = val(d.phatThang);
  const nguoiDuyet = val(d.nguoiUyQuyenMat, 'Giám đốc');

  const body = [
    p(run('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', { b: true, sz: 26 }), { align: 'center', after: 40 }),
    p(run('Độc lập - Tự do - Hạnh phúc', { b: true, sz: 26 }), { align: 'center', after: 40 }),
    p(run('──────────', { sz: 22 }), { align: 'center', after: 180 }),
    p(run('BẢN CAM KẾT', { b: true, sz: 32 }), { align: 'center', after: 60 }),
    p(run('(V/v tuân thủ thời hạn báo trước khi nghỉ việc, bảo mật thông tin, không cạnh tranh và không lôi kéo)', { i: true, sz: 24 }), { align: 'center', after: 200 }),
    p(run(`Hôm nay, ngày ${ngay} tháng ${thang} năm ${nam}, tại ${noiKy}, chúng tôi gồm có:`, { i: true }), { align: 'left', after: 140 }),

    heading('I. BÊN NHẬN CAM KẾT (CÔNG TY / BÊN A)'),
    kv('Tên doanh nghiệp: ', d.aTen),
    kv('Mã số doanh nghiệp: ', d.aMst),
    kv('Địa chỉ trụ sở chính: ', d.aDiaChi),
    kv('Số điện thoại: ', d.aSdt),
    p([run('Đại diện bởi: ', { b: true }), run(val(d.aDaiDien)), run('     Chức vụ: ', { b: true }), run(val(d.aChucVu))], { after: 120 }),

    heading('II. BÊN CAM KẾT (NGƯỜI LAO ĐỘNG / BÊN B)'),
    kv('Họ và tên: ', d.ten),
    p([run('Ngày sinh: ', { b: true }), run(val(d.ngaySinh)), run('     Quốc tịch: ', { b: true }), run(val(d.quocTich, 'Việt Nam'))], { after: 80 }),
    p([run('Số CCCD: ', { b: true }), run(val(d.cccd)), run('     Ngày cấp: ', { b: true }), run(val(d.cccdNgayCap)), run('     Nơi cấp: ', { b: true }), run(val(d.cccdNoiCap))], { after: 80 }),
    kv('Địa chỉ thường trú: ', d.diaChiThuongTru),
    kv('Địa chỉ liên hệ: ', d.diaChiLienHe),
    kv('Số điện thoại: ', d.sdt),
    p([run('Chức vụ: ', { b: true }), run(val(d.chucVu)), run('     Phòng ban: ', { b: true }), run(val(d.boPhan))], { after: 80 }),
    kv('Ngày bắt đầu làm việc: ', d.ngayBatDauLamViec),

    heading('III. NỘI DUNG CAM KẾT'),
    p(run('Bằng văn bản này, Bên B tự nguyện lập và ký Bản cam kết độc lập với Hợp đồng thử việc / Hợp đồng lao động, cam kết thực hiện nghiêm túc các điều khoản sau đây:'), { after: 120 }),

    p([run('Điều 1. Cam kết thời hạn báo trước khi xin nghỉ việc: ', { b: true }),
      run(`Trường hợp Bên B có nguyện vọng đơn phương chấm dứt công việc hoặc xin nghỉ việc vì bất kỳ lý do nào, Bên B cam kết thông báo bằng văn bản cho Bên A trước ít nhất ${baoTruoc} ngày so với ngày dự kiến nghỉ việc; đồng thời có trách nhiệm bàn giao đầy đủ công việc, hồ sơ, tài liệu, dữ liệu và tài sản được giao cho người tiếp nhận theo quy định của Công ty trước khi nghỉ.`)], { after: 120 }),

    p([run('Điều 2. Cam kết bảo mật thông tin: ', { b: true }),
      run(`Trong suốt thời gian làm việc và sau khi chấm dứt quan hệ lao động với Bên A, Bên B cam kết bảo mật tuyệt đối toàn bộ thông tin nội bộ, dữ liệu khách hàng, nhà cung cấp, công thức/sản phẩm, chính sách giá, kế hoạch kinh doanh, tài chính và mọi bí mật kinh doanh khác của Bên A; không sao chép, tiết lộ hoặc sử dụng cho mục đích cá nhân hay bên thứ ba nếu chưa có sự đồng ý bằng văn bản của ${nguoiDuyet} Bên A.`)], { after: 120 }),

    p([run('Điều 3. Cam kết không cạnh tranh: ', { b: true }),
      run(`Trong thời gian làm việc tại Bên A và trong vòng ${khongCT} tháng kể từ ngày chấm dứt quan hệ lao động vì bất kỳ lý do gì, Bên B cam kết không trực tiếp hoặc gián tiếp làm việc, hợp tác, tư vấn hoặc cung cấp dịch vụ cho bất kỳ cá nhân, tổ chức nào là đối thủ cạnh tranh trực tiếp của Bên A trong cùng lĩnh vực kinh doanh và trên cùng địa bàn hoạt động.`)], { after: 120 }),

    p([run('Điều 4. Cam kết không lôi kéo: ', { b: true }),
      run(`Trong thời gian làm việc tại Bên A và trong vòng ${khongLK} tháng kể từ ngày chấm dứt quan hệ lao động vì bất kỳ lý do gì, Bên B cam kết không trực tiếp hoặc gián tiếp lôi kéo, dụ dỗ, tuyển dụng nhân sự đang làm việc tại Bên A và không lôi kéo khách hàng, đối tác của Bên A sang giao dịch với tổ chức, cá nhân khác.`)], { after: 120 }),

    p([run('Điều 5. Trách nhiệm khi vi phạm cam kết: ', { b: true }),
      run(`Trường hợp Bên B vi phạm bất kỳ nội dung nào tại Bản cam kết này (bao gồm việc tự ý nghỉ việc không báo trước đủ ${baoTruoc} ngày, không bàn giao công việc, vi phạm bảo mật, cạnh tranh hoặc lôi kéo), Bên B có trách nhiệm bồi thường toàn bộ thiệt hại thực tế phát sinh cho Bên A và chịu khoản phạt vi phạm tương đương ${phat} tháng lương theo thỏa thuận của hai bên.`)], { after: 120 }),

    p([run('Điều 6. Hiệu lực thực hiện: ', { b: true }),
      run('Bản cam kết này có hiệu lực kể từ ngày ký, tồn tại độc lập với Hợp đồng thử việc và Hợp đồng lao động. Bản cam kết được lập thành 02 (hai) bản có giá trị pháp lý như nhau, mỗi bên giữ 01 (một) bản để thực hiện.')], { after: 240 }),

    // Bảng chữ ký 2 cột không viền
    `<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="4680"/><w:gridCol w:w="4680"/></w:tblGrid><w:tr>` +
      `<w:tc><w:tcPr><w:tcW w:w="4680" w:type="dxa"/></w:tcPr>` +
        p(run('ĐẠI DIỆN CÔNG TY (BÊN A)', { b: true }), { align: 'center', after: 40 }) +
        p(run('(Ký, ghi rõ họ tên và đóng dấu)', { i: true, sz: 22 }), { align: 'center', after: 900 }) +
        p(run(val(d.aDaiDien, ''), { b: true }), { align: 'center', after: 0 }) +
      `</w:tc>` +
      `<w:tc><w:tcPr><w:tcW w:w="4680" w:type="dxa"/></w:tcPr>` +
        p(run('NGƯỜI CAM KẾT (BÊN B)', { b: true }), { align: 'center', after: 40 }) +
        p(run('(Ký và ghi rõ họ tên)', { i: true, sz: 22 }), { align: 'center', after: 900 }) +
        p(run(val(d.ten, ''), { b: true }), { align: 'center', after: 0 }) +
      `</w:tc>` +
    `</w:tr></w:tbl>`,
  ].join('');

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:rPrDefault>
  </w:docDefaults>
</w:styles>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${body}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>
  </w:body>
</w:document>`;

  return zip([
    { name: '[Content_Types].xml', data: enc.encode(contentTypes) },
    { name: '_rels/.rels', data: enc.encode(rels) },
    { name: 'word/_rels/document.xml.rels', data: enc.encode(docRels) },
    { name: 'word/styles.xml', data: enc.encode(styles) },
    { name: 'word/document.xml', data: enc.encode(documentXml) },
  ]);
}

export function saveBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// ---------- Đọc số thành chữ ----------
const CS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
function ba(n, full) {
  const tr = Math.floor(n / 100), ch = Math.floor((n % 100) / 10), dv = n % 10;
  const w = [];
  if (full || tr) w.push(CS[tr], 'trăm');
  if (ch === 0) { if (dv && (full || tr)) w.push('linh'); }
  else if (ch === 1) w.push('mười');
  else w.push(CS[ch], 'mươi');
  if (dv) {
    if (dv === 1 && ch > 1) w.push('mốt');
    else if (dv === 5 && ch > 0) w.push('lăm');
    else w.push(CS[dv]);
  }
  return w.join(' ');
}
export function docSo(n) {
  n = Math.round(Number(n) || 0);
  if (!n) return 'Không';
  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];
  const groups = [];
  while (n > 0) { groups.push(n % 1000); n = Math.floor(n / 1000); }
  const w = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (!groups[i]) continue;
    w.push(ba(groups[i], i < groups.length - 1), units[i]);
  }
  const s = w.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
