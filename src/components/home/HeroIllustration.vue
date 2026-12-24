<template>
  <svg class="illu" :viewBox="viewBox" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="illu-sky" x1="0" y1="0" x2="0" y2="1">
        <stop class="sky-top" offset="0" />
        <stop class="sky-mid" offset="0.58" />
        <stop class="sky-low" offset="1" />
      </linearGradient>
    </defs>

    <rect width="1000" height="1000" fill="url(#illu-sky)" />
    <circle class="sun" cx="820" cy="118" r="54" />
    <path class="hill" d="M0 292 C 160 258, 310 304, 470 276 S 760 246, 1000 286 L 1000 1000 L 0 1000 Z" />
    <path class="terrace" d="M0 390 C 180 358, 390 404, 620 372 S 860 348, 1000 386 L 1000 1000 L 0 1000 Z" />

    <g class="court">
      <rect x="548" y="214" width="400" height="168" rx="20" />
      <rect class="court-line" x="568" y="232" width="360" height="132" rx="8" />
      <circle class="court-line" cx="748" cy="298" r="26" />
      <path class="court-line" d="M568 298 H 928" />
      <rect class="pole" x="904" y="248" width="8" height="86" rx="3" />
      <rect class="board" x="868" y="242" width="52" height="36" rx="5" />
      <circle class="rim" cx="894" cy="286" r="12" />
      <path class="net" d="M882 288 Q 894 314 906 288" />
      <circle class="ball" cx="868" cy="276" r="10" />

      <g transform="translate(640 348)">
        <rect class="kit-green" x="-13" y="-6" width="26" height="40" rx="12" />
        <circle class="skin-b" cx="0" cy="-28" r="16" />
        <path class="hair" d="M-15 -32 Q 0 -50 15 -32 Q 8 -42 0 -44 Q -8 -42 -15 -32" />
        <circle class="eye" cx="-5" cy="-29" r="1.8" />
        <circle class="eye" cx="5" cy="-29" r="1.8" />
        <path class="smile" d="M-5 -21 Q 0 -17 5 -21" />
        <rect class="leg" x="-16" y="32" width="12" height="26" rx="6" />
        <rect class="leg" x="4" y="32" width="12" height="26" rx="6" />
        <circle class="ball" cx="26" cy="10" r="9" />
      </g>
      <g transform="translate(760 354)">
        <rect class="kit-red" x="-13" y="-4" width="26" height="38" rx="12" />
        <circle class="skin-d" cx="0" cy="-26" r="16" />
        <path class="hair" d="M-15 -30 Q 0 -48 15 -30" />
        <circle class="eye" cx="-5" cy="-27" r="1.8" />
        <circle class="eye" cx="5" cy="-27" r="1.8" />
        <path class="smile" d="M-5 -19 Q 0 -15 5 -19" />
        <rect class="leg-deep" x="-15" y="32" width="12" height="24" rx="6" />
        <rect class="leg-deep" x="3" y="32" width="12" height="24" rx="6" />
      </g>
      <g transform="translate(848 340)">
        <rect class="kit-orange" x="-12" y="-8" width="24" height="36" rx="11" />
        <circle class="skin-a" cx="0" cy="-28" r="15" />
        <path class="hair" d="M-14 -32 Q 0 -48 14 -32" />
        <circle class="eye" cx="-4" cy="-29" r="1.7" />
        <circle class="eye" cx="5" cy="-29" r="1.7" />
        <path class="smile" d="M-4 -22 Q 0 -18 5 -22" />
        <path class="arm-a" d="M10 -2 Q 28 -18 22 -34" />
        <rect class="leg" x="-14" y="26" width="11" height="24" rx="5" />
        <rect class="leg" x="3" y="26" width="11" height="24" rx="5" />
      </g>
    </g>

    <g class="tree" transform="translate(168 392)">
      <rect class="trunk" x="-12" y="28" width="24" height="168" rx="10" />
      <circle class="leaf" cx="0" cy="0" r="86" />
      <circle class="leaf-deep" cx="-52" cy="22" r="52" />
      <circle class="leaf-mid" cx="54" cy="16" r="54" />
    </g>
    <g class="tree" transform="translate(838 378)">
      <rect class="trunk" x="-12" y="24" width="24" height="172" rx="10" />
      <circle class="leaf" cx="0" cy="0" r="82" />
      <circle class="leaf-mid" cx="-48" cy="24" r="48" />
      <circle class="leaf-deep" cx="50" cy="14" r="50" />
    </g>
    <g class="tree" transform="translate(392 548)">
      <rect class="trunk" x="-10" y="18" width="20" height="132" rx="8" />
      <circle class="leaf" cx="0" cy="0" r="68" />
      <circle class="leaf-deep" cx="-40" cy="18" r="40" />
      <circle class="leaf-mid" cx="38" cy="14" r="42" />
    </g>

    <path class="wire" d="M168 348 C 320 430, 470 330, 620 392 S 780 440, 838 336" />
    <path class="wire" d="M210 470 C 290 530, 340 500, 410 548" />
    <g class="bulbs">
      <circle cx="230" cy="392" r="7" />
      <circle cx="300" cy="408" r="7" />
      <circle cx="372" cy="392" r="7" />
      <circle cx="448" cy="372" r="7" />
      <circle cx="524" cy="378" r="7" />
      <circle cx="600" cy="398" r="7" />
      <circle cx="676" cy="414" r="7" />
      <circle cx="752" cy="400" r="7" />
      <circle cx="250" cy="500" r="6" />
      <circle cx="310" cy="518" r="6" />
      <circle cx="368" cy="530" r="6" />
    </g>

    <ellipse class="floor" cx="560" cy="548" rx="176" ry="64" />
    <ellipse class="floor-ring" cx="560" cy="548" rx="132" ry="44" />
    <g transform="translate(668 512)">
      <rect class="speaker" x="-24" y="-6" width="48" height="58" rx="10" />
      <circle class="speaker-cone" cx="0" cy="20" r="13" />
      <circle class="ball" cx="0" cy="20" r="5" />
      <rect class="kit-green" x="-9" y="-28" width="18" height="24" rx="5" />
    </g>
    <path class="note" d="M628 468 q 10 -18 4 -32" />
    <circle class="note-head" cx="636" cy="432" r="6" />
    <path class="note-red" d="M654 486 q 12 -16 6 -30" />
    <circle class="note-head-red" cx="664" cy="452" r="5" />

    <g transform="translate(486 530)">
      <rect class="kit-orange" x="-16" y="-4" width="32" height="52" rx="14" />
      <circle class="skin-a" cx="0" cy="-30" r="18" />
      <path class="hair" d="M-17 -34 Q 0 -56 17 -34 Q 10 -46 0 -48 Q -10 -46 -17 -34" />
      <circle class="eye" cx="-6" cy="-31" r="2" />
      <circle class="eye" cx="6" cy="-31" r="2" />
      <path class="smile" d="M-6 -22 Q 0 -17 6 -22" />
      <path class="arm-a" d="M-14 8 Q -32 -6 -24 -22" />
      <path class="arm-a" d="M14 6 Q 34 -4 28 -20" />
      <rect class="leg" x="-18" y="46" width="13" height="30" rx="6" />
      <rect class="leg" x="5" y="46" width="13" height="30" rx="6" />
    </g>
    <g transform="translate(548 512)">
      <path class="dress" d="M-18 4 Q 0 -8 18 4 L 24 54 Q 0 64 -24 54 Z" />
      <circle class="skin-c" cx="0" cy="-28" r="18" />
      <path class="hair" d="M-18 -30 Q -4 -56 16 -28 Q 8 -46 -2 -48 Q -14 -44 -18 -30" />
      <circle class="eye" cx="-6" cy="-29" r="2" />
      <circle class="eye" cx="6" cy="-29" r="2" />
      <path class="smile" d="M-5 -20 Q 1 -15 6 -20" />
      <path class="arm-c" d="M-16 10 Q -36 0 -30 -18" />
      <path class="arm-c" d="M16 8 Q 36 -8 30 -24" />
      <path class="leg-stroke" d="M-8 56 Q -18 78 -6 88" />
      <path class="leg-stroke" d="M10 56 Q 22 76 12 90" />
    </g>
    <g transform="translate(612 534)">
      <rect class="kit-green" x="-15" y="-2" width="30" height="50" rx="14" />
      <circle class="skin-b" cx="0" cy="-28" r="17" />
      <path class="hair" d="M-16 -32 Q 0 -52 16 -32" />
      <circle class="eye" cx="-5" cy="-29" r="1.9" />
      <circle class="eye" cx="6" cy="-29" r="1.9" />
      <path class="smile" d="M-5 -21 Q 0 -16 6 -21" />
      <path class="arm-b" d="M-13 10 Q -30 2 -26 -14" />
      <path class="arm-b" d="M13 8 Q 32 -2 26 -18" />
      <rect class="leg-deep" x="-16" y="46" width="12" height="28" rx="6" />
      <rect class="leg-deep" x="4" y="46" width="12" height="28" rx="6" />
    </g>
    <g transform="translate(528 586)">
      <rect class="kit-paper" x="-14" y="-2" width="28" height="44" rx="13" />
      <circle class="skin-d" cx="0" cy="-26" r="16" />
      <path class="hair" d="M-15 -30 Q 0 -48 15 -30" />
      <circle class="eye" cx="-5" cy="-27" r="1.8" />
      <circle class="eye" cx="5" cy="-27" r="1.8" />
      <path class="smile" d="M-5 -19 Q 0 -15 5 -19" />
      <rect class="leg" x="-15" y="40" width="12" height="26" rx="6" />
      <rect class="leg" x="3" y="40" width="12" height="26" rx="6" />
    </g>
    <g transform="translate(590 592)">
      <rect class="kit-orange" x="-14" y="-2" width="28" height="42" rx="13" />
      <circle class="skin-a" cx="0" cy="-26" r="16" />
      <path class="hair" d="M-15 -28 Q 0 -46 16 -26" />
      <circle class="eye" cx="-5" cy="-27" r="1.8" />
      <circle class="eye" cx="5" cy="-27" r="1.8" />
      <path class="smile" d="M-4 -19 Q 1 -15 5 -19" />
      <rect class="leg" x="-15" y="38" width="12" height="26" rx="6" />
      <rect class="leg" x="3" y="38" width="12" height="26" rx="6" />
    </g>

    <!-- Table sous l'arbre de gauche -->
    <ellipse class="table" cx="196" cy="700" rx="108" ry="32" />
    <rect class="trunk" x="186" y="700" width="18" height="52" rx="7" />
    <rect class="bottle" x="150" y="668" width="12" height="30" rx="4" />
    <rect class="glass" x="176" y="672" width="12" height="26" rx="4" />
    <ellipse class="plate" cx="214" cy="682" rx="18" ry="8" />
    <circle class="food" cx="214" cy="680" r="6" />
    <g transform="translate(108 708)">
      <rect class="kit-orange" x="-18" y="-8" width="36" height="42" rx="15" />
      <circle class="skin-a" cx="4" cy="-34" r="18" />
      <path class="hair" d="M-12 -38 Q 4 -60 20 -36" />
      <circle class="eye" cx="-1" cy="-35" r="2" />
      <circle class="eye" cx="10" cy="-35" r="2" />
      <path class="smile" d="M0 -26 Q 5 -21 11 -26" />
      <rect class="bottle" x="16" y="-28" width="10" height="26" rx="3" transform="rotate(-32 21 -16)" />
    </g>
    <g transform="translate(176 742)">
      <rect class="kit-green" x="-18" y="-6" width="36" height="40" rx="15" />
      <circle class="skin-c" cx="0" cy="-32" r="18" />
      <path class="hair" d="M-17 -34 Q 0 -58 18 -34 Q 10 -48 0 -50 Q -10 -48 -17 -34" />
      <circle class="eye" cx="-6" cy="-33" r="2" />
      <circle class="eye" cx="6" cy="-33" r="2" />
      <path class="smile" d="M-5 -24 Q 0 -19 6 -24" />
      <rect class="glass" x="16" y="-30" width="10" height="24" rx="3" transform="rotate(20 21 -18)" />
    </g>
    <g transform="translate(250 734)">
      <rect class="kit-red" x="-17" y="-6" width="34" height="40" rx="15" />
      <circle class="skin-b" cx="-2" cy="-32" r="18" />
      <path class="hair" d="M-18 -36 Q -2 -56 14 -32" />
      <circle class="eye" cx="-8" cy="-33" r="2" />
      <circle class="eye" cx="3" cy="-33" r="2" />
      <path class="smile" d="M-7 -24 Q -2 -19 4 -24" />
    </g>
    <g transform="translate(292 688)">
      <rect class="kit-paper" x="-16" y="-4" width="32" height="36" rx="14" />
      <circle class="skin-d" cx="0" cy="-28" r="17" />
      <path class="hair" d="M-16 -32 Q 0 -50 16 -32" />
      <circle class="eye" cx="-5" cy="-29" r="1.9" />
      <circle class="eye" cx="6" cy="-29" r="1.9" />
      <path class="smile" d="M-4 -21 Q 1 -16 6 -21" />
    </g>

    <!-- Table sous l'arbre de droite -->
    <ellipse class="table" cx="812" cy="708" rx="104" ry="30" />
    <rect class="trunk" x="802" y="708" width="18" height="50" rx="7" />
    <rect class="bottle" x="776" y="676" width="12" height="30" rx="4" />
    <rect class="glass" x="820" y="678" width="12" height="26" rx="4" />
    <ellipse class="plate" cx="800" cy="690" rx="17" ry="7" />
    <g transform="translate(734 716)">
      <rect class="kit-green" x="-17" y="-6" width="34" height="40" rx="15" />
      <circle class="skin-b" cx="3" cy="-32" r="18" />
      <path class="hair" d="M-12 -36 Q 4 -56 18 -32" />
      <circle class="eye" cx="-2" cy="-33" r="2" />
      <circle class="eye" cx="9" cy="-33" r="2" />
      <path class="smile" d="M-1 -24 Q 4 -19 10 -24" />
      <rect class="bottle" x="16" y="-26" width="10" height="26" rx="3" transform="rotate(-24 21 -14)" />
    </g>
    <g transform="translate(812 748)">
      <rect class="kit-orange" x="-18" y="-4" width="36" height="38" rx="15" />
      <circle class="skin-a" cx="0" cy="-30" r="18" />
      <path class="hair" d="M-17 -32 Q 0 -56 17 -32 Q 9 -46 0 -48 Q -9 -46 -17 -32" />
      <circle class="eye" cx="-6" cy="-31" r="2" />
      <circle class="eye" cx="6" cy="-31" r="2" />
      <path class="smile" d="M-5 -22 Q 0 -17 6 -22" />
    </g>
    <g transform="translate(888 714)">
      <rect class="kit-red" x="-17" y="-6" width="34" height="40" rx="15" />
      <circle class="skin-d" cx="-2" cy="-32" r="18" />
      <path class="hair" d="M-18 -34 Q -2 -54 14 -32" />
      <circle class="eye" cx="-8" cy="-33" r="2" />
      <circle class="eye" cx="3" cy="-33" r="2" />
      <path class="smile" d="M-7 -24 Q -2 -19 4 -24" />
      <rect class="glass" x="-24" y="-26" width="10" height="24" rx="3" transform="rotate(22 -19 -14)" />
    </g>

    <!-- Table avant, sous le petit arbre -->
    <ellipse class="table" cx="430" cy="812" rx="118" ry="34" />
    <rect class="trunk" x="420" y="812" width="18" height="48" rx="7" />
    <ellipse class="plate" cx="404" cy="792" rx="20" ry="8" />
    <rect class="glass" x="458" y="780" width="12" height="26" rx="4" />
    <circle class="cake" cx="388" cy="786" r="8" />
    <rect class="fries" x="430" y="778" width="16" height="12" rx="3" />
    <g transform="translate(332 824)">
      <rect class="kit-red" x="-17" y="-4" width="34" height="36" rx="14" />
      <circle class="skin-c" cx="3" cy="-28" r="18" />
      <path class="hair" d="M-12 -32 Q 4 -52 18 -28" />
      <circle class="eye" cx="-2" cy="-29" r="2" />
      <circle class="eye" cx="9" cy="-29" r="2" />
      <path class="smile" d="M-1 -20 Q 4 -15 10 -20" />
    </g>
    <g transform="translate(404 856)">
      <rect class="kit-green" x="-18" y="-2" width="36" height="34" rx="14" />
      <circle class="skin-a" cx="0" cy="-26" r="18" />
      <path class="hair" d="M-17 -28 Q 0 -50 17 -28" />
      <circle class="eye" cx="-6" cy="-27" r="2" />
      <circle class="eye" cx="6" cy="-27" r="2" />
      <path class="smile" d="M-5 -18 Q 0 -13 6 -18" />
      <rect class="glass" x="16" y="-22" width="10" height="22" rx="3" transform="rotate(16 21 -12)" />
    </g>
    <g transform="translate(492 848)">
      <rect class="kit-paper" x="-17" y="-4" width="34" height="36" rx="14" />
      <circle class="skin-d" cx="-1" cy="-28" r="18" />
      <path class="hair" d="M-17 -30 Q 0 -50 16 -30 Q 8 -42 -1 -44 Q -10 -42 -17 -30" />
      <circle class="eye" cx="-7" cy="-29" r="2" />
      <circle class="eye" cx="4" cy="-29" r="2" />
      <path class="smile" d="M-6 -20 Q -1 -15 5 -20" />
    </g>
    <g transform="translate(536 800)">
      <rect class="kit-orange" x="-16" y="-2" width="32" height="34" rx="14" />
      <circle class="skin-b" cx="0" cy="-26" r="17" />
      <path class="hair" d="M-16 -30 Q 0 -48 16 -30" />
      <circle class="eye" cx="-5" cy="-27" r="1.9" />
      <circle class="eye" cx="6" cy="-27" r="1.9" />
      <path class="smile" d="M-4 -19 Q 1 -14 6 -19" />
    </g>

    <!-- Serveurs -->
    <g transform="translate(318 612)">
      <rect class="kit-ink" x="-16" y="-4" width="32" height="62" rx="14" />
      <circle class="skin-b" cx="0" cy="-30" r="18" />
      <path class="hair" d="M-17 -34 Q 0 -54 17 -34" />
      <circle class="eye" cx="-6" cy="-31" r="2" />
      <circle class="eye" cx="6" cy="-31" r="2" />
      <path class="smile" d="M-5 -22 Q 0 -17 6 -22" />
      <rect class="tray" x="-36" y="6" width="72" height="10" rx="5" />
      <rect class="skewer" x="-28" y="-10" width="8" height="18" rx="2" />
      <ellipse class="plate" cx="-8" cy="-4" rx="10" ry="5" />
      <rect class="fries" x="8" y="-12" width="14" height="10" rx="2" />
      <circle class="cake" cx="28" cy="-2" r="7" />
      <rect class="leg" x="-16" y="56" width="12" height="32" rx="6" />
      <rect class="leg" x="4" y="56" width="12" height="32" rx="6" />
    </g>
    <g transform="translate(700 628)">
      <rect class="kit-deep" x="-16" y="-2" width="32" height="60" rx="14" />
      <circle class="skin-a" cx="0" cy="-28" r="18" />
      <path class="hair" d="M-17 -32 Q 0 -52 17 -32" />
      <circle class="eye" cx="-6" cy="-29" r="2" />
      <circle class="eye" cx="6" cy="-29" r="2" />
      <path class="smile" d="M-5 -20 Q 0 -15 6 -20" />
      <rect class="tray" x="-34" y="8" width="68" height="10" rx="5" />
      <rect class="bottle" x="-24" y="-18" width="10" height="26" rx="3" />
      <rect class="bottle-deep" x="-6" y="-20" width="10" height="28" rx="3" />
      <rect class="bottle-orange" x="12" y="-18" width="10" height="26" rx="3" />
      <rect class="leg" x="-16" y="56" width="12" height="30" rx="6" />
      <rect class="leg" x="4" y="56" width="12" height="30" rx="6" />
    </g>

    <g class="labels" font-family="Geist Mono, ui-monospace, monospace" font-size="18">
      <rect x="78" y="628" width="64" height="30" rx="15" />
      <text x="110" y="649" text-anchor="middle">Bar</text>
      <rect x="250" y="628" width="128" height="30" rx="15" />
      <text x="314" y="649" text-anchor="middle">Restaurant</text>
      <rect x="286" y="930" width="124" height="30" rx="15" />
      <text x="348" y="951" text-anchor="middle">Pâtisserie</text>
      <rect x="500" y="930" width="112" height="30" rx="15" />
      <text x="556" y="951" text-anchor="middle">Fast-food</text>
      <rect x="618" y="456" width="162" height="30" rx="15" />
      <text x="699" y="477" text-anchor="middle">Espace de fêtes</text>
      <rect x="848" y="176" width="92" height="30" rx="15" />
      <text x="894" y="197" text-anchor="middle">Basket</text>
    </g>
  </svg>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  compact: { type: Boolean, default: false },
});

const viewBox = computed(() => (props.compact ? "70 250 860 700" : "0 0 1000 1000"));
</script>

<style scoped>
.illu {
  --illu-sky-top: color-mix(in srgb, var(--logo-orange) 48%, var(--paper));
  --illu-sky-mid: color-mix(in srgb, var(--logo-red) 24%, var(--paper));
  --illu-sky-low: color-mix(in srgb, var(--logo-orange) 18%, var(--paper));
  --illu-sun: color-mix(in srgb, var(--logo-orange) 72%, var(--paper));
  --illu-hill: color-mix(in srgb, var(--accent) 30%, var(--paper));
  --illu-terrace: color-mix(in srgb, var(--accent) 18%, var(--paper));
  --illu-leaf: var(--accent);
  --illu-leaf-deep: var(--accent-deep);
  --illu-trunk: #6b4330;
  --illu-skin-a: #4e2f22;
  --illu-skin-b: #6a4330;
  --illu-skin-c: #3c261c;
  --illu-skin-d: #7d5238;
  --illu-table: color-mix(in srgb, var(--ink) 18%, var(--surface));
  --illu-glass: color-mix(in srgb, var(--logo-orange) 38%, var(--paper));
  --illu-court: color-mix(in srgb, var(--logo-orange) 32%, var(--paper));
  --illu-floor: color-mix(in srgb, var(--logo-red) 18%, var(--surface));
  --illu-line: color-mix(in srgb, var(--ink) 32%, transparent);
  display: block;
  width: 100%;
  height: 100%;
}

.sky-top { stop-color: var(--illu-sky-top); }
.sky-mid { stop-color: var(--illu-sky-mid); }
.sky-low { stop-color: var(--illu-sky-low); }
.sun { fill: var(--illu-sun); }
.hill { fill: var(--illu-hill); }
.terrace { fill: var(--illu-terrace); }
.court rect:first-child { fill: var(--illu-court); }
.court-line { fill: none; stroke: var(--illu-line); stroke-width: 3; }
.pole { fill: var(--ink); }
.board { fill: var(--surface); stroke: var(--ink); stroke-width: 3; }
.rim { fill: none; stroke: var(--logo-orange); stroke-width: 3; }
.net { fill: none; stroke: var(--illu-line); stroke-width: 2; }
.ball { fill: var(--logo-orange); }
.trunk { fill: var(--illu-trunk); }
.leaf { fill: var(--illu-leaf); }
.leaf-deep { fill: var(--illu-leaf-deep); }
.leaf-mid { fill: var(--accent); }
.wire { fill: none; stroke: color-mix(in srgb, var(--ink) 38%, transparent); stroke-width: 2.5; }
.bulbs { fill: var(--logo-orange); }
.floor { fill: var(--illu-floor); }
.floor-ring { fill: none; stroke: var(--illu-line); stroke-width: 2; }
.speaker { fill: var(--ink); }
.speaker-cone { fill: var(--surface); }
.note, .note-head { stroke: var(--logo-orange); fill: var(--logo-orange); }
.note, .note-red { fill: none; stroke-width: 3; stroke-linecap: round; }
.note-red, .note-head-red { stroke: var(--logo-red); fill: var(--logo-red); }
.table { fill: var(--illu-table); }
.bottle, .bottle-deep { fill: var(--accent-deep); }
.bottle-orange { fill: var(--logo-orange); }
.glass { fill: var(--illu-glass); }
.plate { fill: var(--surface); }
.food, .skewer { fill: var(--logo-red); }
.cake { fill: var(--logo-orange); }
.fries { fill: var(--logo-orange); }
.tray { fill: var(--illu-table); }
.skin-a { fill: var(--illu-skin-a); }
.skin-b { fill: var(--illu-skin-b); }
.skin-c { fill: var(--illu-skin-c); }
.skin-d { fill: var(--illu-skin-d); }
.hair, .eye, .leg, .kit-ink { fill: var(--ink); }
.leg-deep { fill: var(--accent-deep); }
.smile { fill: none; stroke: var(--ink); stroke-width: 1.6; stroke-linecap: round; }
.kit-green { fill: var(--accent); }
.kit-red, .dress { fill: var(--logo-red); }
.kit-orange { fill: var(--logo-orange); }
.kit-paper { fill: var(--surface); }
.kit-deep { fill: var(--accent-deep); }
.arm-a, .arm-b, .arm-c, .leg-stroke { fill: none; stroke-width: 8; stroke-linecap: round; }
.arm-a { stroke: var(--illu-skin-a); }
.arm-b { stroke: var(--illu-skin-b); }
.arm-c { stroke: var(--illu-skin-c); }
.leg-stroke { stroke: var(--ink); }
.labels rect { fill: var(--surface); }
.labels text { fill: var(--ink); }

:global(html[data-theme="dark"] .illu) {
  --illu-sky-top: color-mix(in srgb, var(--bg) 78%, var(--logo-red));
  --illu-sky-mid: color-mix(in srgb, var(--bg) 70%, var(--accent-deep));
  --illu-sky-low: color-mix(in srgb, var(--bg) 82%, var(--accent));
  --illu-sun: color-mix(in srgb, var(--logo-orange) 55%, var(--paper));
  --illu-hill: color-mix(in srgb, var(--accent-deep) 46%, var(--bg));
  --illu-terrace: color-mix(in srgb, var(--accent-deep) 30%, var(--bg));
  --illu-table: color-mix(in srgb, var(--paper) 16%, var(--surface));
  --illu-glass: color-mix(in srgb, var(--logo-orange) 48%, var(--surface));
  --illu-court: color-mix(in srgb, var(--logo-orange) 24%, var(--surface));
  --illu-floor: color-mix(in srgb, var(--logo-red) 20%, var(--surface));
  --illu-skin-a: #5c3828;
  --illu-skin-b: #7a4e38;
  --illu-skin-c: #4a2e22;
  --illu-skin-d: #8d6044;
  --illu-trunk: #8a5a40;
}

:global(html[data-theme="dark"] .illu .bulbs) {
  fill: color-mix(in srgb, var(--logo-orange) 78%, var(--paper));
}
</style>
