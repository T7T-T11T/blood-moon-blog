/**
 * 主题初始化：在样式表生效之前就把 <html data-theme> 定好
 * 目的：深色用户不会先看到一帧米黄（FOUC）
 * 为什么单独成文件：内联 <script> 需要给 CSP 开 unsafe-inline 或算 hash，
 * 抽成一个同源小文件就能让 CSP 保持 script-src self。
 */
(function () {
  try {
    var mode = localStorage.getItem('site-theme') || 'auto';
    var dark =
      mode === 'dark' ||
      (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.setAttribute('data-theme', 'dark');
  } catch (e) {
    /* localStorage may be blocked in private mode; just fall back to light */
  }
})();
