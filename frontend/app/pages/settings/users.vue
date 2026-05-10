<script setup lang="ts">
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  ShieldCheck,
  Building,
  Mail,
  Phone,
  CheckCircle2,
  XCircle,
  MoreVertical,
  ChevronUp,
  ChevronDown
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import { useAlertStore } from '~/stores/alert'
import UserModal from '~/components/Settings/UserModal.vue'
import { usePermission } from '~/composables/usePermission'

definePageMeta({ 
  layout: 'default',
  permission: 'users.view'
})

const api = useApiStore()
const toast = useToastStore()
const alert = useAlertStore()
const { can } = usePermission()

// ========== State ==========
const users = ref<any[]>([])
const roles = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const perPage = ref(10)
const search = ref('')
const loading = ref(false)

// Modal State
const isModalOpen = ref(false)
const selectedId = ref<number | null>(null)

// ========== Logic ==========
const fetchUsers = async () => {
  loading.value = true
  try {
    const res = await api.get('/users', {
      page: page.value,
      perPage: perPage.value,
      search: search.value
    })
    users.value = res.data
    total.value = res.meta.total
  } catch (err: any) {
    // Error handled by store
  } finally {
    loading.value = false
  }
}

const fetchDependencies = async () => {
  try {
    const rolesRes = await api.get('/roles')
    roles.value = rolesRes.data || rolesRes
  } catch (err) {}
}

const openAdd = () => {
  selectedId.value = null
  isModalOpen.value = true
}

const openEdit = (id: number) => {
  selectedId.value = id
  isModalOpen.value = true
}

const deleteUser = async (id: number) => {
  try {
    const res = await api.remove<any>('/users', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບຜູ້ໃຊ້',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/users/${id}/soft-delete`)
              fetchUsers()
              toast.success('ປິດການໃຊ້ງານຜູ້ໃຊ້ສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.transactions > 0 || refs.purchaseOrders > 0 || refs.salesOrders > 0 || refs.requisitions > 0 || refs.receipts > 0 || refs.issues > 0 || refs.cycleCounts > 0 || refs.adjustments > 0
              if (hasAny) {
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ຜູ້ໃຊ້ນີ້ມີປະຫວັດການເຮັດທຸລະກຳ ຫຼື ເອກະສານຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນເຫຼົ່ານັ້ນຈະຖືກລຶບອອກນຳ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/users', id, { params: { force: 'true' } })
                      fetchUsers()
                      toast.success('ລຶບຜູ້ໃຊ້ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/users', id, { params: { force: 'true' } })
                fetchUsers()
                toast.success('ລຶບຜູ້ໃຊ້ຖາວອນສຳເລັດ')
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
            <div class="grid grid-cols-2 gap-2">
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ທຸລະກຳ:</span>
                <span class="text-xs font-bold ${refs.transactions > 0 ? 'text-amber-600' : 'text-slate-400'}">${refs.transactions}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ໃບສັ່ງຊື້/ຂາຍ:</span>
                <span class="text-xs font-bold ${(refs.purchaseOrders + refs.salesOrders) > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.purchaseOrders + refs.salesOrders}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ເບີກ/ຮັບ:</span>
                <span class="text-xs font-bold ${(refs.requisitions + refs.receipts + refs.issues) > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.requisitions + refs.receipts + refs.issues}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ກວດນັບ/ປັບປຸງ:</span>
                <span class="text-xs font-bold ${(refs.cycleCounts + refs.adjustments) > 0 ? 'text-amber-600' : 'text-slate-400'}">${refs.cycleCounts + refs.adjustments}</span>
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
    
    fetchUsers()
    toast.success('ລຶບຜູ້ໃຊ້ສຳເລັດ')
  } catch (err: any) {
    alert.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບໄດ້')
  }
}

onMounted(() => {
  fetchUsers()
  fetchDependencies()
})

watch([page, search], () => {
  fetchUsers()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 px-1">
      <div>
        <h1 class="text-lg font-black text-primary tracking-tight flex items-center gap-2">
          <Users class="w-5 h-5 shadow-sm" />
          ຈັດການຜູ້ໃຊ້ລະບົບ
        </h1>
        <p class="text-gray-400 text-[11px] mt-1 font-medium italic opacity-80">ເພີ່ມ, ແກ້ໄຂ ແລະ ຈັດການສິດການເຂົ້າເຖິງຂອງພະນັກງານທັງໝົດ</p>
      </div>
      <button 
        v-if="can('users.create')"
        @click="openAdd"
        class="inline-flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-xl text-xs font-black hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 active:scale-95 uppercase tracking-widest"
      >
        <UserPlus class="w-4 h-4" />
        ເພີ່ມຜູ້ໃຊ້ໃໝ່
      </button>
    </div>

    <!-- Filters & Search -->
    <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 font-sans mx-1 transition-all hover:shadow-md">
      <div class="flex flex-col md:flex-row gap-4 items-center">
        <div class="relative flex-grow w-full group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input 
            v-model="search"
            type="text" 
            placeholder="ຄົ້ນຫາດ້ວຍ ຊື່, username, email..." 
            class="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-primary/5 font-bold text-xs text-gray-700 placeholder-gray-300 outline-none transition-all uppercase tracking-tighter"
          />
        </div>
        <div class="flex items-center gap-2 w-full md:w-auto">
          <div class="w-full md:w-64 relative group">
            <select class="w-full px-4 py-3 bg-gray-50/50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:ring-4 focus:ring-primary/5 outline-none appearance-none cursor-pointer transition-all">
              <option value="">ທຸກໆສິດ</option>
              <option v-for="role in roles" :key="role.id" :value="role.id">{{ role.name }}</option>
            </select>
            <ChevronDown class="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
          </div>
        </div>
      </div>
    </div>

    <!-- Table Section -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden font-sans mx-1 transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="bg-gray-50/50 border-b border-gray-100">
              <th class="px-6 py-4 font-black text-gray-400 text-[11px] uppercase tracking-[0.2em] leading-none">ຜູ້ໃຊ້</th>
              <th class="px-6 py-4 font-black text-gray-400 text-[11px] uppercase tracking-[0.2em] leading-none">ສິດທິ</th>
              <th class="px-6 py-4 font-black text-gray-400 text-[11px] uppercase tracking-[0.2em] leading-none">ສາງ</th>
              <th class="px-6 py-4 font-black text-gray-400 text-[11px] uppercase tracking-[0.2em] leading-none">ຕິດຕໍ່</th>
              <th class="px-6 py-4 font-black text-gray-400 text-[11px] uppercase tracking-[0.2em] leading-none text-center">ສະຖານະ</th>
              <th class="px-6 py-4 font-black text-gray-400 text-[11px] uppercase tracking-[0.2em] leading-none text-right shadow-inner">ຈັດການ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50/50">
            <tr v-if="loading" v-for="i in 5" :key="i" class="animate-pulse">
              <td colspan="6" class="p-6 bg-gray-50/30 h-20 border-b border-gray-50"></td>
            </tr>
            <tr v-else v-for="user in users" :key="user.id" class="hover:bg-primary/[0.01] transition-colors group">
              <td class="px-6 py-4">
                <div class="flex items-center gap-4">
                  <div class="w-10 h-10 rounded-2xl bg-primary/5 flex items-center justify-center font-black text-primary uppercase border border-primary/10 shadow-sm font-lao group-hover:bg-primary group-hover:text-white transition-all">
                    {{ user.firstName[0] }}
                  </div>
                  <div class="flex flex-col">
                    <span class="font-black text-gray-800 text-xs tracking-tight uppercase leading-none">{{ user.firstName }} {{ user.lastName }}</span>
                    <span class="text-[11px] text-gray-400 font-black mt-2 tracking-widest leading-none">@{{ user.username }}</span>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50/50 text-blue-600 text-[11px] font-black uppercase tracking-widest border border-blue-100 shadow-sm leading-none">
                  <ShieldCheck class="w-3 h-3" />
                  {{ user.roleName }}
                </span>
              </td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-2 text-gray-600">
                  <Building class="w-3.5 h-3.5 text-gray-300" />
                  <span class="text-[11px] font-bold uppercase tracking-tight">{{ user.warehouseName || 'ທຸກໆສາງ' }}</span>
                </div>
              </td>
              <td class="px-6 py-4">
                <div class="flex flex-col gap-2">
                  <div class="flex items-center gap-2 text-gray-400 font-bold tracking-tight">
                    <Mail class="w-3 h-3 opacity-50" />
                    {{ user.email }}
                  </div>
                  <div class="flex items-center gap-2 text-gray-400 font-bold tracking-tight leading-none uppercase">
                    <Phone class="w-3 h-3 opacity-50" />
                    {{ user.phoneNumber }}
                  </div>
                </div>
              </td>
              <td class="px-6 py-4 text-center">
                <span v-if="user.status === 'active'" class="inline-flex items-center gap-1.5 text-emerald-600 font-black text-[11px] uppercase bg-emerald-50/50 px-2.5 py-1.5 rounded-xl border border-emerald-100 shadow-sm leading-none tracking-widest">
                  <CheckCircle2 class="w-3 h-3" />
                  ເປີດໃຊ້ງານ
                </span>
                <span v-else class="inline-flex items-center gap-1.5 text-gray-400 font-black text-[11px] uppercase bg-gray-50/50 px-2.5 py-1.5 rounded-xl border border-gray-100 shadow-sm leading-none tracking-widest">
                  <XCircle class="w-3 h-3" />
                  ປິດໃຊ້ງານ
                </span>
              </td>
              <td class="px-6 py-4 text-right">
                <div class="flex justify-end gap-1 group-hover:translate-x-0 transition-transform">
                  <button 
                    v-if="can('users.edit')"
                    @click="openEdit(user.id)"
                    class="p-2 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm transform active:scale-95"
                    title="ແກ້ໄຂ"
                  >
                    <Edit class="w-4 h-4" />
                  </button>
                  <button 
                    v-if="can('users.delete')"
                    @click="deleteUser(user.id)"
                    class="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all shadow-sm transform active:scale-95"
                    title="ລຶບ"
                  >
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="total > 0" class="px-6 py-4 bg-gray-50/30 flex items-center justify-between border-t border-gray-100">
        <p class="text-[11px] text-gray-400 font-black uppercase tracking-widest">ສະແດງ {{ users.length }} ຈາກທັງໝົດ {{ total }} ລາຍການ</p>
        <div class="flex gap-2 font-lao">
          <button 
            :disabled="page === 1"
            @click="page--"
            class="px-5 py-2.5 border border-gray-100 rounded-xl text-xs font-black hover:bg-white disabled:opacity-40 transition-all shadow-sm uppercase tracking-widest transform active:scale-95"
          >
            ກ່ອນໜ້າ
          </button>
          <button 
            :disabled="page * perPage >= total"
            @click="page++"
            class="px-5 py-2.5 bg-white border border-gray-100 rounded-xl text-xs font-black hover:bg-gray-50 disabled:opacity-40 transition-all shadow-sm uppercase tracking-widest transform active:scale-95"
          >
            ຖັດໄປ
          </button>
        </div>
      </div>
    </div>

    <!-- Modals -->
    <UserModal 
      :show="isModalOpen" 
      :id="selectedId" 
      @close="isModalOpen = false" 
      @saved="fetchUsers" 
    />
  </div>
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
