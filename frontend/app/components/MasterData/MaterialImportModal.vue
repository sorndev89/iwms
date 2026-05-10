<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  Download, 
  AlertTriangle, 
  CheckCircle2, 
  Loader2,
  FileText,
  ChevronRight,
  Database,
  PlusCircle,
  Settings2,
  Barcode
} from 'lucide-vue-next'
import * as XLSX from 'xlsx'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import BaseModal from '../ui/BaseModal.vue'



const props = defineProps<{
  show: boolean
}>()

const emit = defineEmits(['close', 'imported'])

const api = useApiStore()
const toast = useToastStore()

// ========== State ==========
const step = ref<'upload' | 'verify' | 'result'>('upload')
const fileInput = ref<HTMLInputElement | null>(null)
const selectedFile = ref<File | null>(null)
const importResults = ref<any>(null)

const parsedRows = ref<any[]>([])
const categories = ref<any[]>([])
const units = ref<any[]>([])
const warehouses = ref<any[]>([])
const uploading = ref(false)
const selectedWarehouseId = ref<number | null>(null)

const fetchMasterData = async () => {
  try {
    const [catRes, unitRes, whRes] = await Promise.all([
      api.get('/categories', { perPage: 1000 }),
      api.get('/units', { perPage: 1000 }),
      api.get('/warehouses', { perPage: 1000 })
    ])
    categories.value = catRes.data || catRes
    units.value = unitRes.data || unitRes
    warehouses.value = whRes.data || whRes
  } catch (err) {
    console.error('Failed to fetch master data', err)
  }
}

onMounted(fetchMasterData)

// ========== Excel Parsing ==========
const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    if (!file.name.match(/\.(xlsx|xls|csv)$/)) {
      toast.error('ກະລຸນາເລືອກໄຟລ໌ Excel (.xlsx, .xls) ຫຼື CSV ટેທົ່ານັ້ນ')
      return
    }
    selectedFile.value = file
    parseExcel(file)
  }
}

const handleFileDrop = (event: DragEvent) => {
  event.preventDefault()
  const file = event.dataTransfer?.files?.[0]
  if (file) {
    if (!file.name.match(/\.(xlsx|xls|csv)$/)) {
      toast.error('ກະລຸນາເລືອກໄຟລ໌ Excel ຫຼື CSV ເທົ່ານັ້ນ')
      return
    }
    selectedFile.value = file
    parseExcel(file)
  }
}

const parseExcel = async (file: File) => {
  const reader = new FileReader()
  reader.onload = (e) => {
    const data = new Uint8Array(e.target?.result as ArrayBuffer)
    const workbook = XLSX.read(data, { type: 'array' })
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const json = XLSX.utils.sheet_to_json(worksheet)
    
    // Map headers to internal keys based on template
    parsedRows.value = json.map((row: any) => {
      const catName = (row['ໝວດໝູ່ (Category)'] || row['Category'])?.toString()?.trim()
      const unitName = (row['ຫົວໜ່ວຍ (Unit)'] || row['Unit'])?.toString()?.trim()
      
      const category = categories.value.find(c => c.name?.trim() === catName)
      const unit = units.value.find(u => u.name?.trim() === unitName)

      return {
        nameLa: row['ຊື່ວັດສະດຸ (ລາວ)'] || row['Name (Lao)'],
        nameEn: row['ຊື່ວັດສະດຸ (ອັງກິດ)'] || row['Name (English)'],
        barcode: row['ບາໂຄດ'] || row['Barcode'],
        categoryName: catName,
        unitName: unitName,
        categoryId: category?.id || null,
        unitId: unit?.id || null,
        createCategory: !category && !!catName, // Auto-mark for creation if missing
        createUnit: !unit && !!unitName,        // Auto-mark for creation if missing
        avgCost: row['ຕົ້ນທຶນສະເລ່ຍ'] || row['Avg Cost'] || 0,
        initialStock: row['ຈຳນວນເລີ່ມຕົ້ນ (Initial Stock)'] || row['Initial Stock'] || 0,
        reorderPoint: row['ຈຸດສັ່ງຊື້ຄືນ'] || row['Reorder Point'] || 0,
        requiresLotNumber: (row['ບັງຄັບ Lot (Yes/No)'] || row['Requires Lot Number'])?.toString()?.toLowerCase() === 'yes',
        trackExpiryDate: (row['ຕິດຕາມວັນໝົດອາຍຸ (Yes/No)'] || row['Track Expiry Date'])?.toString()?.toLowerCase() === 'yes',
        costingMethod: row['ວິທີຄິດໄລ່ຕົ້ນທຶນ'] || row['Costing Method'] || 'weighted_average',
        expiryDate: row['ວັນໝົດອາຍຸ (YYYY-MM-DD)'] || row['Expiry Date'],
        status: 'ready'
      }
    })
    
    step.value = 'verify'
  }
  reader.readAsArrayBuffer(file)
}

const confirmImport = async () => {
  uploading.value = true
  try {
    // 1. Handle auto-creation of missing categories/units with normalization
    const normalize = (s: string) => s?.toString()?.trim()?.toLowerCase() || ''
    
    const uniqueNewCats = [...new Set(parsedRows.value
      .filter(r => !r.categoryId && r.createCategory && r.categoryName)
      .map(r => r.categoryName))]
    
    const uniqueNewUnits = [...new Set(parsedRows.value
      .filter(r => !r.unitId && r.createUnit && r.unitName)
      .map(r => r.unitName))]

    const newCatMap: Record<string, number> = {}
    const newUnitMap: Record<string, number> = {}

    // Create Categories with error handling per item
    for (const name of uniqueNewCats) {
      try {
        // Double check if it was created in this session or exists now
        const existing = categories.value.find(c => normalize(c.name) === normalize(name))
        if (existing) {
          newCatMap[normalize(name)] = existing.id
          continue
        }
        const res = await api.create('/categories', { name })
        const created = res.data || res
        newCatMap[normalize(name)] = created.id
        categories.value.push(created)
      } catch (e) {
        console.error(`Failed to create category: ${name}`, e)
      }
    }

    // Create Units with error handling per item
    for (const name of uniqueNewUnits) {
      try {
        const existing = units.value.find(u => normalize(u.name) === normalize(name))
        if (existing) {
          newUnitMap[normalize(name)] = existing.id
          continue
        }
        const res = await api.create('/units', { name })
        const created = res.data || res
        newUnitMap[normalize(name)] = created.id
        units.value.push(created)
      } catch (e) {
        console.error(`Failed to create unit: ${name}`, e)
      }
    }

    // 2. Prepare final data
    const finalMaterials = parsedRows.value.map(r => {
      const catId = r.categoryId || newCatMap[normalize(r.categoryName)]
      const unitId = r.unitId || newUnitMap[normalize(r.unitName)]
      
      return {
        referenceType: 'NEW_IMPORT',
        name_la: r.nameLa,
        name_en: r.nameEn,
        barcode: r.barcode,
        category_id: catId,
        unit_id: unitId,
        avg_cost: r.avgCost,
        initial_stock: r.initialStock,
        reorder_point: r.reorderPoint,
        requires_lot_number: r.requiresLotNumber,
        track_expiry_date: r.trackExpiryDate,
        costing_method: r.costingMethod,
        expiry_date: r.expiryDate
      }
    })

    // Validate
    const missing = finalMaterials.filter(m => !m.category_id || !m.unit_id)
    if (missing.length > 0) {
      toast.error(`ພົບຂໍ້ມູນ ${missing.length} ລາຍການ ທີ່ຍັງບໍ່ມີໝວດໝູ່ ຫຼື ຫົວໜ່ວຍ`)
      uploading.value = false
      return
    }

    // 3. Validate Warehouse if initial stock is present
    const hasInitialStock = finalMaterials.some(m => Number(m.initial_stock) > 0)
    if (hasInitialStock && !selectedWarehouseId.value) {
      toast.error('ກະລຸນາເລືອກສາງປາຍທາງ ສຳລັບການນຳເຂົ້າທີ່ມະຍອດຍົກມາ')
      uploading.value = false
      return
    }

    // 4. Send as JSON array to backend
    const res = await api.create('/materials/import-batch', { 
      materials: finalMaterials,
      warehouseId: selectedWarehouseId.value
    })
    
    importResults.value = res.data || res
    if (importResults.value?.errors?.length > 0) {
       toast.warning(`ນຳເຂົ້າສຳເລັດ ${importResults.value.success_count} ລາຍການ, ຜິດພາດ ${importResults.value.errors.length} ລາຍການ`)
    } else {
       toast.success('ນຳເຂົ້າຂໍ້ມູນສຳເລັດທັງໝົດ')
    }
    
    emit('imported')
    step.value = 'result'
  } catch (err: any) {
    console.error('Import process error:', err)
    toast.error('ເກີດຂໍ້ຜິດພາດໃນລະຫວ່າງການນຳເຂົ້າ')
  } finally {
    uploading.value = false
  }
}

const toggleCreateCategory = (row: any) => {
  row.createCategory = !row.createCategory
  if (row.createCategory) row.categoryId = null
}

const toggleCreateUnit = (row: any) => {
  row.createUnit = !row.createUnit
  if (row.createUnit) row.unitId = null
}

const downloadTemplate = () => {
  toast.info('ກຳລັງດາວໂຫລດແບບຟອມຕົວຢ່າງ...')
  window.open('/templates/material_import_template.xlsx', '_blank')
}

const closeModal = () => {
  selectedFile.value = null
  importResults.value = null
  parsedRows.value = []
  step.value = 'upload'
  emit('close')
}

// Initialization is handled above by onMounted(fetchMasterData)
</script>

<template>
  <BaseModal :show="props.show" title="ນຳເຂົ້າຂໍ້ມູນວັດສະດຸ (Import Materials)" :size="step === 'verify' ? 'full' : 'lg'" @close="closeModal">
    <div class="py-2 font-lao">
      <!-- Steps Indicator -->
      <!-- Steps Indicator -->
      <div class="flex items-center justify-center gap-6 mb-10 mt-2">
         <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black transition-all shadow-sm" :class="step === 'upload' ? 'bg-gray-900 text-white shadow-gray-200' : 'bg-emerald-500 text-white shadow-emerald-200'">
               <CheckCircle2 v-if="step !== 'upload'" class="w-5 h-5" />
               <span v-else>01</span>
            </div>
            <div class="flex flex-col">
              <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Step 01</span>
              <span class="text-[11px] font-black uppercase tracking-widest leading-none" :class="step === 'upload' ? 'text-gray-900' : 'text-gray-400'">ອັບໂຫລດ</span>
            </div>
         </div>
         <div class="w-8 h-px bg-gray-100"></div>
         <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black transition-all shadow-sm" :class="step === 'verify' ? 'bg-gray-900 text-white shadow-gray-200' : (step === 'result' ? 'bg-emerald-500 text-white shadow-emerald-200' : 'bg-gray-50 text-gray-300')">
               <CheckCircle2 v-if="step === 'result'" class="w-5 h-5" />
               <span v-else>02</span>
            </div>
            <div class="flex flex-col">
              <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Step 02</span>
              <span class="text-[11px] font-black uppercase tracking-widest leading-none" :class="step === 'verify' ? 'text-gray-900' : 'text-gray-400'">ກວດສອບຂໍ້ມູນ</span>
            </div>
         </div>
         <div class="w-8 h-px bg-gray-100"></div>
         <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black transition-all shadow-sm" :class="step === 'result' ? 'bg-gray-900 text-white shadow-gray-200' : 'bg-gray-50 text-gray-300'">
               <span>03</span>
            </div>
            <div class="flex flex-col">
              <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Step 03</span>
              <span class="text-[11px] font-black uppercase tracking-widest leading-none" :class="step === 'result' ? 'text-gray-900' : 'text-gray-400'">ສຳເລັດ</span>
            </div>
         </div>
      </div>

      <!-- Step 1: Upload Zone -->
      <div v-if="step === 'upload'" class="space-y-6">
        <div class="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex items-start gap-3">
          <div class="p-2 bg-blue-500 text-white rounded-xl shadow-sm">
            <FileText class="w-4 h-4" />
          </div>
          <div class="space-y-1">
            <p class="text-[11px] font-black text-blue-900 uppercase tracking-widest">ຄຳແນະນຳ</p>
            <p class="text-[11px] text-blue-700 font-medium leading-relaxed italic">
              ລະບົບຈະກວດສອບຊື່ໝວດໝູ່ ແລະ ຫົວໜ່ວຍຈາກໄຟລ໌ Excel ໂດຍອັດຕະໂນມັດ. ຖ້າບໍ່ພົບ ເຈົ້າສາມາດເລືອກສ້າງໃໝ່ໄດ້ໃນຂັ້ນຕອນຖັດໄປ.
            </p>
          </div>
        </div>

        <div 
          @dragover.prevent 
          @drop.prevent="handleFileDrop"
          @click="fileInput?.click()"
          class="relative border-2 border-dashed border-slate-200 rounded-3xl py-12 px-6 transition-all cursor-pointer hover:border-primary/40 hover:bg-primary/[0.01] group flex flex-col items-center justify-center text-center"
        >
          <input ref="fileInput" type="file" class="hidden" accept=".xlsx,.xls,.csv" @change="handleFileSelect" />
          <div class="space-y-4">
            <div class="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform duration-500">
              <Upload class="w-10 h-10 text-slate-300 group-hover:text-primary" />
            </div>
            <div>
              <p class="text-[13px] font-black text-slate-900 uppercase tracking-tight">ກົດ ຫຼື ລາກໄຟລ໌ Excel ໃສ່ບ່ອນນີ້</p>
              <p class="text-[11px] text-slate-400 font-medium mt-1">ຮອງຮັບໄຟລ໌ .xlsx, .xls, .csv</p>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
           <div class="flex items-center gap-3">
              <Download class="w-5 h-5 text-slate-400" />
              <div class="flex flex-col">
                 <span class="text-[11px] font-black text-slate-900 uppercase tracking-tight">ດາວໂຫລດແບບຟອມໃໝ່</span>
                 <span class="text-[11px] text-slate-500 font-medium italic">ແບບຟອມທີ່ຮອງຮັບການປ້ອນຊື່ໝວດໝູ່ ແລະ ຫົວໜ່ວຍ</span>
              </div>
           </div>
           <button @click="downloadTemplate" class="px-4 py-2 bg-white border border-slate-200 rounded-xl text-[11px] font-black text-slate-700 hover:bg-slate-50 transition-all shadow-sm">Download</button>
        </div>
      </div>

      <!-- Step 2: Verification Table -->
      <div v-if="step === 'verify'" class="space-y-4">
        <div class="flex items-center justify-between px-1">
           <h4 class="text-[13px] font-black text-slate-900 uppercase tracking-tight">ກວດສອບຄວາມຖືກຕ້ອງ ({{ parsedRows.length }} ລາຍການ)</h4>
           <div class="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest">
              <span class="flex items-center gap-1.5 text-emerald-500">
                 <div class="w-2 h-2 rounded-full bg-emerald-500"></div> ພ້ອມນຳເຂົ້າ
              </span>
              <span class="flex items-center gap-1.5 text-amber-500">
                 <div class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div> ຍັງບໍ່ມີຂໍ້ມູນໃນລະບົບ
              </span>
           </div>
        </div>

        <div class="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-between gap-4">
           <div class="flex items-center gap-3 text-emerald-700">
              <Database class="w-5 h-5" />
              <div class="flex flex-col">
                 <span class="text-[11px] font-black uppercase tracking-widest">ເລືອກສາງປາຍທາງ (Destination Warehouse)</span>
                 <span class="text-[10px] font-medium italic">ສຳລັບລາຍການທີ່ມີຈຳນວນຍອດຍົກມາ</span>
              </div>
           </div>
           <select v-model="selectedWarehouseId" class="px-4 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-400/20 transition-all cursor-pointer min-w-[200px]">
              <option :value="null">-- ເລືອກສາງ --</option>
              <option v-for="wh in warehouses" :key="wh.id" :value="wh.id">{{ wh.name }}</option>
           </select>
        </div>

        <div class="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
           <div class="max-h-[500px] overflow-auto custom-scrollbar">
              <table class="w-full text-xs text-left">
                 <thead class="bg-slate-50 sticky top-0 z-10 border-b border-slate-200">
                    <tr>
                       <th class="px-4 py-4 font-black text-slate-500 uppercase tracking-widest min-w-[250px]">ຊື່ວັດສະດຸ (Lao/English)</th>
                       <th class="px-4 py-4 font-black text-slate-500 uppercase tracking-widest min-w-[150px]">ບາໂຄດ</th>
                       <th class="px-4 py-4 font-black text-slate-500 uppercase tracking-widest min-w-[220px]">ໝວດໝູ່</th>
                       <th class="px-4 py-4 font-black text-slate-500 uppercase tracking-widest min-w-[180px]">ຫົວໜ່ວຍ</th>
                       <th class="px-4 py-4 font-black text-slate-500 uppercase tracking-widest text-right">ຕົ້ນທຶນ</th>
                       <th class="px-4 py-4 font-black text-emerald-600 uppercase tracking-widest text-right">ຈຳນວນສະຕັອກ</th>
                    </tr>
                 </thead>
                 <tbody class="divide-y divide-slate-100">
                    <tr v-for="(row, idx) in parsedRows" :key="idx" class="hover:bg-slate-50/50 transition-colors border-b border-slate-50" :class="{ 'bg-rose-50/20': !row.nameLa || (!row.categoryId && !row.createCategory) || (!row.unitId && !row.createUnit) }">
                       <td class="px-4 py-3">
                          <input v-model="row.nameLa" type="text" class="w-full bg-transparent border-b border-transparent focus:border-primary outline-none font-bold text-slate-900 px-1 py-0.5" placeholder="ຊື່ພາສາລາວ" />
                          <input v-model="row.nameEn" type="text" class="w-full bg-transparent border-b border-transparent focus:border-primary outline-none text-[10px] text-slate-400 italic px-1 mt-1 font-sans" placeholder="English name" />
                       </td>
                       <td class="px-4 py-3">
                          <div class="flex items-center gap-1.5">
                            <Barcode class="w-3 h-3 text-slate-300" />
                            <input v-model="row.barcode" type="text" class="w-full bg-transparent border-b border-transparent focus:border-primary outline-none font-mono text-[11px] font-black text-slate-600 uppercase tracking-tighter" placeholder="BARCODE" />
                          </div>
                       </td>
                       <td class="px-4 py-3">
                          <div v-if="row.categoryId" class="flex items-center gap-2">
                             <Database class="w-3 h-3 text-emerald-500" />
                             <span class="font-bold text-slate-700">{{ categories.find(c => c.id === row.categoryId)?.name }}</span>
                             <button @click="row.categoryId = null" class="text-[10px] text-slate-400 hover:text-rose-500 underline ml-auto">ປ່ຽນ</button>
                          </div>
                          <div v-else-if="row.createCategory" class="flex items-center justify-between p-2 bg-emerald-50 rounded-xl border border-emerald-100 animate-in fade-in slide-in-from-left-2">
                             <div class="flex items-center gap-2">
                                <PlusCircle class="w-3.5 h-3.5 text-emerald-500" />
                                <span class="font-black text-emerald-600 truncate max-w-[150px]">{{ row.categoryName }}</span>
                                <span class="text-[8px] px-1 bg-emerald-500 text-white rounded font-black uppercase">ສ້າງໃໝ່</span>
                             </div>
                             <button @click="toggleCreateCategory(row)" class="text-[10px] font-black text-slate-400 hover:text-rose-500 uppercase tracking-tighter ml-2">ຍົກເລີກ</button>
                          </div>
                          <div v-else class="space-y-2">
                             <div class="flex items-center gap-2 text-amber-600 font-black italic">
                                <AlertTriangle class="w-3.5 h-3.5" />
                                <span>ບໍ່ພົບ: "{{ row.categoryName }}"</span>
                             </div>
                             <div class="flex items-center gap-2">
                                <select v-model="row.categoryId" class="text-[10px] p-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-primary w-full">
                                   <option :value="null">-- ເລືອກໝວດໝູ່ --</option>
                                   <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
                                </select>
                                <button @click="toggleCreateCategory(row)" class="p-1.5 bg-primary text-white rounded-lg hover:bg-primary/90" title="ສ້າງໝວດໝູ່ໃໝ່">
                                   <PlusCircle class="w-3.5 h-3.5" />
                                </button>
                             </div>
                          </div>
                       </td>
                       <td class="px-4 py-3">
                          <div v-if="row.unitId" class="flex items-center gap-2">
                             <Settings2 class="w-3 h-3 text-emerald-500" />
                             <span class="font-bold text-slate-700">{{ units.find(u => u.id === row.unitId)?.name }}</span>
                          </div>
                          <div v-else-if="row.createUnit" class="flex items-center justify-between p-2 bg-emerald-50 rounded-xl border border-emerald-100">
                             <div class="flex items-center gap-2">
                                <span class="font-black text-emerald-600">{{ row.unitName }}</span>
                             </div>
                             <button @click="toggleCreateUnit(row)" class="text-[10px] font-black text-slate-400 hover:text-rose-500 uppercase">ຍົກເລີກ</button>
                          </div>
                          <div v-else class="flex items-center gap-2">
                             <select v-model="row.unitId" class="text-[10px] p-1.5 bg-white border border-slate-200 rounded-lg outline-none w-full">
                                <option :value="null">-- ເລືອກຫົວໜ່ວຍ --</option>
                                <option v-for="u in units" :key="u.id" :value="u.id">{{ u.name }}</option>
                             </select>
                             <button @click="toggleCreateUnit(row)" class="p-1.5 bg-primary text-white rounded-lg hover:bg-primary/90">
                                <PlusCircle class="w-3.5 h-3.5" />
                             </button>
                          </div>
                       </td>
                       <td class="px-4 py-3 text-right">
                           <input 
                             v-model.number="row.avgCost" 
                             type="number" 
                             class="w-24 px-2 py-1.5 bg-slate-50 border border-slate-100 rounded-xl text-right font-bold text-slate-700 outline-none focus:bg-white focus:ring-4 focus:ring-primary/10 transition-all tabular-nums"
                           />
                        </td>
                        <td class="px-4 py-3 text-right">
                           <input 
                             v-model.number="row.initialStock" 
                             type="number" 
                             class="w-20 px-2 py-1.5 bg-emerald-50/50 border border-emerald-100 rounded-xl text-right font-black text-emerald-700 outline-none focus:bg-white focus:ring-4 focus:ring-emerald-400/10 transition-all tabular-nums"
                           />
                        </td>
                    </tr>
                 </tbody>
              </table>
           </div>
        </div>
      </div>

      <!-- Step 3: Results -->
      <div v-if="step === 'result'" class="space-y-6">
        <div class="p-6 bg-slate-50 rounded-3xl border border-slate-100 text-center space-y-4">
           <div class="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
              <CheckCircle2 class="w-10 h-10" />
           </div>
           <div>
              <h4 class="text-lg font-black text-slate-900">ນຳເຂົ້າຂໍ້ມູນສຳເລັດ</h4>
              <p class="text-[11px] text-slate-500 font-medium italic mt-1">ຂໍ້ມູນທັງໝົດໄດ້ຖືກບັນທຶກເຂົ້າໃນລະບົບຮຽບຮ້ອຍແລ້ວ</p>
           </div>
           
           <div class="grid grid-cols-2 gap-4 mt-6">
              <div class="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                 <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">ນຳເຂົ້າສຳເລັດ</p>
                 <p class="text-2xl font-black text-emerald-600">{{ importResults.success_count || parsedRows.length }}</p>
              </div>
              <div class="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm opacity-50">
                 <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">ຜິດພາດ</p>
                 <p class="text-2xl font-black text-rose-500">0</p>
              </div>
           </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-end items-center border-t border-gray-100 font-sans gap-4">
        <button @click="closeModal" class="px-6 py-2.5 text-[11px] font-black text-gray-500 hover:text-gray-900 transition-all uppercase tracking-[0.2em] leading-none">ຍົກເລີກ (Cancel)</button>
        
        <button 
          v-if="step === 'verify'"
          @click="confirmImport" 
          :disabled="uploading" 
          class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all flex items-center gap-3 uppercase tracking-[0.2em] transform active:scale-95 disabled:opacity-50 font-lao"
        >
          <Loader2 v-if="uploading" class="w-4 h-4 animate-spin text-white" />
          <CheckCircle2 v-else class="w-4 h-4" />
          {{ uploading ? 'ກຳລັງບັນທຶກ...' : 'ຢືນຢັນນຳເຂົ້າທັງໝົດ (Import All)' }}
        </button>

        <button 
          v-if="step === 'result'"
          @click="closeModal"
          class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg shadow-lg hover:bg-gray-800 transition-all uppercase tracking-[0.2em] transform active:scale-95 font-lao"
        >
          ປິດໜ້າຕ່າງ (Close)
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
