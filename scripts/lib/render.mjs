/**
 * 渲染层的纯函数（无副作用、不读文件）：模式徽章、目录缩写、图例裁剪。
 * serve 只负责拼页面，这些"算数据"的逻辑放这里，便于单独复用与测试。
 */
import { flowchartNodes } from './shapes/index.mjs';

/** 产物模式 → [文案, 前景色, 背景色] */
export function badgeMode(mode) {
  const map = {
    forward: ['正推', '#0b7a53', '#e6f6ee'],
    reverse: ['反推', '#8a4b00', '#fdf1e3'],
    both: ['正推+反推', '#4b3fa8', '#eeecfb'],
    unknown: ['未标注', '#5b6470', '#eef1f4'],
  };
  return map[mode] || map.unknown;
}

/** 长路径缩成 …/末三级 */
export function shortDir(p) {
  const parts = String(p).split('/').filter(Boolean);
  return parts.length <= 3 ? String(p) : '…/' + parts.slice(-3).join('/');
}

/**
 * 按图里实际出现的形状裁剪图例：没画的东西不解释，画了没登记就露馅。
 * 判形状只看源码语法，不看渲染结果。
 */
export function legendItems(classId, src) {
  const t = String(src || '');
  const flat = t.replace(/\(\[/g, '('); // 胶囊的 [ 不算矩形
  const rectish = /[A-Za-z0-9_]\s*\[/.test(flat);
  const out = [];
  const add = (k, name, desc) => out.push({ k, name, desc });

  if (classId === 'state-transition-diagram') {
    if (/\[\*\]\s*-->/.test(t)) add('dot', '初态', '[*]，流程唯一的入口');
    if (/-->\s*\[\*\]/.test(t)) add('final', '终态', '[*]，走到这里流程终结');
    add('state', '状态', '能阻断或放行后续操作的里程碑，不是字段快照');
    if (/-->/.test(t)) add('line', '迁移', '边上写「触发事件 / 守卫条件」，只写事件不合格');
    if (/-\.->/.test(t)) add('dashed', '推断迁移', '没有代码或原文依据，只在 assumptions 里登记');
    if (/^\s*note\b/m.test(t)) add('note', '约束说明', '写清不允许的迁移、超时或锁定规则');
  } else if (classId === 'user-flow') {
    if (/^\s*subgraph\b/m.test(t)) add('group', '页面 / 场景', '按用户所在界面圈定范围');
    if (rectish) add('rect', '用户看到的元素', '节点写界面文案，不写接口名');
    if (/-->/.test(t)) add('line', '用户动作', '边上写动词，例如「点击登录」');
    if (/==>/.test(t)) add('bold', '关键成功路径', '主旅程，一条就够');
    if (/-\.->/.test(t)) add('dashed', '推断衔接', '没有证据的补充路径');
  } else {
    if (/\(\[/.test(t)) add('capsule', '入口 / 出口', '([开始：…]) 与 ([结束：结局])，终点必须写明结局');
    if ([...flowchartNodes(t).shapes.values()].includes('diamond')) add('diamond', '判定', '每个判定都要有「否」分支，只画顺利路径不合格');
    if (rectish) add('rect', '处理 / 系统返回', '失败、拒绝、提示语都画在这里');
    if (/^\s*subgraph\b/m.test(t)) add('group', '范围分组', '按模块圈定，节点仍写业务语言');
    if (/-->/.test(t)) add('line', '正常流转', '有代码或原文依据');
    if (/-\.->/.test(t)) add('dashed', '推断流转', '无依据，虚线就是「待确认」的信号');
    if (/==>/.test(t)) add('bold', '主成功路径', '强调关键链路');
  }
  return out;
}
