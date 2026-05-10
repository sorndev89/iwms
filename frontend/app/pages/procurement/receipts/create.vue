<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useApiStore } from '../../../stores/api'
import { useToastStore } from '../../../stores/toast'
import { useRouter } from 'vue-router'
import { 
  ArrowLeft, 
  Save, 
  Search, 
  FileSearch, 
  MapPin, 
  Calendar, 
  Tag, 
  AlertCircle,
  Truck,
  CheckCircle2
} from 'lucide-vue-next'

definePageMeta({
  layout: 'default'
})

import { useAuthStore } from '../../../stores/auth'

const api = useApiStore()
const auth = useAuthStore()
const toast = useToastStore()
const router = useRouter()

// State
const loading = ref(false)
const saving = ref(false)
const pendingPOs = ref<any[]>([])
const locations = ref<any[]>([])

// Form Data
const form = ref({
  poId: null as number | null,
  warehouseId: null as number | null,
  receiptDate: new Date().toISOString().split('T')[0],
  notes: '',
  items: [] as any[]
})

// Fetch Dependencies
const fetchInitialData = async () => {
  loading.value = true
  try {
    const [poRes, locRes] = await Promise.all([
      api.get('/procurement/purchase-orders', { params: { status: 'pending', limit: 100 } }),
      api.get('/locations', { params: { limit: 500 } })
    ])
    // Note: poRes.data.data depends on how your paginated response is structured
    pendingPOs.value = poRes.data.data || poRes.data
    locations.value = locRes.data.data || locRes.data
  } catch (error: any) {
    toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໄດ້')
  } finally {
    loading.value = false
  }
}

// When PO is selected, load its items
const onPoSelect = async () => {
  if (!form.value.poId) return
  
  loading.value = true
  try {
    const response = await api.get(`/procurement/purchase-orders/${form.value.poId}`)
    const po = response.data
    
    // Set warehouse from PO
    form.value.warehouseId = po.warehouseId
    
    // Map items
    form.value.items = po.items.map((pi: any) => ({
      materialId: pi.materialId,
      material: pi.material,
      orderedQty: pi.quantity,
      quantity: pi.quantity, // Default to full receipt
      unitId: pi.material?.unitId || 1,
      locationId: null,
      lotNumber: '',
      expiryDate: '',
      remark: ''
    }))
  } catch (error: any) {
    toast.error('ບໍ່ສາມາດໂຫຼດລາຍການໃນໃບສັ່ງຊື້ໄດ້')
  } finally {
    loading.value = false
  }
}

const filteredLocations = computed(() => {
  if (!form.value.warehouseId) return []
  return locations.value.filter(l => Number(l.warehouseId) === Number(form.value.warehouseId))
})

const submitForm = async () => {
  if (!form.value.poId || !form.value.warehouseId) {
    toast.warning('ກະລຸນາເລືອກໃບສັ່ງຊື້ກ່ອນ')
    return
  }

  if (form.value.items.some(i => !i.locationId)) {
    toast.warning('ກະລຸນາເລືອກສະຖານທີ່ເກັບມ້ຽນໃຫ້ຄົບທຸກລາຍການ')
    return
  }

  saving.value = true
  try {
    const payload = {
      ...form.value,
      receivedBy: auth.user?.id || 1, // Fallback to 1 for dev
      items: form.value.items.map(i => ({
        materialId: i.materialId,
        quantity: Number(i.quantity),
        unitId: i.unitId,
        locationId: i.locationId,
        lotNumber: i.lotNumber,
        expiryDate: i.expiryDate || null,
        remark: i.remark
      }))
    }
    
    await api.post('/procurement/receipts', payload)
    toast.success('ບັນທຶກການຮັບເຄື່ອງເຂົ້າສາງສຳເລັດ')
    router.push('/procurement/receipts')
  } catch (error: any) {
    toast.error(error.response?.data?.message || 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ')
  } finally {
    saving.value = false
  }
}

onMounted(fetchInitialData)
</script>

<template>
  <div class="max-w-6xl mx-auto space-y-6 pb-20">
    <!-- Header -->
    <div class="flex items-center justify-between gap-4 sticky top-0 bg-surface/80 backdrop-blur-md py-4 z-40">
      <div class="flex items-center gap-4">
        <button @click="router.back()" class="p-2.5 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all active:scale-95">
          <ArrowLeft class="w-5 h-5 text-gray-500" />
        </button>
        <div>
          <h1 class="text-xl font-black text-gray-800 tracking-tight uppercase">ຮັບເຄື່ອງເຂົ້າສາງ (GRN)</h1>
          <p class="text-[11px] text-gray-400 font-bold uppercase tracking-widest">Receive materials from Purchase Order</p>
        </div>
      </div>
      
      <div class="flex items-center gap-3">
        <button @click="submitForm" :disabled="saving || !form.poId" class="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white text-sm font-bold rounded-2xl shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all transform active:scale-95 disabled:opacity-50">
          <Save v-if="!saving" class="w-5 h-5" />
          <div v-else class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          ຢືນຢັນການຮັບເຄື່ອງ
        </button>
      </div>
    </div>

    <!-- Main Content -->
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <!-- Sidebar Info -->
      <div class="lg:col-span-1 space-y-6">
        <div class="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-6">
          <!-- PO Selection -->
          <div class="space-y-2">
            <label class="text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1">ເລືອກໃບສັ່ງຊື້ (Select PO)</label>
            <div class="relative group">
              <FileSearch class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
              <select 
                v-model="form.poId"
                @change="onPoSelect"
                class="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer transition-all"
              >
                <option :value="null" disabled>-- ເລືອກໃບສັ່ງຊື້ --</option>
                <option v-for="po in pendingPOs" :key="po.id" :value="po.id">{{ po.poNumber }} - {{ po.supplier?.name }}</option>
              </select>
            </div>
          </div>

          <!-- Receipt Date -->
          <div class="space-y-2">
            <label class="text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1">ວັນທີຮັບເຄື່ອງ (Receipt Date)</label>
            <div class="relative group">
              <Calendar class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
              <input 
                v-model="form.receiptDate"
                type="date"
                class="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 transition-all"
              >
            </div>
          </div>

          <!-- Notes -->
          <div class="space-y-2 pt-2 border-t border-gray-50">
            <label class="text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1">ໝາຍເຫດ (Notes)</label>
            <textarea 
              v-model="form.notes"
              rows="3"
              placeholder="ລາຍລະອຽດການຮັບ..."
              class="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 transition-all resize-none"
            ></textarea>
          </div>
        </div>

        <!-- Feedback Card -->
        <div v-if="form.poId" class="bg-emerald-50 border border-emerald-100 p-5 rounded-3xl space-y-3">
          <div class="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 class="w-5 h-5" />
            <span class="text-xs font-black uppercase tracking-tight">ກວດສອບ PO ສຳເລັດ</span>
          </div>
          <p class="text-[11px] text-emerald-600 font-medium leading-relaxed">
            ລະບົບໄດ້ດຶງລາຍການວັດສະດຸທັງໝົດຈາກໃບສັ່ງຊື້ ແລະ ກຽມພ້ອມສຳລັບການຮັບເຄື່ອງເຂົ້າສາງ. ກະລຸນາກວດສອບຈຳນວນ ແລະ ເລືອກສະຖານທີ່ເກັບມ້ຽນ.
          </p>
        </div>
      </div>

      <!-- Items List -->
      <div class="lg:col-span-3 space-y-6">
        <div class="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden min-h-[500px]">
          <div v-if="!form.poId" class="flex flex-col items-center justify-center h-[500px] text-gray-300 gap-4">
             <Truck class="w-16 h-16 opacity-20" />
             <p class="text-sm font-bold uppercase tracking-widest">ກະລຸນາເລືອກໃບສັ່ງຊື້ເພື່ອເລີ່ມຂັ້ນຕອນ</p>
          </div>
          
          <div v-else class="flex flex-col h-full">
            <div class="p-5 border-b border-gray-50 bg-gray-50/50 flex items-center justify-between">
              <h3 class="text-xs font-black text-gray-400 uppercase tracking-widest">ລາຍການຮັບເຄື່ອງ (Receipt Items)</h3>
              <span class="text-[11px] bg-white border border-gray-100 px-3 py-1 rounded-full font-bold text-gray-500">
                ທັງໝົດ {{ form.items.length }} ລາຍການ
              </span>
            </div>

            <div class="overflow-x-auto custom-scrollbar">
              <table class="w-full border-collapse">
                <thead>
                  <tr class="text-[11px] text-gray-400 font-black uppercase tracking-[0.2em] border-b border-gray-50">
                    <th class="p-5 text-left w-1/3">ວັດສະດຸ</th>
                    <th class="p-5 text-center">ສັ່ງຊື້</th>
                    <th class="p-5 text-center">ຮັບແທ້</th>
                    <th class="p-5 text-center w-48">ສະຖານທີ່ເກັບ</th>
                    <th class="p-5 text-center w-40">Lot / Expiry</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-50">
                  <tr v-for="(item, index) in form.items" :key="index" class="group hover:bg-gray-50/30 transition-colors text-[11px]">
                    <!-- Material Info -->
                    <td class="p-5">
                      <div class="flex flex-col gap-0.5">
                        <span class="font-black text-gray-800 tracking-tight">{{ item.material?.nameLa }}</span>
                        <span class="text-[11px] text-gray-400 font-mono uppercase tracking-tighter">{{ item.material?.barcode || 'No Barcode' }}</span>
                      </div>
                    </td>

                    <!-- Ordered Qty -->
                    <td class="p-5 text-center">
                      <span class="font-bold text-gray-400">{{ item.orderedQty }}</span>
                    </td>

                    <!-- Received Qty -->
                    <td class="p-5 text-center">
                      <input 
                        v-model.number="item.quantity"
                        type="number"
                        class="w-20 p-2.5 bg-white border border-gray-100 rounded-xl text-center font-black text-primary focus:ring-2 focus:ring-primary/20 transition-all font-mono"
                      >
                    </td>

                    <!-- Location Selection -->
                    <td class="p-5">
                      <div class="relative group/loc">
                        <MapPin class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 group-focus-within/loc:text-primary transition-colors" />
                        <select 
                          v-model="item.locationId"
                          class="w-full pl-9 pr-3 py-2.5 bg-gray-50 border-none rounded-xl text-[11px] font-black focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer transition-all"
                        >
                          <option :value="null" disabled>ເລືອກບ່ອນເກັບ...</option>
                          <option v-for="loc in filteredLocations" :key="loc.id" :value="loc.id">{{ loc.name }} ({{ loc.code }})</option>
                        </select>
                      </div>
                    </td>

                    <!-- Lot / Expiry -->
                    <td class="p-5">
                      <div class="flex flex-col gap-2">
                        <div class="relative group/lot">
                          <Tag class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300 group-focus-within/lot:text-primary transition-colors" />
                          <input 
                            v-model="item.lotNumber"
                            placeholder="Lot Number"
                            class="w-full pl-8 pr-2 py-2 bg-white border border-gray-100 rounded-lg text-[11px] font-bold focus:ring-1 focus:ring-primary/20 transition-all"
                          >
                        </div>
                        <input 
                          v-model="item.expiryDate"
                          type="date"
                          class="w-full px-2 py-2 bg-white border border-gray-100 rounded-lg text-[11px] font-bold focus:ring-1 focus:ring-primary/20 transition-all"
                        >
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #E5E7EB;
  border-radius: 10px;
}
</style>
