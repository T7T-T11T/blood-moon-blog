/** * @file Tags.vue * @description 标签云页面 - 以词云形式展示所有标签 * * 功能： * -
从后端获取所有标签及其文章数量 * - 根据文章数量调整标签字体大小 * - 点击标签跳转到该标签的文章列表 *
- 支持字母/颜色随机排列 */
<template>
  <div class="tags-page">
    <!-- ============ Hero 区域 ============ -->
    <section class="hero">
      <div class="hero-inner">
        <p class="hero-eyebrow animate-fade-in-down">TAGS</p>
        <h1 class="hero-title animate-fade-in-up">{{ t('标签云') }}</h1>
        <p class="hero-subtitle animate-fade-in-up delay-100">
          {{ t('共') }} {{ tags.length }} {{ t('个已使用标签') }}
        </p>
      </div>
      <GGBondSticker mood="underwater" size="lg" floating :caption="t('潜入话题海洋')" :style="{ top: '14px', right: 'clamp(22px, 12vw, 190px)' }" />
      <div class="hero-orb" aria-hidden="true"></div>
    </section>

    <!-- ============ 标签云 ============ -->
    <div class="content-wrapper">
      <!-- 加载骨架 -->
      <div v-if="loading" class="skeleton-cloud">
        <div v-for="n in 12" :key="n" class="skeleton-tag"></div>
      </div>

      <!-- 标签云 -->
      <div v-else-if="tags.length > 0" class="tag-cloud visible">
        <router-link
          v-for="(tag, index) in tags"
          :key="tag.id"
          :to="`/tag/${tag.slug}`"
          class="tag-item"
          :class="`tone-${index % 4}`"
          :style="{
            '--font-size': getTagSize(tag.article_count),
            '--delay': `${index * 50}ms`
          }"
        >
          <span class="tag-name">#{{ tag.name }}</span>
          <span class="tag-count">{{ tag.article_count || 0 }}</span>
        </router-link>
      </div>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        <el-icon :size="64" class="empty-icon"><CollectionTag /></el-icon>
        <p class="empty-title">{{ t('暂无标签') }}</p>
        <p class="empty-desc">{{ t('发布文章时可添加标签') }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { t } from '@/utils/locale';
import { ref, onMounted } from 'vue';
import { CollectionTag } from '@element-plus/icons-vue';
import { getTags } from '@/api/tags';
import GGBondSticker from '../../components/common/GGBondSticker.vue';

/** 标签列表 */
const tags = ref([]);

/** 加载状态 */
const loading = ref(false);

/**
 * 根据文章数量计算标签字体大小
 * @param {number} count - 文章数量
 * @returns {string} 字体大小
 */
function getTagSize(count) {
  const minSize = 14;
  const maxSize = 32;
  const maxCount = Math.max(...tags.value.map((t) => t.article_count || 0), 1);
  const size = minSize + ((count || 0) / maxCount) * (maxSize - minSize);
  return `${size}px`;
}

/* 标签配色：四色轮换（tone-0 ~ tone-3），具体颜色见下方 .tag-item.tone-* */

/**
 * 加载标签列表
 */
async function loadTags() {
  loading.value = true;
  try {
    const res = await getTags();
    // 按文章数量降序排列
    const tagList = Array.isArray(res?.data) ? res.data : (res?.data?.data || []);
    tags.value = tagList.filter((tag) => Number(tag.article_count || 0) > 0).sort(
      (a, b) => (b.article_count || 0) - (a.article_count || 0)
    );
  } catch (e) {
    console.error('加载标签失败：', e);
    tags.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadTags();
});
</script>

<style scoped>
/* ========== Hero 区域 ========== */
.tags-page {
  min-height: 100vh;
  background: transparent;
}

.hero {
  position: relative;
  padding: 80px 24px 60px;
  text-align: center;
  overflow: hidden;
}

.hero-inner {
  position: relative;
  z-index: 1;
}

.hero-eyebrow {
  font-size: var(--fs-xs, 12px);
  font-weight: 800;
  letter-spacing: 0.28em;
  color: var(--link);
  margin-bottom: 16px;
}

.hero-title {
  margin: 0 0 16px;
  font-family: var(--font-display);
  font-size: clamp(34px, 5vw, 52px);
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.02em;
}

.hero-subtitle {
  margin: 0;
  font-size: var(--fs-body, 17px);
  color: var(--text-secondary);
}

.hero-orb {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 300px;
  height: 300px;
  background: radial-gradient(circle, var(--primary-bg) 0%, transparent 70%);
  pointer-events: none;
}

/* ========== 内容区 ========== */
.content-wrapper {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px 80px;
}

/* ========== 骨架屏 ========== */
.skeleton-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  justify-content: center;
  padding: 40px 0;
}

.skeleton-tag {
  width: 100px;
  height: 40px;
  background: var(--bg-hover);
  border-radius: 20px;
  animation: skeleton-pulse 1.5s ease-in-out infinite;
}

@keyframes skeleton-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

/* ========== 标签云 ========== */
.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  justify-content: center;
  padding: 40px 0;
  opacity: 0;
  transform: translateY(20px);
  transition:
    opacity 0.6s ease,
    transform 0.6s ease;
}

.tag-cloud.visible {
  opacity: 1;
  transform: translateY(0);
}

.tag-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  font-size: var(--font-size);
  font-weight: 600;
  color: var(--tone-ink, var(--text-primary));
  text-decoration: none;
  background: var(--tone-bg, var(--bg-card));
  border: 1px solid var(--tone-line, var(--border));
  border-radius: 24px;
  transition:
    transform var(--dur-normal) var(--ease-out),
    box-shadow var(--dur-normal) var(--ease-out);
  animation: tagFadeIn 0.5s var(--ease-out) forwards;
  animation-delay: var(--delay);
  opacity: 0;
}

.tag-item:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}

/* 四色轮换：对应 --primary / --accent / --accent-mint / --accent-pink */
.tag-item.tone-0 {
  --tone-bg: var(--primary-bg);
  --tone-line: var(--border);
}
.tag-item.tone-1 {
  --tone-bg: rgba(242, 200, 75, 0.18);
  --tone-line: rgba(242, 200, 75, 0.45);
}
.tag-item.tone-2 {
  --tone-bg: rgba(120, 200, 160, 0.18);
  --tone-line: rgba(120, 200, 160, 0.45);
}
.tag-item.tone-3 {
  --tone-bg: rgba(241, 167, 189, 0.2);
  --tone-line: rgba(241, 167, 189, 0.45);
}

@keyframes tagFadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.tag-name {
  letter-spacing: 0.5px;
}

.tag-count {
  padding: 2px 8px;
  font-size: var(--fs-xs, 12px);
  color: var(--text-tertiary);
  background: var(--bg-card);
  border-radius: 10px;
}

.tag-item:hover .tag-count {
  color: var(--link);
}

/* ========== 空状态 ========== */
.empty-state {
  text-align: center;
  padding: 80px 24px;
}

.empty-icon {
  color: var(--border);
  margin-bottom: 24px;
}

.empty-title {
  margin: 0 0 8px;
  font-size: var(--fs-lg, 20px);
  font-weight: 700;
  color: var(--text-primary);
}

.empty-desc {
  font-size: var(--fs-sm, 14px);
  color: var(--text-tertiary);
  margin: 0;
}

/* ========== 响应式 ========== */
@media (max-width: 768px) {
  .hero-title {
    font-size: 32px;
  }

  .tag-cloud {
    gap: 12px;
    padding: 24px 0;
  }

  .tag-item {
    padding: 8px 16px;
    font-size: 14px !important;
  }
}

/* ========== 动画 ========== */
.animate-fade-in-up {
  animation: fadeInUp 0.6s ease forwards;
}

.animate-fade-in-down {
  animation: fadeInDown 0.6s ease forwards;
}

.delay-100 {
  animation-delay: 0.1s;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
