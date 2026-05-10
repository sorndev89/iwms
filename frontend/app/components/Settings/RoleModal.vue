<script setup lang="ts">
import { ref, watch } from 'vue'
import { Save, Loader2, ShieldCheck, CheckSquare, Square, ChevronDown } from 'lucide-vue-next'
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
const form = ref({
  id: null as number | null,
  name: '',
  permissions: [] as string[]
})

// Definition of all available permissions (Synced with Backend RBAC)
const permissionGroups = [
  {
    name: 'Dashboard & Overview',
    items: [
      { code: 'dashboard.view', name: 'ເຂົ້າເຖິງແດຊບອດ (Dashboard)' },
      { code: 'dashboard.valuation', name: 'ເບິ່ງມູນຄ່າສິນຄ້າລວມ (Valuation)' },
    ]
  },
  {
    name: 'ການຈັດຊື້ (Procurement)',
    items: [
      { code: 'procurement.view', name: 'ເບິ່ງລາຍການສັ່ງຊື້ (PO)' },
      { code: 'procurement.create', name: 'ສ້າງໃບສັ່ງຊື້' },
      { code: 'procurement.edit', name: 'ແກ້ໄຂໃບສັ່ງຊື້' },
      { code: 'procurement.delete', name: 'ລຶບໃບສັ່ງຊື້' },
      { code: 'procurement.approve', name: 'ອະນຸມັດໃບສັ່ງຊື້' },
      { code: 'receipts.view', name: 'ເບິ່ງລາຍການຮັບສິນຄ້າ (GRN)' },
      { code: 'receipts.create', name: 'ສ້າງໃບຮັບສິນຄ້າ' },
      { code: 'receipts.edit', name: 'ແກ້ໄຂໃບຮັບສິນຄ້າ' },
      { code: 'receipts.delete', name: 'ລຶບໃບຮັບສິນຄ້າ' },
    ]
  },
  {
    name: 'ການເບີກຈ່າຍ (Issuance)',
    items: [
      { code: 'requisitions.view', name: 'ເບິ່ງໃບສະເໜີເບີກ (MR)' },
      { code: 'requisitions.create', name: 'ສ້າງໃບສະເໜີເບີກ' },
      { code: 'requisitions.edit', name: 'ແກ້ໄຂໃບສະເໜີເບີກ' },
      { code: 'requisitions.delete', name: 'ລຶບໃບສະເໜີເບີກ' },
      { code: 'requisitions.approve', name: 'ອະນຸມັດໃບສະເໜີເບີກ' },
      { code: 'issues.view', name: 'ເບິ່ງໃບເບີກສິນຄ້າ (GIN)' },
      { code: 'issues.create', name: 'ສ້າງໃບເບີກສິນຄ້າ' },
      { code: 'issues.edit', name: 'ແກ້ໄຂໃບເບີກສິນຄ້າ' },
      { code: 'issues.delete', name: 'ລຶບໃບເບີກສິນຄ້າ' },
    ]
  },
  {
    name: 'ສິນຄ້າຄົງຄັງ (Inventory)',
    items: [
      { code: 'inventory.view', name: 'ເບິ່ງສະຕັອກຄົງເຫຼືອ' },
      { code: 'inventory.transactions', name: 'ເບິ່ງປະຫວັດການເຄື່ອນໄຫວ' },
      { code: 'adjustments.view', name: 'ເບິ່ງການປັບປຸງຍອດ' },
      { code: 'adjustments.create', name: 'ດຳເນີນການປັບປຸງຍອດ' },
      { code: 'adjustments.delete', name: 'ລຶບລາຍການປັບປຸງຍອດ' },
      { code: 'cycle_counts.view', name: 'ເບິ່ງການກວດນັບ (Audit)' },
      { code: 'cycle_counts.create', name: 'ສ້າງການກວດນັບ' },
      { code: 'cycle_counts.edit', name: 'ແກ້ໄຂການກວດນັບ' },
      { code: 'cycle_counts.finalize', name: 'ຢືນຢັນ/ປິດການກວດນັບ' },
    ]
  },
  {
    name: 'ຂໍ້ມູນພື້ນຖານ (Master Data)',
    items: [
      { code: 'materials.view', name: 'ເບິ່ງຂໍ້ມູນວັດສະດຸ' },
      { code: 'materials.*', name: 'ຈັດການວັດສະດຸ (ເພີ່ມ/ແກ້ໄຂ/ລຶບ)' },
      { code: 'categories.*', name: 'ຈັດການໝວດໝູ່ສິນຄ້າ' },
      { code: 'units.*', name: 'ຈັດການຫົວໜ່ວຍ' },
      { code: 'warehouses.*', name: 'ຈັດການສາງສິນຄ້າ' },
      { code: 'locations.*', name: 'ຈັດການສະຖານທີ່ຈັດເກັບ' },
      { code: 'suppliers.*', name: 'ຈັດການຜູ້ສະໜອງ (Suppliers)' },
      { code: 'customers.*', name: 'ຈັດການລູກຄ້າ (Customers)' },
    ]
  },
  {
    name: 'ຕັ້ງຄ່າ & ຜູ້ໃຊ້ (Settings)',
    items: [
      { code: 'users.view', name: 'ເບິ່ງລາຍຊື່ຜູ້ໃຊ້' },
      { code: 'users.*', name: 'ຈັດການຜູ້ໃຊ້ລະບົບ' },
      { code: 'roles.view', name: 'ເບິ່ງສິດການໃຊ້ງານ' },
      { code: 'roles.*', name: 'ຈັດການສິດການໃຊ້ງານ (Roles)' },
      { code: 'branches.*', name: 'ຈັດການສາຂາ' },
      { code: 'accounts.*', name: 'ຈັດການຜັງບັນຊີ (COA)' },
      { code: 'settings.manage', name: 'ຕັ້ງຄ່າຂໍ້ມູນບໍລິສັດ' },
    ]
  }
]

// ========== Logic ==========
const fetchData = async () => {
  if (!props.id) {
    form.value = { id: null, name: '', permissions: [] }
    return
  }

  try {
    const res = await api.get(`/roles/${props.id}`)
    const data = res.data || res
    form.value = {
      id: data.id,
      name: data.name,
      permissions: typeof data.permissions === 'string' ? JSON.parse(data.permissions) : (data.permissions || [])
    }
  } catch (err) {
    console.error('Fetch role error:', err)
  }
}

const togglePermission = (code: string) => {
  const index = form.value.permissions.indexOf(code)
  if (index > -1) {
    form.value.permissions.splice(index, 1)
  } else {
    form.value.permissions.push(code)
  }
}

const isPermissionSelected = (code: string) => form.value.permissions.includes(code)

const toggleGroup = (group: any) => {
  const allCodes = group.items.map((i: any) => i.code)
  const isAllSelected = allCodes.every((c: any) => form.value.permissions.includes(c))
  
  if (isAllSelected) {
    form.value.permissions = form.value.permissions.filter(c => !allCodes.includes(c))
  } else {
    const newPermissions = [...new Set([...form.value.permissions, ...allCodes])]
    form.value.permissions = newPermissions
  }
}

const save = async () => {
  saving.value = true
  try {
    if (props.id) {
      await api.update('/roles', props.id, form.value)
      toast.success('ແກ້ໄຂສິດສຳເລັດ')
    } else {
      await api.create('/roles', form.value)
      toast.success('ສ້າງສິດໃໝ່ສຳເລັດ')
    }
    emit('saved')
    emit('close')
  } catch (err: any) {
    toast.error(err.response?.data?.message || 'ບໍ່ສາມາດບັນທຶກຂໍ້ມູນໄດ້')
  } finally {
    saving.value = false
  }
}

watch(() => props.show, (newVal) => {
  if (newVal) fetchData()
})
</script>

<template>
  <BaseModal :show="props.show" :title="props.id ? 'ແກ້ໄຂສິດການໃຊ້ງານ' : 'ສ້າງສິດໃໝ່'" size="full" @close="emit('close')">
    <div class="flex flex-col h-[75vh] font-lao">
      <!-- Role Name Header -->
      <div class="px-2 border-b border-gray-100 flex-shrink-0 pb-6">
        <div class="space-y-4">
          <label class="text-xs font-black text-gray-400 uppercase tracking-widest block leading-none opacity-70">ຊື່ສິດການໃຊ້ງານ (Role Name)</label>
          <div class="relative group">
             <input 
               v-model="form.name" 
               type="text" 
               placeholder="ຕົວຢ່າງ: ສາງກາງ, ຝ່າຍຈັດຊື້, Admin..."
               class="w-full text-xl font-black border-none focus:ring-0 p-0 text-gray-900 placeholder:text-gray-100 transition-all outline-none bg-transparent tracking-tighter"
               required 
             />
             <div class="h-1 bg-primary/10 group-focus-within:bg-primary transition-all rounded-full mt-2"></div>
          </div>
        </div>
      </div>

      <!-- Permissions Grid -->
      <div class="flex-grow overflow-y-auto mt-8 custom-scrollbar px-2 pb-10">
        <div class="flex items-center gap-3 mb-6">
           <ShieldCheck class="w-4 h-4 text-emerald-500" />
           <p class="text-xs font-black text-gray-900 uppercase tracking-widest leading-none italic opacity-60 px-1">ກຳນົດສິດການເຂົ້າເຖິງ (Module Permissions)</p>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div 
            v-for="group in permissionGroups" 
            :key="group.name"
            class="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm transition-all hover:shadow-md hover:border-primary/20"
          >
            <!-- Group Header -->
            <div class="bg-gray-50/50 border-b border-gray-100 px-5 py-4 flex items-center justify-between">
              <span class="text-xs font-black uppercase tracking-widest text-primary leading-none">{{ group.name }}</span>
              <button 
                type="button" 
                @click="toggleGroup(group)"
                class="text-[10px] font-black text-primary uppercase bg-white border border-gray-200 px-3 py-1.5 rounded-xl hover:bg-primary hover:text-white transition-all leading-none shadow-sm active:scale-95"
              >
                ເລືອກທັງໝົດ
              </button>
            </div>
            
            <!-- Items Grid -->
            <div class="p-2 grid grid-cols-1 gap-1">
              <button 
                v-for="perm in group.items" 
                :key="perm.code"
                type="button"
                @click="togglePermission(perm.code)"
                :class="[
                  'w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all group/item border',
                  isPermissionSelected(perm.code) ? 'bg-primary/5 border-primary/20 text-primary shadow-sm' : 'hover:bg-gray-50 border-transparent text-gray-400 font-medium'
                ]"
              >
                <div class="shrink-0 transition-all duration-500" :class="isPermissionSelected(perm.code) ? 'scale-110 drop-shadow-sm' : 'scale-100 opacity-20'">
                  <CheckSquare v-if="isPermissionSelected(perm.code)" class="w-4 h-4" />
                  <Square v-else class="w-4 h-4" />
                </div>
                <span class="text-xs font-black leading-tight uppercase tracking-tight">{{ perm.name }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <template #footer>
      <div class="px-6 py-4 bg-gray-50/50 flex w-full justify-between items-center border-t border-gray-100 font-lao">
        <div class="flex items-center gap-4 text-xs font-bold text-gray-400">
          <div class="px-4 py-2 bg-white border border-gray-200 rounded-xl shadow-sm">
             ສິດທີ່ເລືອກ: <span class="text-primary font-black ml-2 font-sans tracking-widest">{{ form.permissions.length }}</span>
          </div>
        </div>
        
        <div class="flex gap-4">
          <button type="button" @click="emit('close')" class="px-6 py-2.5 font-black text-gray-400 hover:text-gray-600 tracking-widest text-xs uppercase transition-colors">ຍົກເລີກ (Cancel)</button>
          <button 
            @click="save"
            :disabled="saving"
            class="px-10 py-3 bg-primary text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20 hover:bg-primary/90 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            <Loader2 v-if="saving" class="w-4 h-4 animate-spin text-white" />
            <Save v-else class="w-4 h-4" />
            {{ saving ? 'SAVING...' : 'ບັນທຶກສິດທິ (Save)' }}
          </button>
        </div>
      </div>
    </template>
  </BaseModal>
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
