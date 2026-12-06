<template>
  <p class="ui-eyebrow"><slot /></p>
</template>

<style scoped>
.ui-eyebrow {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 400;
  line-height: 1.3;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ink-soft);
}
</style>
