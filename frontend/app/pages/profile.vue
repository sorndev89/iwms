<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { 
  User, 
  Mail, 
  Phone, 
  Lock, 
  Save, 
  Loader2, 
  UserCircle, 
  ShieldCheck,
  CheckCircle2,
  AlertCircle
} from 'lucide-vue-next'
import { useAuthStore } from '~/stores/auth'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseButton from '~/components/ui/BaseButton.vue'

definePageMeta({
  layout: 'default'
})

const authStore = useAuthStore()
const api = useApiStore()
const toast = useToastStore()

const loading = ref(false)
const savingProfile = ref(false)
const changingPassword = ref(false)

const profile = ref({
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  phoneNumber: '',
  gender: 'male'
})

const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const fetchProfile = async () => {
  loading.value = true
  try {
    const res = await api.get('/auth/me')
    const user = res.data || res
    profile.value = {
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      username: user.username || '',
      email: user.email || '',
      phoneNumber: user.phoneNumber || '',
      gender: (user.gender || 'male').toLowerCase()
    }
  } catch (err) {
    toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນສ່ວນຕົວໄດ້')
  } finally {
    loading.value = false
  }
}

const updateProfile = async () => {
  console.log('Starting profile update...', profile.value)
  savingProfile.value = true
  try {
    await api.putDirect('/profile', {
      firstName: profile.value.firstName,
      lastName: profile.value.lastName,
      email: profile.value.email,
      phoneNumber: profile.value.phoneNumber,
      gender: profile.value.gender.toLowerCase()
    })
    toast.success('ອັບເດດຂໍ້ມູນສ່ວນຕົວສຳເລັດ')
    
    const res = await api.get('/auth/me')
    authStore.user = res.data || res
  } catch (err: any) {
    console.error('Update Profile Error Detail:', err)
    let msg = err.response?.data?.message || 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດ'
    
    // If validation failed, try to get the first specific error
    if (err.response?.data?.errors) {
      const firstError = Object.values(err.response.data.errors)[0]
      if (firstError) msg = String(firstError)
    }
    
    toast.error(msg)
  } finally {
    savingProfile.value = false
  }
}

const changePassword = async () => {
  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    toast.error('ລະຫັດຜ່ານໃໝ່ບໍ່ກົງກັນ')
    return
  }

  console.log('Starting password change...')
  changingPassword.value = true
  try {
    await api.putDirect('/profile', {
      ...profile.value,
      password: passwordForm.value.newPassword,
      currentPassword: passwordForm.value.currentPassword
    })
    toast.success('ປ່ຽນລະຫັດຜ່ານສຳເລັດ')
    
    passwordForm.value = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }
  } catch (err: any) {
    console.error('Change Password Error Detail:', err)
    let msg = err.response?.data?.message || 'ລະຫັດຜ່ານປັດຈຸບັນບໍ່ຖືກຕ້ອງ'
    
    if (err.response?.data?.errors) {
      const firstError = Object.values(err.response.data.errors)[0]
      if (firstError) msg = String(firstError)
    }
    
    toast.error(msg)
  } finally {
    changingPassword.value = false
  }
}

onMounted(fetchProfile)
</script>

<template>
  <div class="w-full max-w-5xl mx-auto space-y-8 pb-10">
    <!-- Header -->
    <div class="px-1">
      <h1 class="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
        <div class="p-2 bg-primary rounded-2xl text-white shadow-xl shadow-primary/20">
          <UserCircle class="w-6 h-6" />
        </div>
        ຂໍ້ມູນສ່ວນຕົວ (User Profile)
      </h1>
      <p class="text-slate-500 text-sm mt-1 font-medium italic opacity-70 uppercase tracking-wider">Manage your personal information and security</p>
    </div>

    <div v-if="loading" class="flex flex-col items-center justify-center py-20 gap-4 opacity-50">
       <Loader2 class="w-10 h-10 animate-spin text-primary" />
       <span class="text-sm font-black uppercase tracking-widest text-slate-400">ກຳລັງໂຫລດຂໍ້ມູນ...</span>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <!-- Left: User Identity Card -->
      <div class="lg:col-span-1 space-y-6">
        <div class="card flex flex-col items-center text-center space-y-6 relative overflow-hidden !p-8">
          <!-- Decorative Background -->
          <div class="absolute top-0 left-0 right-0 h-24 bg-primary opacity-5"></div>
          
          <div class="relative z-10">
            <div class="w-32 h-32 rounded-2xl bg-slate-50 dark:bg-slate-800 border-4 border-white dark:border-slate-700 shadow-xl flex items-center justify-center overflow-hidden mb-4">
              <UserCircle class="w-20 h-20 text-primary/20" />
            </div>
            <div class="absolute bottom-4 right-0 w-8 h-8 bg-accent border-4 border-white dark:border-slate-900 rounded-full flex items-center justify-center text-white shadow-lg">
               <ShieldCheck class="w-4 h-4" />
            </div>
          </div>

          <div class="space-y-1">
            <h2 class="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">{{ profile.firstName }} {{ profile.lastName }}</h2>
            <p class="text-xs font-bold text-slate-400 uppercase tracking-widest">{{ authStore.user?.role?.name || 'User Role' }}</p>
          </div>

          <div class="w-full pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 gap-4 text-left">
            <div class="flex items-center gap-3">
              <div class="p-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400">
                <Mail class="w-4 h-4" />
              </div>
              <div class="flex flex-col">
                <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Email Address</span>
                <span class="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{{ profile.email }}</span>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <div class="p-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400">
                <Phone class="w-4 h-4" />
              </div>
              <div class="flex flex-col">
                <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Phone Number</span>
                <span class="text-xs font-bold text-slate-700 dark:text-slate-300">{{ profile.phoneNumber || 'N/A' }}</span>
              </div>
            </div>
          </div>

          <div class="w-full pt-4">
             <div class="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest">
                <CheckCircle2 class="w-3 h-3" /> Account Active
             </div>
          </div>
        </div>

        <div class="bg-accent/5 border border-accent/20 p-6 rounded-2xl flex items-start gap-4 shadow-sm">
           <div class="p-2 bg-white dark:bg-slate-800 rounded-xl text-accent shadow-sm">
              <AlertCircle class="w-5 h-5" />
           </div>
           <div class="space-y-1">
              <h5 class="text-[11px] font-black text-primary uppercase tracking-widest">ຄຳແນະນຳ</h5>
              <p class="text-[11px] text-slate-500 font-medium leading-relaxed italic">
                 ກະລຸນາກວດສອບຂໍ້ມູນຂອງທ່ານໃຫ້ຖືກຕ້ອງສະເໝີ ເພື່ອໃຊ້ໃນການຢືນຢັນຕົວຕົນ ແລະ ການຕິດຕໍ່ພາຍໃນລະບົບ.
              </p>
           </div>
        </div>
      </div>

      <!-- Right: Form Sections -->
      <div class="lg:col-span-2 space-y-8">
        <!-- Profile Info Section -->
        <div class="card !p-10 space-y-8">
           <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-6">
              <div class="flex items-center gap-3">
                 <User class="w-5 h-5 text-accent" />
                 <h3 class="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">ແກ້ໄຂຂໍ້ມູນສ່ວນຕົວ</h3>
              </div>
              <BaseButton 
                @click="updateProfile"
                :disabled="savingProfile"
                class="!bg-primary !text-white !rounded-xl !px-6 hover:!bg-primary/90 transition-all shadow-lg active:scale-95 group"
              >
                <Loader2 v-if="savingProfile" class="w-4 h-4 animate-spin mr-2" />
                <Save v-else class="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" />
                ບັນທຶກຂໍ້ມູນ
              </BaseButton>
           </div>

           <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <BaseInput 
                  v-model="profile.firstName" 
                  label="ຊື່ (First Name)" 
                  placeholder="Enter your first name..." 
                  required
                >
                  <template #prefix><User class="w-4 h-4" /></template>
                </BaseInput>
              </div>
              <div>
                <BaseInput 
                  v-model="profile.lastName" 
                  label="ນາມສະກຸນ (Last Name)" 
                  placeholder="Enter your last name..." 
                  required
                >
                  <template #prefix><User class="w-4 h-4" /></template>
                </BaseInput>
              </div>
              <div>
                <BaseInput 
                  v-model="profile.username" 
                  label="ຊື່ຜູ້ໃຊ້ (Username)" 
                  placeholder="Username..."
                  disabled
                  class="opacity-60"
                >
                  <template #prefix><Mail class="w-4 h-4" /></template>
                </BaseInput>
              </div>
              <div>
                <BaseInput 
                  v-model="profile.phoneNumber" 
                  label="ເບີໂທລະສັບ (Phone)" 
                  placeholder="20 XXXX XXXX"
                >
                  <template #prefix><Phone class="w-4 h-4" /></template>
                </BaseInput>
              </div>
              <div>
                 <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2 ml-1">ເພດ (Gender)</label>
                 <select 
                   v-model="profile.gender"
                   class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-[13px] font-bold text-slate-900 dark:text-white outline-none focus:bg-white dark:focus:bg-slate-700 focus:ring-4 focus:ring-accent/10 focus:border-accent transition-all"
                 >
                   <option value="male">ຊາຍ (Male)</option>
                   <option value="female">ຍິງ (Female)</option>
                   <option value="other">ອື່ນໆ (Other)</option>
                 </select>
              </div>
           </div>
        </div>

        <!-- Password Change Section -->
        <div class="card !p-10 space-y-8">
           <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-6">
              <div class="flex items-center gap-3">
                 <Lock class="w-5 h-5 text-rose-500" />
                 <h3 class="text-sm font-black text-slate-900 uppercase tracking-widest">ປ່ຽນລະຫັດຜ່ານ</h3>
              </div>
              <BaseButton 
                @click="changePassword"
                :disabled="changingPassword"
                class="!bg-rose-600 !text-white !rounded-xl !px-6 hover:!bg-rose-700 transition-all shadow-lg active:scale-95 group"
              >
                <Loader2 v-if="changingPassword" class="w-4 h-4 animate-spin mr-2" />
                <Lock v-else class="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" />
                ປ່ຽນລະຫັດຜ່ານ
              </BaseButton>
           </div>

           <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div class="md:col-span-2">
                <BaseInput 
                  v-model="passwordForm.currentPassword" 
                  type="password"
                  label="ລະຫັດຜ່ານປັດຈຸບັນ (Current Password)" 
                  placeholder="••••••••" 
                  required
                >
                  <template #prefix><Lock class="w-4 h-4" /></template>
                </BaseInput>
              </div>
              <div>
                <BaseInput 
                  v-model="passwordForm.newPassword" 
                  type="password"
                  label="ລະຫັດຜ່ານໃໝ່ (New Password)" 
                  placeholder="••••••••" 
                  required
                >
                  <template #prefix><ShieldCheck class="w-4 h-4" /></template>
                </BaseInput>
              </div>
              <div>
                <BaseInput 
                  v-model="passwordForm.confirmPassword" 
                  type="password"
                  label="ຢືນຢັນລະຫັດຜ່ານໃໝ່ (Confirm Password)" 
                  placeholder="••••••••" 
                  required
                >
                  <template #prefix><ShieldCheck class="w-4 h-4" /></template>
                </BaseInput>
              </div>
           </div>
        </div>
      </div>
    </div>
  </div>
</template>
