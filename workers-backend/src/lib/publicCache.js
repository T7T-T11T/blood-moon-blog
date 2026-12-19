/**
 * 公开接口边缘缓存中间件
 *
 * 背景：
 *   /api/articles/public* 这一组接口每次访问都会实打实查一遍 Supabase，
 *   而它们返回的内容对「所有匿名访客」都是同一份，属于典型可缓存数据。
 *
 * 实现：
 *   使用 Workers 的 Cache API（caches.default）。
 *   注意 Cloudflare 不会自动缓存 Worker 返回的响应，必须显式 match / put，
 *   只加 Cache-Control 响应头是不够的。
 *
 * 用法：
 *   articlesRouter.use('/public/hot', publicCache(60))
 *
 * 注意：
 * - 只给「不含鉴权、不含写副作用」的只读接口用。
 *   /public/:id 每次访问都会自增 view_count，属于写操作，不要挂这个中间件。
 * - 后台改完文章后，最多滞后 ttl 秒生效。
 */

/** 缓存键统一到一个内部域名，避免不同 host（pages.dev / workers.dev）各存一份 */
const CACHE_HOST = 'public-cache.internal';

/**
 * 把请求规范化成稳定的缓存键
 * - 丢弃 hash
 * - query 参数排序，保证 ?a=1&b=2 和 ?b=2&a=1 命中同一条缓存
 * @param {Request} request
 * @returns {Request}
 */
function toCacheKey(request) {
  const url = new URL(request.url);
  url.protocol = 'https:';
  url.host = CACHE_HOST;
  url.hash = '';
  url.searchParams.sort();
  return new Request(url.toString(), { method: 'GET' });
}

/**
 * @param {number} [ttl=60] 缓存秒数
 * @returns {Function} Hono 中间件
 */
export function publicCache(ttl = 60) {
  const cacheControl = `public, max-age=${ttl}, s-maxage=${ttl}`;

  return async (c, next) => {
    // 只缓存 GET / HEAD
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      return next();
    }

    // 运行时没有 caches（例如部分本地环境）时直接放行
    if (typeof caches === 'undefined' || !caches.default) {
      return next();
    }

    const cacheKey = toCacheKey(c.req.raw);

    // ---------- 命中：直接返回 ----------
    try {
      const cached = await caches.default.match(cacheKey);
      if (cached) {
        const headers = new Headers(cached.headers);
        headers.set('X-Cache', 'HIT');
        return new Response(cached.body, { status: cached.status, headers });
      }
    } catch {
      // 读缓存失败不影响正常请求，继续走真实查询
    }

    // ---------- 未命中：执行真实处理 ----------
    await next();

    const res = c.res;
    if (!res || res.status !== 200) return;

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return;

    try {
      const body = await res.arrayBuffer();
      const headers = new Headers(res.headers);
      headers.set('Cache-Control', cacheControl);
      headers.set('X-Cache', 'MISS');

      // 写进边缘缓存
      await caches.default.put(cacheKey, new Response(body, { status: 200, headers }));

      // 回给客户端的那一份也带上同样的头
      c.res = new Response(body, { status: 200, headers });
    } catch {
      // 写缓存失败不影响正常请求
    }
  };
}
