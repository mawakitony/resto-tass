<template>
  <form class="public-form review-form" novalidate @submit.prevent="onSubmit">
    <p class="hp" aria-hidden="true">
      <label>Site web<input v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" /></label>
    </p>

    <fieldset class="rating-field">
      <legend>{{ t("reviews.form.rating") }}</legend>
      <div class="rating-stars" role="radiogroup" :aria-label="t('reviews.form.rating')">
        <label v-for="n in 5" :key="n" class="rating-star" :class="{ 'is-on': form.rating >= n }">
          <input v-model.number="form.rating" type="radio" name="rating" :value="n" />
          <span class="sr-only">{{ t("reviews.stars", { rating: n }) }}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z" fill="currentColor" />
          </svg>
        </label>
      </div>
    </fieldset>

    <label>
      {{ t("reviews.form.firstName") }}
      <input v-model="form.first_name" name="first_name" type="text" autocomplete="given-name" required minlength="2" maxlength="40" />
    </label>

    <label>
      {{ t("reviews.form.context") }}
      <select v-model="form.visit_context" name="visit_context">
        <option value="">{{ t("reviews.form.contextAny") }}</option>
        <option v-for="item in contexts" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
    </label>

    <label>
      {{ t("reviews.form.body") }}
      <textarea v-model="form.body" name="body" maxlength="1000" rows="5" required></textarea>
    </label>
    <p class="public-note" aria-live="polite">{{ t("reviews.form.counter", { count: form.body.trim().length }) }}</p>

    <label>
      {{ t("reviews.form.email") }}
      <input v-model="form.email" name="email" type="email" autocomplete="email" maxlength="160" />
    </label>
    <label>
      {{ t("reviews.form.phone") }}
      <input v-model="form.phone" name="phone" type="tel" autocomplete="tel" maxlength="30" />
    </label>
    <p class="public-note">{{ t("reviews.form.contactHint") }}</p>

    <label class="consent">
      <input v-model="form.consent" name="consent" type="checkbox" />
      <span>{{ t("reviews.form.consent") }}</span>
    </label>

    <p v-if="error" class="public-note error" role="alert">{{ error }}</p>
    <p v-if="done" class="public-note success" role="status">{{ t("reviews.form.success") }}</p>

    <div class="public-actions">
      <Button type="submit" arrow :disabled="sending || done">{{ sending ? t("reviews.form.sending") : t("reviews.form.submit") }}</Button>
    </div>
  </form>
</template>

<script setup>
import { reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import { submitAvis } from "../../lib/avis.js";
import { VISIT_CONTEXTS } from "../../lib/reviews.js";

const { t } = useI18n();
const sending = ref(false);
const done = ref(false);
const error = ref("");
const contexts = VISIT_CONTEXTS;

const form = reactive({
  website: "",
  rating: 0,
  first_name: "",
  visit_context: "",
  body: "",
  email: "",
  phone: "",
  consent: false,
});

async function onSubmit() {
  error.value = "";
  sending.value = true;
  try {
    const result = await submitAvis({
      website: form.website,
      rating: form.rating,
      first_name: form.first_name,
      visit_context: form.visit_context,
      body: form.body,
      email: form.email,
      phone: form.phone,
      consent: form.consent,
    });
    if (result.ok) {
      done.value = true;
      return;
    }
    if (result.error === "rate") error.value = t("reviews.form.errorRate");
    else if (result.error === "config") error.value = t("reviews.form.errorConfig");
    else if (result.error === "validation") error.value = result.message || t("reviews.form.errorValidation");
    else error.value = t("reviews.form.errorGeneric");
  } catch {
    error.value = t("reviews.form.errorGeneric");
  } finally {
    sending.value = false;
  }
}
</script>

<style scoped>
.review-form {
  position: relative;
  max-width: 36rem;
}

.rating-field {
  margin: 0;
  padding: 0;
  border: 0;
}

.rating-field legend {
  margin-bottom: 8px;
}

.rating-stars {
  display: flex;
  gap: 4px;
}

.rating-star {
  position: relative;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  color: var(--line-strong);
  cursor: pointer;
}

.rating-star input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.rating-star svg {
  width: 28px;
  height: 28px;
  pointer-events: none;
}

.rating-star.is-on,
.rating-star:focus-within {
  color: var(--accent);
}

.rating-star:focus-within {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  border-radius: 8px;
}

.consent {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  min-height: 44px;
}

.consent input {
  width: 22px;
  height: 22px;
  min-height: 22px;
  justify-self: center;
}
</style>
