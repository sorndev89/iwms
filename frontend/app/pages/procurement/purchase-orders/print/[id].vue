<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useApiStore } from '../../../../stores/api'
import PurchaseOrderPrintLayout from '../../../../components/Procurement/PurchaseOrderPrintLayout.vue'

definePageMeta({
  layout: false
})

const route = useRoute()
const api = useApiStore()
const poId = route.params.id
const po = ref<any>(null)
const loading = ref(true)

const fetchData = async () => {
  try {
    const res = await api.get(`/procurement/purchase-orders/${poId}`)
    po.value = res.data
    
    // Wait for DOM to update and then trigger print
    await nextTick()
    setTimeout(() => {
      window.print()
      window.close()
    }, 1000)
  } catch (error) {
    console.error('Error fetching PO for print:', error)
  } finally {
    loading.value = false
  }
}

onMounted(fetchData)
</script>

<template>
  <div v-if="loading" class="flex items-center justify-center min-h-screen font-lao">
    <div class="animate-pulse text-gray-400 font-bold uppercase tracking-widest text-xs">ກຳລັງໂຫຼດຂໍ້ມູນ...</div>
  </div>

  <div v-else-if="po" class="print-page">
    <PurchaseOrderPrintLayout :po="po" />
  </div>
</template>

<style scoped>
.print-page {
  background: white;
  min-height: 100vh;
}

@media print {
  @page {
    margin: 0;
    size: A4;
  }
  .print-page {
    min-height: auto;
  }
}
</style>
