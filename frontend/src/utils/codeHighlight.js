/**
 * 按需代码高亮（复用 Vditor 已经自托管的 highlight.js 11.7.0）
 *
 * 为什么不用新依赖：仓库里已经有 /vditor/dist/js/highlight.js/highlight.min.js，
 * 再装一份 highlight.js 等于多打包 1MB 重复产物，也违背「不新增依赖」的约束。
 *
 * 为什么不用 import()：那份文件是 UMD 构建，当 ES 模块导入拿不到全局 hljs。
 * 用动态 <script src> 注入更稳，同源脚本也符合现有 CSP（script-src 'self'）。
 */

const HLJS_URL = '/vditor/dist/js/highlight.js/highlight.min.js';

/** 自动判定语言时的候选集：收窄范围，避免 highlightAuto 在中文正文里瞎猜 */
const AUTO_LANGUAGES = [
  'javascript',
  'typescript',
  'json',
  'xml',
  'css',
  'bash',
  'python',
  'java',
  'sql',
  'markdown'
];

/** Markdown 里常见的写法 → highlight.js 的正式语言名 */
const ALIASES = {
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  yml: 'yaml',
  html: 'xml',
  vue: 'xml',
  svg: 'xml',
  py: 'python',
  md: 'markdown',
  gql: 'graphql',
  'c++': 'cpp',
  'c#': 'csharp'
};

let pending = null;

/**
 * 注入同源脚本，只加载一次；失败后允许下次重试
 * @returns {Promise<any|null>}
 */
function loadHljs() {
  if (window.hljs) return Promise.resolve(window.hljs);
  if (pending) return pending;

  pending = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = HLJS_URL;
    script.async = true;
    script.onload = () => resolve(window.hljs || null);
    script.onerror = () => {
      pending = null;
      console.warn('[code] highlight.js 没加载成功，代码块保持纯文本。');
      resolve(null);
    };
    document.head.appendChild(script);
  });

  return pending;
}

/** 从 class="language-xxx" 里取语言名（marked 输出在 code 上，少数在 pre 上） */
function detectLanguage(code) {
  const source = `${code.className || ''} ${code.parentElement?.className || ''}`;
  const match = /language-([\w+#.-]+)/.exec(source);
  if (!match) return '';
  const raw = match[1].toLowerCase();
  return ALIASES[raw] || raw;
}

/**
 * 给容器内的所有代码块上色
 * @param {HTMLElement|null} root 正文容器
 * @returns {Promise<number>} 实际高亮了多少块
 */
export async function highlightCodeBlocks(root) {
  const blocks = root ? Array.from(root.querySelectorAll('pre > code')) : [];
  if (!blocks.length) return 0; // 没代码块就不下载那 1MB 脚本

  const hljs = await loadHljs();
  if (!hljs) return 0;

  let count = 0;

  blocks.forEach((code) => {
    if (code.dataset.highlighted === 'yes') return;

    const language = detectLanguage(code);
    try {
      const result =
        language && hljs.getLanguage(language)
          ? hljs.highlight(code.textContent, { language, ignoreIllegals: true })
          : hljs.highlightAuto(code.textContent, AUTO_LANGUAGES);

      code.innerHTML = result.value;
      code.classList.add('hljs');
      code.dataset.highlighted = 'yes';
      if (!language && result.language) code.dataset.hljsLanguage = result.language;

      // 头部标题栏原来写的是 TEXT，自动识别出语言后顺手改掉
      if (!language && result.language) {
        const label = code.closest('.code-block-wrapper')?.querySelector('.code-block-lang');
        if (label) label.textContent = result.language.toUpperCase();
      }

      count += 1;
    } catch (error) {
      console.warn('[code] 这段代码没高亮成功：', error);
    }
  });

  return count;
}