import { ref } from "vue";
import { defineStore } from "pinia";
import { supabase } from "../lib/supabase";

export const useAuthStore = defineStore("auth", () => {
  const session = ref(null);
  const admin = ref(false);
  const ready = ref(false);
  let pending = null;
  let listening = false;

  async function refreshAdmin() {
    if (!supabase || !session.value) {
      admin.value = false;
      return;
    }
    const { data, error } = await supabase.rpc("is_admin");
    admin.value = !error && data === true;
  }

  async function ensure() {
    if (ready.value) return;
    if (pending) return pending;
    pending = (async () => {
      if (!supabase) {
        ready.value = true;
        return;
      }
      const { data } = await supabase.auth.getSession();
      session.value = data.session;
      await refreshAdmin();
      if (!listening) {
        listening = true;
        supabase.auth.onAuthStateChange(async (_event, next) => {
          session.value = next;
          await refreshAdmin();
        });
      }
      ready.value = true;
    })().finally(() => {
      pending = null;
    });
    return pending;
  }

  async function signIn(email, password) {
    if (!supabase) throw new Error("config");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    session.value = data.session;
    ready.value = true;
    await refreshAdmin();
    if (!admin.value) {
      await supabase.auth.signOut();
      session.value = null;
      admin.value = false;
      throw new Error("not-admin");
    }
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    session.value = null;
    admin.value = false;
  }

  return { session, admin, ready, ensure, signIn, signOut };
});
