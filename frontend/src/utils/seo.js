/**
 * SEO meta 统一管理（标题 / description / canonical / OG / Twitter）
 *
 * 背景：这些标签原先全部写死在 index.html，文章页打开后分享出去仍是首页卡片，
 * canonical 也固定指向首页 —— 等于向搜索引擎声明"所有文章都是首页"。改成按路由动态写。
 *
 * 约束：本文件不 import 任何模块，只接收显式参数，避免和 router / api 形成循环依赖。
 */

const DEFAULT_SITE = {
  name: '寿冬与秋',
  description: '一个记录技术分享与个人成长的温馨轻快博客。',
  url: 'https://blood-moon-blog.pages.dev',
  logo: 'https://blood-moon-blog.pages.dev/blood-moon-logo-new.png',
  author: '寿冬与秋'
};

let site = { ...DEFAULT_SITE };

/** 文章页数据缓存：设置 / 语言变化导致重算时，仍能还原成文章卡片，而不是退化成通用卡片 */
let articleCache = null;

/**
 * 写入站点信息（由 App.vue 在站点设置加载后调用）
 * @param {{name?:string,description?:string,url?:string,author?:string}} info
 */
export function setSiteInfo(info = {}) {
  const configured = typeof info.url === 'string' ? info.url.trim().replace(/\/+$/, '') : '';
  site = {
    name: info.name || DEFAULT_SITE.name,
    description: info.description || DEFAULT_SITE.description,
    // 后台设置里的域名必须是绝对地址，否则 canonical 会写成相对路径
    url: /^https?:\/\//.test(configured) ? configured : DEFAULT_SITE.url,
    logo: DEFAULT_SITE.logo,
    author: info.author || DEFAULT_SITE.author
  };
}

/* ---------------- 底层读写 ---------------- */

function setMeta(attr, key, content) {
  if (content === null || content === undefined || content === '') {
    removeMeta(attr, key);
    return;
  }
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', String(content));
}

function removeMeta(attr, key) {
  document.head.querySelectorAll(`meta[${attr}="${key}"]`).forEach((el) => el.remove());
}

/** 追加型 meta（article:tag 会有多条，不能用 setMeta 覆盖） */
function addMeta(attr, key, content) {
  if (!content) return;
  const el = document.createElement('meta');
  el.setAttribute(attr, key);
  el.setAttribute('content', String(content));
  document.head.appendChild(el);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function absolute(path) {
  try {
    return new URL(path || '/', site.url + '/').href;
  } catch {
    return site.url + '/';
  }
}

/** 封面可能是相对路径、内联 base64（文章里粘贴的图）或空值 */
function usableImage(image) {
  if (typeof image !== 'string' || !image) return site.logo;
  if (image.startsWith('data:')) return site.logo;
  return absolute(image);
}

/** 摘要裁剪：搜索引擎一般截到 160 字符，避免它自己乱切 */
function clip(text, max) {
  const value = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/** 把 Markdown 粗略转成纯文本，只用于 description 兜底 */
function plainText(markdown) {
  return String(markdown || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`~|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ---------------- 对外接口 ---------------- */

/**
 * 写一整套页面 meta
 * @param {object} options
 * @param {string} [options.title]     页面标题（会拼成「标题 - 站点名」）
 * @param {string} [options.pageTitle] 直接使用的完整标题（首页这种不希望带后缀的）
 * @param {string} [options.description]
 * @param {string} [options.path]      站内路径，canonical / og:url 由它推绝对地址
 * @param {'website'|'article'} [options.type]
 * @param {string} [options.image]
 * @param {string} [options.imageAlt]
 * @param {boolean} [options.noindex]
 * @param {string} [options.keywords]
 */
export function applyPageSeo(options = {}) {
  const {
    title = '',
    pageTitle = '',
    description = '',
    path = '/',
    type = 'website',
    image = '',
    imageAlt = '',
    noindex = false,
    keywords = ''
  } = options;

  const name = site.name;
  const url = absolute(path);
  const desc = clip(description || site.description, 160);
  const fullTitle = pageTitle || (title ? `${title} - ${name}` : name);
  const imageUrl = usableImage(image);

  document.title = fullTitle;
  setMeta('name', 'description', desc);
  setMeta('name', 'author', site.author);
  setMeta('name', 'robots', noindex ? 'noindex,follow' : 'index,follow');
  if (keywords) setMeta('name', 'keywords', keywords);
  setCanonical(url);

  setMeta('property', 'og:type', type);
  setMeta('property', 'og:site_name', name);
  setMeta('property', 'og:title', fullTitle);
  setMeta('property', 'og:description', desc);
  setMeta('property', 'og:url', url);
  setMeta('property', 'og:image', imageUrl);
  setMeta('property', 'og:image:alt', imageAlt || name);
  setMeta('property', 'og:locale', 'zh_CN');

  // 只有站点 logo 知道真实尺寸；文章封面尺寸未知，宁可不上报也不要报错尺寸
  if (imageUrl === site.logo) {
    setMeta('property', 'og:image:width', '512');
    setMeta('property', 'og:image:height', '512');
  } else {
    removeMeta('property', 'og:image:width');
    removeMeta('property', 'og:image:height');
  }

  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', fullTitle);
  setMeta('name', 'twitter:description', desc);
  setMeta('name', 'twitter:image', imageUrl);
  setMeta('name', 'twitter:image:alt', imageAlt || name);

  clearArticleMeta();
}

/** 离开文章页时务必清掉，否则会残留上一篇的发布时间 */
function clearArticleMeta() {
  removeMeta('property', 'article:published_time');
  removeMeta('property', 'article:updated_time');
  removeMeta('property', 'article:section');
  document.head.querySelectorAll('meta[property="article:tag"]').forEach((el) => el.remove());
}

function isoTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

/** 文章页：标题 / 摘要 / 封面 / 时间 / 标签 */
export function applyArticleSeo(article, path) {
  if (!article) return;
  articleCache = { path, article };

  const tags = Array.isArray(article.tags)
    ? article.tags.map((tag) => (typeof tag === 'string' ? tag : tag && tag.name)).filter(Boolean)
    : [];

  applyPageSeo({
    title: article.title,
    description: article.summary || plainText(article.content),
    path,
    type: 'article',
    image: article.cover_image,
    imageAlt: article.title,
    keywords: tags.join(',')
  });

  const published = isoTime(article.created_at);
  const updated = isoTime(article.updated_at || article.created_at);
  if (published) setMeta('property', 'article:published_time', published);
  if (updated) setMeta('property', 'article:updated_time', updated);
  if (article.category_name) setMeta('property', 'article:section', article.category_name);
  tags.slice(0, 6).forEach((tag) => addMeta('property', 'article:tag', tag));
}

/**
 * 路由级默认 meta（文章详情由 applyArticleSeo 覆盖）
 * @param {import('vue-router').RouteLocationNormalized} route
 * @param {{translate?: (text: string) => string}} [helpers] translate 用于中英切换
 */
export function applyRouteSeo(route, helpers = {}) {
  const t = helpers.translate || ((text) => text);
  const path = route.path || '/';
  const name = route.name;

  if (name === 'ArticleDetail') {
    // 文章数据已就绪就沿用（切主题 / 切语言会重新触发，不能退化成通用卡片）
    if (articleCache && articleCache.path === path) {
      applyArticleSeo(articleCache.article, path);
      return;
    }
    applyPageSeo({
      title: t('文章详情'),
      description: t('阅读这篇文章的完整内容。'),
      path,
      type: 'article'
    });
    return;
  }

  articleCache = null;

  // 后台与登录页不参与索引
  if (path.startsWith('/admin') || name === 'Login') {
    applyPageSeo({ title: t(route.meta?.title || '管理后台'), path, noindex: true });
    return;
  }

  switch (name) {
    case 'Home':
      applyPageSeo({
        pageTitle: `${site.name} - ${t('记录技术与成长')}`,
        description: site.description,
        path: '/',
        keywords: '博客,技术分享,前端开发,Vue,Node.js,个人博客'
      });
      break;
    case 'CategoryList':
      applyPageSeo({
        title: t('分类归档'),
        description: t('按分类浏览全部文章。'),
        path
      });
      break;
    case 'TagList':
      applyPageSeo({
        title: t('标签归档'),
        description: t('按标签浏览全部文章。'),
        path
      });
      break;
    case 'Tags':
      applyPageSeo({ title: t('标签云'), description: t('全部标签一览。'), path });
      break;
    case 'Archive': {
      const year = route.query.year;
      applyPageSeo({
        title: year ? `${t('文章归档')} ${year}` : t('文章归档'),
        description: t('按时间顺序浏览全部文章。'),
        path: year ? `/archive?year=${encodeURIComponent(year)}` : '/archive'
      });
      break;
    }
    case 'Search':
      // 搜索结果页不索引，canonical 固定到 /search，避免关键词组合无穷多
      applyPageSeo({
        title: t('搜索结果'),
        description: t('站内搜索结果。'),
        path: '/search',
        noindex: true
      });
      break;
    case 'Links':
      applyPageSeo({ title: t('友情链接'), description: t('本站的友链。'), path });
      break;
    case 'About':
      applyPageSeo({ title: t('关于我'), description: t('关于这个博客和它的作者。'), path });
      break;
    case 'Privacy':
      applyPageSeo({
        title: t('隐私与访问统计'),
        description: t('本站如何统计访问、收集哪些数据。'),
        path
      });
      break;
    case 'NotFound':
      applyPageSeo({ title: t('页面不存在'), path, noindex: true });
      break;
    default:
      applyPageSeo({ title: t(route.meta?.title || ''), path });
  }
}