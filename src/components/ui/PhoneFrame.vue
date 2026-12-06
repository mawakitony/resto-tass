<template>
  <div class="ui-phone">
    <div class="ui-phone-screen">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.ui-phone {
  width: min(260px, 100%);
  margin-inline: auto;
  padding: 10px;
  border-radius: 36px;
  background: var(--ink);
}

.ui-phone-screen {
  aspect-ratio: 9 / 16;
  overflow: hidden;
  border-radius: 26px;
  background: var(--surface-2);
}

.ui-phone-screen :deep(img) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
}
</style>
