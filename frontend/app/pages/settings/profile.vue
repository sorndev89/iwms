<script setup lang="ts">
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  ShieldCheck, 
  Key, 
  Save, 
  Camera,
  MapPin,
  Building
} from 'lucide-vue-next'

const api = useApiStore()
const toast = useToastStore()
const authStore = useAuthStore()

const loading = ref(false)
const profile = ref<any>(null)

const form = ref({
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  gender: 'male',
  currentPassword: '',
  password: '',
  passwordConfirmation: ''
})

const fetchProfile = async () => {
  try {
    const res = await api.get('/profile')
    profile.value = res.data || res
    form.value.firstName = profile.value.firstName
    form.value.lastName = profile.value.lastName
    form.value.email = profile.value.email
    form.value.phoneNumber = profile.value.phoneNumber
    form.value.gender = profile.value.gender
  } catch (err) {}
}

const updateProfile = async () => {
  if (form.value.password && form.value.password !== form.value.passwordConfirmation) {
    return toast.error('ລະຫັດຜ່ານໃໝ່ບໍ່ກົງກັນ')
  }

  loading.value = true
  try {
    await api.update('/profile', '', form.value)
    toast.success('ອັບເດດຂໍ້ມູນໂປຣໄຟລສຳເລັດ')
    form.value.currentPassword = ''
    form.value.password = ''
    form.value.passwordConfirmation = ''
    fetchProfile()
  } catch (err: any) {
    // Handled by store
  } finally {
    loading.value = false
  }
}

onMounted(fetchProfile)
</script>

<template>
  <div class="p-6 max-w-5xl mx-auto space-y-8">
    <div class="flex items-center gap-4">
      <div class="p-3 bg-primary/10 rounded-2xl text-primary">
        <User class="w-8 h-8" />
      </div>
      <div>
        <h1 class="text-3xl font-black text-slate-800">ຕັ້ງຄ່າໂປຣໄຟລສ່ວນຕົວ</h1>
        <p class="text-slate-500 font-medium">ຈັດການຂໍ້ມູນສ່ວນຕົວ ແລະ ຄວາມປອດໄພຂອງບັນຊີທ່ານ</p>
      </div>
    </div>

    <div v-if="profile" class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <!-- Left Card: Profile Cover -->
      <div class="lg:col-span-1 space-y-6">
        <div class="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-100 flex flex-col items-center text-center relative overflow-hidden group">
          <div class="absolute top-0 left-0 w-full h-24 bg-gradient-to-br from-primary to-primary-dark"></div>
          
          <div class="relative mt-8 group">
            <div class="w-32 h-32 rounded-3xl bg-slate-100 border-4 border-white shadow-xl flex items-center justify-center font-black text-4xl text-primary overflow-hidden">
              <span v-if="!profile.profileImage">{{ profile.firstName[0] }}</span>
              <img v-else :src="profile.profileImage" class="w-full h-full object-cover" />
            </div>
            <button class="absolute -bottom-2 -right-2 p-3 bg-white rounded-2xl shadow-lg shadow-black/10 text-primary border border-slate-100 hover:scale-110 active:scale-95 transition-all">
              <Camera class="w-5 h-5" />
            </button>
          </div>

          <div class="mt-6 space-y-1">
            <h2 class="text-2xl font-black text-slate-800">{{ profile.firstName }} {{ profile.lastName }}</h2>
            <p class="text-primary font-bold text-sm tracking-wide uppercase">{{ profile.roleName }}</p>
          </div>

          <div class="mt-8 pt-8 border-t border-slate-50 w-full grid grid-cols-1 gap-4">
            <div class="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl">
              <Building class="w-5 h-5 text-slate-400" />
              <div class="text-left leading-tight">
                <p class="text-[11px] uppercase font-black text-slate-400">ສັງກັດສາງ</p>
                <p class="text-sm font-bold text-slate-700">{{ profile.warehouseName || 'ສາງກາງ' }}</p>
              </div>
            </div>
            <div class="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl">
              <ShieldCheck class="w-5 h-5 text-slate-400" />
              <div class="text-left leading-tight">
                <p class="text-[11px] uppercase font-black text-slate-400">ສະຖານະບັນຊີ</p>
                <p class="text-sm font-bold text-emerald-600 uppercase">ຢືນຢັນແລ້ວ</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column: Settings Form -->
      <div class="lg:col-span-2 space-y-8">
        <!-- Basic Info Form -->
        <div class="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-100">
          <div class="flex items-center gap-2 mb-8">
            <h3 class="text-lg font-black text-slate-800 uppercase tracking-wider">ຂໍ້ມູນພື້ນຖານ</h3>
            <div class="flex-grow h-px bg-slate-50 ml-4"></div>
          </div>

          <form @submit.prevent="updateProfile" class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-2">
                <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ຊື່</label>
                <div class="relative">
                  <User class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input v-model="form.firstName" type="text" class="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20 font-bold" />
                </div>
              </div>
              <div class="space-y-2">
                <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ນາມສະກຸນ</label>
                <input v-model="form.lastName" type="text" class="w-full px-4 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20 font-bold" />
              </div>
              <div class="space-y-2">
                <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Email</label>
                <div class="relative">
                  <Mail class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input v-model="form.email" type="email" class="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20 font-bold" />
                </div>
              </div>
              <div class="space-y-2">
                <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ເບີໂທລະສັບ</label>
                <div class="relative">
                  <Phone class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input v-model="form.phoneNumber" type="text" class="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20 font-bold" />
                </div>
              </div>
            </div>

            <div class="flex items-center gap-2 py-8">
              <h3 class="text-lg font-black text-slate-800 uppercase tracking-wider">ຄວາມປອດໄພ</h3>
              <div class="flex-grow h-px bg-slate-50 ml-4"></div>
            </div>

            <div class="space-y-6">
              <div class="space-y-2">
                <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ລະຫັດຜ່ານປັດຈຸບັນ (ເມື່ອຕ້ອງການປ່ຽນລະຫັດໃໝ່)</label>
                <div class="relative">
                  <Key class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input v-model="form.currentPassword" type="password" placeholder="••••••••" class="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20 font-bold" />
                </div>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="space-y-2">
                  <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ລະຫັດຜ່ານໃໝ່</label>
                  <input v-model="form.password" type="password" placeholder="••••••••" class="w-full px-4 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20 font-bold" />
                </div>
                <div class="space-y-2">
                  <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">ຢືນຢັນລະຫັດຜ່ານໃໝ່</label>
                  <input v-model="form.passwordConfirmation" type="password" placeholder="••••••••" class="w-full px-4 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20 font-bold" />
                </div>
              </div>
            </div>

            <div class="pt-8 flex justify-end">
              <button 
                type="submit" 
                :disabled="loading"
                class="flex items-center gap-3 bg-primary text-white px-10 py-4 rounded-[1.5rem] font-black uppercase tracking-wider shadow-xl shadow-primary/25 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
              >
                <Save v-if="!loading" class="w-5 h-5" />
                <div v-else class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ບັນທຶກການປ່ຽນແປງ
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Loading Placeholder -->
    <div v-else class="h-96 bg-white rounded-[2rem] animate-pulse"></div>
  </div>
</template>
