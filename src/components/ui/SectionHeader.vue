<template>
  <header ref="root" class="ui-section-header" :class="{ 'is-hero': motion === 'hero' }">
    <Eyebrow v-if="eyebrow">{{ eyebrow }}</Eyebrow>
    <component :is="as" class="ui-section-title" :aria-label="plain">
      <span aria-hidden="true">
        <template v-for="(group, groupIndex) in groups" :key="groupIndex">
          <span :class="{ keep: group.keep }">
            <template v-for="(word, wordIndex) in group.words" :key="wordIndex">
              <span class="w"><span class="w-i" :style="{ '--i': word.index }"><em v-if="word.em">{{ word.text }}</em><template v-else>{{ word.text }}</template>{{ word.tail }}</span></span>{{ wordIndex < group.words.length - 1 ? " " : "" }}
            </template>
          </span>{{ groupIndex < groups.length - 1 ? " " : "" }}
        </template>
      </span>
    </component>
  </header>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import Eyebrow from "./Eyebrow.vue";
import { ensureScrollTrigger, onMotionReady } from "../../composables/useSmoothScroll";

const props = defineProps({
  eyebrow: { type: String, default: "" },
  title: { type: String, required: true },
  as: { type: String, default: "h2" },
  motion: { type: String, default: "scroll" },
});

const root = ref(null);
let stopReady = () => {};
let context;
let revealTimer = 0;

const plain = computed(() => props.title.replaceAll("*", ""));

const parts = computed(() => {
  const raw = props.title
    .split(/(\*[^*]+\*)/g)
    .filter(Boolean)
    .map((part) =>
      part.startsWith("*") && part.endsWith("*")
        ? { em: true, text: part.slice(1, -1) }
        : { em: false, text: part }
    );
  for (let index = 0; index < raw.length - 1; index += 1) {
    const part = raw[index];
    const after = raw[index + 1];
    if (!part.em || after.em) continue;
    const punct = after.text.match(/^[.,;:!?…»)]+/);
    if (!punct) continue;
    part.tail = punct[0];
    after.text = after.text.slice(punct[0].length);
  }
  const out = [];
  for (let index = 0; index < raw.length; index += 1) {
    const part = raw[index];
    const next = raw[index + 1];
    if (!part.em && next?.em) {
      const match = part.text.match(/^(.*?)(\s*)(\S+)\s*$/);
      if (match && match[3].length <= 4) {
        if (match[1]) out.push({ em: false, text: match[1] });
        out.push({ keep: true, lead: match[3], em: next.text, tail: next.tail || "" });
        index += 1;
        continue;
      }
    }
    out.push(part);
  }
  return out;
});

const groups = computed(() => {
  let index = 0;
  return parts.value
    .map((part) => {
      if (part.keep) {
        return {
          keep: true,
          words: [
            { text: part.lead.trim() },
            { text: part.em, em: true, tail: part.tail || "" },
          ].filter((word) => word.text),
        };
      }
      if (part.em) return { keep: false, words: [{ text: part.text, em: true, tail: part.tail || "" }] };
      const words = part.text
        .split(/\s+/)
        .filter(Boolean)
        .map((text) => ({ text, tail: "" }));
      return words.length ? { keep: false, words } : null;
    })
    .filter(Boolean)
    .map((group) => ({
      ...group,
      words: group.words.map((word) => ({ ...word, index: index++ })),
    }));
});

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function onScreen(el) {
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
}

onMounted(() => {
  if (props.motion === "hero") return;
  revealTimer = window.setTimeout(() => {
    if (!root.value || !onScreen(root.value)) return;
    const hidden = [...root.value.querySelectorAll(".w-i")].filter((word) => getComputedStyle(word).transform !== "none");
    if (!hidden.length) return;
    context?.revert();
    hidden.forEach((word) => {
      word.style.transform = "none";
    });
  }, 1500);
  stopReady = onMotionReady(({ gsap }) => {
    if (!root.value || reducedMotion()) return;
    const words = root.value.querySelectorAll(".w-i");
    if (!words.length || onScreen(root.value)) return;
    const list = [...words];
    ensureScrollTrigger().then(() => {
    if (!root.value) return;
    context = gsap.context(() => {
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: root.value, start: "top 88%", once: true },
      });
      const plainCount = list.filter((word) => !word.querySelector("em")).length;
      let plainIndex = 0;
      let italicIndex = 0;
      list.forEach((word) => {
        const italic = Boolean(word.querySelector("em"));
        const at = italic
          ? plainCount * 0.035 + 0.1 + italicIndex++ * 0.035
          : plainIndex++ * 0.035;
        timeline.fromTo(
          word,
          { yPercent: 115, rotation: 4 },
          { yPercent: 0, rotation: 0, duration: 1.2, ease: "expo.out" },
          at
        );
      });
    }, root.value);
    });
  });
});

onBeforeUnmount(() => {
  window.clearTimeout(revealTimer);
  stopReady();
  context?.revert();
});
</script>

<style scoped>
.ui-section-header {
  display: grid;
  gap: 16px;
}

.ui-section-title {
  max-width: min(16ch, 100%);
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.75rem, 6vw, 5.5rem);
  font-weight: 600;
  line-height: 0.98;
  letter-spacing: -0.03em;
  text-wrap: balance;
  color: var(--ink);
}

.keep {
  white-space: nowrap;
}

.w {
  display: inline-block;
  overflow: hidden;
  vertical-align: top;
  padding-bottom: 0.08em;
}

.w-i {
  display: inline-block;
}

.ui-section-title em {
  font-family: var(--font-serif);
  font-style: italic;
  font-weight: 400;
  letter-spacing: -0.03em;
  color: var(--accent-text);
}
</style>
