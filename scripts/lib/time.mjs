/**
 * 产物版本号（年月日时分秒，形如 20261204-211724）。
 * scaffold 造初版、version 打新版本、serve 展示都走这一份，别各写各的。
 */

/** Date → "YYYYMMDD-HHmmss" */
export function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}` +
    `-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  );
}

/** "20261204-211724" → "2026-12-04 21:17:24"；认不出来原样返回 */
export function human(v) {
  const m = String(v || '').match(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})$/);
  if (!m) return String(v || '');
  return `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6]}`;
}
