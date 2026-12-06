import { ref } from "vue";

export const toasts = ref([]);

export function pushToast(message) {
  const id = crypto.randomUUID();
  toasts.value = [...toasts.value, { id, message }];
  window.setTimeout(() => {
    toasts.value = toasts.value.filter((item) => item.id !== id);
  }, 3200);
}
