<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { 
  Landmark, 
  Save, 
  RefreshCcw, 
  Settings2,
  Info,
  ChevronRight
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'

definePageMeta({ 
  layout: 'default',
  permission: 'system.view'
})

interface Account {
  id: number
  code: string
  nameLa: string
  nameEn: string
}

interface SettingItem {
  settingKey: string
  label: string
  description: string
  accountId: number | null
}

const api = useApiStore()
const toast = useToastStore()

// ========== State ==========
const isLoading = ref(false)
const isSaving = ref(false)
const settings = ref<SettingItem[]>([])
const allAccounts = ref<Account[]>([])

// Defined keys we expect (to initialize if empty)
const EXPECTED_SETTINGS = [
  { key: 'inventory_asset_account', label: 'ບັນຊີສາງວັດສະດຸ', description: 'ບັນຊີທີ່ໃຊ້ຮັບມູນຄ່າເຄື່ອງເຂົ້າສາງ (Debit) ແລະ ຕັດອອກ (Credit)', defaultCode: '1311.2' },
  { key: 'accounts_payable_account', label: 'ບັນຊີເຈົ້າໜີ້ການຄ້າ', description: 'ບັນຊີທີ່ໃຊ້ບັນທຶກໜີ້ສິນຕອນຮັບເຄື່ອງຈາກຜູ້ສະໜອງ (Credit)', defaultCode: '24183' },
  { key: 'internal_supplier_account', label: 'ບັນຊີຜູ້ສະໜອງພາຍໃນ', description: 'ບັນຊີທີ່ໃຊ້ບັນທຶກການຮັບເຄື່ອງຈາກພາຍໃນ (Credit)', defaultCode: '401' },
  { key: 'default_expense_account', label: 'ບັນຊີລາຍຈ່າຍ (Default)', description: 'ບັນຊີທີ່ໃຊ້ບັນທຶກຕົ້ນທຶນຊົມໃຊ້ຕອນເບີກເຄື່ອງອອກ (Debit)', defaultCode: '602' },
  { key: 'inventory_adjustment_gain_account', label: 'ບັນຊີກຳໄລຈາກການປັບຍອດສາງ', description: 'ບັນຊີທີ່ໃຊ້ບັນທຶກລາຍຮັບເມື່ອມີການປັບຍອດສາງເພີ່ມ (Credit)', defaultCode: '702' },
  { key: 'inventory_adjustment_loss_account', label: 'ບັນຊີຂາດທຶນຈາກການປັບຍອດສາງ', description: 'ບັນຊີທີ່ໃຊ້ບັນທຶກຄ່າໃຊ້ຈ່າຍເມື່ອມີການປັບຍອດສາງຫຼຸດ (Debit)', defaultCode: '602' }
]

// ========== Logic ==========
const fetchData = async () => {
  isLoading.value = true
  try {
    // 1. Fetch all accounts for dropdown
    const accRes = await api.get('/accounts', { perPage: -1 })
    allAccounts.value = accRes.data || []

    // 2. Fetch current settings
    const setRes = await api.get('/settings/accounting')
    const currentSettings = setRes.data || []

    // 3. Map/Initialize
    settings.value = EXPECTED_SETTINGS.map(exp => {
      const found = currentSettings.find((s: any) => s.settingKey === exp.key)
      const defaultAcc = allAccounts.value.find((a: Account) => a.code === exp.defaultCode)
      
      return {
        settingKey: exp.key,
        label: exp.label,
        description: exp.description,
        accountId: found ? found.accountId : (defaultAcc ? defaultAcc.id : null)
      }
    })
  } catch (err) {
    console.error('Fetch Settings Error:', err)
  } finally {
    isLoading.value = false
  }
}

const saveSettings = async () => {
  isSaving.value = true
  try {
    await api.post('/settings/accounting/bulk', { settings: settings.value })
    toast.success('ບັນທຶກການຕັ້ງຄ່າບັນຊີສຳເລັດ')
    fetchData()
  } catch (err) {
    console.error('Save Settings Error:', err)
    toast.error('ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ')
  } finally {
    isSaving.value = false
  }
}

onMounted(fetchData)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <Settings2 class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ການຕັ້ງຄ່າການຜູກບັນຊີ (Accounting Mapping)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ກຳນົດເລກບັນຊີສຳລັບການລົງລາຍວັນອັດຕະໂນມັດຈາກລະບົບສາງ</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button @click="fetchData" class="p-3 text-gray-300 hover:text-primary transition-all hover:rotate-180 duration-500 rounded-xl hover:bg-primary/5 border border-gray-100 bg-white shadow-sm">
          <RefreshCcw class="w-4 h-4" />
        </button>
        <button 
          @click="saveSettings" 
          :disabled="isSaving"
          class="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest disabled:opacity-50"
        >
          <Save class="w-4 h-4 text-white" />
          {{ isSaving ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກການຕັ້ງຄ່າ' }}
        </button>
      </div>
    </div>

    <!-- Main Container (Audit Log Card Style) -->
    <div v-if="isLoading" class="grid grid-cols-1 gap-4 mx-1">
       <div v-for="i in 4" :key="i" class="card p-6 animate-pulse">
          <div class="h-5 bg-gray-50 w-40 rounded mb-4"></div>
          <div class="h-10 bg-gray-50 w-full rounded-xl"></div>
       </div>
    </div>

    <div v-else class="space-y-6 mx-1">
       <!-- Mapping Cards Wrap -->
       <div class="grid grid-cols-1 gap-4">
          <div v-for="item in settings" :key="item.settingKey" class="card p-6 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
             <div class="absolute top-0 right-0 w-32 h-32 bg-primary/[0.01] rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform"></div>
             
             <div class="flex flex-col md:flex-row md:items-center gap-6 relative z-10">
                <div class="md:w-1/3 flex flex-col gap-1.5">
                   <div class="flex items-center gap-2">
                      <div class="w-2 h-2 bg-primary rounded-full shadow-sm"></div>
                      <h3 class="text-xs font-black text-slate-700 uppercase tracking-widest">{{ item.label }}</h3>
                   </div>
                   <p class="text-[10px] text-slate-400 font-medium italic leading-relaxed pl-4">{{ item.description }}</p>
                </div>

                <div class="flex-1">
                   <div class="relative group/select">
                      <Landmark class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within/select:text-primary transition-colors z-10" />
                      <select 
                        v-model="item.accountId"
                        class="w-full pl-12 pr-4 py-3.5 bg-gray-50/50 border border-gray-100 rounded-xl text-xs font-black text-slate-700 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer"
                      >
                        <option :value="null" disabled>--- ເລືອກຜັງບັນຊີ ---</option>
                        <option v-for="acc in allAccounts" :key="acc.id" :value="acc.id">
                           {{ acc.code }} | {{ acc.nameLa }}
                        </option>
                      </select>
                      <ChevronRight class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 pointer-events-none group-hover/select:translate-x-1 transition-transform" />
                   </div>
                </div>
             </div>
          </div>
       </div>

       <!-- Comprehensive Explanation Section (Restored Detailed Version) -->
       <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
          <!-- Why Mapping? Card -->
          <div class="card p-7 shadow-sm space-y-6 hover:shadow-md transition-all">
             <div class="flex items-center gap-4">
                <div class="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-inner">
                   <Info class="w-6 h-6" />
                </div>
                <div>
                   <h3 class="text-sm font-black text-slate-800 uppercase tracking-tight">ເປັນຫຍັງຕ້ອງມີການຜູກບັນຊີ?</h3>
                   <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Why Accounting Mapping Matters</p>
                </div>
             </div>
             
             <div class="space-y-4">
                <p class="text-[13px] text-slate-600 leading-relaxed font-medium">
                   ການຜູກບັນຊີ ແມ່ນການກຳນົດ <span class="text-primary font-black">"ກົດເກນທາງການເງິນ"</span> ໃຫ້ກັບລະບົບສາງ ເພື່ອໃຫ້ທຸກໆການເຄື່ອນໄຫວຂອງວັດສະດຸ ຖືກບັນທຶກເຂົ້າໃນລະບົບບັນຊີໂດຍອັດຕະໂນມັດ.
                </p>
                
                <div class="grid grid-cols-1 gap-3">
                   <div class="flex items-start gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 transition-colors hover:bg-white shadow-sm">
                      <div class="w-7 h-7 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center text-[10px] font-black shrink-0 shadow-sm">1</div>
                      <div>
                         <h5 class="text-[11px] font-black text-slate-700 uppercase tracking-tight">ການລົງບັນຊີອັດຕະໂນມັດ</h5>
                         <p class="text-[10px] text-slate-500 mt-1.5 leading-relaxed">ເມື່ອມີການຮັບເຄື່ອງ ຫຼື ເບີກເຄື່ອງ, ລະບົບຈະສ້າງ "ໃບລົງລາຍວັນ (Journal Entry)" ໃຫ້ທັນທີ ໂດຍທີ່ບັນຊີບໍ່ຕ້ອງມາປ້ອນຂໍ້ມູນຄືນໃໝ່.</p>
                      </div>
                   </div>
                   <div class="flex items-start gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 transition-colors hover:bg-white shadow-sm">
                      <div class="w-7 h-7 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center text-[10px] font-black shrink-0 shadow-sm">2</div>
                      <div>
                         <h5 class="text-[11px] font-black text-slate-700 uppercase tracking-tight">ຄວາມຖືກຕ້ອງຂອງຂໍ້ມູນ</h5>
                         <p class="text-[10px] text-slate-500 mt-1.5 leading-relaxed">ຫຼຸດຜ່ອນຄວາມຜິດພາດໃນການເລືອກເລກບັນຊີຜິດ ຍ້ອນລະບົບໄດ້ຖືກກຳນົດໄວ້ລ່ວງໜ້າແລ້ວຕາມປະເພດທຸລະກຳ.</p>
                      </div>
                   </div>
                </div>
             </div>
          </div>

          <!-- Benefits Card -->
          <div class="card p-7 shadow-sm space-y-6 hover:shadow-md transition-all flex flex-col justify-between">
             <div class="space-y-6">
                <div class="flex items-center gap-4">
                   <div class="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500 shadow-inner border border-amber-100">
                      <Landmark class="w-6 h-6" />
                   </div>
                   <div>
                      <h3 class="text-sm font-black text-slate-800 uppercase tracking-tight">ຜົນປະໂຫຍດຫຼັກ ແລະ ການກວດສອບ</h3>
                      <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Core Benefits & Auditability</p>
                   </div>
                </div>

                <div class="space-y-3">
                   <div class="flex items-start gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 transition-colors hover:bg-white shadow-sm">
                      <div class="w-7 h-7 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center text-[10px] font-black shrink-0 shadow-sm">3</div>
                      <div>
                         <h5 class="text-[11px] font-black text-slate-700 uppercase tracking-tight">ການລາຍງານແບບ Real-time</h5>
                         <p class="text-[10px] text-slate-500 mt-1.5 leading-relaxed">ເຫັນມູນຄ່າສາງ ແລະ ລາຍຈ່າຍຕົວຈິງໄດ້ທັນທີ ຜ່ານງົບການເງິນທີ່ອັບເດດຕະຫຼອດເວລາ ໂດຍບໍ່ຕ້ອງລໍຖ້າການສະຫຼຸບທ້າຍເດືອນ.</p>
                      </div>
                   </div>
                   <div class="flex items-start gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 transition-colors hover:bg-white shadow-sm">
                      <div class="w-7 h-7 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center text-[10px] font-black shrink-0 shadow-sm">4</div>
                      <div>
                         <h5 class="text-[11px] font-black text-slate-700 uppercase tracking-tight">ການກວດສອບທີ່ຊັດເຈນ</h5>
                         <p class="text-[10px] text-slate-500 mt-1.5 leading-relaxed">ສາມາດໄລ່ລຽງຄືນໄດ້ວ່າ ຕົວເລກໃນບັນຊີແມ່ນມາຈາກທຸລະກຳສາງໃດ, ເລກທີໃບເບີກໃດ ເພື່ອຄວາມໂປ່ງໃສ.</p>
                      </div>
                   </div>
                </div>
             </div>

             <!-- Important Warning Section -->
             <div class="p-5 bg-blue-50/50 border border-blue-100 rounded-xl flex items-start gap-4 mt-6">
                <div class="p-2 bg-white rounded-lg shadow-sm text-blue-600">
                   <Info class="w-4 h-4" />
                </div>
                <div class="space-y-1">
                   <h6 class="text-[11px] font-black text-blue-900 uppercase tracking-widest">ໝາຍເຫດການຕັ້ງຄ່າ</h6>
                   <p class="text-[10px] text-blue-700/80 font-medium leading-relaxed italic">
                      ການປ່ຽນແປງການຕັ້ງຄ່າເຫຼົ່ານີ້ຈະມີຜົນຕໍ່ກັບ **ທຸລະກຳໃໝ່** ເທົ່ານັ້ນ. ໃບລົງລາຍວັນເກົ່າຈະບໍ່ຖືກປ່ຽນແປງເພື່ອຮັກສາຄວາມຖືກຕ້ອງຂອງປະຫວັດການເງິນ.
                   </p>
                </div>
             </div>
          </div>
       </div>
    </div>
  </div>
</template>
