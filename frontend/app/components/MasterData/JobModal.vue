<script setup lang="ts">
import { ref, watch } from 'vue'
import { 
  Briefcase, 
  X, 
  Save, 
  AlertTriangle, 
  Loader2, 
  Calendar,
  FileText,
  Landmark,
  Settings2
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import BaseModal from '../ui/BaseModal.vue'

const props = defineProps<{
  show: boolean
  id?: number | null
}>()

const emit = defineEmits(['close', 'saved'])

const api = useApiStore()
const toast = useToastStore()

// ========== Types ==========
interface Account {
  id: number
  code: string
  nameLa: string
}

interface Job {
  id: number | null
  jobNumber: string
  name: string
  description: string
  status: string
  startDate: string
  endDate: string
  expenseAccountId: number | null
}

// ========== State ==========
const loading = ref(false)
const saving = ref(false)
const accounts = ref<Account[]>([])
const formErrors = ref<Record<string, string>>({})

const getInitialForm = (): Job => ({
  id: null,
  jobNumber: '',
  name: '',
  description: '',
  status: 'active',
  startDate: '',
  endDate: '',
  expenseAccountId: null,
})

const form = ref<Job>(getInitialForm())

// ========== Logic ==========
const fetchData = async () => {
  loading.value = true
  try {
    const accRes = await api.get('/accounts', { perPage: -1 })
    accounts.value = accRes.data || []

    if (props.id) {
      const res = await api.get(`/jobs/${props.id}`)
      const j = res.data || res
      form.value = {
        id: j.id,
        jobNumber: j.jobNumber || '',
        name: j.name || '',
        description: j.description || '',
        status: j.status || 'active',
        startDate: j.startDate ? j.startDate.split('T')[0] : '',
        endDate: j.endDate ? j.endDate.split('T')[0] : '',
        expenseAccountId: j.expenseAccountId || null,
      }
    } else {
      form.value = getInitialForm()
      // Auto generate job number if needed (optional)
      if (!form.value.jobNumber) {
         form.value.jobNumber = `JOB-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`
      }
    }
  } catch (err) {
    console.error('Fetch data error:', err)
  } finally {
    loading.value = false
  }
}

const saveJob = async () => {
  formErrors.value = {}
  saving.value = true
  
  const payload = {
    ...form.value,
    start_date: form.value.startDate || null,
    end_date: form.value.endDate || null,
    expense_account_id: form.value.expenseAccountId
  }

  try {
    if (props.id) {
      await api.update('/jobs', props.id, payload)
      toast.success('ແກ້ໄຂຂໍ້ມູນວຽກສຳເລັດ')
    } else {
      await api.create('/jobs', payload)
      toast.success('ເພີ່ມຂໍ້ມູນວຽກສຳເລັດ')
    }
    emit('saved')
    emit('close')
  } catch (err: any) {
    if (err.response?.status === 422) {
      formErrors.value = err.response.data.errors || {}
    } else {
      toast.error(err.response?.data?.message || 'ບໍ່ສາມາດບັນທຶກຂໍ້ມູນໄດ້')
    }
  } finally {
    saving.value = false
  }
}

watch(() => props.show, (newVal) => {
  if (newVal) fetchData()
})
</script>

<template>
  <BaseModal :show="props.show" :title="props.id ? 'ແກ້ໄຂຂໍ້ມູນວຽກ' : 'ເພີ່ມຂໍ້ມູນວຽກ/ໂຄງການໃໝ່'" size="xl" @close="emit('close')">
    <div class="py-2 font-sans px-1 custom-scrollbar">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Job Number -->
        <div class="md:col-span-1">
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ເລກທີວຽກ/ໂຄງການ <span class="text-red-500">*</span></label>
          <div class="relative group">
            <input 
              v-model="form.jobNumber" 
              type="text" 
              placeholder="JOB-YYYYMM-XXXX"
              class="w-full pl-11 pr-4 py-3 bg-gray-50 border rounded-xl text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
              :class="formErrors.jobNumber || formErrors.job_number ? 'border-red-300 ring-red-50' : 'border-gray-200'"
            />
            <FileText class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
          </div>
          <p v-if="formErrors.jobNumber || formErrors.job_number" class="text-[10px] text-red-500 font-bold mt-1 px-1">{{ formErrors.jobNumber || formErrors.job_number }}</p>
        </div>

        <!-- Status -->
        <div class="md:col-span-1">
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ສະຖານະ</label>
          <div class="relative">
            <select 
              v-model="form.status" 
              class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer uppercase tracking-widest"
            >
              <option value="active">Active (ກຳລັງດຳເນີນການ)</option>
              <option value="completed">Completed (ສຳເລັດແລ້ວ)</option>
              <option value="cancelled">Cancelled (ຍົກເລີກ)</option>
            </select>
            <Settings2 class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        </div>

        <!-- Job Name -->
        <div class="md:col-span-2">
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ຊື່ວຽກ/ໂຄງການ <span class="text-red-500">*</span></label>
          <div class="relative group">
            <input 
              v-model="form.name" 
              type="text" 
              placeholder="ລະບຸຊື່ໂຄງການ ຫຼື ວຽກຕິດຕັ້ງ/ສ້ອມແປງ..."
              class="w-full pl-11 pr-4 py-3 bg-gray-50 border rounded-xl text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
              :class="formErrors.name ? 'border-red-300 ring-red-50' : 'border-gray-200'"
            />
            <Briefcase class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
          </div>
          <p v-if="formErrors.name" class="text-[10px] text-red-500 font-bold mt-1 px-1">{{ formErrors.name }}</p>
        </div>

        <!-- Description -->
        <div class="md:col-span-2">
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ລາຍລະອຽດເພີ່ມເຕີມ</label>
          <textarea 
            v-model="form.description" 
            rows="3"
            placeholder="ຄຳອະທິບາຍ ຫຼື ໝາຍເຫດ..."
            class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none resize-none"
          ></textarea>
        </div>

        <!-- Start Date -->
        <div>
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ວັນທີເລີ່ມຕົ້ນ</label>
          <div class="relative group">
            <input 
              v-model="form.startDate" 
              type="date"
              class="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
            />
            <Calendar class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
          </div>
        </div>

        <!-- End Date -->
        <div>
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-2 px-1">ວັນທີສິ້ນສຸດ (ຄາດຄະເນ)</label>
          <div class="relative group">
            <input 
              v-model="form.endDate" 
              type="date"
              class="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
            />
            <Calendar class="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 group-focus-within:text-primary transition-colors" />
          </div>
        </div>

        <!-- Expense Account Mapping -->
        <div class="md:col-span-2">
          <div class="p-5 bg-primary/[0.02] border border-primary/10 rounded-2xl space-y-4">
            <div class="flex items-center gap-3 text-primary">
              <Landmark class="w-5 h-5 shadow-sm" />
              <h3 class="text-xs font-black uppercase tracking-widest">ການຜູກບັນຊີລາຍຈ່າຍ (Accounting)</h3>
            </div>
            <p class="text-[10px] text-slate-400 font-medium italic -mt-2 ml-8">ທຸກໆການເບີກເຄື່ອງໃຫ້ວຽກນີ້ ຈະຖືກບັນທຶກເຂົ້າບັນຊີລາຍຈ່າຍທີ່ເລືອກໄວ້.</p>
            
            <div class="relative group ml-8">
              <select 
                v-model="form.expenseAccountId" 
                class="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-xs font-black focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all appearance-none cursor-pointer"
              >
                <option :value="null">--- ໃຊ້ບັນຊີລາຍຈ່າຍເລີ່ມຕົ້ນ (Default Expense Account) ---</option>
                <option v-for="acc in accounts" :key="acc.id" :value="acc.id">
                  {{ acc.code }} | {{ acc.nameLa }}
                </option>
              </select>
              <div class="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-30">
                <Settings2 class="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="px-6 py-4 bg-gray-50/50 flex w-full justify-end items-center border-t border-gray-100 font-sans gap-4">
        <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none">ຍົກເລີກ</button>
        <button 
          @click="saveJob" 
          :disabled="saving" 
          class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
          <Save v-else class="w-4 h-4" />
          {{ saving ? 'ກຳລັງບັນທຶກ...' : (props.id ? 'ຢືນຢັນການແກ້ໄຂ' : 'ເພີ່ມຂໍ້ມູນວຽກ') }}
        </button>
      </div>
    </template>
  </BaseModal>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>
