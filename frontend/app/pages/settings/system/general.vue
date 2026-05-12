<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Upload, 
  Save, 
  Loader2, 
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
  Calendar
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useConfigStore } from '~/stores/config'
import { useToastStore } from '~/stores/toast'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseButton from '~/components/ui/BaseButton.vue'

definePageMeta({
  layout: 'default',
  permission: 'system.view'
})

const api = useApiStore()
const configStore = useConfigStore()
const toast = useToastStore()

const loading = ref(false)
const saving = ref(false)
const company = ref({
  name: '',
  address: '',
  phone: '',
  email: '',
  logo: '',
  taxId: ''
})

const formatting = ref({
  numberFormat: 'comma_dot',
  decimalPlaces: 2,
  currencyCode: 'LAK',
  currencyPosition: 'prefix',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: 'HH:mm'
})

// Real-time Preview Calculation
const previewValue = computed(() => {
  const num = 1234567.89123
  const thousandSep = formatting.value.numberFormat === 'comma_dot' ? ',' : '.'
  const decimalSep = formatting.value.numberFormat === 'comma_dot' ? '.' : ','
  const decimals = formatting.value.decimalPlaces
  const code = formatting.value.currencyCode
  const pos = formatting.value.currencyPosition

  let formatted = num.toFixed(decimals)
  const parts = formatted.split('.')
  if (parts[0]) {
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, thousandSep)
  }
  formatted = parts.join(decimalSep)

  return pos === 'prefix' ? `${code} ${formatted}` : `${formatted} ${code}`
})

const dateTimePreview = computed(() => {
  const d = new Date()
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  
  const dateStr = formatting.value.dateFormat === 'MM/DD/YYYY' 
    ? `${month}/${day}/${year}` 
    : `${day}/${month}/${year}`
    
  let timeStr = ''
  if (formatting.value.timeFormat === 'hh:mm A') {
    let hours = d.getHours()
    const ampm = hours >= 12 ? 'PM' : 'AM'
    hours = hours % 12
    hours = hours ? hours : 12
    const minutes = String(d.getMinutes()).padStart(2, '0')
    timeStr = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`
  } else {
    const hours = String(d.getHours()).padStart(2, '0')
    const minutes = String(d.getMinutes()).padStart(2, '0')
    timeStr = `${hours}:${minutes}`
  }
  
  return `${dateStr} ${timeStr}`
})

const logoInput = ref<HTMLInputElement | null>(null)
const logoPreview = ref<string | null>(null)
const isUploadingLogo = ref(false)
const pendingLogoFile = ref<File | null>(null)

const fetchCompany = async () => {
  loading.value = true
  try {
    const res = await api.get('/settings/company')
    company.value = res.data || res
    if (company.value.logo) {
      logoPreview.value = company.value.logo.startsWith('http') 
        ? company.value.logo 
        : company.value.logo
    }

    // Load formatting from config store
    if (!configStore.isLoaded) await configStore.fetchSettings()
    
    const s = configStore.settings
    formatting.value = {
      numberFormat: s.numberThousandSeparator === ',' ? 'comma_dot' : 'dot_comma',
      decimalPlaces: s.decimalPlaces,
      currencyCode: s.currencyCode,
      currencyPosition: s.currencyPosition,
      dateFormat: s.dateFormat || 'DD/MM/YYYY',
      timeFormat: s.timeFormat || 'HH:mm'
    }
  } catch (err) {
    console.error('Fetch company error:', err)
  } finally {
    loading.value = false
  }
}

const handleLogoUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  if (file.size > 2 * 1024 * 1024) {
    toast.error('ໄຟລ໌ໂລໂກ້ຕ້ອງບໍ່ເກີນ 2MB')
    return
  }

  // Set pending file and local preview
  pendingLogoFile.value = file
  if (logoPreview.value && logoPreview.value.startsWith('blob:')) {
    URL.revokeObjectURL(logoPreview.value)
  }
  logoPreview.value = URL.createObjectURL(file)
}

const removeLogo = () => {
  company.value.logo = ''
  if (logoPreview.value && logoPreview.value.startsWith('blob:')) {
    URL.revokeObjectURL(logoPreview.value)
  }
  logoPreview.value = null
  pendingLogoFile.value = null
  if (logoInput.value) logoInput.value.value = ''
}

const saveSettings = async () => {
  saving.value = true
  try {
    // 1. Upload Logo if pending
    if (pendingLogoFile.value) {
      isUploadingLogo.value = true
      const formData = new FormData()
      formData.append('logo', pendingLogoFile.value)
      
      try {
        const res = await api.upload('/settings/upload-logo', formData)
        const data = res.data || res
        company.value.logo = data.url
        logoPreview.value = data.url
        pendingLogoFile.value = null
      } catch (err) {
        toast.error('ບໍ່ສາມາດອັບໂຫລດໂລໂກ້ໄດ້')
        throw err
      } finally {
        isUploadingLogo.value = false
      }
    }

    // 2. Save Company Info
    await api.post('/settings/company', company.value)
    
    // 3. Save Formatting Settings
    await configStore.updateSettings({
      numberThousandSeparator: formatting.value.numberFormat === 'comma_dot' ? ',' : '.',
      numberDecimalSeparator: formatting.value.numberFormat === 'comma_dot' ? '.' : ',',
      currencyCode: formatting.value.currencyCode,
      currencyPosition: formatting.value.currencyPosition,
      decimalPlaces: formatting.value.decimalPlaces,
      dateFormat: formatting.value.dateFormat,
      timeFormat: formatting.value.timeFormat
    })

    toast.success('ບັນທຶກການຕັ້ງຄ່າທັງໝົດສຳເລັດ')
  } catch (err) {
    toast.error('ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ')
  } finally {
    saving.value = false
  }
}

onMounted(fetchCompany)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <Building2 class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ການຕັ້ງຄ່າສຳນັກງານ (Office Settings)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ບໍລິຫານຈັດການຂໍ້ມູນອົງກອນ ແລະ ຮູບແບບການສະແດງຜົນພື້ນຖານ</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button 
          @click="saveSettings" 
          :disabled="saving"
          class="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest disabled:opacity-50"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ saving ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກທັງໝົດ' }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="flex flex-col items-center justify-center py-20 gap-4 opacity-50">
       <Loader2 class="w-10 h-10 animate-spin text-primary" />
       <span class="text-sm font-black uppercase tracking-widest text-slate-400">ກຳລັງພັດທະນາ...</span>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <!-- Left: Logo & Identity -->
      <div class="lg:col-span-1 space-y-6">
        <div class="card flex flex-col items-center text-center space-y-6">
          <div class="relative group">
            <div 
              class="w-48 h-48 rounded-[2rem] bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden transition-all group-hover:border-primary/50 group-hover:bg-primary/[0.02] relative shadow-inner"
              :class="{ 'opacity-50 pointer-events-none': isUploadingLogo }"
            >
              <img v-if="logoPreview" :src="logoPreview" class="w-full h-full object-contain p-6 transition-transform duration-500 group-hover:scale-105" alt="Company Logo" />
              <div v-else class="flex flex-col items-center gap-3 text-slate-300">
                <div class="p-4 bg-white rounded-2xl shadow-sm border border-slate-100 group-hover:text-primary transition-colors">
                  <ImageIcon class="w-10 h-10" />
                </div>
                <div class="text-center">
                  <span class="text-[10px] font-black uppercase tracking-widest block">No Logo</span>
                  <span class="text-[9px] font-bold text-slate-400 italic">Click to upload</span>
                </div>
              </div>

              <!-- Loading Overlay -->
              <div v-if="isUploadingLogo" class="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2">
                <Loader2 class="w-8 h-8 animate-spin text-primary" />
                <span class="text-[10px] font-black text-primary uppercase tracking-widest">Uploading...</span>
              </div>
              
              <!-- Overlay on Hover (Desktop) -->
              <div v-if="!isUploadingLogo" class="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-[1px]">
                <button @click="logoInput?.click()" class="p-3 bg-white rounded-xl text-slate-900 hover:bg-primary hover:text-white transition-all shadow-xl transform hover:-translate-y-1 active:scale-95" title="Change Logo">
                  <Upload class="w-5 h-5" />
                </button>
                <button v-if="logoPreview" @click="removeLogo" class="p-3 bg-white rounded-xl text-rose-600 hover:bg-rose-600 hover:text-white transition-all shadow-xl transform hover:-translate-y-1 active:scale-95" title="Remove Logo">
                  <X class="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <input ref="logoInput" type="file" class="hidden" accept="image/*" @change="handleLogoUpload" />
          </div>

          <div class="space-y-2">
            <h4 class="text-sm font-black text-slate-900 uppercase tracking-tight">ໂລໂກ້ສຳນັກງານ</h4>
            <p class="text-[10px] text-slate-500 leading-relaxed max-w-[200px] italic">
              ແນະນຳໃຫ້ໃຊ້ໄຟລ໌ PNG ຫຼື SVG ທີ່ມີພື້ນຫຼັງໂປ່ງໃສ. ຂະໜາດໄຟລ໌ບໍ່ເກີນ 2MB.
            </p>
          </div>

          <div class="w-full pt-4 border-t border-slate-100 flex flex-col items-center gap-4">
             <div class="flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest">
                <CheckCircle2 class="w-3 h-3" /> System Active
             </div>
          </div>
        </div>

        <div class="card bg-accent/5 border border-accent/20 p-6 flex items-start gap-4 shadow-sm">
           <div class="p-2 bg-white rounded-xl text-accent shadow-sm">
              <AlertCircle class="w-5 h-5" />
           </div>
           <div class="space-y-1">
              <h5 class="text-[11px] font-black text-primary uppercase tracking-widest">ໝາຍເຫດ</h5>
              <p class="text-[11px] text-slate-500 font-medium leading-relaxed italic">
                 ຂໍ້ມູນເຫຼົ່ານີ້ຈະຖືກນຳໄປສະແດງໃນຫົວເອກະສານ, ໃບບິນ ແລະ ລາຍງານຕ່າງໆພາຍໃນລະບົບ.
              </p>
           </div>
        </div>
      </div>

      <!-- Right: Form Fields -->
      <div class="lg:col-span-2 space-y-6">
        <div class="card p-8 space-y-8">
           <!-- Basic Info Section -->
           <div class="space-y-6">
              <div class="flex items-center gap-3 border-b border-slate-100 pb-4">
                 <Building2 class="w-4 h-4 text-accent" />
                 <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest">ຂໍ້ມູນພື້ນຖານ</h3>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div class="md:col-span-2">
                    <BaseInput 
                      v-model="company.name" 
                      label="ຊື່ສຳນັກງານ / ຊື່ອົງກອນ" 
                      placeholder="Enter office name..." 
                      required
                    >
                      <template #prefix><Building2 class="w-4 h-4" /></template>
                    </BaseInput>
                 </div>

                 <div>
                    <BaseInput 
                      v-model="company.taxId" 
                      label="ເລກປະຈຳຕົວຜູ້ເສຍພາສີ" 
                      placeholder="Tax ID..."
                    >
                      <template #prefix><FileText class="w-4 h-4" /></template>
                    </BaseInput>
                 </div>

                 <div>
                    <BaseInput 
                      v-model="company.email" 
                      label="ອີເມວ (Email)" 
                      placeholder="example@mail.com"
                    >
                      <template #prefix><Mail class="w-4 h-4" /></template>
                    </BaseInput>
                 </div>
              </div>
           </div>

           <!-- Contact Info Section -->
           <div class="space-y-6 pt-4">
              <div class="flex items-center gap-3 border-b border-slate-100 pb-4">
                 <Phone class="w-4 h-4 text-accent" />
                 <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest">ຂໍ້ມູນການຕິດຕໍ່</h3>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div>
                    <BaseInput 
                      v-model="company.phone" 
                      label="ເບີໂທລະສັບ" 
                      placeholder="Phone number..."
                      required
                    >
                      <template #prefix><Phone class="w-4 h-4" /></template>
                    </BaseInput>
                 </div>

                 <div class="md:col-span-2">
                    <div class="space-y-2">
                      <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 ml-1">
                        <MapPin class="w-3 h-3" /> ທີ່ຢູ່ສຳນັກງານ
                      </label>
                      <textarea 
                        v-model="company.address"
                        rows="3"
                        placeholder="Enter full address..."
                        class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-[13px] font-bold text-slate-900 outline-none focus:bg-white focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all placeholder:font-medium placeholder:text-slate-400"
                      ></textarea>
                    </div>
                 </div>
              </div>
           </div>

           <!-- Formatting & Currency Section -->
           <div class="space-y-6 pt-4">
              <div class="flex items-center justify-between border-b border-slate-100 pb-4">
                 <div class="flex items-center gap-3">
                    <ImageIcon class="w-4 h-4 text-accent" />
                    <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest">ຮູບແບບການສະແດງຜົນ (Formatting)</h3>
                 </div>
                 
                 <!-- Preview Label -->
                 <div class="flex items-center gap-2 px-4 py-2 bg-slate-900 rounded-xl shadow-lg animate-in zoom-in-95 duration-300">
                    <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest">ຕົວຢ່າງ:</span>
                    <span class="text-xs font-mono font-black text-accent tracking-wider">{{ previewValue }}</span>
                 </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div>
                    <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-1">ຮູບແບບການແຍກຕົວເລກ</label>
                    <select 
                      v-model="formatting.numberFormat"
                      class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-[13px] font-bold text-slate-900 outline-none focus:bg-white focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                    >
                      <option value="comma_dot">1,234,567.89 (Comma / Dot)</option>
                      <option value="dot_comma">1.234.567,89 (Dot / Comma)</option>
                    </select>
                 </div>

                 <div>
                    <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-1">ຈຳນວນຈຸດທົດສະນິຍົມ</label>
                    <select 
                      v-model="formatting.decimalPlaces"
                      class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-[13px] font-bold text-slate-900 outline-none focus:bg-white focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                    >
                      <option :value="0">0 (ບໍ່ມີຈຸດ)</option>
                      <option :value="1">1 ຕຳແໜ່ງ</option>
                      <option :value="2">2 ຕຳແໜ່ງ</option>
                      <option :value="3">3 ຕຳແໜ່ງ</option>
                    </select>
                 </div>

                 <div>
                    <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-1">ສະກຸນເງິນ</label>
                    <BaseInput 
                      v-model="formatting.currencyCode" 
                      placeholder="LAK, KIP, USD..."
                    >
                      <template #prefix><ImageIcon class="w-4 h-4" /></template>
                    </BaseInput>
                 </div>

                 <div>
                    <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-1">ຕຳແໜ່ງສະກຸນເງິນ</label>
                    <div class="flex gap-4 p-1 bg-slate-100 rounded-2xl">
                       <button 
                         @click="formatting.currencyPosition = 'prefix'"
                         :class="[
                           'flex-1 py-2 px-4 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all',
                           formatting.currencyPosition === 'prefix' ? 'bg-white text-accent shadow-sm' : 'text-slate-500'
                         ]"
                       >
                         Prefix (LAK 1,000)
                       </button>
                       <button 
                         @click="formatting.currencyPosition = 'suffix'"
                         :class="[
                           'flex-1 py-2 px-4 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all',
                           formatting.currencyPosition === 'suffix' ? 'bg-white text-accent shadow-sm' : 'text-slate-500'
                         ]"
                       >
                         Suffix (1,000 LAK)
                       </button>
                    </div>
                 </div>
              </div>
           </div>

           <!-- Date & Time Formatting Section -->
           <div class="space-y-6 pt-4">
              <div class="flex items-center justify-between border-b border-slate-100 pb-4">
                 <div class="flex items-center gap-3">
                    <Calendar class="w-4 h-4 text-accent" />
                    <h3 class="text-xs font-black text-slate-900 uppercase tracking-widest">ຮູບແບບວັນທີ ແລະ ເວລາ (Date & Time)</h3>
                 </div>
                 
                 <!-- Preview Label -->
                 <div class="flex items-center gap-2 px-4 py-2 bg-slate-900 rounded-xl shadow-lg animate-in zoom-in-95 duration-300">
                    <span class="text-[9px] font-black text-slate-500 uppercase tracking-widest">ຕົວຢ່າງ:</span>
                    <span class="text-xs font-mono font-black text-emerald-400 tracking-wider">{{ dateTimePreview }}</span>
                 </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div>
                    <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-1">ຮູບແບບວັນທີ (Date Format)</label>
                    <select 
                      v-model="formatting.dateFormat"
                      class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-[13px] font-bold text-slate-900 outline-none focus:bg-white focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                    >
                      <option value="DD/MM/YYYY">DD/MM/YYYY (ວັນທີ/ເດືອນ/ປີ)</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY (ເດືອນ/ວັນທີ/ປີ)</option>
                    </select>
                 </div>

                 <div>
                    <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-1">ຮູບແບບເວລາ (Time Format)</label>
                    <select 
                      v-model="formatting.timeFormat"
                      class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-[13px] font-bold text-slate-900 outline-none focus:bg-white focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                    >
                      <option value="HH:mm">24 ຊົ່ວໂມງ (00:00 - 23:59)</option>
                      <option value="hh:mm A">12 ຊົ່ວໂມງ (AM/PM)</option>
                    </select>
                 </div>
              </div>
           </div>
        </div>

        <!-- System Usage Status -->
         <div class="bg-primary rounded-3xl p-8 flex items-center justify-between text-white shadow-xl shadow-primary/20">
           <div class="flex items-center gap-5">
              <div class="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center border border-white/10 backdrop-blur-md">
                 <Building2 class="w-6 h-6 text-accent" />
              </div>
              <div>
                 <p class="text-[10px] font-black text-accent uppercase tracking-[0.2em] mb-1">System Environment</p>
                 <h4 class="text-sm font-black uppercase tracking-tight">WMS Production Instance</h4>
              </div>
           </div>
           <div class="flex items-center gap-4">
              <div class="text-right">
                 <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Last Updated</p>
                 <p class="text-[10px] font-mono text-slate-300">{{ new Date().toLocaleString() }}</p>
              </div>
           </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Custom animations or styles if needed */
</style>
