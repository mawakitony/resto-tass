<template>
  <article class="ui-card">
    <div class="ui-card-media">
      <slot name="media">
        <span class="ui-card-skeleton" role="status"></span>
      </slot>
    </div>
    <div class="ui-card-body">
      <slot />
    </div>
  </article>
</template>

<style scoped>
.ui-card {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  background: var(--surface);
  color: var(--ink);
}

.ui-card-media {
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--surface-2);
}

.ui-card-media :deep(img) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
}

.ui-card-skeleton {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, var(--surface-2) 0%, var(--paper) 50%, var(--surface-2) 100%);
  background-size: 200% 100%;
  animation: ui-card-load 1.2s var(--ease) infinite;
}

.ui-card-body {
  display: grid;
  gap: 12px;
  padding: 24px 28px 28px;
}

@keyframes ui-card-load {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: -100% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-card-skeleton {
    animation: none;
  }
}
</style>
