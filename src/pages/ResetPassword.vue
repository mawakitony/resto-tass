<template>
  <div class="admin-app">
    <section class="auth-screen">
      <form class="auth-card" @submit.prevent="submit">
        <h1>Nouveau mot de passe</h1>
        <p v-if="ready">Choisissez un mot de passe d'au moins 8 caractères.</p>
        <p v-else>Ouvrez le lien reçu par e-mail pour continuer.</p>
        <label v-if="ready" class="field">
          <span>Nouveau mot de passe</span>
          <input v-model="password" type="password" autocomplete="new-password" minlength="8" required :disabled="sending" />
        </label>
        <p v-if="error" class="auth-error" role="alert">{{ error }}</p>
        <p v-if="notice" role="status">{{ notice }}</p>
        <button v-if="ready" type="submit" class="admin-btn" :disabled="sending">{{ sending ? "Enregistrement…" : "Enregistrer" }}</button>
        <RouterLink class="auth-link" to="/connexion">Retour à la connexion</RouterLink>
      </form>
    </section>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { useHead } from "@unhead/vue";
import { supabase } from "../lib/supabase";
import "../components/admin/admin.css";

useHead({
  title: "Nouveau mot de passe",
  meta: [{ name: "robots", content: "noindex, nofollow" }],
});

const router = useRouter();
const password = ref("");
const error = ref("");
const notice = ref("");
const sending = ref(false);
const ready = ref(false);

async function recoverSession() {
  if (!supabase) return false;
  const search = new URLSearchParams(window.location.search);
  const code = search.get("code");
  if (code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) throw exchangeError;
  }
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  if (hash.get("access_token") && hash.get("refresh_token")) {
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: hash.get("access_token"),
      refresh_token: hash.get("refresh_token"),
    });
    if (sessionError) throw sessionError;
  }
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session);
}

async function submit() {
  error.value = "";
  notice.value = "";
  sending.value = true;
  try {
    const { error: updateError } = await supabase.auth.updateUser({ password: password.value });
    if (updateError) throw updateError;
    notice.value = "Mot de passe mis à jour.";
    router.push({ name: "login" });
  } catch {
    error.value = "La mise à jour a échoué. Rouvrez le lien reçu par e-mail.";
  } finally {
    sending.value = false;
  }
}

onMounted(async () => {
  try {
    ready.value = await recoverSession();
  } catch {
    error.value = "Ce lien n'est plus valable. Demandez un nouvel e-mail.";
  }
});
</script>
