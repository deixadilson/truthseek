<template>
  <div class="catalog-media" :class="kind">
    <img
      v-if="url && !failed"
      :src="url"
      :alt="alt"
      :width="kind === 'author' ? 480 : 400"
      height="600"
      :loading="eager ? 'eager' : 'lazy'"
      decoding="async"
      @error="failed = true"
    />
    <Icon v-else :name="catalogLabels[kind].icon" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { catalogLabels, type CatalogKind } from '~/utils/catalog';

const props = defineProps<{
  kind: CatalogKind;
  path: string | null;
  alt: string;
  eager?: boolean;
}>();
const supabase = useSupabaseClient();
const url = computed(() => {
  if (!props.path) return null;
  const bucket = props.kind === 'author' ? 'author-portraits' : 'work-covers';
  return supabase.storage.from(bucket).getPublicUrl(props.path).data.publicUrl;
});
const failed = ref(false);
watch(url, () => { failed.value = false; });
</script>

<style scoped>
.catalog-media {
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--body-bg);
  color: var(--primary-color-dark);
  aspect-ratio: 2 / 3;
}

.catalog-media.author { aspect-ratio: 4 / 5; }
.catalog-media img { width: 100%; height: 100%; object-fit: contain; }
.catalog-media > .iconify { font-size: clamp(1.15rem, 3vw, 2.5rem); }
</style>
