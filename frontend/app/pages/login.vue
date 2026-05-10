<script setup lang="ts">
import { ref } from 'vue'
import { Warehouse, Mail, Lock, Loader2, ArrowRight } from 'lucide-vue-next'
import { useAuthStore } from '~/stores/auth'

definePageMeta({
  layout: 'auth'
})

const auth = useAuthStore()
const email = ref('')
const password = ref('')
const remember = ref(false)
const isLoading = ref(false)
const error = ref('')

const handleLogin = async () => {
  if (isLoading.value) return
  isLoading.value = true
  error.value = ''
  
  try {
  const result = await auth.login(email.value.trim(), password.value, remember.value)
    if (result?.success) {
      navigateTo('/dashboard')
    } else {
      error.value = result?.message || 'ອີເມວ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ'
    }
  } catch (e) {
    error.value = 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ລະບົບ'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="h-screen w-full relative flex overflow-hidden font-lao bg-primary">
    <!-- Full-Size Background Cover -->
    <div class="absolute inset-0 z-0">
      <img 
        src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=2000" 
        alt="Warehouse Background" 
        class="w-full h-full object-cover scale-105 animate-slow-zoom"
      />
      <!-- Gradient Overlay to fade into the right form -->
      <div class="absolute inset-0 bg-gradient-to-r from-primary/40 via-transparent to-primary/80"></div>
    </div>

    <!-- Left Content (Hero Branding) -->
    <div class="relative z-10 hidden lg:flex flex-col justify-center px-20 w-3/5">
      <div class="max-w-xl space-y-8 animate-fade-in">
        <div class="w-16 h-16 bg-accent rounded-2xl flex items-center justify-center shadow-2xl">
          <Warehouse class="w-8 h-8 text-primary" />
        </div>
        <div class="space-y-4">
          <h1 class="text-7xl font-black text-white leading-none tracking-tighter uppercase">
            IWMS <br />
            <span class="text-accent underline decoration-accent/20 decoration-8">PRO</span>
          </h1>
          <p class="text-xl text-white/70 font-medium leading-relaxed">
            ຄຸ້ມຄອງສາງວັດສະດຸດ້ວຍລະບົບດີຈິຕອນທີ່ທັນສະໄໝ, <br />
            ເພີ່ມຄວາມແມ້ນຍໍາ ແລະ ປະສິດທິພາບໃນການເຮັດວຽກ.
          </p>
        </div>
        <div class="flex items-center gap-4 text-white/50 pt-10">
          <div class="h-[1px] w-20 bg-white/20"></div>
          <span class="text-[11px] uppercase font-black tracking-[0.4em]">Integrated Logistics Solution</span>
        </div>
      </div>
    </div>

    <!-- Right Side (Login Form Container) -->
    <div class="relative z-20 w-full lg:w-2/5 h-full flex items-center justify-center lg:justify-end lg:pr-12">
      <div class="w-full max-w-lg bg-white/10 backdrop-blur-3xl border border-white/20 rounded-[3rem] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)] overflow-hidden animate-slide-left">
        <div class="p-10 sm:p-14 space-y-10">
          <!-- Form Header -->
          <div class="space-y-4">
            <h2 class="text-4xl font-black text-white tracking-tight uppercase">ເຂົ້າສູ່ລະບົບ</h2>
            <p class="text-white/60 font-medium leading-relaxed">ກະລຸນາປ້ອນຂໍ້ມູນບັນຊີຂອງທ່ານ</p>
          </div>

          <form @submit.prevent="handleLogin" class="space-y-6">
            <div v-if="error" class="bg-red-500/20 backdrop-blur-md border border-red-500/30 text-red-100 px-6 py-4 rounded-2xl text-sm font-bold flex items-center gap-3 animate-shake">
              <div class="w-2 h-2 rounded-full bg-red-400"></div>
              {{ error }}
            </div>

            <div class="space-y-2">
              <label class="text-xs font-black uppercase tracking-widest text-white/40 ml-1">ບັນຊີຜູ້ໃຊ້ (ອີເມວ, ຊື່ຜູ້ໃຊ້ ຫຼື ເບີໂທ)</label>
              <div class="relative group">
                <div class="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none group-focus-within:text-accent transition-colors text-white/30">
                  <Mail class="h-5 w-5" />
                </div>
                <input 
                  v-model="email"
                  type="text" 
                  required
                  class="block w-full pl-14 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-white/20 focus:outline-none focus:ring-4 focus:ring-accent/20 focus:border-accent/40 transition-all duration-300 font-bold"
                  placeholder="Email, Username ຫຼື ເບີໂທ"
                />
              </div>
            </div>

            <div class="space-y-2">
              <label class="text-xs font-black uppercase tracking-widest text-white/40 ml-1">ລະຫັດຜ່ານ</label>
              <div class="relative group">
                <div class="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none group-focus-within:text-accent transition-colors text-white/30">
                  <Lock class="h-5 w-5" />
                </div>
                <input 
                  v-model="password"
                  type="password" 
                  required
                  class="block w-full pl-14 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-white/20 focus:outline-none focus:ring-4 focus:ring-accent/20 focus:border-accent/40 transition-all duration-300 font-bold"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div class="flex items-center justify-between px-1">
              <label class="flex items-center gap-2 cursor-pointer group">
                <input 
                  v-model="remember" 
                  type="checkbox" 
                  class="w-4 h-4 rounded border-white/20 bg-white/5 text-accent focus:ring-accent/20 transition-all cursor-pointer" 
                />
                <span class="text-xs font-bold text-white/40 group-hover:text-white/60 transition-colors">ຈື່ຈຳການເຂົ້າສູ່ລະບົບ</span>
              </label>
              <a href="#" class="text-xs font-bold text-accent hover:underline underline-offset-4 decoration-accent/30">ລືມລະຫັດຜ່ານ?</a>
            </div>

            <button 
              type="submit" 
              :disabled="isLoading"
              class="group relative w-full overflow-hidden px-8 py-5 bg-accent text-primary text-xl font-black rounded-2xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 shadow-2xl shadow-accent/20 disabled:opacity-50"
            >
              <div class="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
              <span class="relative flex items-center justify-center gap-3">
                <template v-if="isLoading">
                  <Loader2 class="h-6 w-6 animate-spin" />
                  ກຳລັງເຂົ້າ...
                </template>
                <template v-else>
                  ເຂົ້າສູ່ລະບົບ
                  <ArrowRight class="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </template>
              </span>
            </button>
          </form>

          <p class="text-center text-[11px] text-white/40 font-bold pt-4 uppercase tracking-widest">
            © 2026 Integrated Warehouse Management System (IWMS)
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes slow-zoom {
  0% { transform: scale(1.05); }
  100% { transform: scale(1.15); }
}
.animate-slow-zoom {
  animation: slow-zoom 20s infinite alternate ease-in-out;
}

@keyframes slide-left {
  from { opacity: 0; transform: translateX(50px); }
  to { opacity: 1; transform: translateX(0); }
}
.animate-slide-left {
  animation: slide-left 0.8s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
.animate-fade-in {
  animation: fade-in 1.2s ease-out;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}
.animate-shake {
  animation: shake 0.3s ease-in-out;
}
</style>
