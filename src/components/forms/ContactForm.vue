<template>
  <form class="public-form contact-form" novalidate @submit.prevent="onSubmit">
    <p class="hp" aria-hidden="true">
      <label>Site web<input v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" /></label>
    </p>

    <label>
      {{ t("contact.name") }}
      <input v-model="form.name" name="name" type="text" autocomplete="name" required maxlength="120" />
    </label>
    <label>
      {{ t("contact.phone") }}
      <input v-model="form.phone" name="phone" type="tel" autocomplete="tel" maxlength="30" />
    </label>
    <label>
      {{ t("contact.email") }}
      <input v-model="form.email" name="email" type="email" autocomplete="email" maxlength="160" />
    </label>
    <p class="public-note">{{ t("contact.reachHint") }}</p>
    <label>
      {{ t("contact.subject") }}
      <input v-model="form.subject" name="subject" type="text" maxlength="160" />
    </label>
    <label>
      {{ t("contact.message") }}
      <textarea v-model="form.message" name="message" maxlength="4000" rows="5" required></textarea>
    </label>

    <p v-if="error" class="public-note error" role="alert">{{ error }}</p>
    <p v-if="done" class="public-note success" role="status">{{ t("contact.success") }}</p>

    <div class="public-actions">
      <Button type="submit" arrow :disabled="sending || done">{{ sending ? t("contact.sending") : t("contact.submit") }}</Button>
      <Button v-if="waHref" :href="waHref" external variant="ghost">{{ t("contact.whatsapp") }}</Button>
    </div>
  </form>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import { submitContact } from "../../lib/contact.js";
import { whatsappUrl } from "../../lib/whatsapp.js";

const props = defineProps({
  whatsapp: { type: String, default: "" },
});

const { t } = useI18n();
const sending = ref(false);
const done = ref(false);
const error = ref("");

const form = reactive({
  website: "",
  name: "",
  phone: "",
  email: "",
  subject: "",
  message: "",
});

const waHref = computed(() => {
  if (!props.whatsapp) return "";
  const bits = [
    t("contact.waDefault"),
    form.name && `${t("contact.name")} : ${form.name}`,
    form.phone && `${t("contact.phone")} : ${form.phone}`,
    form.email && `${t("contact.email")} : ${form.email}`,
    form.subject && `${t("contact.subject")} : ${form.subject}`,
    form.message,
  ].filter(Boolean);
  return whatsappUrl(props.whatsapp, bits.join("\n"));
});

async function onSubmit() {
  error.value = "";
  sending.value = true;
  try {
    const result = await submitContact({
      website: form.website,
      name: form.name,
      phone: form.phone,
      email: form.email,
      subject: form.subject,
      message: form.message,
    });
    if (result.ok) {
      done.value = true;
      return;
    }
    if (result.error === "rate") error.value = t("contact.errorRate");
    else if (result.error === "config") error.value = t("contact.errorConfig");
    else if (result.error === "validation") {
      if (result.fields.includes("email")) error.value = t("contact.errorEmail");
      else if (result.fields.includes("name")) error.value = t("contact.errorName");
      else if (result.fields.includes("reach")) error.value = t("contact.errorReach");
      else if (result.fields.includes("phone")) error.value = t("contact.errorPhone");
      else if (result.fields.includes("message")) error.value = t("contact.errorMessage");
      else error.value = result.message || t("contact.errorValidation");
    } else error.value = t("contact.errorGeneric");
  } catch {
    error.value = t("contact.errorGeneric");
  } finally {
    sending.value = false;
  }
}
</script>

<style scoped>
.contact-form {
  position: relative;
  max-width: 36rem;
}
</style>
