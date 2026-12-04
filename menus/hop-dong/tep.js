// Lưu ảnh chân dung và file scan hồ sơ trong IndexedDB của trình duyệt (localStorage quá nhỏ cho file).
// Khi deploy, phần này chuyển sang lưu trên máy chủ.

const DB = 'kt-hop-dong', STORE = 'files';
let dbp;
function open() {
  return (dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
}
async function tx(mode, fn) {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
    t.onerror = () => rej(t.error);
  });
}

export const putFile = (key, blob) => tx('readwrite', (s) => s.put(blob, key));
export const getFile = (key) => tx('readonly', (s) => s.get(key));
export const delFile = (key) => tx('readwrite', (s) => s.delete(key));

// Ảnh chân dung: giữ link tạm để vẽ lại nhanh.
const urls = new Map();
export async function photoUrl(nvId) {
  if (urls.has(nvId)) return urls.get(nvId);
  const b = await getFile(nvId + '/anh').catch(() => null);
  const u = b ? URL.createObjectURL(b) : '';
  urls.set(nvId, u);
  return u;
}
export function forgetPhoto(nvId) {
  const u = urls.get(nvId);
  if (u) URL.revokeObjectURL(u);
  urls.delete(nvId);
}

/** Thu nhỏ ảnh chân dung về cạnh dài 600px để nhẹ. */
export async function shrinkImage(file, max = 600) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.86));
}
