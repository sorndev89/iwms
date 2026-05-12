# 📐 WMS Frontend — Page Template Standard (ມາດຕະຖານ)

> ເອກະສານນີ້ແມ່ນມາດຕະຖານ Template ສຳລັບທຸກໜ້າ Frontend ໃນລະບົບ IWMS.  
> ທຸກໜ້າໃໝ່ **ຕ້ອງ** ປະຕິບັດຕາມໂຄງສ້າງນີ້ ເພື່ອໃຫ້ UI ສອດຄ່ຽງກັນທັງລະບົບ.

---

## 1. ໂຄງສ້າງ `<script setup>` ມາດຕະຖານ

```vue
<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { useApiStore } from '~/stores/api'
import { useAlertStore } from '~/stores/alert'
import { useToastStore } from '~/stores/toast'
import { useDebounce } from '~/composables/useDebounce'
import { usePermission } from '~/composables/usePermission'
import { Search, Plus, Edit3, Trash2, [PageIcon] } from 'lucide-vue-next'
import [EntityModal] from '~/components/[Module]/[EntityModal].vue'

// ✅ ຕ້ອງມີທຸກໜ້າ
definePageMeta({
  layout: 'default',
  permission: '[module].[action]'   // e.g. 'warehouses.view'
})

const api   = useApiStore()
const alert = useAlertStore()
const toast = useToastStore()
const { can } = usePermission()
const { formatDate, formatNumber, formatCurrency } = useFormatter()

// ========== Interface ==========
interface EntityItem {
  id: number | null
  name: string
  // ... fields
}

// ========== State ==========
const items     = ref<EntityItem[]>([])
const loading   = ref(false)

// Pagination & Sorting
const currentPage     = ref(1)
const perPage         = ref(10)
const totalItems      = ref(0)
const totalPages      = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)))
const sortBy          = ref('id')
const sortDirection   = ref<'asc' | 'desc'>('asc')

// Search (debounced)
const search         = ref('')
const debouncedSearch = useDebounce(search, 500)

// Modal
const showModal  = ref(false)
const selectedId = ref<number | null>(null)

// ========== Fetch Data ==========
const fetchData = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await api.get<{ data: EntityItem[], meta: { total: number } }>('/[endpoint]', {
      page:           currentPage.value,
      per_page:       perPage.value,
      search:         debouncedSearch.value,
      sort_by:        sortBy.value,
      sort_direction: sortDirection.value
    })
    items.value      = res.data || []
    totalItems.value = res.meta?.total || 0
  } catch (err) {
    console.error('Fetch error:', err)
  } finally {
    loading.value = false
  }
}

// ========== Sorting ==========
const toggleSort = (column: string) => {
  if (sortBy.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value      = column
    sortDirection.value = 'asc'
  }
  fetchData()
}

// ========== Watchers ==========
watch(debouncedSearch, () => { currentPage.value = 1; fetchData() })
watch([currentPage, perPage], fetchData)

// ========== Modal Operations ==========
const openAdd  = () => { selectedId.value = null; showModal.value = true }
const openEdit = (id: number) => { selectedId.value = id; showModal.value = true }

// ========== Delete ==========
const confirmDelete = (id: number) => {
  alert.show({
    title:       'ຢືນຢັນການລຶບ',
    message:     'ທ່ານແນ່ໃຈແທ້ບໍວ່າຕ້ອງການລຶບລາຍການນີ້?',
    type:        'error',
    confirmText: 'ຢືນຢັນລຶບ',
    onConfirm: async () => {
      try {
        await api.remove('/[endpoint]', id)
        toast.success('ລຶບຂໍ້ມູນສຳເລັດ')
        fetchData()
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບໄດ້')
      }
    }
  })
}

// ========== Lifecycle ==========
const route = useRoute()
onMounted(() => {
  if (route.query.search) search.value = String(route.query.search)
  fetchData()
})
</script>
```

---

## 2. ໂຄງສ້າງ `<template>` ມາດຕະຖານ

```vue
<template>
  <div class="space-y-6 font-lao">

    <!-- ① PAGE HEADER ──────────────────────────────────── -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm">
          <[PageIcon] class="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">
            [ຊື່ໜ້າ (Page Title EN)]
          </h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">
            [ຄຳອະທິບາຍສັ້ນ]
          </p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <!-- Primary Action Button -->
        <button
          v-if="can('[module].create')"
          @click="openAdd"
          class="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest"
        >
          <Plus class="w-4 h-4" />
          ເພີ່ມ[ລາຍການ]ໃໝ່
        </button>
      </div>
    </div>

    <!-- ② FILTER / SEARCH BAR ──────────────────────────── -->
    <div class="card p-6 mx-1 transition-all hover:shadow-md">
      <div class="flex flex-col md:flex-row gap-4">
        <!-- Search Input -->
        <div class="relative flex-grow group">
          <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາ..."
            class="w-full pl-12 pr-4 py-4 bg-gray-50/50 border border-gray-100 rounded-xl text-xs font-bold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all uppercase tracking-tighter"
          />
        </div>
        <!-- Optional: Additional Filters (select, date range, etc.) -->
      </div>
    </div>

    <!-- ③ DATA TABLE ─────────────────────────────────────── -->
    <div class="table-container transition-all hover:shadow-xl hover:shadow-gray-200/50">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="table-modern">
          <thead>
            <tr class="italic">
              <!-- Sortable Column Header Pattern -->
              <th class="cursor-pointer hover:text-primary transition-colors" @click="toggleSort('name')">
                <div class="flex items-center gap-2">
                  ຊື່ລາຍການ
                  <ArrowUpDown v-if="sortBy !== 'name'" class="w-3 h-3 opacity-30" />
                  <ChevronUp    v-else-if="sortDirection === 'asc'"  class="w-3 h-3 text-primary" />
                  <ChevronDown  v-else                               class="w-3 h-3 text-primary" />
                </div>
              </th>
              <!-- Non-sortable Column -->
              <th>ຂໍ້ມູນ</th>
              <!-- Status Column -->
              <th class="text-center">ສະຖານະ</th>
              <!-- Actions Column (always last) -->
              <th class="text-center shadow-inner w-32">ຈັດການ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50">

            <!-- Loading Skeleton -->
            <template v-if="loading && items.length === 0">
              <tr v-for="i in perPage" :key="i" class="animate-pulse">
                <td :colspan="4" class="px-8 py-6">
                  <div class="h-10 bg-gray-50 rounded-2xl w-full"></div>
                </td>
              </tr>
            </template>

            <!-- Data Rows -->
            <tr
              v-for="item in items"
              :key="item.id ?? 0"
              class="hover:bg-gray-50/50 transition-colors group cursor-pointer"
              @click="openEdit(item.id!)"
            >
              <td class="px-8 py-6">
                <div class="flex flex-col">
                  <span class="font-black text-slate-900 tracking-tight text-xs uppercase group-hover:text-primary transition-colors">
                    {{ item.name }}
                  </span>
                  <span class="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1 opacity-60 italic">
                    [ຂໍ້ມູນຍ່ອຍ]
                  </span>
                </div>
              </td>
              <td class="px-8 py-6">
                <!-- ຂໍ້ມູນ cell -->
              </td>
              <!-- Status Badge Pattern -->
              <td class="px-8 py-6 text-center">
                <span class="px-3.5 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-sm bg-white w-fit mx-auto"
                  :class="item.isActive ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-400 border-gray-100 opacity-50'">
                  <div class="w-1.5 h-1.5 rounded-full" :class="item.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'"></div>
                  {{ item.isActive ? 'ເປີດໃຊ້ງານ' : 'ປິດໃຊ້ງານ' }}
                </span>
              </td>
              <!-- Actions Cell — stop click propagation -->
              <td class="px-8 py-6 text-center border-l border-gray-50/50" @click.stop>
                <div class="flex items-center justify-center gap-2 translate-x-1 group-hover:translate-x-0 transition-transform">
                  <button v-if="can('[module].edit')"   @click="openEdit(item.id!)"    class="p-3 bg-white text-gray-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm active:scale-95 border border-gray-100"><Edit3  class="w-4 h-4" /></button>
                  <button v-if="can('[module].delete')" @click="confirmDelete(item.id!)" class="p-3 bg-white text-gray-400 hover:text-rose-500 hover:bg-rose-50  rounded-xl transition-all shadow-sm active:scale-95 border border-gray-100"><Trash2 class="w-4 h-4" /></button>
                </div>
              </td>
            </tr>

            <!-- Empty State -->
            <tr v-if="items.length === 0 && !loading">
              <td :colspan="4" class="px-8 py-24 text-center">
                <div class="flex flex-col items-center gap-4 opacity-20">
                  <[PageIcon] class="w-20 h-20 text-gray-300" />
                  <p class="text-[11px] font-black uppercase tracking-[0.4em] italic leading-none">
                    ບໍ່ພົບຂໍ້ມູນໃນລະບົບ
                  </p>
                </div>
              </td>
            </tr>

          </tbody>
        </table>
      </div>

      <!-- ④ PAGINATION ───────────────────────────────────── -->
      <div v-if="totalItems > 0" class="border-t border-gray-50 px-10 py-6 bg-gray-50/30 flex items-center justify-between">
        <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest italic opacity-60 leading-none">
          ທັງໝົດ {{ totalItems }} ລາຍການ
        </p>
        <UiPagination
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-items="totalItems"
          :items-per-page="perPage"
          @update:current-page="currentPage = $event"
          @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchData() }"
        />
      </div>
    </div>

    <!-- ⑤ MODAL ─────────────────────────────────────────── -->
    <[EntityModal]
      :show="showModal"
      :id="selectedId"
      @close="showModal = false"
      @saved="fetchData"
    />

  </div>
</template>
```

---

## 3. `<style scoped>` ມາດຕະຖານ

```vue
<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 3px; height: 3px; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.05); border-radius: 10px; }
</style>
```

---

## 4. ຕາຕະລາງ CSS Class ມາດຕະຖານ

| ອົງປະກອບ | Class ທີ່ໃຊ້ |
|---|---|
| Page wrapper | `div.space-y-6.font-lao` |
| Card / Filter box | `card p-6 mx-1` |
| Table container | `table-container` |
| Table | `table-modern` |
| Header `<th>` row | `<tr class="italic">` |
| Row hover | `hover:bg-gray-50/50 transition-colors group` |
| Cell padding | `px-8 py-6` |
| Primary text | `font-black text-slate-900 text-xs uppercase tracking-tight` |
| Sub text | `text-[10px] text-slate-400 font-black uppercase tracking-widest opacity-60 italic` |
| Status badge (active) | `bg-emerald-50 text-emerald-600 border-emerald-100` |
| Status badge (inactive) | `bg-slate-50 text-slate-400 border-gray-100 opacity-50` |
| Action button | `p-3 bg-white rounded-xl border border-gray-100 shadow-sm active:scale-95` |
| Primary button | `bg-primary text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest` |
| Danger button | `bg-rose-500 text-white px-6 py-3 rounded-xl ...` |
| Success button | `bg-emerald-500 text-white px-6 py-3 rounded-xl ...` |

---

## 5. ກົດລະບຽບ Permission (`can()`)

```ts
// ຮູບແບບ permission string: '[module].[action]'
can('warehouses.view')    // ເບິ່ງລາຍຊື່
can('warehouses.create')  // ເພີ່ມ
can('warehouses.edit')    // ແກ້ໄຂ
can('warehouses.delete')  // ລຶບ
```

> ⚠️ ທຸກ `definePageMeta` ຕ້ອງມີ `permission` field.  
> ທຸກ action button ຕ້ອງ wrap ດ້ວຍ `v-if="can(...)"`.

---

## 6. Report Page (ໜ້າລາຍງານ) — ຕ່າງຈາກໜ້າ CRUD

ໜ້າລາຍງານ **ບໍ່ມີ modal** ແຕ່ **ຕ້ອງມີ**:

1. **Summary Metrics Cards** — `grid grid-cols-1 md:grid-cols-3 gap-6`
2. **Export Button** (Excel) — `bg-emerald-600` + `exportReport()` utility
3. **Inline filter bar** ຢູ່ພາຍໃນ `table-container` (ໂດຍ `border-b border-slate-100`)
4. **Refresh button** — `<RefreshCw :class="{ 'animate-spin': isLoading }" />`

```vue
<!-- Report Header Action Zone -->
<button @click="exportExcel" :disabled="isLoading"
  class="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-emerald-600/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest disabled:opacity-50">
  <FileSpreadsheet class="w-4 h-4" />
  {{ isLoading ? 'ກຳລັງປະມວນຜົນ...' : 'ສົ່ງອອກ EXCEL' }}
</button>
```

---

## 7. ໜ້າ Dashboard — ຂໍ້ຍົກເວັ້ນ

ໜ້າ `dashboard.vue` ໃຊ້ layout custom ທີ່ **ຕ່າງຈາກໜ້າທົ່ວໄປ** ເນື່ອງຈາກມີ:
- Period filter buttons ໃນ header
- ApexCharts area chart
- Analytical summary tables

```vue
<!-- Dashboard wrapper — ໃຊ້ max-w-7xl ແທນ space-y-6 -->
<div class="max-w-7xl mx-auto space-y-8 font-lao pb-10">
```

> ⚠️ ຢ່າ copy dashboard structure ໄປໃຊ້ກັບໜ້າ CRUD/Report ທົ່ວໄປ.

---

## 8. Composables ທີ່ໃຊ້ທົ່ວໄປ

| Composable | ການນຳໃຊ້ |
|---|---|
| `useApiStore()` | `api.get()`, `api.post()`, `api.patch()`, `api.remove()`, `api.getById()` |
| `useToastStore()` | `toast.success()`, `toast.error()`, `toast.info()` |
| `useAlertStore()` | `alert.show({ title, message, type, confirmText, onConfirm })` |
| `usePermission()` | `can('module.action')` |
| `useFormatter()` | `formatDate()`, `formatNumber()`, `formatCurrency()`, `formatDateTime()` |
| `useDebounce(ref, 500)` | debounce search input |

---

## 9. Checklist ກ່ອນ Submit ໜ້າໃໝ່

- [ ] `definePageMeta` ມີ `layout: 'default'` ແລະ `permission`
- [ ] ໃຊ້ `space-y-6 font-lao` ເປັນ wrapper ຂອງ `<template>`
- [ ] Header ມີ Icon + h1 + description + action button
- [ ] Search input ໃຊ້ `useDebounce`
- [ ] Table ໃຊ້ `table-container` > `table-modern`
- [ ] ມີ Loading skeleton (`animate-pulse`)
- [ ] ມີ Empty state (icon + ຂໍ້ຄວາມພາສາລາວ)
- [ ] Pagination ໃຊ້ `<UiPagination>`
- [ ] Action buttons ມີ `v-if="can(...)"` ທຸກອັນ
- [ ] `@click.stop` ໃນ Actions `<td>` (ເພື່ອບໍ່ trigger row click)
- [ ] `<style scoped>` ມີ custom-scrollbar
- [ ] ຂໍ້ຄວາມ UI **ທັງໝົດ** ເປັນພາສາລາວ

---

*Last updated: 2026-05-11 | IWMS WMS Project*
