/**
 * 主题模式：light / dark / auto（跟随系统）
 * 与 utils/locale.js 保持同样的写法：模块级 ref + localStorage。
 */
import { computed, ref, watch } from 'vue';

const STORAGE_KEY = 'site-theme';
const MODES = ['light', 'dark', 'auto'];
const THEME_COLOR = { light: '#f7f3e8', dark: '#101319' };

const media =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

function readStored() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return MODES.includes(value) ? value : 'auto';
  } catch {
    return 'auto';
  }
}

export const themeMode = ref(readStored());

export const isDark = computed(
  () => themeMode.value === 'dark' || (themeMode.value === 'auto' && !!media?.matches)
);

export const themeLabel = computed(
  () => ({ light: '浅色', dark: '深色', auto: '跟随系统' })[themeMode.value]
);

/** 把当前状态写到 <html data-theme> 和 theme-color，供 CSS 与移动端地址栏使用 */
function applyTheme() {
  const root = document.documentElement;
  if (isDark.value) {
    root.setAttribute('data-theme', 'dark');
  } else {
    root.removeAttribute('data-theme');
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark.value ? THEME_COLOR.dark : THEME_COLOR.light);
}

/** 循环切换：浅色 → 深色 → 跟随系统 */
export function cycleTheme() {
  const next = MODES[(MODES.indexOf(themeMode.value) + 1) % MODES.length];
  themeMode.value = next;
  return next;
}

export function setTheme(mode) {
  if (MODES.includes(mode)) themeMode.value = mode;
}

export function initTheme() {
  applyTheme();
  watch(themeMode, (mode) => {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* 隐私模式下写不进去就算了，本次会话仍然生效 */
    }
    applyTheme();
  });
  media?.addEventListener('change', () => {
    if (themeMode.value === 'auto') applyTheme();
  });
}
