<template>
  <div class="space-y-6 pb-20 font-lao animate-fade">
    <slot />
  </div>
</template>

<style scoped>
.animate-fade {
  animation: fadeIn 0.4s ease-out forwards;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Ensure font-lao is consistent */
.font-lao {
  font-family: 'Inter', 'Noto Sans Lao', sans-serif;
}
</style>
