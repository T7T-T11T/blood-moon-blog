/**
 * Vue 应用入口文件
 * 作用：创建 Vue 应用实例，注册插件（路由、状态管理、UI库），挂载到 DOM
 */
import { createApp } from 'vue';
import { createPinia } from 'pinia';


// 兼容旧版 #/ 链接：自动跳转到干净路径（history 模式）
if (window.location.hash.startsWith('#/')) {
  const legacyPath = window.location.hash.slice(1);
  window.location.replace(legacyPath);
}

// 本地开发统一使用 localhost：线上 API 仅将 localhost 视为本地调试来源。
// 这样从旧的 127.0.0.1 书签进入时，也不会因为跨域而丢失标签、设置等数据。
if (import.meta.env.DEV && window.location.hostname === '127.0.0.1') {
  const localUrl = new URL(window.location.href);
  localUrl.hostname = 'localhost';
  window.location.replace(localUrl.toString());
}
import App from './App.vue';
import router from './router';
import './style.css';
import './styles/code-highlight.css';
import lazyLoad from './directives/lazyLoad';
import { initTheme } from './utils/theme';
import { installReveal } from './utils/reveal';
import { startTokenRefresh } from './utils/tokenRefresh';

const app = createApp(App);

// 注册 Pinia 状态管理（user store 手动 localStorage 持久化；主题状态在 utils/theme.js）
const pinia = createPinia();
app.use(pinia);

// 注册 Vue Router 路由
app.use(router);

// 主题：接管 <html data-theme>（首屏防闪已在 index.html 完成）
initTheme();

// 入场动效：路由切换后重新观察 .reveal
installReveal(router);

// 登录态续期：token 剩余寿命不足 6 小时时自动换新的，避免用到一半被 401 踢掉
startTokenRefresh();


// 注册图片懒加载自定义指令
app.directive('lazy', lazyLoad);

// 挂载到 #app 元素
app.mount('#app');

// 注册 Service Worker（仅生产环境）：预缓存核心资源，二次访问秒开
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('Service Worker 注册失败:', err);
    });
  });
}
