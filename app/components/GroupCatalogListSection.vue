<template>
  <section :class="compact ? 'card-style catalog-sidebar-panel' : 'catalog-panel'">
    <GroupCardHeader
      :title="title ?? labels.plural"
      :to="to"
      :link-label="linkLabel"
      :compact="compact"
    />
    <CatalogList v-if="items.length" :items="items" :country="country" :compact="compact" :detailed="!compact" />
    <p v-else class="empty-list">Ainda não há {{ labels.plural.toLowerCase() }} neste grupo.</p>
  </section>
</template>

<script setup lang="ts">
import { catalogLabels, type CatalogItem, type CatalogKind } from '~/utils/catalog';

const props = defineProps<{
  kind: CatalogKind;
  items: CatalogItem[];
  country: string;
  title?: string;
  compact?: boolean;
  to?: string;
  linkLabel?: string;
}>();

const labels = computed(() => catalogLabels[props.kind]);
</script>

<style scoped>
.catalog-panel {
  padding: 1rem;
  border-radius: 10px;
  border: 1px solid var(--border-color);
  background: var(--card-bg);
}
.catalog-panel :deep(h2) {
  margin: 0;
  font-size: 1.15rem;
  color: var(--primary-color-dark);
}
.catalog-sidebar-panel { padding: 1rem 1.1rem; }
.empty-list { margin: 0; }
</style>
