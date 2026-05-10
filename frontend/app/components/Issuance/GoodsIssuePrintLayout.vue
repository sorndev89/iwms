<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  gin: any
}>()

const formatDate = (dateString: string) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('lo-LA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const items = computed(() => props.gin?.items || [])
const emptyRows = computed(() => Math.max(0, 5 - items.value.length))
</script>

<template>
  <div v-if="gin" class="print-layout-container custom-font">
    <div class="header-section">
      <div class="header-text-center">
        <img src="/logo_npp.png" alt="Logo" style="width: 60px; display: block; margin: 0 auto 10px;">
        <div class="lao-national-motto">
          ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ<br>
          ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ
        </div>
      </div>
      
      <div class="flex-row justify-between mt-2">
        <div class="organization-info">
          แແຂວງອຸດົມໄຊ<br>
          ພະແນກ ຍ ທ ຂ<br>
          ລັດວິສາຫະກິດນ້ຳປະປາ
        </div>
        <div class="document-info text-right">
          <div class="flex-row justify-end items-end">
             <span class="pb-1 text-xs">ເລກທີ:</span>
             <div class="ml-1 flex-col items-center min-w-150">
                <div class="px-2 font-bold">{{ gin.ginNumber }} / .................</div>
                <div class="info-line"></div>
             </div>
          </div>
          <div class="flex-row justify-end items-end mt-2">
             <span class="pb-1 text-xs">ອຸດົມໄຊ, ວັນທີ:</span>
             <div class="ml-1 flex-col items-center min-w-150">
                <div class="px-2">{{ formatDate(gin.issueDate) }}</div>
                <div class="info-line"></div>
             </div>
          </div>
        </div>
      </div>
    </div>

    <div class="document-title">
      ໃບເບີກເຄື່ອງອອກສາງ
      <div class="text-[10px] font-normal tracking-widest mt-1">(Goods Issue Note)</div>
    </div>

    <div class="mt-6 space-y-2">
      <div class="flex-row items-end">
        <span class="shrink-0 pb-1 text-xs font-bold">ເບີກໃຫ້:</span>
        <div class="flex-grow ml-2 flex-col">
          <div class="px-2 text-xs">{{ gin.materialRequisition?.requester?.firstName }} {{ gin.materialRequisition?.requester?.lastName }}</div>
          <div class="info-line border-dotted"></div>
        </div>
      </div>
      
      <div class="flex-row items-end">
        <span class="shrink-0 pb-1 text-xs font-bold">- ອິງຕາມ ໃບສະເໜີເບີກເລກທີ:</span>
        <div class="flex-grow ml-2 flex-col">
          <div class="px-2 text-xs">{{ gin.materialRequisition?.mrfNumber || '................................' }}</div>
          <div class="info-line border-dotted"></div>
        </div>
      </div>

      <div class="flex-row items-end">
        <span class="shrink-0 pb-1 text-xs font-bold">- ວຽກ/ໂຄງການ:</span>
        <div class="flex-grow ml-2 flex-col">
          <div class="px-2 text-xs">{{ gin.materialRequisition?.job?.name || '................................' }}</div>
          <div class="info-line border-dotted"></div>
        </div>
      </div>
    </div>

    <table class="items-table mt-6">
      <thead>
        <tr>
          <th width="50" class="text-xs">ລ/ດ</th>
          <th class="text-xs">ລາຍການ</th>
          <th width="80" class="text-xs text-center">ຫົວໜ່ວຍ</th>
          <th width="100" class="text-xs text-center">ຈຳນວນຂໍເບີກ</th>
          <th width="120" class="text-xs text-center">ຈຳນວນຈ່າຍຕົວຈິງ</th>
          <th width="150" class="text-xs">ໝາຍເຫດ</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(item, index) in items" :key="item.id">
          <td class="text-center text-xs">{{ index + 1 }}</td>
          <td class="text-xs">{{ item.material?.nameLa }}</td>
          <td class="text-center text-xs">{{ item.material?.unit?.name || 'ອັນ' }}</td>
          <td class="text-center text-xs font-mono">{{ item.requestedQuantity || '-' }}</td>
          <td class="text-center text-xs font-bold font-mono">{{ item.issuedQuantity }}</td>
          <td class="text-xs">{{ item.remark }}</td>
        </tr>
        <tr v-for="i in emptyRows" :key="'empty-'+i">
          <td class="text-center text-xs" style="color: #d1d5db;">{{ items.length + i }}</td>
          <td>&nbsp;</td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
      </tbody>
    </table>

    <div class="signature-section mt-10">
      <table class="w-full no-border">
        <tbody>
          <tr>
            <td class="text-center text-xs font-bold" width="25%">ອຳນວຍການ</td>
            <td class="text-center text-xs font-bold" width="25%">ບັນຊີ</td>
            <td class="text-center text-xs font-bold" width="25%">ຜູ້ເບີກເຄື່ອງ</td>
            <td class="text-center text-xs font-bold" width="25%">ຜູ້ຮັບເຄື່ອງ</td>
          </tr>
          <tr>
            <td class="h-24 align-bottom text-center text-xs">
              <div class="mb-4">........................................</div>
            </td>
            <td class="h-24 align-bottom text-center text-xs">
              <div class="mb-4">........................................</div>
            </td>
            <td class="h-24 align-bottom text-center text-xs">
              <div class="mb-4">........................................</div>
              <div class="font-bold">({{ gin.issuedBy?.firstName }} {{ gin.issuedBy?.lastName }})</div>
            </td>
            <td class="h-24 align-bottom text-center text-xs">
              <div class="mb-4">........................................</div>
              <div v-if="gin.materialRequisition?.requester" class="font-bold">({{ gin.materialRequisition?.requester?.firstName }} {{ gin.materialRequisition?.requester?.lastName }})</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <div class="footer-print text-[9px] italic text-right mt-10 border-t pt-2" style="color: #9ca3af; border-color: #f3f4f6;">
      Printed at: {{ new Date().toLocaleString() }} | NexaFix ERP - WMS Module
    </div>
  </div>
</template>

<style scoped>
.print-layout-container {
  padding: 0.5cm 1cm;
  background-color: #ffffff !important;
  color: #000000;
  font-size: 12px;
  line-height: 1.3;
  width: 100%;
  box-sizing: border-box;
}

.custom-font {
  font-family: 'Phetsarath OT', 'Noto Sans Lao', sans-serif;
}

.header-text-center {
  text-align: center;
  margin-bottom: 10px;
}

.lao-national-motto {
  font-size: 13px;
  font-weight: bold;
}

.organization-info {
  font-size: 12px;
}

.document-title {
  text-align: center;
  font-size: 20px;
  font-weight: bold;
  margin: 20px 0 10px;
}

.info-line {
  border-top: 1px solid #000000;
  width: 100%;
  margin-top: 5px;
}

.border-dotted {
  border-top-style: dotted;
}

.min-w-150 { min-width: 150px; }
.pb-1 { padding-bottom: 0.25rem; }

.items-table {
  width: 100%;
  border-collapse: collapse;
  border: 1px solid #000000;
}

.items-table th, .items-table td {
  border: 1px solid #000000;
  padding: 6px 8px;
}

.items-table th {
  background: #fdfdfd;
  font-weight: bold;
  text-align: center;
}

.no-border, .no-border td {
  border: none !important;
}

.signature-section {
  margin-top: 30px;
}

.text-center { text-align: center; }
.text-right { text-align: right; }
.font-bold { font-weight: bold; }
.font-mono { font-family: monospace; }
.mt-2 { margin-top: 0.5rem; }
.mt-6 { margin-top: 1.5rem; }
.mt-10 { margin-top: 2.5rem; }
.ml-1 { margin-left: 0.25rem; }
.ml-2 { margin-left: 0.5rem; }
.space-y-2 > * + * { margin-top: 0.5rem; }
.flex-row { display: flex; flex-direction: row; }
.flex-col { display: flex; flex-direction: column; }
.flex-grow { flex-grow: 1; }
.shrink-0 { flex-shrink: 0; }
.justify-between { justify-content: space-between; }
.justify-end { justify-content: flex-end; }
.items-end { align-items: flex-end; }
.w-full { width: 100%; }
.h-24 { height: 6rem; }
.px-2 { padding-left: 0.5rem; padding-right: 0.5rem; }
.align-bottom { vertical-align: bottom; }

@media print {
  @page {
    size: A4;
    margin: 0.5cm;
  }
  .print-layout-container {
    padding: 0 !important;
    width: 100% !important;
  }
}
</style>
