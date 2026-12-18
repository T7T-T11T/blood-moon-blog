/**
 * 入场动效：给 .reveal 元素加 is-visible（只播一次）。
 * 用 MutationObserver 兜住异步请求后才出现的卡片，
 * 并在 documentElement 上加 .reveal-ready，CSS 才敢把元素先藏起来。
 */
let observer = null;
let mutation = null;

function ensureObserver() {
  if (observer) return observer;
  if (typeof IntersectionObserver === 'undefined') return null;
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }
  );
  return observer;
}

function track(node) {
  const io = ensureObserver();
  if (!io) {
    node.classList.add('is-visible');
    return;
  }
  io.observe(node);
}

export function observeReveal() {
  document.documentElement.classList.add('reveal-ready');
  document.querySelectorAll('.reveal:not(.is-visible)').forEach((node, index) => {
    node.style.setProperty('--reveal-delay', `${Math.min(index, 5) * 60}ms`);
    track(node);
  });

  if (mutation || typeof MutationObserver === 'undefined') return;
  mutation = new MutationObserver((records) => {
    records.forEach((record) => {
      record.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        const targets = node.classList?.contains('reveal')
          ? [node]
          : Array.from(node.querySelectorAll?.('.reveal:not(.is-visible)') || []);
        targets.forEach((el) => {
          el.style.setProperty('--reveal-delay', '0ms');
          track(el);
        });
      });
    });
  });
  mutation.observe(document.body, { childList: true, subtree: true });
}

export function installReveal(router) {
  router.afterEach(() => {
    requestAnimationFrame(() => requestAnimationFrame(observeReveal));
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observeReveal, { once: true });
  } else {
    observeReveal();
  }
}
