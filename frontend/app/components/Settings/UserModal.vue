<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { Save, Loader2, AlertTriangle, User, Hash, Mail, Phone, ShieldCheck, Building, Key } from 'lucide-vue-next'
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

// ========== State ==========
const saving = ref(false)
const roles = ref<any[]>([])
const warehouses = ref<any[]>([])
const formErrors = ref<Record<string, string>>({})

const form = ref({
  id: null as number | null,
  firstName: '',
  lastName: '',
  username: '',
  gender: 'male',
  email: '',
  phoneNumber: '',
  roleId: null as number | null,
  warehouseId: null as number | null,
  status: 'active',
  password: ''
})

// ========== Logic ==========
const fetchDependencies = async () => {
  try {
    const [rolesRes, whRes] = await Promise.all([
      api.get('/roles'),
      api.get('/warehouses')
    ])
    roles.value = rolesRes.data || rolesRes
    warehouses.value = whRes.data || whRes
  } catch (err) {
    console.error('Fetch dependencies error:', err)
  }
}

const fetchData = async () => {
  if (!props.id) {
    form.value = {
      id: null,
      firstName: '',
      lastName: '',
      username: '',
      gender: 'male',
      email: '',
      phoneNumber: '',
      roleId: null,
      warehouseId: null,
      status: 'active',
      password: ''
    }
    return
  }

  try {
    const res = await api.get(`/users/${props.id}`)
    const data = res.data || res
    form.value = {
      id: data.id,
      firstName: data.firstName || '',
      lastName: data.lastName || '',
      username: data.username || '',
      gender: data.gender || 'male',
      email: data.email || '',
      phoneNumber: data.phoneNumber || '',
      roleId: data.roleId || null,
      warehouseId: data.warehouseId || null,
      status: data.status || 'active',
      password: ''
    }
  } catch (err) {
    console.error('Fetch user error:', err)
  }
}

const save = async () => {
  formErrors.value = {}
  saving.value = true
  try {
    if (props.id) {
      await api.update('/users', props.id, form.value)
      toast.success('ແກ້ໄຂຜູ້ໃຊ້ສຳເລັດ')
    } else {
      await api.create('/users', form.value)
      toast.success('ສ້າງຜູ້ໃຊ້ໃໝ່ສຳເລັດ')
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
  if (newVal) {
    fetchDependencies()
    fetchData()
  }
})

onMounted(() => {
  if (props.show) fetchDependencies()
})
</script>

<template>
  <BaseModal :show="props.show" :title="props.id ? 'ແກ້ໄຂຂໍ້ມູນຜູ້ໃຊ້' : 'ເພີ່ມຜູ້ໃຊ້ໃໝ່'" size="xl" @close="emit('close')">
    <div class="py-2 font-lao px-1 custom-scrollbar space-y-6">
      <!-- Error Alert -->
      <div v-if="formErrors.general" class="p-4 bg-red-50 border border-red-300 rounded-xl text-red-600 text-xs font-bold flex items-center gap-3 animate-shake font-lao">
        <AlertTriangle class="w-5 h-5 flex-shrink-0" />
        {{ formErrors.general }}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-12 gap-8">
        <!-- TOP: Profile & Basic Info -->
        <div class="md:col-span-12 space-y-4">
          <div class="bg-white p-6 rounded-xl border border-gray-300 shadow-sm space-y-6 relative overflow-hidden group/profile transition-all hover:shadow-md">
            <div class="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover/profile:scale-150 transition-transform duration-700"></div>
            
            <div class="flex flex-col md:flex-row items-center gap-6 relative">
               <div class="w-20 h-20 rounded-full bg-primary/10 border-4 border-white shadow-lg flex items-center justify-center text-primary font-black text-2xl uppercase">
                  {{ form.firstName ? form.firstName[0] : 'U' }}
               </div>
               <div class="text-center md:text-left flex-1">
                  <h3 class="text-lg font-black text-gray-900 tracking-tight leading-none">{{ form.firstName || 'ຊື່ຜູ້ໃຊ້' }} {{ form.lastName }}</h3>
                  <p class="text-[10px] font-black text-gray-400 mt-2 uppercase tracking-widest leading-none">@{{ form.username || 'ຊື່ຜູ້ໃຊ້' }}</p>
               </div>
               <div class="flex items-center gap-3">
                  <div class="flex flex-col gap-1.5">
                    <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">ເພດ</label>
                    <select v-model="form.gender" class="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-bold focus:ring-4 focus:ring-primary/5 transition-all outline-none">
                       <option value="male">ຊາຍ</option>
                       <option value="female">ຍິງ</option>
                       <option value="other">ອື່ນໆ</option>
                    </select>
                  </div>
                  <div class="flex flex-col gap-1.5">
                    <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">ສະຖານະ</label>
                    <select v-model="form.status" class="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-bold focus:ring-4 focus:ring-primary/5 transition-all outline-none" :class="form.status === 'active' ? 'text-emerald-600' : 'text-gray-400'">
                       <option value="active">ປົກກະຕິ</option>
                       <option value="inactive">ປິດໃຊ້ງານ</option>
                    </select>
                  </div>
               </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5 relative">
               <div class="space-y-2">
                  <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                     <User class="w-3.5 h-3.5 text-primary opacity-50" /> ຊື່ <span class="text-red-500">*</span>
                  </label>
                  <input v-model="form.firstName" type="text" placeholder="ປ້ອນຊື່..." class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none" :class="formErrors.firstName ? 'border-red-300 ring-4 ring-red-50 animate-shake' : ''" />
               </div>
               <div class="space-y-2">
                  <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                     <User class="w-3.5 h-3.5 text-primary opacity-50" /> ນາມສະກຸນ
                  </label>
                  <input v-model="form.lastName" type="text" placeholder="ປ້ອນນາມສະກຸນ..." class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none" />
               </div>
            </div>
          </div>
        </div>

        <!-- MIDDLE: Contact Info -->
        <div class="md:col-span-12 space-y-4">
          <div class="bg-white p-6 rounded-xl border border-gray-300 shadow-sm space-y-5 relative overflow-hidden group/contact transition-all hover:shadow-md">
            <div class="flex items-center gap-2 mb-2 text-primary relative">
              <Mail class="w-5 h-5 shadow-sm" />
              <h3 class="text-[11px] font-black uppercase tracking-widest leading-none">ຂໍ້ມູນການຕິດຕໍ່</h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5 relative">
              <div class="space-y-2">
                <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                   <Mail class="w-3.5 h-3.5 text-primary opacity-50" /> ອີເມວ <span class="text-red-500">*</span>
                </label>
                <input v-model="form.email" type="email" placeholder="example@mail.com" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none font-sans lowercase" :class="formErrors.email ? 'border-red-300 ring-4 ring-red-50 animate-shake' : ''" />
              </div>
              <div class="space-y-2">
                <label class="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                   <Phone class="w-3.5 h-3.5 text-primary opacity-50" /> ເບີໂທລະສັບ <span class="text-red-500">*</span>
                </label>
                <input v-model="form.phoneNumber" type="text" placeholder="020..." class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none font-sans" :class="formErrors.phoneNumber ? 'border-red-300 ring-4 ring-red-50 animate-shake' : ''" />
              </div>
            </div>
          </div>
        </div>

        <!-- BOTTOM: Security & Access -->
        <div class="md:col-span-12 space-y-4">
          <div class="bg-white p-6 rounded-xl border border-gray-300 shadow-sm space-y-6 relative overflow-hidden group/security transition-all hover:shadow-md">
            <div class="absolute bottom-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mb-16 blur-2xl group-hover/security:scale-150 transition-transform duration-700"></div>

            <div class="flex items-center gap-2 mb-2 text-primary relative">
              <ShieldCheck class="w-5 h-5 shadow-sm" />
              <h3 class="text-[11px] font-black uppercase tracking-widest leading-none">ຄວາມປອດໄພ ແລະ ການເຂົ້າເຖິງ</h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
               <div class="space-y-5">
                  <div class="space-y-2">
                    <label class="text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                       <Hash class="w-3.5 h-3.5 text-primary opacity-50" /> ຊື່ຜູ້ໃຊ້ <span class="text-red-500">*</span>
                    </label>
                    <input v-model="form.username" type="text" placeholder="ຊື່ຜູ້ໃຊ້..." class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none uppercase tracking-widest font-mono shadow-sm" :disabled="!!props.id" :class="formErrors.username ? 'border-red-300 ring-4 ring-red-50 animate-shake' : ''" />
                  </div>
                  <div class="space-y-2">
                    <label class="text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                       <Key class="w-3.5 h-3.5 text-primary opacity-50" /> ລະຫັດຜ່ານ <span v-if="!props.id" class="text-red-500">*</span>
                    </label>
                    <input v-model="form.password" type="password" placeholder="••••••••" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none shadow-sm" />
                    <p v-if="props.id" class="text-[10px] text-rose-400 font-bold mt-1 px-1 italic">* ປະໃສ່ຫວ່າງຖ້າບໍ່ຕ້ອງການປ່ຽນ</p>
                  </div>
               </div>

               <div class="space-y-5">
                  <div class="space-y-2">
                    <label class="text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                       <ShieldCheck class="w-3.5 h-3.5 text-primary opacity-50" /> ສິດທິການໃຊ້ງານ <span class="text-red-500">*</span>
                    </label>
                    <select v-model="form.roleId" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer" :class="formErrors.roleId ? 'border-red-300 ring-4 ring-red-50 animate-shake' : ''">
                       <option :value="null">-- ເລືອກສິດທິ --</option>
                       <option v-for="role in roles" :key="role.id" :value="role.id">{{ role.name }}</option>
                    </select>
                  </div>
                  <div class="space-y-2">
                    <label class="text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1 flex items-center gap-2 italic">
                       <Building class="w-3.5 h-3.5 text-primary opacity-50" /> ສາງທີ່ຮັບຜິດຊອບ
                    </label>
                    <select v-model="form.warehouseId" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-black focus:bg-white focus:ring-4 focus:ring-primary/5 transition-all outline-none appearance-none cursor-pointer">
                       <option :value="null">ທຸກສາງ</option>
                       <option v-for="wh in warehouses" :key="wh.id" :value="wh.id">{{ wh.name }}</option>
                    </select>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-end items-center gap-4 border-t border-gray-100 font-lao">
        <button @click="emit('close')" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none focus:outline-none">ຍົກເລີກ</button>
        <button 
          @click="save" 
          :disabled="saving" 
          class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center justify-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
        >
           <Save v-if="!saving" class="w-4 h-4" />
           <Loader2 v-else class="w-4 h-4 animate-spin" />
           {{ saving ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກຂໍ້ມູນ' }}
        </button>
      </div>
    </template>
  </BaseModal>
</template>


<style scoped>
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
.animate-shake {
  animation: shake 0.4s ease-in-out;
}
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>
