/**
 * HTML 转义统一入口。服务端渲染（serve）里凡是把动态文本拼进
 * innerHTML / 属性的地方都走 escapeHtml，别在各文件各写一份转义表。
 */

/** 转义 & < > " '，可安全用于文本与属性值。 */
export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

export const escapeAttr = escapeHtml;
