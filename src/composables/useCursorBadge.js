import { onMounted } from "vue";
import { enqueueMotion } from "../motion/queue";

export function useCursorBadge() {
  onMounted(() => {
    enqueueMotion(
      () => import("../motion/cursorBadge.js").then((mod) => mod.ensureCursorBadge()),
      { skipOnCoarse: true, priority: 60 }
    );
  });
}
