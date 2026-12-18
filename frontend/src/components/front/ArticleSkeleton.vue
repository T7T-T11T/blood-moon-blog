<!--
  文章列表骨架屏
  形状与首页 .article-grid 的卡片网格一致（同间距、同圆角、同 min-height），
  避免加载完成的一瞬间跳版。
-->
<template>
  <div class="article-grid skeleton-grid" aria-hidden="true">
    <div v-for="i in count" :key="i" class="skeleton-card">
      <div class="skeleton-line w-30"></div>
      <div class="skeleton-line title w-90"></div>
      <div class="skeleton-line title w-70"></div>
      <div class="skeleton-line w-90"></div>
      <div class="skeleton-line w-60"></div>
      <div class="skeleton-foot">
        <div class="skeleton-line w-30"></div>
        <div class="skeleton-line w-15"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  /** 骨架卡片数量 */
  count: { type: Number, default: 4 }
});
</script>

<style scoped>
.skeleton-grid {
  padding-top: 28px;
}
.skeleton-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 230px;
  padding: 26px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 18px;
}
.skeleton-line {
  height: 12px;
  border-radius: 6px;
  background: linear-gradient(90deg, var(--bg-hover) 25%, var(--border-light) 37%, var(--bg-hover) 63%);
  background-size: 400% 100%;
  animation: skeleton-shimmer 1.4s ease-in-out infinite;
}
.skeleton-line.title {
  height: 18px;
}
.skeleton-foot {
  display: flex;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 14px;
}
.w-15 {
  width: 15%;
}
.w-30 {
  width: 30%;
}
.w-60 {
  width: 60%;
}
.w-70 {
  width: 70%;
}
.w-90 {
  width: 90%;
}
@keyframes skeleton-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: 0 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .skeleton-line {
    animation: none;
  }
}
@media (max-width: 640px) {
  .skeleton-card {
    min-height: 210px;
    padding: 20px;
  }
}
</style>
