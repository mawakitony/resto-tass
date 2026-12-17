<template>
  <a
    v-if="hrefAttr"
    class="ui-btn"
    :class="variant"
    :href="hrefAttr"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener noreferrer' : undefined"
    @click="onClick"
  >
    <span class="ui-btn-fill" aria-hidden="true"></span>
    <span class="ui-btn-roll">
      <span class="ui-btn-roll-inner">
        <span><slot /></span>
        <span aria-hidden="true"><slot /></span>
      </span>
    </span>
    <svg v-if="arrow" class="ui-btn-arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </a>
  <button v-else class="ui-btn" :class="variant" :type="type" :disabled="disabled">
    <span class="ui-btn-fill" aria-hidden="true"></span>
    <span class="ui-btn-roll">
      <span class="ui-btn-roll-inner">
        <span><slot /></span>
        <span aria-hidden="true"><slot /></span>
      </span>
    </span>
    <svg v-if="arrow" class="ui-btn-arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </button>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";

const props = defineProps({
  to: { type: [String, Object], default: undefined },
  href: { type: String, default: undefined },
  type: { type: String, default: "button" },
  variant: { type: String, default: "primary" },
  arrow: { type: Boolean, default: false },
  external: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
});

const router = useRouter();
const hrefAttr = computed(() => {
  if (props.to) return router.resolve(props.to).href;
  return props.href || "";
});

function onClick(event) {
  if (!props.to || props.external || event.defaultPrevented) return;
  if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  router.push(props.to);
}
</script>

<style scoped>
.ui-btn {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 54px;
  padding: 0 28px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--ink);
  font-family: var(--font-body);
  font-size: 1.0625rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1;
  cursor: pointer;
  text-decoration: none;
  transition: border-color 0.4s var(--ease), color 0.4s var(--ease), scale 0.15s;
}

.ui-btn:active {
  scale: 0.97;
}

.ui-btn-fill {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--accent);
  transform: translateY(101%);
  transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.4s var(--ease);
}

.ui-btn.primary {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--accent-contrast);
}

.ui-btn.primary .ui-btn-fill {
  background: var(--ink);
}

.ui-btn.ghost {
  border-color: var(--line-strong);
  background: transparent;
  color: var(--ink);
}

.ui-btn.ghost .ui-btn-fill {
  background: transparent;
}

.ui-btn.paper {
  border-color: var(--ink-section-text);
  background: var(--ink-section-text);
  color: var(--ink-section);
}

.ui-btn.paper .ui-btn-fill {
  background: var(--ink-section);
}

.ui-btn-roll {
  height: 1.2em;
  line-height: 1.2em;
  overflow: hidden;
}

.ui-btn-roll-inner > span {
  display: block;
  height: 1.2em;
  line-height: 1.2em;
}

.ui-btn-roll-inner {
  display: flex;
  flex-direction: column;
  transition: transform 0.4s var(--ease);
}

.ui-btn-arrow {
  transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

@media (hover: hover) {
  .ui-btn.primary:hover,
  .ui-btn.primary:focus-visible {
    color: var(--accent-contrast);
  }

  .ui-btn.primary:hover .ui-btn-fill,
  .ui-btn.primary:focus-visible .ui-btn-fill {
    transform: translateY(0);
  }

  .ui-btn.ghost:hover,
  .ui-btn.ghost:focus-visible {
    border-color: var(--ink);
  }

  .ui-btn.paper:hover,
  .ui-btn.paper:focus-visible {
    color: var(--ink-section-text);
  }

  .ui-btn.paper:hover .ui-btn-fill,
  .ui-btn.paper:focus-visible .ui-btn-fill {
    transform: translateY(0);
  }

  .ui-btn:hover .ui-btn-roll-inner,
  .ui-btn:focus-visible .ui-btn-roll-inner {
    transform: translateY(-50%);
  }

  .ui-btn:hover .ui-btn-arrow,
  .ui-btn:focus-visible .ui-btn-arrow {
    transform: rotate(-45deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-btn,
  .ui-btn-fill,
  .ui-btn-roll-inner,
  .ui-btn-arrow {
    transition: none;
  }

  .ui-btn:active {
    scale: 1;
  }

  .ui-btn.primary .ui-btn-fill,
  .ui-btn.ghost .ui-btn-fill,
  .ui-btn.paper .ui-btn-fill {
    transform: translateY(101%);
  }
}
</style>
