<template>
  <div class="home-page">
    <!-- ===== 报头 masthead：期号 / 日期 / 刊名 / 印章贴纸 ===== -->
    <header class="masthead">
      <div class="masthead-rail">
        <span class="rail-item">NO.{{ issueNo }}</span>
        <span class="rail-hr" aria-hidden="true"></span>
        <span class="rail-item">{{ todayLabel }}</span>
        <span class="rail-hr" aria-hidden="true"></span>
        <span class="rail-item">{{ t('持续更新') }}</span>
      </div>

      <div class="masthead-main">
        <div class="masthead-copy">
          <p class="masthead-kicker">GG BOND'S NOTEBOOK</p>
          <h1>{{ siteDisplayName }}</h1>
          <p class="masthead-deck">{{ siteDescription }}</p>
        </div>
        <figure class="masthead-seal">
          <GGBondSticker class="masthead-sticker" eager mood="beeKing" size="lg" :caption="t('本期值班')" />
        </figure>
      </div>

      <div class="masthead-rule" aria-hidden="true"></div>

      <div class="masthead-foot">
        <dl class="masthead-stats" :aria-label="t('博客概览')">
          <div><dt>{{ total }}</dt><dd>{{ t('篇记录') }}</dd></div>
          <div><dt>{{ categories.length }}</dt><dd>{{ t('个分类') }}</dd></div>
          <div><dt>{{ String(friends.length).padStart(2, '0') }}</dt><dd>{{ t('位朋友') }}</dd></div>
        </dl>
        <div class="masthead-actions">
          <button class="masthead-btn" type="button" @click="scrollToArticles">{{ t('开始阅读') }} <el-icon><ArrowDown /></el-icon></button>
          <router-link class="masthead-link" to="/about">{{ t('关于作者') }} <el-icon><ArrowRight /></el-icon></router-link>
        </div>
      </div>
    </header>

    <div id="latest" class="content-shell">
      <!-- 友链展示带 -->
      <section class="friends-strip">
        <div class="strip-head"><p class="section-kicker">FRIENDS</p><router-link class="strip-more" to="/links">{{ t('查看全部') }} <el-icon><ArrowRight /></el-icon></router-link></div>
        <div v-if="friends.length" class="strip-row"><a v-for="link in friends" :key="link.id" :href="link.url" target="_blank" rel="noopener noreferrer" class="friend-chip"><img v-if="link.avatar_url" :src="link.avatar_url" :alt="link.name" loading="lazy" /><span v-else class="friend-chip-fallback">{{ link.name.slice(0, 1) }}</span><strong>{{ link.name }}</strong></a><router-link class="friend-chip apply-chip" to="/links">{{ t('去申请') }}</router-link></div>
        <p v-else class="strip-empty">{{ t('暂无友链') }} · <router-link class="inline-link" to="/links">{{ t('去申请') }}</router-link></p>
      </section>

      <!-- 头版头条 -->
      <section v-if="featuredArticle" class="lead-section">
        <div class="lead-label"><span class="section-kicker">HEADLINE</span><span class="lead-date">{{ formatDate(featuredArticle.created_at) }}</span></div>
        <article class="lead reveal">
          <div v-if="featuredArticle.cover_image" class="lead-figure"><img :src="featuredArticle.cover_image" :alt="featuredArticle.title" /></div>
          <div v-else class="lead-figure lead-figure-empty" aria-hidden="true"><span>✦</span><small>NEW NOTE</small></div>
          <div class="lead-copy">
            <span class="lead-cat">{{ featuredArticle.category_name || t('随笔') }}</span>
            <h2><router-link class="article-link" :to="`/article/${featuredArticle.id}`">{{ featuredArticle.title }}</router-link></h2>
            <p>{{ featuredArticle.summary || '一段值得留下的记录。' }}</p>
            <span class="lead-more">{{ t('读这一篇') }} <el-icon><ArrowRight /></el-icon></span>
          </div>
        </article>
      </section>

      <div class="content-grid">
        <section class="feed" :aria-label="t('最近的文章')">
          <div class="feed-head"><div><p class="section-kicker">ALL WRITING</p><h2>{{ t('最近的文章') }}</h2></div><span class="feed-count">{{ total }} {{ t('篇记录') }}</span></div>
          <ArticleSkeleton v-if="loading && articles.length === 0" :count="4" />
          <div v-else-if="feedArticles.length" class="entry-list">
            <article v-for="(article, index) in feedArticles" :key="article.id" class="entry reveal">
              <span class="entry-no" aria-hidden="true">{{ String(index + 2).padStart(2, '0') }}</span>
              <div class="entry-body">
                <div class="entry-meta"><span class="entry-cat">{{ article.category_name || t('未分类') }}</span><time>{{ formatDate(article.created_at) }}</time><span>{{ article.view_count || 0 }} {{ t('次阅读') }}</span></div>
                <h3><router-link class="article-link" :to="`/article/${article.id}`">{{ article.title }}</router-link></h3>
                <p>{{ article.summary || '一段值得留下的记录。' }}</p>
                <span class="entry-more">{{ t('继续阅读') }} <el-icon><ArrowRight /></el-icon></span>
              </div>
              <div v-if="article.cover_image" class="entry-thumb"><img :src="article.cover_image" :alt="article.title" loading="lazy" /></div>
            </article>
          </div>
          <div v-else-if="!loading" class="empty-state">{{ t('还没有文章，第一篇会从这里开始。') }}</div>
          <div v-if="total > pageSize" class="pagination-wrapper"><el-pagination :current-page="currentPage" :page-size="pageSize" :total="total" layout="prev, pager, next" background @current-change="handlePageChange" /></div>
        </section>

        <aside class="sidebar">
          <section class="paper-block">
            <p class="side-label">ABOUT THE AUTHOR</p>
            <router-link class="about-main" to="/about"><img v-if="authorAvatar" :src="authorAvatar" :alt="`${authorName}的头像`" /><span v-else class="author-avatar-fallback">{{ authorName.slice(0, 1) }}</span><div><strong>{{ authorName }}</strong><p>{{ authorBio }}</p></div></router-link>
            <div v-if="contactItems.length" class="contact-chips"><template v-for="item in contactItems" :key="item.key"><a v-if="item.href" :href="item.href" class="contact-chip" target="_blank" rel="noopener noreferrer">{{ item.label }}</a><span v-else class="contact-chip plain">{{ item.label }}</span></template></div>
            <div v-if="skills.length" class="skill-mini"><span v-for="skill in skills" :key="skill">{{ skill }}</span></div>
            <router-link class="block-link" to="/about">{{ t('认识我') }} <el-icon><ArrowRight /></el-icon></router-link>
          </section>
          <section class="paper-block">
            <div class="side-heading"><span class="side-label">POPULAR</span><el-icon><TrendCharts /></el-icon></div>
            <ol v-if="hotArticles.length" class="popular-list"><li v-for="(article, index) in hotArticles" :key="article.id"><span>{{ String(index + 1).padStart(2, '0') }}</span><div><strong><router-link class="article-link" :to="`/article/${article.id}`">{{ article.title }}</router-link></strong><small>{{ article.view_count || 0 }} {{ t('次阅读') }}</small></div></li></ol>
            <p v-else class="side-muted">{{ t('阅读数据正在积累。') }}</p>
          </section>
          <section class="paper-block">
            <div class="side-heading"><span class="side-label">TOPICS</span><el-icon><FolderOpened /></el-icon></div>
            <div class="topic-list"><router-link v-for="category in categories" :key="category.id" :to="`/category/${category.slug}`">{{ category.name }}</router-link></div>
          </section>
          <a class="rss-row" href="/api/rss" target="_blank" rel="noopener"><el-icon><Connection /></el-icon><span>RSS 订阅</span><el-icon><ArrowRight /></el-icon></a>
        </aside>
      </div>

      <div class="colophon" aria-hidden="true"><span></span><p>{{ t('寿冬与秋 · 慢慢写，慢慢变好') }}</p><span></span></div>
    </div>
  </div>
</template>

<script setup>
import { t } from '@/utils/locale';
import { scrollBehavior } from '@/utils/motion';
import { computed, onMounted, ref } from 'vue';
import { ArrowDown, ArrowRight, Connection, FolderOpened, TrendCharts } from '@element-plus/icons-vue';
import { formatDate } from '@/utils/format';
import { getPublicArticles, getHotArticles } from '../../api/articles';
import { getCategories } from '../../api/categories';
import { getLinks } from '../../api/links';
import { settingsState } from '../../api/settings';
import ArticleSkeleton from '../../components/front/ArticleSkeleton.vue';
import GGBondSticker from '../../components/common/GGBondSticker.vue';
const articles = ref([]); const hotArticles = ref([]); const categories = ref([]); const friends = ref([]); const loading = ref(false); const currentPage = ref(1); const total = ref(0); const pageSize = 9;
const siteDisplayName = computed(() => settingsState.siteName || '寿冬与秋'); const siteDescription = computed(() => settingsState.siteDescription || '记录生活、成长，以及那些慢慢变好的日子。'); const authorName = computed(() => settingsState.authorName || '幸之'); const authorBio = computed(() => settingsState.authorBio || '在日常里收集故事，也在时间里慢慢长大。'); const authorAvatar = computed(() => settingsState.authorAvatar || '');
/** 报头期号：直接用累计篇数，读起来像一本连续出的册子 */
const issueNo = computed(() => (total.value ? String(total.value).padStart(3, '0') : '—'));
/** 报头日期：只在挂载时取一次，避免每帧重算 */
const todayLabel = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());
/** 联系方式：仅显示后台已配置的项；QQ/微信没有可跳转链接时渲染为纯文本徽标 */
const contactItems = computed(() => {
  const items = [];
  const gh = settingsState.authorGithub || '';
  if (gh) items.push({ key: 'github', label: 'GitHub', href: /^https?:\/\//i.test(gh) ? gh : `https://github.com/${gh}` });
  const email = settingsState.authorEmail || '';
  if (email) items.push({ key: 'email', label: 'Email', href: `mailto:${email}` });
  const qq = settingsState.authorQq || '';
  if (qq) items.push({ key: 'qq', label: 'QQ', href: '' });
  const wechat = settingsState.authorWechat || '';
  if (wechat) items.push({ key: 'wechat', label: t('微信'), href: '' });
  return items;
});
/** 喜欢的事：后台 author_skills 逗号/顿号分隔，最多取 5 个 */
const skills = computed(() => settingsState.authorSkills ? settingsState.authorSkills.split(/[,，、\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 5) : []);
const featuredArticle = computed(() => articles.value[0] || null); const feedArticles = computed(() => articles.value.slice(1));
function scrollToArticles() { document.querySelector('#latest')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }); }
async function loadArticles(page = 1) { loading.value = true; try { const { data } = await getPublicArticles({ page, page_size: pageSize }); articles.value = data?.list || []; total.value = data?.pagination?.total || 0; } catch (error) { console.error('加载文章失败:', error); articles.value = []; } finally { loading.value = false; } }
async function loadSidebar() { try { const [hotResponse, categoryResponse, linksResponse] = await Promise.all([getHotArticles(5), getCategories(), getLinks()]); hotArticles.value = Array.isArray(hotResponse.data) ? hotResponse.data : hotResponse.data?.list || []; categories.value = Array.isArray(categoryResponse.data) ? categoryResponse.data : []; const linkData = Array.isArray(linksResponse.data) ? linksResponse.data : linksResponse.data?.list || []; friends.value = linkData.slice(0, 6); } catch (error) { console.error('加载首页信息失败:', error); } }
function handlePageChange(page) { currentPage.value = page; loadArticles(page); document.querySelector('#latest')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }); }
onMounted(() => { loadArticles(); loadSidebar(); });
</script>

<style scoped>
/* ============================================================
   纸感编辑（B 方向）
   要点：衬线标题 + 发丝线 + 直角微圆角 + 零投影 + 报头期号
   颜色全部走 style.css 的 --paper-* token，改一处全局生效
   ============================================================ */

.home-page {
  min-height: 100vh;
}

/* ===== 报头 ===== */
.masthead {
  width: min(var(--container, 1160px), calc(100% - 48px));
  margin: 0 auto;
  padding: 124px 0 0;
}

.masthead-rail {
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--paper-muted, #8c8577);
  font-size: var(--fs-2xs, 11px);
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.masthead-rail .rail-hr {
  flex: 1;
  height: 1px;
  background: var(--paper-rule, #d8cfba);
}
.masthead-rail .rail-hr:first-of-type {
  flex: 0 0 40px;
}
.masthead-rail .rail-hr:last-of-type {
  flex: 1;
}

.masthead-main {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 40px;
  padding: 30px 0 26px;
}
.masthead-copy {
  min-width: 0;
  max-width: 760px;
}
.masthead-kicker {
  margin: 0 0 14px;
  color: var(--paper-accent, #a1552a);
  font-size: var(--fs-2xs, 11px);
  font-weight: 800;
  letter-spacing: 0.26em;
}
.masthead h1 {
  margin: 0;
  color: var(--paper-ink, #23282c);
  font-family: var(--font-serif);
  font-size: clamp(46px, 7.2vw, 96px);
  font-weight: 700;
  letter-spacing: 0.03em;
  line-height: 1.04;
  text-wrap: balance;
}
.masthead-deck {
  max-width: 34em;
  margin: 20px 0 0;
  color: var(--paper-ink-soft, #4c5259);
  font-size: var(--fs-base, 15px);
  line-height: var(--lh-body, 1.95);
}

.masthead-seal {
  flex: 0 0 auto;
  margin: 0 6px 4px 0;
}
.masthead-seal .masthead-sticker {
  transform: rotate(-5deg);
}
/* 印章降噪：默认贴纸是重投影彩色框，报头里只留一层淡影 */
.masthead-seal :deep(.ggbond-sticker img) {
  border-color: var(--paper-card, #fffdf8);
  box-shadow: 3px 3px 0 var(--paper-rule-strong, #b6aa91);
}
.masthead-seal :deep(figcaption) {
  color: var(--paper-ink, #23282c);
  background: var(--paper-card, #fffdf8);
  box-shadow: 2px 2px 0 var(--paper-rule-strong, #b6aa91);
}

.masthead-rule {
  height: 6px;
  border-top: 2px solid var(--paper-rule-strong, #b6aa91);
  border-bottom: 1px solid var(--paper-rule, #d8cfba);
}

.masthead-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
  padding: 20px 0 0;
}
.masthead-stats {
  display: flex;
  gap: 0;
  margin: 0;
}
.masthead-stats div {
  padding: 0 22px;
  border-left: 1px solid var(--paper-rule, #d8cfba);
}
.masthead-stats div:first-child {
  padding-left: 0;
  border-left: 0;
}
.masthead-stats dt {
  color: var(--paper-ink, #23282c);
  font-family: var(--font-serif);
  font-size: 24px;
  font-weight: 700;
  line-height: 1.1;
}
.masthead-stats dd {
  margin: 5px 0 0;
  color: var(--paper-muted, #8c8577);
  font-size: var(--fs-2xs, 11px);
  letter-spacing: 0.12em;
}
.masthead-actions {
  display: flex;
  align-items: center;
  gap: 22px;
}
.masthead-btn,
.masthead-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--fs-sm, 13px);
  font-weight: 800;
  letter-spacing: 0.06em;
  text-decoration: none;
  cursor: pointer;
}
.masthead-btn {
  padding: 11px 20px;
  color: var(--paper-card, #fffdf8);
  background: var(--paper-ink, #23282c);
  border: 1px solid var(--paper-ink, #23282c);
  border-radius: 2px;
  transition:
    background var(--dur-normal) var(--ease-out),
    border-color var(--dur-normal) var(--ease-out);
}
.masthead-btn:hover {
  background: var(--paper-accent, #a1552a);
  border-color: var(--paper-accent, #a1552a);
}
.masthead-link {
  padding-bottom: 3px;
  color: var(--paper-ink-soft, #4c5259);
  border-bottom: 1px solid var(--paper-rule-strong, #b6aa91);
  transition:
    color var(--dur-normal) var(--ease-out),
    border-color var(--dur-normal) var(--ease-out);
}
.masthead-link:hover {
  color: var(--paper-accent, #a1552a);
  border-color: var(--paper-accent, #a1552a);
}

/* ===== 内容区 ===== */
.content-shell {
  width: min(var(--container, 1160px), calc(100% - 48px));
  margin: 0 auto;
  padding: 64px 0 72px;
}
.section-kicker,
.side-label {
  margin: 0;
  color: var(--paper-muted, #8c8577);
  font-size: var(--fs-2xs, 11px);
  font-weight: 800;
  letter-spacing: 0.22em;
}

/* ===== 友链带：一条细线，不做卡片 ===== */
.friends-strip {
  padding-bottom: 26px;
  margin-bottom: 44px;
  border-bottom: 1px solid var(--paper-rule, #d8cfba);
}
.strip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}
.strip-more {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--paper-ink-soft, #4c5259);
  font-size: var(--fs-xs, 12px);
  text-decoration: none;
  transition: color var(--dur-normal) var(--ease-out);
}
.strip-more:hover {
  color: var(--paper-accent, #a1552a);
}
.strip-row {
  display: flex;
  align-items: center;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: thin;
}
.friend-chip {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex: 0 0 auto;
  padding: 7px 12px 7px 8px;
  color: var(--paper-ink-soft, #4c5259);
  background: transparent;
  border: 1px solid var(--paper-rule, #d8cfba);
  border-radius: 2px;
  font-size: var(--fs-xs, 12px);
  text-decoration: none;
  transition:
    border-color var(--dur-normal) var(--ease-out),
    color var(--dur-normal) var(--ease-out);
}
.friend-chip:hover {
  color: var(--paper-accent, #a1552a);
  border-color: var(--paper-rule-strong, #b6aa91);
}
.friend-chip img,
.friend-chip-fallback {
  width: 26px;
  height: 26px;
  flex: 0 0 auto;
  border-radius: 2px;
  object-fit: cover;
}
.friend-chip-fallback {
  display: grid;
  place-items: center;
  color: var(--paper-card, #fffdf8);
  background: var(--paper-accent, #a1552a);
  font-size: 12px;
  font-weight: 800;
}
.friend-chip strong {
  font-weight: 600;
  white-space: nowrap;
}
.apply-chip {
  padding: 7px 12px;
  color: var(--paper-muted, #8c8577);
  border-style: dashed;
}
.strip-empty {
  margin: 0;
  color: var(--paper-muted, #8c8577);
  font-size: var(--fs-xs, 12px);
}
.inline-link {
  color: var(--paper-accent, #a1552a);
}

/* ===== 头版头条 ===== */
.lead-section {
  margin-bottom: 72px;
}
.lead-label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--paper-rule-strong, #b6aa91);
}
.lead-date {
  color: var(--paper-muted, #8c8577);
  font-size: var(--fs-2xs, 11px);
  letter-spacing: 0.1em;
}
.lead {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 0;
  padding-top: 30px;
  cursor: pointer;
}
.lead-figure {
  overflow: hidden;
  aspect-ratio: 4 / 3;
  border-radius: 2px;
  background: var(--paper-tint, #efeadb);
}
.lead-figure img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s var(--ease-out);
}
.lead:hover .lead-figure img {
  transform: scale(1.03);
}
.lead-figure-empty {
  display: grid;
  place-content: center;
  gap: 12px;
  color: var(--paper-rule-strong, #b6aa91);
  text-align: center;
  /* 没有封面时也不留一块裸白：内嵌发丝框把空格子撑成一个「版位」 */
  box-shadow: inset 0 0 0 1px var(--paper-rule, #d8cfba);
}
.lead-figure-empty::after {
  content: '';
  justify-self: center;
  width: 42px;
  height: 1px;
  margin-top: 2px;
  background: currentColor;
  opacity: 0.5;
}
.lead-figure-empty span {
  font-size: 64px;
  line-height: 0.9;
}
.lead-figure-empty small {
  font-size: var(--fs-2xs, 11px);
  font-weight: 800;
  letter-spacing: 0.24em;
}
.lead-copy {
  align-self: center;
  padding-left: clamp(24px, 4vw, 56px);
}
.lead-cat {
  color: var(--paper-accent, #a1552a);
  font-size: var(--fs-2xs, 11px);
  font-weight: 800;
  letter-spacing: 0.16em;
}
.lead h2 {
  margin: 14px 0 16px;
  color: var(--paper-ink, #23282c);
  font-family: var(--font-serif);
  font-size: clamp(27px, 3.4vw, 44px);
  font-weight: 700;
  letter-spacing: 0.01em;
  line-height: 1.28;
  transition: color var(--dur-normal) var(--ease-out);
}
.lead:hover h2 {
  color: var(--paper-accent, #a1552a);
}
.lead-copy > p {
  max-width: 34em;
  margin: 0 0 22px;
  color: var(--paper-ink-soft, #4c5259);
  font-size: var(--fs-sm, 13px);
  line-height: var(--lh-normal, 1.75);
}
.lead-more,
.entry-more {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--paper-ink, #23282c);
  font-size: var(--fs-xs, 12px);
  font-weight: 800;
  letter-spacing: 0.08em;
}

/* ===== 正文两栏 ===== */
.content-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 282px;
  gap: 64px;
}
.feed-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 14px;
  border-bottom: 2px solid var(--paper-rule-strong, #b6aa91);
}
.feed-head h2 {
  margin: 8px 0 0;
  color: var(--paper-ink, #23282c);
  font-family: var(--font-serif);
  font-size: var(--fs-2xl, 30px);
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1.1;
}
.feed-count {
  color: var(--paper-muted, #8c8577);
  font-size: var(--fs-2xs, 11px);
  letter-spacing: 0.12em;
}

/* ===== 编辑列表（替代卡片网格）===== */
.entry-list {
  display: flex;
  flex-direction: column;
}
.entry {
  position: relative;
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  gap: 22px;
  padding: 26px 4px 24px;
  border-bottom: 1px solid var(--paper-rule, #d8cfba);
  cursor: pointer;
}
/* hover 只用一条竖线和标题变色，不做位移 —— 纸不动 */
.entry::before {
  content: '';
  position: absolute;
  top: 26px;
  bottom: 24px;
  left: -14px;
  width: 2px;
  background: var(--paper-accent, #a1552a);
  opacity: 0;
  transition: opacity var(--dur-normal) var(--ease-out);
}
.entry:hover::before {
  opacity: 1;
}
.entry:hover .entry-no {
  color: var(--paper-accent, #a1552a);
}
.entry-no {
  padding-top: 6px;
  color: var(--paper-muted, #8c8577);
  font-family: var(--font-serif);
  font-size: 14px;
  letter-spacing: 0.08em;
  transition: color var(--dur-normal) var(--ease-out);
}
.entry-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  color: var(--paper-muted, #8c8577);
  font-size: var(--fs-2xs, 11px);
  letter-spacing: 0.1em;
}
.entry-cat {
  color: var(--paper-accent, #a1552a);
  font-weight: 800;
}
.entry h3 {
  margin: 9px 0 9px;
  color: var(--paper-ink, #23282c);
  font-family: var(--font-serif);
  font-size: clamp(19px, 2vw, 25px);
  font-weight: 700;
  letter-spacing: 0.01em;
  line-height: 1.45;
  transition: color var(--dur-normal) var(--ease-out);
}
.entry:hover h3 {
  color: var(--paper-accent, #a1552a);
}
.entry-body > p {
  display: -webkit-box;
  margin: 0 0 12px;
  overflow: hidden;
  color: var(--paper-ink-soft, #4c5259);
  font-size: var(--fs-sm, 13px);
  line-height: var(--lh-normal, 1.75);
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
}
.entry:hover .entry-more {
  color: var(--paper-accent, #a1552a);
}
.entry-thumb {
  align-self: center;
  width: 132px;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  border-radius: 2px;
  background: var(--paper-tint, #efeadb);
}
.entry-thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.92);
  transition: transform 0.5s var(--ease-out);
}
.entry:hover .entry-thumb img {
  transform: scale(1.04);
}

/* ===== 侧栏 ===== */
.sidebar {
  display: flex;
  flex-direction: column;
  gap: 30px;
  align-self: start;
  position: sticky;
  top: 96px;
}
.paper-block {
  padding-top: 14px;
  border-top: 2px solid var(--paper-rule-strong, #b6aa91);
}
.side-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--paper-muted, #8c8577);
}
.about-main {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 14px;
  color: inherit;
  text-decoration: none;
}
.about-main > img,
.author-avatar-fallback {
  width: 46px;
  height: 46px;
  flex: 0 0 auto;
  border-radius: 2px;
  object-fit: cover;
}
.author-avatar-fallback {
  display: grid;
  place-items: center;
  color: var(--paper-card, #fffdf8);
  background: var(--paper-ink, #23282c);
  font-family: var(--font-serif);
  font-size: 20px;
}
.about-main > div {
  min-width: 0;
}
.about-main strong {
  display: block;
  color: var(--paper-ink, #23282c);
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 700;
}
.about-main p {
  margin: 7px 0 0;
  color: var(--paper-ink-soft, #4c5259);
  font-size: var(--fs-xs, 12px);
  line-height: 1.7;
}
.block-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 12px;
  color: var(--paper-accent, #a1552a);
  font-size: var(--fs-xs, 12px);
  font-weight: 800;
  text-decoration: none;
}
.contact-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 14px;
}
.contact-chip {
  padding: 3px 9px;
  color: var(--paper-ink-soft, #4c5259);
  border: 1px solid var(--paper-rule, #d8cfba);
  border-radius: 2px;
  font-size: var(--fs-2xs, 11px);
  text-decoration: none;
  transition:
    color var(--dur-normal) var(--ease-out),
    border-color var(--dur-normal) var(--ease-out);
}
.contact-chip[href]:hover {
  color: var(--paper-accent, #a1552a);
  border-color: var(--paper-rule-strong, #b6aa91);
}
.contact-chip.plain {
  cursor: default;
}
.skill-mini {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 9px;
}
.skill-mini span {
  color: var(--paper-muted, #8c8577);
  font-size: var(--fs-2xs, 11px);
}
.skill-mini span + span::before {
  content: '· ';
}
.popular-list {
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
  counter-reset: none;
}
.popular-list li {
  position: relative;
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr);
  gap: 10px;
  padding: 12px 0;
  border-bottom: 1px solid var(--paper-rule, #d8cfba);
  cursor: pointer;
}
.popular-list li:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.popular-list > li > span {
  color: var(--paper-muted, #8c8577);
  font-family: var(--font-serif);
  font-size: 13px;
  letter-spacing: 0.06em;
}
.popular-list strong {
  display: -webkit-box;
  overflow: hidden;
  color: var(--paper-ink, #23282c);
  font-size: var(--fs-sm, 13px);
  font-weight: 600;
  line-height: 1.5;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  transition: color var(--dur-normal) var(--ease-out);
}
.popular-list li:hover strong {
  color: var(--paper-accent, #a1552a);
}
.popular-list small {
  display: block;
  margin-top: 4px;
  color: var(--paper-muted, #8c8577);
  font-size: var(--fs-2xs, 11px);
}
.topic-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  margin-top: 14px;
}
.topic-list a {
  color: var(--paper-ink-soft, #4c5259);
  border-bottom: 1px solid var(--paper-rule, #d8cfba);
  font-size: var(--fs-xs, 12px);
  line-height: 1.9;
  text-decoration: none;
  transition:
    color var(--dur-normal) var(--ease-out),
    border-color var(--dur-normal) var(--ease-out);
}
.topic-list a:hover {
  color: var(--paper-accent, #a1552a);
  border-color: var(--paper-accent, #a1552a);
}
.rss-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
  color: var(--paper-ink-soft, #4c5259);
  border-top: 1px solid var(--paper-rule, #d8cfba);
  border-bottom: 1px solid var(--paper-rule, #d8cfba);
  font-size: var(--fs-xs, 12px);
  text-decoration: none;
  transition: color var(--dur-normal) var(--ease-out);
}
.rss-row span {
  flex: 1;
}
.rss-row:hover {
  color: var(--paper-accent, #a1552a);
}
.side-muted,
.empty-state {
  color: var(--paper-muted, #8c8577);
  font-size: var(--fs-xs, 12px);
}
.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 40px;
}

/* ===== 版权页 ===== */
.colophon {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-top: 72px;
}
.colophon span {
  flex: 1;
  height: 1px;
  background: var(--paper-rule, #d8cfba);
}
.colophon p {
  margin: 0;
  color: var(--paper-muted, #8c8577);
  font-family: var(--font-serif);
  font-size: var(--fs-2xs, 11px);
  letter-spacing: 0.24em;
}

/* ===== 卡片可点击覆盖层 ===== */
.lead,
.entry,
.popular-list li {
  position: relative;
}
.article-link {
  color: inherit;
  text-decoration: none;
}
.article-link::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
}
.article-link:focus-visible::after {
  outline: 3px solid var(--link);
  outline-offset: 3px;
}

@media (max-width: 900px) {
  .content-grid {
    grid-template-columns: 1fr;
    gap: 52px;
  }
  .sidebar {
    position: static;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 26px 32px;
  }
  .rss-row {
    grid-column: span 2;
  }
}

@media (max-width: 640px) {
  .masthead,
  .content-shell {
    width: min(100% - 36px, 1160px);
  }
  .masthead {
    padding-top: 102px;
  }
  .masthead-main {
    gap: 12px;
    padding: 22px 0 18px;
  }
  .masthead h1 {
    font-size: clamp(38px, 12.5vw, 58px);
  }
  .masthead-deck {
    margin-top: 14px;
    font-size: 14px;
  }
  .masthead-seal :deep(.ggbond-sticker.size-lg) {
    --sticker-size: 92px;
  }
  .masthead-seal :deep(figcaption) {
    display: none;
  }
  .masthead-foot {
    align-items: flex-start;
    gap: 18px;
    padding-top: 16px;
  }
  .masthead-stats div {
    padding: 0 16px;
  }
  .masthead-stats dt {
    font-size: 20px;
  }
  .content-shell {
    padding: 44px 0;
  }
  .lead {
    grid-template-columns: 1fr;
    padding-top: 22px;
  }
  .lead-copy {
    padding: 22px 0 0;
  }
  .lead-section {
    margin-bottom: 52px;
  }
  .entry {
    grid-template-columns: 30px minmax(0, 1fr);
    gap: 14px;
    padding: 22px 2px 20px;
  }
  .entry::before {
    left: -8px;
  }
  .entry-thumb {
    display: none;
  }
  .entry h3 {
    font-size: 19px;
    line-height: 1.5;
  }
  .sidebar {
    grid-template-columns: 1fr;
  }
  .rss-row {
    grid-column: auto;
  }
  .feed-head h2 {
    font-size: 25px;
  }
  .colophon {
    margin-top: 48px;
    gap: 12px;
  }
}
</style>