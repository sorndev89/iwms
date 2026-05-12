<script setup lang="ts">
import { 
  ShieldCheck, 
  ShieldPlus, 
  Search, 
  Lock, 
  Edit,
  Trash2,
  Users,
  ChevronUp,
  ChevronDown
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import { useAlertStore } from '~/stores/alert'
import RoleModal from '~/components/Settings/RoleModal.vue'

const api = useApiStore()
const toast = useToastStore()
const alert = useAlertStore()
const { can } = usePermission()

definePageMeta({ 
  layout: 'default',
  permission: 'roles.view'
})

// ========== State ==========
const roles = ref<any[]>([])
const loading = ref(false)
const search = ref('')

// Modal State
const isModalOpen = ref(false)
const selectedId = ref<number | null>(null)

// ========== Logic ==========
const fetchRoles = async () => {
  loading.value = true
  try {
    const res = await api.get('/roles')
    roles.value = (res.data || res).map((r: any) => ({
      ...r,
      permissions: typeof r.permissions === 'string' ? JSON.parse(r.permissions) : (r.permissions || [])
    }))
  } catch (err) {
    // Handled by store
  } finally {
    loading.value = false
  }
}

const openAdd = () => {
  selectedId.value = null
  isModalOpen.value = true
}

const openEdit = (id: number) => {
  selectedId.value = id
  isModalOpen.value = true
}

const deleteRole = async (id: number) => {
  try {
    const res = await api.remove<any>('/roles', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບສິດ',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/roles/${id}/soft-delete`)
              fetchRoles()
              toast.success('ປິດການໃຊ້ງານສິດການໃຊ້ງານສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.users > 0
              if (hasAny) {
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ສິດນີ້ມີຜູ້ໃຊ້ຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນຜູ້ໃຊ້ອາດຈະໄດ້ຮັບຜົນກະທົບ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/roles', id, { params: { force: 'true' } })
                      fetchRoles()
                      toast.success('ລຶບສິດ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/roles', id, { params: { force: 'true' } })
                fetchRoles()
                toast.success('ລຶບສິດຖາວອນສຳເລັດ')
              }
            }
          }
        ],
        html: `
          <div class="mt-4 text-left p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
            <p class="text-[10px] font-black text-slate-400 uppercase mb-3 tracking-widest flex items-center gap-2">
              <span class="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></span>
              ຂໍ້ມູນທີ່ຕິດພັນໃນລະບົບ
            </p>
            <div class="grid grid-cols-1 gap-2">
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ຜູ້ໃຊ້ (Users):</span>
                <span class="text-xs font-bold ${refs.users > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.users}</span>
              </div>
            </div>
            ${!canHard ? '<p class="mt-3 text-[10px] text-rose-500 font-bold italic leading-tight">* ບໍ່ສາມາດລຶບຖາວອນໄດ້ ເນື່ອງຈາກມີເອກະສານອ້າງອີງທີ່ສຳຄັນ</p>' : ''}
          </div>
        `,
        cancelText: 'ຍົກເລີກ',
        onCancel: () => {}
      })
      return
    }
    
    fetchRoles()
    toast.success('ລຶບສິດສຳເລັດ')
  } catch (err: any) {
    alert.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບໄດ້')
  }
}

// Filtered roles (simple client-side search)
const filteredRoles = computed(() => {
  if (!search.value) return roles.value
  const s = search.value.toLowerCase()
  return roles.value.filter(r => 
    r.name.toLowerCase().includes(s)
  )
})

onMounted(fetchRoles)
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <ShieldCheck class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ຈັດການສິດການໃຊ້ງານ (Role Management)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ກຳນົດສິດການເຂົ້າເຖິງ Modules ຕ່າງໆໃນລະບົບໃຫ້ແກ່ພະນັກງານ</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button 
          v-if="can('roles.create')"
          @click="openAdd"
          class="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest"
        >
          <ShieldPlus class="w-4 h-4" />
          ສ້າງສິດໃໝ່
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="card p-4 mx-1 transition-all hover:shadow-md">
      <div class="relative group">
        <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
        <input 
          v-model="search"
          type="text" 
          placeholder="ຄ້ນຫາຊື່ສິດທິ..." 
          class="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-primary/5 font-bold text-xs text-gray-700 placeholder-gray-300 outline-none transition-all uppercase tracking-tighter"
        />
      </div>
    </div>

    <!-- Data List Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mx-1">
      <template v-if="loading">
        <div v-for="i in 3" :key="i" class="h-56 bg-white rounded-2xl border border-gray-100 animate-pulse"></div>
      </template>

      <template v-else-if="filteredRoles.length === 0">
        <div class="col-span-full py-20 text-center flex flex-col items-center gap-3 opacity-20">
           <ShieldCheck class="w-16 h-16" />
           <p class="font-black text-[11px] uppercase tracking-widest text-gray-400 italic">ບໍ່ພົບຂໍ້ມູນບົດບາດທີ່ຄົ້ນຫາ</p>
        </div>
      </template>
      
      <div 
        v-else 
        v-for="role in filteredRoles" 
        :key="role.id"
        class="card p-8 hover:shadow-xl hover:shadow-primary/5 transition-all group relative overflow-hidden"
      >
        <!-- Background Accent -->
        <div class="absolute top-0 right-0 w-32 h-32 bg-primary/[0.03] rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700 pointer-events-none"></div>
        
        <div class="relative z-10 flex flex-col h-full font-sans">
          <div class="flex items-start justify-between mb-6">
            <div class="w-12 h-12 bg-primary/5 rounded-2xl text-primary border border-primary/10 flex items-center justify-center shadow-inner group-hover:bg-primary group-hover:text-white transition-all transform group-hover:rotate-12">
              <Lock class="w-5 h-5" />
            </div>
            <div class="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 transition-transform">
              <button v-if="can('roles.edit')" @click="openEdit(role.id)" class="p-2 bg-gray-50 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm active:scale-90" title="Edit"><Edit class="w-4 h-4" /></button>
              <button v-if="can('roles.delete')" @click="deleteRole(role.id)" class="p-2 bg-gray-50 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm active:scale-90" title="Delete"><Trash2 class="w-4 h-4" /></button>
            </div>
          </div>
          
          <h3 class="text-lg font-black mb-1 group-hover:text-primary transition-colors uppercase tracking-tight leading-none truncate">{{ role.name }}</h3>
          <div class="flex items-center gap-2 text-gray-400 text-[11px] font-black mb-6 font-lao uppercase tracking-widest italic opacity-60">
            <Users class="w-3.5 h-3.5" />
            ມີຜູ້ໃຊ້ {{ role.userCount || 0 }} ຄົນ
          </div>

          <div class="mt-auto pt-6 border-t border-gray-50 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span class="text-[11px] font-black text-gray-600 uppercase tracking-[0.1em]">{{ role.permissions.length }} ສິດທິທີ່ເປີດໃຊ້</span>
            </div>
            <button 
              @click="openEdit(role.id)" 
              class="text-[11px] font-black uppercase text-primary tracking-widest hover:bg-primary hover:text-white px-4 py-2 bg-primary/5 rounded-xl border border-primary/5 transition-all shadow-sm active:scale-95 leading-none font-lao"
            >
              ຈັດການສິດທິ
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modals -->
    <RoleModal 
      :show="isModalOpen" 
      :id="selectedId" 
      @close="isModalOpen = false" 
      @saved="fetchRoles" 
    />
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>
