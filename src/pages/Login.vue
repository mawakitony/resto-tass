<template>
  <div class="admin-app">
    <section class="auth-screen">
      <form class="auth-card" @submit.prevent="submit">
        <h1>{{ site.name }} — Administration</h1>
        <p>Accès réservé.</p>
        <label class="field">
          <span>E-mail</span>
          <input v-model="email" type="email" autocomplete="username" required :disabled="sending" />
        </label>
        <label class="field">
          <span>Mot de passe</span>
          <input v-model="password" type="password" autocomplete="current-password" required :disabled="sending" />
        </label>
        <p v-if="error" class="auth-error" role="alert">{{ error }}</p>
        <p v-if="notice" role="status">{{ notice }}</p>
        <button type="submit" class="admin-btn" :disabled="sending">{{ mode === "login" && sending ? "Connexion…" : "Se connecter" }}</button>
        <button type="button" class="auth-link" :disabled="sending" @click="forgot">
          {{ mode === "reset" && sending ? "Envoi…" : "Mot de passe oublié" }}
        </button>
      </form>
    </section>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useHead } from "@unhead/vue";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../stores/auth";
import { site } from "../config/site.js";
import "../components/admin/admin.css";

useHead({
  title: "Connexion",
  meta: [{ name: "robots", content: "noindex, nofollow" }],
});

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const email = ref("");
const password = ref("");
const error = ref("");
const notice = ref("");
const sending = ref(false);
const mode = ref("");

function nextPath() {
  const next = typeof route.query.next === "string" ? route.query.next : "";
  return next.startsWith("/admin") ? next : "/admin";
}

async function submit() {
  error.value = "";
  notice.value = "";
  mode.value = "login";
  sending.value = true;
  try {
    await auth.signIn(email.value.trim(), password.value);
    router.push(nextPath());
  } catch (caught) {
    error.value = caught?.message === "not-admin" ? "Ce compte n'est pas administrateur." : "E-mail ou mot de passe incorrect.";
  } finally {
    sending.value = false;
    mode.value = "";
  }
}

onMounted(async () => {
  await auth.ensure();
  if (auth.session && auth.admin) router.replace(nextPath());
});

async function forgot() {
  error.value = "";
  notice.value = "";
  if (!email.value.trim()) {
    error.value = "Indiquez votre e-mail.";
    return;
  }
  if (!supabase) {
    error.value = "L'envoi de l'e-mail a échoué.";
    return;
  }
  mode.value = "reset";
  sending.value = true;
  try {
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.value.trim(), {
      redirectTo: `${window.location.origin}/reinitialiser-mot-de-passe`,
    });
    if (resetError) throw resetError;
    notice.value = "Si ce compte existe, un e-mail de réinitialisation vient d'être envoyé.";
  } catch {
    error.value = "L'envoi de l'e-mail a échoué.";
  } finally {
    sending.value = false;
    mode.value = "";
  }
}
</script>
