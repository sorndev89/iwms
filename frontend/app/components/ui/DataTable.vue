<script setup lang="ts">
import { ChevronUp, ChevronDown, MoreHorizontal, FileText, Edit, Trash2 } from 'lucide-vue-next'

interface Column {
  key: string
  label: string
  sortable?: boolean
}

const props = defineProps<{
  columns: Column[]
  data: any[]
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
  isLoading?: boolean
}>()

const emit = defineEmits(['sort', 'edit', 'delete', 'view'])

const handleSort = (key: string) => {
  if (!key) return
  const direction = props.sortBy === key && props.sortDirection === 'asc' ? 'desc' : 'asc'
  emit('sort', { key, direction })
}
</script>

<template>
  <div class="card-premium overflow-hidden">
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-gray-100 bg-gray-50/50">
            <th 
              v-for="col in columns" 
              :key="col.key"
              @click="col.sortable && handleSort(col.key)"
              class="px-8 py-6 text-[11px] font-black uppercase tracking-[0.2em] text-gray-400 select-none"
              :class="{ 'cursor-pointer hover:text-primary transition-colors': col.sortable }"
            >
              <div class="flex items-center gap-1">
                {{ col.label }}
                <div v-if="col.sortable" class="flex flex-col">
                  <ChevronUp 
                    class="w-2.5 h-2.5" 
                    :class="sortBy === col.key && sortDirection === 'asc' ? 'text-accent' : 'text-gray-200'" 
                  />
                  <ChevronDown 
                    class="w-2.5 h-2.5 -mt-1" 
                    :class="sortBy === col.key && sortDirection === 'desc' ? 'text-accent' : 'text-gray-200'" 
                  />
                </div>
              </div>
            </th>
            <th class="px-8 py-6 text-[11px] font-black uppercase tracking-[0.2em] text-gray-400 text-right">ຈັດການ</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-50">
          <tr v-if="isLoading" v-for="i in 5" :key="i" class="animate-pulse">
            <td v-for="col in columns" :key="col.key" class="px-8 py-6">
              <div class="h-4 bg-gray-100 rounded-full w-2/3"></div>
            </td>
            <td class="px-8 py-6 text-right">
              <div class="h-8 bg-gray-100 rounded-lg w-20 ml-auto"></div>
            </td>
          </tr>

          <tr 
            v-else
            v-for="(item, index) in data" 
            :key="index"
            class="group hover:bg-accent/5 transition-colors"
          >
            <td v-for="col in columns" :key="col.key" class="px-8 py-6">
              <slot :name="col.key" :value="item[col.key]" :item="item">
                <span class="text-sm font-bold text-gray-600 group-hover:text-primary transition-colors">
                  {{ item[col.key] || '-' }}
                </span>
              </slot>
            </td>
            
            <td class="px-8 py-6 text-right">
              <div class="flex items-center justify-end gap-2">
                <button 
                  @click="emit('view', item)"
                  class="p-2.5 bg-gray-100 text-gray-400 rounded-xl hover:bg-primary-50 hover:text-primary transition-all"
                  title="ເບິ່ງລາຍລະອຽດ"
                >
                  <FileText class="w-4 h-4" />
                </button>
                <button 
                  @click="emit('edit', item)"
                  class="p-2.5 bg-gray-100 text-gray-400 rounded-xl hover:bg-orange-50 hover:text-orange-500 transition-all"
                  title="ແກ້ໄຂ"
                >
                  <Edit class="w-4 h-4" />
                </button>
                <button 
                  @click="emit('delete', item)"
                  class="p-2.5 bg-gray-100 text-gray-400 rounded-xl hover:bg-red-50 hover:text-red-500 transition-all"
                  title="ລຶບ"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>

          <tr v-if="!isLoading && data.length === 0">
            <td :colspan="columns.length + 1" class="px-8 py-20 text-center">
              <div class="flex flex-col items-center gap-4">
                <div class="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
                  <MoreHorizontal class="w-8 h-8 text-gray-200" />
                </div>
                <p class="text-gray-300 font-bold italic tracking-wide">ບໍ່ພົບຂໍ້ມູນໃນລະບົບ</p>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
