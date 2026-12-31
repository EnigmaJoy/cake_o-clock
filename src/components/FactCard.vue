<script setup lang="ts">
defineProps<{ label: string; value: string }>()
</script>

<template>
  <div class="fact-card">
    <span class="fact-card-key">{{ label }}</span>
    <span class="fact-card-value">{{ value }}</span>
  </div>
</template>

<style scoped>
.fact-card {
  background: var(--color-facts);
  border-radius: 22px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.fact-card-key {
  font-size: 15px;
  font-weight: 600;
  color: #7a3d14;
}
.fact-card-value {
  font-family: var(--font-heading);
  font-size: 20px;
  line-height: 1.15;
  overflow-wrap: anywhere;
}
</style>
