/**
 * 端到端自检用的通用工具：断言记录、进程/端口、HTTP 轮询、起本地服务。
 * 这些跟"规格架构"业务无关，抽出来让 selftest 只保留用例编排。
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { get as httpGet } from 'node:http';
import { levelColor } from './text.mjs';

/** 断言收集器：check() 打印并记录，results 供最后汇总。 */
export function createChecker() {
  const results = [];
  const check = (name, ok, detail = '') => {
    results.push({ name, ok: Boolean(ok), detail });
    const level = ok ? 'PASS' : 'FAIL';
    console.log(`  ${levelColor(level)}${level}\x1b[0m  ${name.padEnd(34, ' ')} ${detail}`);
  };
  return { check, results };
}

/** 递归复制目录内容（src 下的文件/子目录 → dest）。 */
export async function copyInto(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  for (const e of await fs.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) await copyInto(s, d);
    else await fs.copyFile(s, d);
  }
}

/** 同步跑一个 node 脚本，返回 spawnSync 结果。 */
export function runNode(args, opts = {}) {
  return spawnSync(process.execPath, args, { encoding: 'utf8', ...opts });
}

/** 拿一个空闲端口。 */
export function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

/** 单次 GET 并解析 JSON。 */
export function getJsonOnce(url) {
  return new Promise((resolve, reject) => {
    // agent:false：换绑会关闭旧实例，绝不能复用旧连接池里的 keep-alive 套接字。
    const req = httpGet(url, { agent: false }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`HTTP ${res.statusCode}`));
        try { resolve(JSON.parse(body)); } catch (err) { reject(err); }
      });
    });
    req.setTimeout(1000, () => req.destroy(new Error('请求超时')));
    req.on('error', reject);
  });
}

/** 轮询直到接口返回满足 accept 的 JSON。 */
export async function fetchJsonReady(url, accept = () => true, attempts = 30) {
  let lastError;
  for (let i = 0; i < attempts; i++) {
    try {
      const json = await getJsonOnce(url);
      if (accept(json)) return json;
    } catch (err) {
      lastError = err;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`等待 JSON 接口就绪失败：${url}${lastError ? `（${lastError.message}）` : ''}`);
}

/** 等进程退出；超时返回 false。 */
export function waitForExit(proc, timeout = 4000) {
  if (proc.exitCode !== null || proc.signalCode !== null) return Promise.resolve(true);
  return new Promise((resolve) => {
    const timer = setTimeout(() => { proc.off('exit', done); resolve(false); }, timeout);
    function done() { clearTimeout(timer); resolve(true); }
    proc.once('exit', done);
  });
}

/** 起一个临时 serve 实例（ephemeral + no-adopt，不碰用户持久账本）。 */
export function startServe(serveScript, dir, { host = '0.0.0.0', port = 0 } = {}) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [serveScript, '--dir', dir, '--port', String(port), '--host', host, '--ephemeral', '--no-adopt'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let buf = '';
    const timer = setTimeout(() => reject(new Error(`serve 启动超时\n${buf}`)), 10000);
    const onData = (d) => {
      buf += d.toString();
      const m = buf.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (m) {
        clearTimeout(timer);
        resolve({ proc, port: Number(m[1]), log: () => buf });
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`serve 提前退出（code=${code}）\n${buf}`));
    });
  });
}
