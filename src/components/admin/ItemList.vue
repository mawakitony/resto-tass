<template>
  <div>
    <div class="item-tools">
      <input
        :value="query"
        type="search"
        placeholder="Rechercher un titre"
        aria-label="Rechercher un titre"
        @input="$emit('update:query', $event.target.value)"
      />
      <select :value="status" aria-label="Filtrer par état" @change="$emit('update:status', $event.target.value)">
        <option value="all">Tous</option>
        <option value="published">{{ inbox ? "Traité" : "Publié" }}</option>
        <option value="draft">{{ inbox ? "Nouveau" : "Brouillon" }}</option>
      </select>
    </div>
    <p v-if="!items.length">Aucun élément ne correspond.</p>
    <div v-else class="item-list">
      <article v-for="item in items" :key="item.id" class="item-row" :data-item="item.id">
        <img v-if="item.thumb" :src="item.thumb" alt="" />
        <span v-else class="item-fallback"></span>
        <div class="item-copy">
          <strong>{{ item.title }}</strong>
          <p>{{ item.when }}</p>
        </div>
        <div class="item-actions">
          <StatusBadge :published="item.published" :inbox="inbox" />
          <button type="button" class="admin-btn ghost" @click="$emit('edit', item.id)">{{ inbox ? "Ouvrir" : "Modifier" }}</button>
          <div class="item-more">
            <button
              type="button"
              class="admin-btn ghost"
              :aria-expanded="menu === item.id"
              aria-haspopup="menu"
              aria-label="Autres actions"
              @click="menu = menu === item.id ? '' : item.id"
            >
              …
            </button>
            <div v-if="menu === item.id" class="item-menu" role="menu">
              <button v-if="!inbox" type="button" role="menuitem" @click="run('move', item.id, -1)">Monter</button>
              <button v-if="!inbox" type="button" role="menuitem" @click="run('move', item.id, 1)">Descendre</button>
              <button type="button" role="menuitem" @click="run('toggle', item.id)">
                {{ inbox ? (item.published ? "Marquer nouveau" : "Marquer traité") : item.published ? "Dépublier" : "Publier" }}
              </button>
              <button type="button" role="menuitem" @click="run('remove', item.id)">Supprimer</button>
            </div>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import StatusBadge from "./StatusBadge.vue";

defineProps({
  items: { type: Array, default: () => [] },
  query: { type: String, default: "" },
  status: { type: String, default: "all" },
  inbox: { type: Boolean, default: false },
});

const emit = defineEmits(["update:query", "update:status", "edit", "move", "toggle", "remove"]);
const menu = ref("");

function run(name, id, extra) {
  menu.value = "";
  emit(name, id, extra);
}
</script>
