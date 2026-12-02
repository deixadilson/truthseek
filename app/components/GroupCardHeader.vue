<template>
  <header class="group-card-header" :class="{ compact }">
    <component :is="compact ? 'h4' : 'h2'">{{ title }}</component>
    <NuxtLink v-if="to" :to="to" :aria-label="linkLabel">
      Ver todos <Icon name="lucide:arrow-right" aria-hidden="true" />
    </NuxtLink>
  </header>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  to?: string | null;
  linkLabel?: string;
  compact?: boolean;
}>();
</script>

<style scoped>
.group-card-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 0.75rem;
}

a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-inline-start: auto;
  color: var(--primary-color-dark);
  font-size: 0.82rem;
  font-weight: 650;
}

.compact {
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--border-color);
}

.compact h4 {
  margin: 0;
  padding: 0;
  border: 0;
  color: var(--primary-color);
  font-size: 1rem;
  font-weight: 600;
}

.compact a { color: var(--primary-color); font-weight: 500; }
.compact a:hover { color: var(--primary-color-dark); }
</style>
