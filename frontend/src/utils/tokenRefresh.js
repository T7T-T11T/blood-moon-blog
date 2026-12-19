/**
 * 登录态续期
 * 背景：访问令牌现在只有 24 小时寿命，如果不管它，管理员写到一半就会被 401 踢回登录页。
 * 做法：每 10 分钟看一眼 token 剩余寿命，不足 6 小时就用旧 token 静默换一张新的。
 * 细节：
 * - silent: true 让续期请求失败时不弹提示、也不触发 401 跳转
 * - 并发保护：同一时刻只有一个续期请求在飞
 * - 会话总时长（30 天上限）由后端校验，前端只负责按时续
 */
import request from '../api/request';
import { useUserStore } from '../stores/user';

const CHECK_INTERVAL = 10 * 60 * 1000;
const REFRESH_THRESHOLD = 6 * 60 * 60;

let timer = null;
let inFlight = null;

/** 解析 JWT 载荷（只读，不验签，仅用来判断还有多久过期） */
export function decodeTokenPayload(token) {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const json = decodeURIComponent(
      binary
        .split('')
        .map((ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** 需要续期时续一次；并发调用复用同一个请求 */
export function refreshTokenIfNeeded() {
  const store = useUserStore();
  if (!store.token) return Promise.resolve(null);
  if (inFlight) return inFlight;

  const payload = decodeTokenPayload(store.token);
  if (!payload || !Number.isFinite(payload.exp)) return Promise.resolve(null);

  const now = Math.floor(Date.now() / 1000);
  if (payload.exp <= now) return Promise.resolve(null); // 已过期，交给 401 流程
  if (payload.exp - now > REFRESH_THRESHOLD) return Promise.resolve(null);

  inFlight = request
    .post('/auth/refresh', null, { silent: true })
    .then((res) => {
      const token = res && res.data ? res.data.token : null;
      if (!token) return null;
      store.setLogin(token, store.username, store.avatar_url);
      return token;
    })
    .catch((error) => {
      console.warn('[token] 续期失败，等下一轮再试：', (error && error.message) || error);
      return null;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

/** 启动后台续期检查（幂等，重复调用无副作用） */
export function startTokenRefresh() {
  if (timer) return;
  refreshTokenIfNeeded();
  timer = setInterval(refreshTokenIfNeeded, CHECK_INTERVAL);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshTokenIfNeeded();
    });
  }
}

/** 停掉定时器（登出或测试时用） */
export function stopTokenRefresh() {
  if (timer) clearInterval(timer);
  timer = null;
}
