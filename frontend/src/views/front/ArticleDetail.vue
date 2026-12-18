/** * ArticleDetail.vue - 文章详情页（沉浸式阅读体验） * * 功能： * - 文章正文渲染 * - 右侧 TOC
目录导航（桌面端固定悬浮，移动端折叠下拉） * - 阅读进度条 + 返回顶部（ReadingProgress 组件） * -
文章内图片懒加载（基于 IntersectionObserver 后处理） * - 评论区 */
<template>
  <div class="article-detail">
    <!-- Article + Breadcrumb 结构化数据（SEO） -->
    <component :is="'script'" type="application/ld+json">{{ articleJsonLd }}</component>

    <!-- 阅读进度条 + 返回顶部 -->
    <ReadingProgress />

    <!-- 返回按钮 -->
    <div class="back-bar">
      <button class="back-btn" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        <span>{{ t('返回') }}</span>
      </button>
      <div class="back-bar-spacer"></div>
      <!-- 阅读字号调节 -->
      <div class="reading-tools" :aria-label="t('阅读字号调节')">
        <span class="reading-label">{{ t('字号') }}</span>
        <button class="font-btn" :disabled="fontIndex <= 0" :aria-label="t('减小字号')" @click="changeFontSize(-1)">−</button>
        <span class="font-size-label">{{ articleFontSize }}</span>
        <button class="font-btn" :disabled="fontIndex >= FONT_SIZES.length - 1" :aria-label="t('增大字号')" @click="changeFontSize(1)">+</button>
        <button v-if="fontIndex !== DEFAULT_FONT_INDEX" class="font-reset" @click="resetFontSize">{{ t('重置') }}</button>
      </div>
    </div>

    <!-- 面包屑导航 -->
    <nav v-if="article" class="breadcrumb">
      <router-link to="/" class="breadcrumb-item">{{ t('首页') }}</router-link>
      <span class="breadcrumb-separator">/</span>
      <router-link
        v-if="article.category_slug"
        :to="`/category/${article.category_slug}`"
        class="breadcrumb-item"
      >
        {{ article.category_name }}
      </router-link>
      <span v-if="article.category_slug" class="breadcrumb-separator">/</span>
      <span class="breadcrumb-current">{{ article.title }}</span>
    </nav>

    <!-- 移动端 TOC 下拉 -->
    <div v-if="tocItems.length > 0" class="toc-mobile">
      <button :aria-expanded="tocMobileOpen" aria-controls="article-toc-mobile" class="toc-mobile-toggle" @click="tocMobileOpen = !tocMobileOpen">
        <el-icon><List /></el-icon>
        <span>{{ t('目录') }}</span>
        <el-icon class="toc-chevron" :class="{ open: tocMobileOpen }"><ArrowDown /></el-icon>
      </button>
      <transition name="toc-slide">
        <nav v-if="tocMobileOpen" id="article-toc-mobile" class="toc-mobile-dropdown">
          <a
            v-for="item in tocItems"
            :key="item.id"
            :href="`#${item.id}`"
            class="toc-mobile-item"
            :class="{
              'toc-h2': item.level === 2,
              'toc-h3': item.level === 3,
              active: activeTocId === item.id
            }"
            @click.prevent="scrollToHeading(item.id)"
          >
            {{ item.text }}
          </a>
        </nav>
      </transition>
    </div>

    <!-- 文章正文 -->
    <article v-if="article" class="article-content">
      <header class="article-header reveal">
        <GGBondSticker
          class="article-mascot"
          :mood="articleMood.key"
          size="md"
          :caption="articleMood.label"
        />
        <div class="article-meta">
          <router-link
            v-if="article.category_slug"
            :to="`/category/${article.category_slug}`"
            class="meta-category"
          >
            {{ article.category_name }}
          </router-link>
          <span class="meta-item">
            <el-icon><Clock /></el-icon>
            {{ formatDate(article.created_at) }}
          </span>
          <span class="meta-item">
            <el-icon><View /></el-icon>
            {{ article.view_count }} {{ t('阅读') }}
          </span>
          <span class="meta-item reading-time">
            <el-icon><Timer /></el-icon>
            {{ t('约') }} {{ readingTime }} {{ t('分钟') }}
          </span>
        </div>
        <h1 class="article-title" lang="zh-CN">{{ article.title }}</h1>
        <p v-if="article.summary" class="article-summary">{{ article.summary }}</p>
      </header>

      <figure v-if="article.cover_image && !coverImageError" class="article-cover reveal">
        <img
          :src="article.cover_image"
          :alt="article.title"
          loading="eager"
          fetchpriority="high"
          decoding="async"
          @error="coverImageError = true"
        />
      </figure>

      <!-- Markdown 正文（含 id 锚点的标题） -->
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div ref="articleBodyRef" class="article-body reveal" lang="zh-CN" :style="{ fontSize: articleFontSize + 'px' }" v-html="renderedContent"></div>

      <section v-if="article.tags && article.tags.length > 0" class="article-tags reveal">
        <router-link
          v-for="tag in article.tags"
          :key="tag.id"
          :to="`/tag/${tag.slug}`"
          class="tag-item"
        >
          #{{ tag.name }}
        </router-link>
      </section>

      <section class="share-bar reveal">
        <span class="share-label">{{ t('分享到') }}</span>
        <button class="share-btn wechat" @click="shareWechat">
          <el-icon><ChatDotRound /></el-icon>
          <span>{{ t('微信') }}</span>
        </button>
        <button class="share-btn weibo" @click="shareWeibo">
          <el-icon><Share /></el-icon>
          <span>{{ t('微博') }}</span>
        </button>
        <button class="share-btn copy" @click="copyLink">
          <el-icon><Link /></el-icon>
          <span>{{ t('复制链接') }}</span>
        </button>
        <button class="share-btn md" @click="copyMarkdown">
          <el-icon><Document /></el-icon>
          <span>{{ t('复制 MD') }}</span>
        </button>
        <button class="share-btn print" @click="printArticle">
          <el-icon><Printer /></el-icon>
          <span>{{ t('打印/PDF') }}</span>
        </button>
      </section>

      <section class="interaction-bar reveal">
        <button class="interact-btn like-btn" :aria-pressed="liked" :class="{ active: liked }" @click="handleToggleLike">
          <el-icon><StarFilled v-if="liked" /><Star v-else /></el-icon>
          <span>{{ liked ? t('已点赞') : t('点赞') }}</span>
          <span v-if="likeCount > 0" class="interact-count">{{ likeCount }}</span>
        </button>
      </section>

      <footer class="article-footer reveal">
        <router-link
          v-if="article.prev_article"
          :to="`/article/${article.prev_article.id}`"
          class="nav-card prev"
        >
          <span class="nav-direction"
            ><el-icon><ArrowLeft /></el-icon>{{ t('上一篇') }}</span
          >
          <span class="nav-title">{{ article.prev_article.title }}</span>
        </router-link>
        <div v-else class="nav-card placeholder"></div>

        <router-link
          v-if="article.next_article"
          :to="`/article/${article.next_article.id}`"
          class="nav-card next"
        >
          <span class="nav-direction"
            >{{ t('下一篇') }}<el-icon><ArrowRight /></el-icon
          ></span>
          <span class="nav-title">{{ article.next_article.title }}</span>
        </router-link>
        <div v-else class="nav-card placeholder"></div>
      </footer>
    </article>

    <!-- 桌面端 TOC 侧边栏 -->
    <aside v-if="tocItems.length > 0" class="toc-sidebar">
      <div class="toc-sidebar-inner">
        <h4 class="toc-title">{{ t('目录') }}</h4>
        <nav class="toc-nav">
          <a
            v-for="item in tocItems"
            :key="item.id"
            :href="`#${item.id}`"
            class="toc-link"
            :class="{
              'toc-h2': item.level === 2,
              'toc-h3': item.level === 3,
              active: activeTocId === item.id
            }"
            @click.prevent="scrollToHeading(item.id)"
          >
            {{ item.text }}
          </a>
        </nav>
      </div>
    </aside>

    <!-- 相关文章推荐 -->
    <section v-if="relatedArticles.length > 0" class="related-section reveal">
      <h3 class="related-title">{{ t('相关推荐') }}</h3>
      <div class="related-grid">
        <router-link
          v-for="related in relatedArticles"
          :key="related.id"
          :to="`/article/${related.id}`"
          class="related-card"
        >
          <div class="related-cover">
            <img
              v-if="related.cover_image"
              :src="related.cover_image"
              :alt="related.title"
              loading="lazy"
            />
            <div v-else class="cover-placeholder">
              <el-icon><Document /></el-icon>
            </div>
          </div>
          <div class="related-content">
            <h4 class="related-card-title">{{ related.title }}</h4>
            <p class="related-excerpt">{{ related.summary || t('暂无摘要') }}</p>
            <span class="related-meta">
              <el-icon><View /></el-icon>
              {{ related.view_count || 0 }} {{ t('阅读') }}
            </span>
          </div>
        </router-link>
      </div>
    </section>

    <!-- 评论区 -->
    <CommentSection v-if="article" :article-id="route.params.id" />

    <!-- 错误状态 -->
    <div v-if="!loading && !article" class="error-state">
      <GGBondSticker mood="leaving" size="lg" caption="这篇好像先走了" />
      <p class="error-text">{{ t('文章不存在或已被删除') }}</p>
      <button class="back-home-btn" @click="goHome">{{ t('返回首页') }}</button>
    </div>

    <Teleport to="body">
      <dialog ref="previewDialog" class="image-lightbox" :aria-label="t('图片预览')" @click.self="closePreview" @close="restoreImageFocus">
        <img v-if="previewImage" :src="previewImage" :alt="previewAlt" class="lightbox-img" />
        <button class="lightbox-close" :aria-label="t('关闭图片预览')" autofocus @click="closePreview">✕</button>
      </dialog>
    </Teleport>
  </div>
</template>

<script setup>
import { t } from '@/utils/locale';
import { scrollBehavior } from '@/utils/motion';
import { ref, shallowRef, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { formatDate } from '@/utils/format';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  View,
  ChatDotRound,
  Share,
  Link,
  List,
  ArrowDown,
  Star,
  StarFilled,
  Document,
  Timer,
  Printer
} from '@element-plus/icons-vue';
import { getArticleDetail, getRelatedArticles } from '../../api/articles';
import { toggleLike, getLikeStatus, getLikeCount } from '../../api/likes';
import { useUserStore } from '../../stores/user';
import CommentSection from '../../components/front/CommentSection.vue';
import ReadingProgress from '../../components/front/ReadingProgress.vue';
import GGBondSticker from '../../components/common/GGBondSticker.vue';
import { getGGBondMood } from '@/utils/ggbond';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

/** 文章数据（使用 shallowRef 避免对大对象做深度响应式代理，防止栈溢出） */
const article = shallowRef(null);
const loading = ref(true);
const coverImageError = ref(false);
const articleBodyRef = ref(null);
const articleMood = computed(() => getGGBondMood(Number(article.value?.id) || 0));

// ---- 图片灯箱 ----
const previewImage = ref('');
const previewDialog = ref(null);
const previewAlt = ref('');
let previewTrigger = null;

/**
 * 初始化图片点击事件
 * 为文章内容中的所有图片添加点击放大功能
 */
function initImageLightbox() {
  if (typeof previewDialog.value?.showModal !== 'function') return;
  articleBodyRef.value?.querySelectorAll('img').forEach((img) => {
    // Keep linked images as links; only enhance standalone images.
    if (img.closest('a, button')) return;
    img.style.cursor = 'zoom-in';
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', `${t('放大图片：')}${img.alt || '文章插图'}`);
    const open = async () => {
      previewTrigger = img;
      previewImage.value = img.src;
      previewAlt.value = img.alt || '文章插图';
      await nextTick();
      previewDialog.value?.showModal();
    };
    img.addEventListener('click', open);
    img.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
    });
  });
}

/**
 * 初始化代码块增强功能
 * 为代码块添加语言标注和一键复制按钮
 */
function initCodeBlocks() {
  const codeBlocks = articleBodyRef.value?.querySelectorAll('pre');
  if (!codeBlocks || codeBlocks.length === 0) return;

  codeBlocks.forEach((pre) => {
    const code = pre.querySelector('code');
    if (!code) return;

    // 获取语言类型（从 class 属性中提取，如 language-javascript）
    const langClass = code.className.match(/language-(\w+)/);
    const language = langClass ? langClass[1].toUpperCase() : 'TEXT';

    // 创建代码块容器
    const wrapper = document.createElement('div');
    wrapper.className = 'code-block-wrapper';

    // 创建头部（语言标注 + 复制按钮）
    const header = document.createElement('div');
    header.className = 'code-block-header';

    const langLabel = document.createElement('span');
    langLabel.className = 'code-block-lang';
    langLabel.textContent = language;

    const copyBtn = document.createElement('button');
    copyBtn.className = 'code-copy-btn';
    copyBtn.textContent = '复制';
    copyBtn.addEventListener('click', () => {
      const text = code.textContent;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          copyBtn.textContent = '已复制';
          copyBtn.classList.add('copied');
          setTimeout(() => {
            copyBtn.textContent = '复制';
            copyBtn.classList.remove('copied');
          }, 2000);
        });
      } else {
        // 降级方案
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        copyBtn.textContent = '已复制';
        copyBtn.classList.add('copied');
        setTimeout(() => {
          copyBtn.textContent = '复制';
          copyBtn.classList.remove('copied');
        }, 2000);
      }
    });

    header.appendChild(langLabel);
    header.appendChild(copyBtn);

    // 包装 pre 元素
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.appendChild(header);
    wrapper.appendChild(pre);
  });
}

/**
 * 关闭图片预览
 */
function closePreview() { previewDialog.value?.close(); }
function restoreImageFocus() {
  previewImage.value = '';
  previewTrigger?.focus();
  previewTrigger = null;
}

// ---- 点赞 ----
const liked = ref(false);
const likeCount = ref(0);
const relatedArticles = ref([]);

/**
 * 加载相关文章
 * @param {number} articleId - 文章ID
 */
async function loadRelatedArticles(articleId) {
  try {
    const res = await getRelatedArticles(articleId, 5);
    relatedArticles.value = res.data.data || [];
  } catch (e) {
    console.error('加载相关文章失败：', e);
    relatedArticles.value = [];
  }
}

async function handleToggleLike() {
  if (!userStore.token) {
    ElMessage.warning('请先登录');
    return;
  }
  try {
    await toggleLike(article.value.id);
    liked.value = !liked.value;
    likeCount.value += liked.value ? 1 : -1;
    ElMessage.success(liked.value ? '已点赞' : '已取消点赞');
  } catch {
    ElMessage.error('操作失败');
  }
}

async function fetchInteractionStatus() {
  if (!userStore.token || !article.value) return;
  try {
    const [likeRes, countRes] = await Promise.all([
      getLikeStatus(article.value.id).catch(() => ({ data: { liked: false } })),
      getLikeCount(article.value.id).catch(() => ({ data: { count: 0 } }))
    ]);
    liked.value = likeRes.data?.liked || false;
    likeCount.value = countRes.data?.count || 0;
  } catch {
    // 静默失败
  }
}

// ---- TOC 相关 ----
const tocMobileOpen = ref(false);
const activeTocId = ref('');

/** 从 Markdown 原文提取 h2/h3 标题并生成唯一 id */
const tocItems = computed(() => {
  if (!article.value || !article.value.content) return [];
  const headings = [];
  const lines = article.value.content.split('\n');
  let h2Index = 0;
  let h3Index = 0;

  for (const line of lines) {
    const h2Match = line.match(/^##\s+(.+)/);
    const h3Match = line.match(/^###\s+(.+)/);
    if (h2Match) {
      h2Index++;
      h3Index = 0;
      const text = h2Match[1].trim();
      headings.push({ id: `heading-${h2Index}-0`, text, level: 2 });
    } else if (h3Match) {
      h3Index++;
      const text = h3Match[1].trim();
      headings.push({ id: `heading-${h2Index}-${h3Index}`, text, level: 3 });
    }
  }
  return headings;
});

// ---- Reveal 动画 Observer ----
let revealObserver = null;

/**
 * 计算阅读时间（按中文约 500 字/分钟，英文约 200 词/分钟）
 * @returns {number} 预估阅读时间（分钟）
 */
const readingTime = computed(() => {
  if (!article.value || !article.value.content) return 1;
  const text = article.value.content.replace(/<[^>]+>/g, ''); // 去除 HTML 标签
  const charCount = text.length;
  // 平均阅读速度：约 400 字/分钟
  const minutes = Math.ceil(charCount / 400);
  return Math.max(1, minutes);
});

/**
 * 渲染 Markdown 为 HTML
 * 1. 预处理：将 data: URL（base64 图片/视频）替换为合法 HTTPS 占位符
 *    - 防止 marked 正则栈溢出（base64 超长行导致）
 *    - 防止 DOMPurify 移除 data: URL
 * 2. 解析 Markdown
 * 3. DOMPurify 消毒（配置允许 data: URL、video 标签、占位符 URL）
 * 4. 还原占位符为真正的 data: URL
 */
const PLACEHOLDER_BASE = 'https://cdn-purge.local/placeholder';
const renderedContent = computed(() => {
  if (!article.value || !article.value.content) return '';

  // 提取所有 data: URL，替换为合法 HTTPS 占位符
  // 仅允许无害媒体类型（图片/音频/视频），其余类型（text/html、text/javascript、
  // image/svg+xml 等可执行/可注入类型）一律丢弃，防止还原时绕过 DOMPurify 白名单
  const SAFE_DATA_URL_RE = /^data:(image\/(?:png|jpe?g|gif|webp|bmp|avif)|audio\/[\w.+-]+|video\/[\w.+-]+);/i;
  const dataUrls = [];
  let content = article.value.content.replace(/data:[^\s"'<>)]+/g, (match) => {
    if (!SAFE_DATA_URL_RE.test(match)) return '';
    const idx = dataUrls.length;
    dataUrls.push(match);
    return `${PLACEHOLDER_BASE}/${idx}`;
  });

  // marked 解析 Markdown（此时无 data: URL，不会栈溢出）
  const rawHtml = marked(content);

  // DOMPurify 消毒：配置允许 data: URL、video 标签、占位符 URL
  let html = DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ['audio', 'video', 'source'],
    ADD_ATTR: ['controls', 'autoplay', 'loop', 'muted', 'playsinline', 'poster', 'preload'],
    ALLOWED_URI_REGEXP:
      /^(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|data):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$)/i
  });

  // 还原占位符为真正的 data: URL
  html = html.replace(
    new RegExp(`${PLACEHOLDER_BASE.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}/(\\d+)`, 'g'),
    (match, idx) => dataUrls[parseInt(idx)] || ''
  );

  // 给 h2/h3 加上 id 锚点
  let h2Count = 0;
  let h3Count = 0;
  html = html.replace(/<(h[23])>(.*?)<\/\1>/gi, (match, tag, text) => {
    let id;
    if (tag === 'h2') {
      h2Count++;
      h3Count = 0;
      id = `heading-${h2Count}-0`;
    } else {
      h3Count++;
      id = `heading-${h2Count}-${h3Count}`;
    }
    return `<${tag} id="${id}">${text}</${tag}>`;
  });

  // 文章内图片懒加载 + 解码优化（正文图片延迟加载，减少首屏带宽）
  html = html.replace(/<img\b(?![^>]*\bloading=)[^>]*>/gi, (tag) =>
    tag.replace(/^<img/i, '<img loading="lazy" decoding="async"')
  );

  return html;
});

/** 文章结构化数据（Article + BreadcrumbList JSON-LD，SEO） */
const articleJsonLd = computed(() => {
  if (!article.value) return '';
  const a = article.value;
  const origin = window.location.origin;
  const url = origin + '/article/' + a.id;
  const breadcrumb = [{ '@type': 'ListItem', position: 1, name: '首页', item: origin + '/' }];
  if (a.category_slug) {
    breadcrumb.push({
      '@type': 'ListItem',
      position: 2,
      name: a.category_name || '分类',
      item: origin + '/category/' + a.category_slug
    });
  }
  breadcrumb.push({
    '@type': 'ListItem',
    position: breadcrumb.length + 1,
    name: a.title,
    item: url
  });
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: a.title,
        description: a.summary || '',
        image: a.cover_image || '',
        datePublished: a.created_at,
        dateModified: a.updated_at || a.created_at,
        author: { '@type': 'Person', name: a.author_name || '寿冬与秋' },
        mainEntityOfPage: { '@type': 'WebPage', '@id': url }
      },
      { '@type': 'BreadcrumbList', itemListElement: breadcrumb }
    ]
  });
});

/** 更新页面标题与描述（SEO） */
function updateSeo() {
  if (!article.value) return;
  document.title = article.value.title + ' - 寿冬与秋';
  let desc = document.querySelector('meta[name="description"]');
  if (!desc) {
    desc = document.createElement('meta');
    desc.name = 'description';
    document.head.appendChild(desc);
  }
  desc.content = article.value.summary || ('寿冬与秋 - ' + article.value.title);
}

/** 阅读字号调节（A- / A+，记忆用户偏好） */
const FONT_SIZES = [15, 16, 17, 19, 21];
const DEFAULT_FONT_INDEX = 2;
const fontIndex = ref(parseInt(localStorage.getItem('article-font-index') || String(DEFAULT_FONT_INDEX), 10));
const articleFontSize = computed(() => FONT_SIZES[Math.min(Math.max(fontIndex.value, 0), FONT_SIZES.length - 1)]);

function changeFontSize(delta) {
  fontIndex.value = Math.min(Math.max(fontIndex.value + delta, 0), FONT_SIZES.length - 1);
  localStorage.setItem('article-font-index', String(fontIndex.value));
}

function resetFontSize() {
  fontIndex.value = DEFAULT_FONT_INDEX;
  localStorage.setItem('article-font-index', String(DEFAULT_FONT_INDEX));
}


/** 复制文章 Markdown 源码 */
async function copyMarkdown() {
  if (!article.value || !article.value.content) return;
  try {
    await navigator.clipboard.writeText(article.value.content);
    ElMessage.success('Markdown 已复制到剪贴板');
  } catch (e) {
    console.error('复制 Markdown 失败:', e);
    ElMessage.error('复制失败，请手动选择复制');
  }
}

/** 打印 / 导出 PDF（浏览器打印对话框另存为 PDF） */
function printArticle() {
  window.print();
}

async function loadArticle() {
  loading.value = true;
  coverImageError.value = false;
  try {
    const id = route.params.id;
    const { data } = await getArticleDetail(id);
    article.value = data;
    updateSeo();
    await nextTick();
    initRevealObserver();
    initImageLightbox();
    initCodeBlocks();
    updateActiveToc();
    fetchInteractionStatus();
    // 加载相关文章
    loadRelatedArticles(id);
  } catch (e) {
    console.error('加载文章失败:', e);
    article.value = null;
  } finally {
    loading.value = false;
  }
}

function initRevealObserver() {
  if (revealObserver) revealObserver.disconnect();
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.article-detail .reveal').forEach(el => el.classList.add('visible'));
    return;
  }
  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.05, rootMargin: '0px 0px -40px 0px' }
  );
  document.querySelectorAll('.article-detail .reveal').forEach((el) => revealObserver.observe(el));
}

// ---- TOC 滚动监听 ----
function updateActiveToc() {
  const headingElements = articleBodyRef.value?.querySelectorAll('h2[id], h3[id]');
  if (!headingElements || headingElements.length === 0) return;

  const scrollTop = window.scrollY + 120; // 偏移量

  let currentId = '';
  headingElements.forEach((el) => {
    if (el.offsetTop <= scrollTop) {
      currentId = el.id;
    }
  });
  activeTocId.value = currentId;
}

function scrollToHeading(id) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    tocMobileOpen.value = false;
  }
}

let scrollTicking = false;
function handleScroll() {
  if (!scrollTicking) {
    requestAnimationFrame(() => {
      updateActiveToc();
      scrollTicking = false;
    });
    scrollTicking = true;
  }
}

function goBack() {
  router.back();
}
function goHome() {
  router.push('/');
}

function getArticleUrl() {
  return window.location.href;
}
function getArticleTitle() {
  return article.value?.title || '';
}

function copyToClipboard(text) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text);
  } else {
    const input = document.createElement('input');
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
  }
}

function shareWechat() {
  copyToClipboard(getArticleUrl());
  ElMessage.success('链接已复制，快去微信粘贴分享吧');
}

function shareWeibo() {
  const url = encodeURIComponent(getArticleUrl());
  const title = encodeURIComponent(getArticleTitle());
  window.open(`https://service.weibo.com/share/share.php?url=${url}&title=${title}`, '_blank');
}

function copyLink() {
  copyToClipboard(getArticleUrl());
  ElMessage.success('链接已复制到剪贴板');
}

watch(
  () => route.params.id,
  (newId, oldId) => {
    if (newId && newId !== oldId) {
      loadArticle();
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    }
  }
);

onMounted(() => {
  loadArticle();
  window.addEventListener('scroll', handleScroll, { passive: true });
});

onUnmounted(() => {
  if (revealObserver) revealObserver.disconnect();
  window.removeEventListener('scroll', handleScroll);
});
</script>

<style scoped>
/* ========== 整体布局 ========== */
.article-detail {
  position: relative;
  max-width: 720px;
  margin: 0 auto;
  padding: 32px 32px 96px;
}

/* ========== 返回按钮 ========== */
.back-bar {
  margin-bottom: 32px;
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: 20px;
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
  transition:
    color 0.25s,
    border-color 0.25s,
    background 0.25s,
    transform 0.25s;
}

.back-btn:hover {
  color: var(--primary);
  border-color: var(--primary);
  background: var(--primary-bg);
  transform: translateX(-3px);
}

/* ========== 移动端 TOC 下拉 ========== */
.toc-mobile {
  display: none;
  margin-bottom: 20px;
}

.toc-mobile-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 16px;
  background: var(--bg-body);
  border: 1px solid var(--border);
  border-radius: 8px;
  color: var(--text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.toc-mobile-toggle:hover {
  border-color: var(--primary);
}

.toc-chevron {
  margin-left: auto;
  transition: transform 0.25s;
}
.toc-chevron.open {
  transform: rotate(180deg);
}

.toc-mobile-dropdown {
  margin-top: 8px;
  padding: 12px 16px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 8px;
  max-height: 320px;
  overflow-y: auto;
}

.toc-mobile-item {
  display: block;
  padding: 6px 0;
  font-size: 13px;
  color: var(--text-secondary);
  text-decoration: none;
  border-left: 2px solid transparent;
  padding-left: 12px;
  transition:
    color 0.2s,
    border-color 0.2s;
}

.toc-mobile-item.toc-h3 {
  padding-left: 24px;
  font-size: 12px;
}

.toc-mobile-item:hover,
.toc-mobile-item.active {
  color: var(--primary);
  border-left-color: var(--primary);
}

/* ========== 桌面端 TOC 侧边栏 ========== */
.toc-sidebar {
  position: fixed;
  right: max(32px, calc((100vw - 1200px) / 2));
  top: 120px;
  width: 200px;
  z-index: 50;
  display: block;
}

.toc-sidebar-inner {
  padding: 20px 0;
  border-left: 1px solid var(--border);
  padding-left: 20px;
}

.toc-title {
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.toc-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: calc(100vh - 250px);
  overflow-y: auto;
}

.toc-link {
  display: block;
  padding: 5px 12px;
  font-size: 13px;
  color: var(--text-secondary);
  text-decoration: none;
  border-left: 2px solid transparent;
  margin-left: -21px;
  padding-left: 19px;
  transition:
    color 0.2s,
    border-color 0.2s,
    background 0.2s;
  border-radius: 0 4px 4px 0;
  line-height: 1.4;
}

.toc-link.toc-h3 {
  padding-left: 31px;
  font-size: 12px;
}

.toc-link:hover {
  color: var(--link);
  background: var(--primary-bg);
}

.toc-link.active {
  color: var(--link);
  border-left-color: var(--primary);
  background: var(--primary-bg);
  font-weight: 600;
}

/* ========== 文章头部 ========== */
.article-header {
  position: relative;
  margin-bottom: 40px;
  padding-bottom: 32px;
  border-bottom: 1px solid var(--border);
}

.article-mascot {
  position: absolute;
  top: -16px;
  right: 0;
}

.article-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 20px;
  font-size: 13px;
  color: var(--text-tertiary);
}

.meta-category {
  padding: 4px 12px;
  font-weight: 600;
  color: var(--primary);
  background: var(--primary-bg);
  border-radius: 12px;
  text-decoration: none;
  transition: background 0.25s;
}
.meta-category:hover {
  background: rgba(79, 143, 220, 0.2);
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.article-title {
  margin: 0 0 18px;
  font-family: var(--font-display);
  font-size: clamp(30px, 4.2vw, 42px);
  font-weight: 800;
  color: var(--text-primary);
  line-height: 1.18;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.article-summary {
  margin: 0;
  padding-left: 18px;
  font-size: var(--fs-body, 17px);
  color: var(--text-secondary);
  line-height: var(--lh-normal, 1.75);
  border-left: 3px solid var(--accent);
}

/* ========== 封面图 ========== */
.article-cover {
  margin: 0 0 40px;
  border-radius: 14px;
  overflow: hidden;
}
.article-cover img {
  width: 100%;
  height: auto;
  display: block;
  max-height: 480px;
  object-fit: cover;
}

/* ========== Markdown 正文 ========== */
/* ========== Markdown 正文 ========== */
.article-body {
  counter-reset: h2;
  font-size: var(--fs-body, 17px);
  line-height: 1.95;
  color: var(--text-body);
  letter-spacing: 0.004em;
}

/* h2 前加编辑式编号 + 月光短线 */
.article-body :deep(h2) {
  counter-increment: h2;
  margin: 52px 0 18px;
  font-size: var(--fs-xl, 26px);
  font-weight: 800;
  line-height: 1.35;
  letter-spacing: -0.01em;
  color: var(--text-primary);
  scroll-margin-top: 100px;
}
.article-body :deep(h2)::before {
  content: counter(h2, decimal-leading-zero);
  display: block;
  margin-bottom: 10px;
  font-size: var(--fs-xs, 12px);
  font-weight: 800;
  letter-spacing: 0.16em;
  color: var(--primary);
}
.article-body :deep(h2)::after {
  content: '';
  display: block;
  width: 44px;
  height: 3px;
  margin-top: 14px;
  background: var(--accent);
  border-radius: 2px;
}

.article-body :deep(h1) {
  margin: 48px 0 24px;
  padding-bottom: 12px;
  font-size: var(--fs-2xl, 30px);
  font-weight: 800;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border);
}

.article-body :deep(h3) {
  margin: 34px 0 12px;
  font-size: var(--fs-lg, 20px);
  font-weight: 700;
  line-height: 1.45;
  color: var(--text-primary);
  scroll-margin-top: 100px;
}
.article-body :deep(h4) {
  margin: 26px 0 10px;
  font-size: var(--fs-body, 17px);
  font-weight: 700;
  color: var(--text-primary);
}

.article-body :deep(p) {
  margin: 0 0 1.15em;
  overflow-wrap: break-word;
}

.article-body :deep(strong) {
  font-weight: 700;
  color: var(--text-primary);
}

.article-body :deep(hr) {
  margin: 44px 0;
  border: 0;
  border-top: 1px solid var(--border);
}

.article-body :deep(ul),
.article-body :deep(ol) {
  margin: 0 0 1.2em;
  padding-left: 1.4em;
}
.article-body :deep(li) {
  margin: 0.4em 0;
}
.article-body :deep(li::marker) {
  color: var(--primary);
}

/* 行内代码 */
.article-body :deep(code) {
  padding: 2px 6px;
  font-family: var(--font-mono);
  font-size: 0.88em;
  color: var(--code-color);
  background: var(--code-bg);
  border-radius: 6px;
}

/* 代码块：明暗主题下都是同一块深色屏幕，与正文天然分层 */
.article-body :deep(.code-block-wrapper) {
  position: relative;
  margin: 28px 0;
  overflow: hidden;
  background: var(--code-surface);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 14px;
}

.article-body :deep(.code-block-header) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 16px;
  background: rgba(255, 255, 255, 0.04);
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
}

.article-body :deep(.code-block-lang) {
  font-size: var(--fs-2xs, 11px);
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(233, 229, 218, 0.55);
}

.article-body :deep(.code-copy-btn) {
  padding: 4px 12px;
  font-size: var(--fs-2xs, 11px);
  color: rgba(233, 229, 218, 0.75);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 6px;
  cursor: pointer;
  transition:
    color 0.2s var(--ease-out),
    background 0.2s var(--ease-out),
    border-color 0.2s var(--ease-out);
}
.article-body :deep(.code-copy-btn:hover) {
  color: #fff;
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.2);
}
.article-body :deep(.code-copy-btn.copied) {
  color: var(--accent-mint);
  background: rgba(120, 200, 160, 0.16);
  border-color: rgba(120, 200, 160, 0.35);
}

.article-body :deep(pre) {
  margin: 0;
  padding: 20px 22px;
  overflow-x: auto;
  font-size: 14px;
  line-height: 1.7;
  color: var(--code-ink, #dbe4f0);
  background: var(--code-surface);
}
.article-body :deep(pre code) {
  padding: 0;
  font-size: inherit;
  color: inherit;
  background: transparent;
  border-radius: 0;
}

/* 引用：去掉浅蓝方块，改一条月光色竖线 */
.article-body :deep(blockquote) {
  margin: 28px 0;
  padding: 2px 0 2px 22px;
  font-size: 0.98em;
  color: var(--text-secondary);
  background: transparent;
  border-left: 3px solid var(--accent);
  border-radius: 0;
}
.article-body :deep(blockquote p:last-child) {
  margin-bottom: 0;
}

.article-body :deep(a) {
  color: var(--link);
  text-decoration: underline;
  text-decoration-color: var(--border);
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  transition:
    color 0.2s var(--ease-out),
    text-decoration-color 0.2s var(--ease-out);
}
.article-body :deep(a:hover) {
  color: var(--link-hover);
  text-decoration-color: currentColor;
}

.article-body :deep(img) {
  display: block;
  width: auto;
  max-width: 100%;
  max-height: min(72vh, 760px);
  margin: 24px 0;
  object-fit: contain;
  background: var(--bg-hover);
  border-radius: 12px;
}

.article-body :deep(video) {
  display: block;
  width: 100%;
  max-width: 100%;
  max-height: min(72vh, 760px);
  margin: 24px 0;
  object-fit: contain;
  border-radius: 12px;
}

.article-body :deep(audio) {
  width: min(100%, 620px);
  margin: 16px 0;
}

.article-body :deep(table) {
  display: block;
  max-width: 100%;
  margin: 28px 0;
  overflow-x: auto;
  border-collapse: collapse;
  font-size: 0.95em;
}
.article-body :deep(th),
.article-body :deep(td) {
  padding: 10px 16px;
  text-align: left;
  border: 1px solid var(--border);
}
.article-body :deep(th) {
  font-weight: 700;
  color: var(--text-primary);
  background: var(--bg-hover);
}
/* ========== 标签 ========== */
.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 48px;
  padding-top: 28px;
  border-top: 1px solid var(--border);
}

.tag-item {
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 500;
  color: var(--primary);
  background: var(--primary-bg);
  border-radius: 16px;
  text-decoration: none;
  transition:
    background 0.25s,
    transform 0.25s;
}
.tag-item:hover {
  background: var(--primary);
  color: #fff;
  transform: translateY(-2px);
}

/* ========== 分享栏 ========== */
.share-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 40px;
  padding-top: 28px;
  border-top: 1px solid var(--border);
}

.share-label {
  font-size: 13px;
  color: var(--text-tertiary);
  margin-right: 4px;
}

.share-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 500;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: var(--bg-hover);
  color: var(--text-secondary);
  cursor: pointer;
  transition:
    color 0.25s,
    border-color 0.25s,
    background 0.25s,
    transform 0.25s;
}
.share-btn:hover {
  transform: translateY(-2px);
}
.share-btn.wechat:hover {
  color: #07c160;
  border-color: #07c160;
  background: rgba(7, 193, 96, 0.06);
}
.share-btn.weibo:hover {
  color: #e6162d;
  border-color: #e6162d;
  background: rgba(230, 22, 45, 0.06);
}
.share-btn.copy:hover {
  color: var(--primary);
  border-color: var(--primary);
  background: var(--primary-bg);
}

/* ========== 点赞/收藏栏 ========== */
.interaction-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 28px;
  padding-top: 24px;
  justify-content: center;
}

.interact-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 24px;
  font-size: 14px;
  font-weight: 500;
  border: 1px solid var(--border);
  border-radius: 24px;
  background: var(--bg-hover);
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.25s;
}

.interact-btn:hover {
  transform: translateY(-2px);
}

.interact-btn.like-btn:hover,
.interact-btn.like-btn.active {
  color: #f59e0b;
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.08);
}

.interact-btn.fav-btn:hover,
.interact-btn.fav-btn.active {
  color: #ef4444;
  border-color: #ef4444;
  background: rgba(239, 68, 68, 0.08);
}

.interact-count {
  font-size: 12px;
  opacity: 0.7;
}

/* ========== 上一篇 / 下一篇 ========== */
.article-footer {
  display: flex;
  gap: 24px;
  margin-top: 48px;
  padding-top: 28px;
  border-top: 1px solid var(--border);
}

.nav-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 20px;
  background: var(--bg-body);
  border-radius: 12px;
  text-decoration: none;
  color: var(--text-secondary);
  transition:
    background 0.25s,
    color 0.25s,
    transform 0.25s;
  min-width: 0;
}
.nav-card:hover {
  background: var(--primary-bg);
  color: var(--primary);
  transform: translateY(-3px);
}
.nav-card.placeholder {
  background: transparent;
  pointer-events: none;
}

.nav-direction {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--text-tertiary);
  text-transform: uppercase;
}
.nav-card.next {
  text-align: right;
  align-items: flex-end;
}
.nav-card.next .nav-direction {
  flex-direction: row-reverse;
}

.nav-title {
  font-size: 15px;
  font-weight: 600;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.5;
}

/* ========== 错误状态 ========== */
.error-state {
  text-align: center;
  padding: 80px 20px;
}
.error-text {
  margin: 22px 0 24px;
  font-size: 16px;
  color: var(--text-secondary);
}
.back-home-btn {
  padding: 10px 24px;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  background: var(--primary);
  border: none;
  border-radius: 20px;
  cursor: pointer;
  transition:
    background 0.25s,
    transform 0.25s;
}
.back-home-btn:hover {
  background: var(--primary-dark);
  transform: translateY(-2px);
}

/* ========== 滚动揭示 ========== */
.reveal {
  opacity: 0;
  transform: translateY(24px);
  transition:
    opacity 0.7s,
    transform 0.7s;
}
.reveal.visible {
  opacity: 1;
  transform: translateY(0);
}

/* TOC 下拉过渡 */
.toc-slide-enter-active,
.toc-slide-leave-active {
  transition:
    max-height 0.3s ease,
    opacity 0.3s ease,
    padding 0.3s ease;
  overflow: hidden;
}
.toc-slide-enter-from,
.toc-slide-leave-to {
  max-height: 0;
  opacity: 0;
  padding-top: 0;
  padding-bottom: 0;
}
.toc-slide-enter-to,
.toc-slide-leave-from {
  max-height: 400px;
  opacity: 1;
}

/* ========== 响应式 ========== */
@media (max-width: 1200px) {
  .toc-sidebar {
    display: none;
  }
}

@media (max-width: 768px) {
  .article-detail {
    padding: 24px 20px 64px;
  }
  .article-header {
    margin-bottom: 32px;
    padding-bottom: 24px;
  }
  .article-footer {
    flex-direction: column;
    gap: 16px;
  }
  .nav-card.next {
    text-align: left;
    align-items: flex-start;
  }
  .nav-card.next .nav-direction {
    flex-direction: row;
  }
  .share-bar {
    flex-wrap: wrap;
    gap: 8px;
  }
  .share-btn {
    padding: 6px 12px;
    font-size: 12px;
  }
  .toc-mobile {
    display: block;
  }
}

/* ========== 打印 / PDF 导出 ========== */
@media print {
  .back-bar,
  .breadcrumb,
  .toc-mobile,
  .toc-sidebar,
  .reading-tools,
  .share-bar,
  .interaction-bar,
  .article-tags,
  .article-footer,
  .comment-section,
  .related-section,
  .back-to-top,
  .reading-progress,
  .version-update-tip {
    display: none !important;
  }
  body {
    background: #fff !important;
  }
  .article-detail {
    max-width: 100% !important;
    padding: 0 !important;
  }
  .article-body {
    color: #1f2937 !important;
    font-size: 14px !important;
    line-height: 1.7 !important;
  }
  .article-body :deep(.code-block-wrapper),
  .article-body :deep(pre) {
    background: #f5f5f5 !important;
    color: #1f2937 !important;
  }
  .article-body :deep(code) {
    background: #f1f5f9 !important;
    color: #b91c1c !important;
  }
  .article-body :deep(a) {
    color: #b91c1c !important;
  }
  .article-cover img {
    max-height: 320px !important;
    object-fit: cover;
  }
}</style>

<style scoped>
/* ========== 相关文章推荐 ========== */
.related-section {
  max-width: 900px;
  margin: 48px auto;
  padding: 32px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 12px;
}

.related-title {
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 24px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-light);
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
}

.related-card {
  display: flex;
  flex-direction: column;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 8px;
  overflow: hidden;
  text-decoration: none;
  color: inherit;
  transition:
    transform 0.3s ease,
    box-shadow 0.3s ease,
    border-color 0.3s ease;
}

.related-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 32px rgba(79, 143, 220, 0.12);
  border-color: rgba(79, 143, 220, 0.25);
}

.related-cover {
  width: 100%;
  height: 120px;
  overflow: hidden;
}

.related-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.related-card:hover .related-cover img {
  transform: scale(1.05);
}

.related-cover .cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  color: rgba(255, 255, 255, 0.2);
}

.related-content {
  padding: 12px;
}

.related-card-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.related-excerpt {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.5;
  margin: 0 0 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.related-meta {
  font-size: 12px;
  color: var(--text-tertiary);
  display: flex;
  align-items: center;
  gap: 4px;
}

@media (max-width: 768px) {
  .related-section {
    margin: 32px 16px;
    padding: 20px;
  }
  .related-grid {
    grid-template-columns: 1fr;
  }
}

/* ========== 面包屑导航 ========== */
.breadcrumb {
  max-width: 900px;
  margin: 0 auto 24px;
  padding: 0 24px;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.breadcrumb-item {
  color: var(--text-secondary);
  text-decoration: none;
  transition: color 0.2s ease;
}

.breadcrumb-item:hover {
  color: var(--primary);
}

.breadcrumb-separator {
  color: var(--text-tertiary);
}

.breadcrumb-current {
  color: var(--text-primary);
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .breadcrumb {
    padding: 0 16px;
    font-size: 12px;
  }
  .breadcrumb-current {
    max-width: 120px;
  }
}

/* ========== 图片灯箱 ========== */
.image-lightbox:not([open]) { display: none; }
.image-lightbox {
  width: 100vw;
  height: 100vh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  cursor: zoom-out;
}

.lightbox-img {
  max-width: 90vw;
  max-height: 90vh;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.lightbox-close {
  position: absolute;
  top: 24px;
  right: 24px;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
}

.lightbox-close:hover {
  background: rgba(255, 255, 255, 0.25);
}

/* 灯箱过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

</style>

<style scoped>
/* ========== 阅读字号调节 ========== */
.back-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
}

.back-bar-spacer {
  flex: 1;
}

.reading-tools {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  color: var(--text-secondary);
  background: rgba(255, 253, 247, 0.78);
  border-radius: 999px;
  box-shadow: 0 4px 14px rgba(67, 93, 118, 0.1);
}

.reading-label {
  padding: 0 6px 0 8px;
  font-size: 12px;
  color: var(--text-tertiary);
}

.font-btn {
  width: 28px;
  height: 28px;
  padding: 0;
  font-size: 17px;
  font-weight: 600;
  color: var(--text-secondary);
  background: transparent;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  transition:
    color 0.2s,
    border-color 0.2s,
    background 0.2s;
}

.font-btn:hover:not(:disabled) {
  color: #fff;
  background: var(--primary);
}

.font-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.font-size-label {
  min-width: 26px;
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.font-reset {
  padding: 4px 8px;
  font-size: 12px;
  color: var(--text-secondary);
  background: transparent;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  transition: color 0.2s;
}

.font-reset:hover {
  color: var(--primary);
  background: var(--primary-bg);
}
</style>
