<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  po: any
}>()

const formatCurrency = (amount: any) => {
  if (amount === undefined || amount === null) return '0'
  return new Intl.NumberFormat('lo-LA', { minimumFractionDigits: 0 }).format(Number(amount))
}

const formatDate = (dateString: string) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('lo-LA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const items = computed(() => props.po?.items || [])
const emptyRows = computed(() => Math.max(0, 5 - items.value.length))
</script>

<template>
  <div v-if="po" class="print-layout-container custom-font">
    <div class="header-section">
      <div class="header-text-center">
        <div class="lao-national-motto">
          ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ<br>
          ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ
        </div>
      </div>
      
      <div class="flex-row justify-between mt-2">
        <div class="organization-info">
          ແຂວງອຸດົມໄຊ<br>
          ພະແນກ ຍ ທ ຂ<br>
          ລັດວິສາຫະກິດນ້ຳປະປາ
        </div>
        <div class="document-info text-right">
          <div class="flex-row justify-end items-end">
             <span class="pb-1">ເລກທີ:</span>
             <div class="ml-1 flex-col items-center min-w-100">
                <div class="px-2">{{ po.poNumber }}</div>
                <div class="info-line"></div>
             </div>
             <span class="mx-1 pb-1">/</span>
             <div class="flex-col items-center min-w-100">
                <div class="px-2">&nbsp;</div>
                <div class="info-line"></div>
             </div>
          </div>
          <div class="flex-row justify-end items-end mt-2">
             <span class="pb-1">ອຸດົມໄຊ, ວັນທີ:</span>
             <div class="ml-1 flex-col items-center min-w-150">
                <div class="px-2">{{ formatDate(po.orderDate) }}</div>
                <div class="info-line"></div>
             </div>
          </div>
        </div>
      </div>
    </div>

    <div class="document-title">
      ໃບຮັບເຄື່ອງເຂົ້າສາງ
    </div>

    <div class="recipient-section mt-4">
      <div class="flex-row items-end">
        <span class="shrink-0 pb-1">ຮັບຈາກ:</span>
        <div class="flex-grow ml-2 flex-col">
          <div class="px-2">{{ po.supplier?.name || '&nbsp;' }}</div>
          <div class="info-line"></div>
        </div>
      </div>
    </div>
    
    <div class="reference-section mt-2">
      <div class="flex-row items-end">
        <span class="shrink-0 pb-1">ອິງຕາມ</span>
        <div class="flex-grow ml-2 flex-col">
          <div class="px-2">&nbsp;</div>
          <div class="info-line"></div>
        </div>
      </div>
      <div class="flex-row items-end mt-2">
        <span class="shrink-0 pb-1">ອິງຕາມ</span>
        <div class="flex-grow ml-2 flex-col">
          <div class="px-2">&nbsp;</div>
          <div class="info-line"></div>
        </div>
      </div>
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th width="5%">ລ/ດ</th>
          <th>ລາຍການ</th>
          <th width="10%">ຫົວໜ່ວຍ</th>
          <th width="10%">ຈຳນວນ</th>
          <th width="15%">ລາຄາ/ກີບ</th>
          <th width="15%">ເປັນເງິນ/ກີບ</th>
          <th width="15%">ໝາຍເຫດ</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(item, index) in items" :key="item.id">
          <td class="text-center">{{ index + 1 }}</td>
          <td>{{ item.material?.nameLa || item.material?.nameEn }}</td>
          <td class="text-center">{{ item.material?.unit?.name || 'ອັນ' }}</td>
          <td class="text-center">{{ item.quantity }}</td>
          <td class="text-right">{{ formatCurrency(item.unitPrice) }}</td>
          <td class="text-right">{{ formatCurrency(item.quantity * item.unitPrice) }}</td>
          <td></td>
        </tr>
        <!-- Fill empty rows -->
        <tr v-for="i in emptyRows" :key="'empty-'+i">
          <td class="text-center">{{ Number(items.length) + Number(i) }}</td>
          <td>&nbsp;</td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
        <tr class="font-bold row-total">
          <td colspan="5" class="text-center">ລວມທັງໝົດ</td>
          <td class="text-right">{{ formatCurrency(po.totalAmount) }}</td>
          <td></td>
        </tr>
      </tbody>
    </table>

    <table class="accounting-table mt-4">
      <thead>
        <tr>
          <th width="20%">ມອບເຄື່ອງເຂົ້າສາງ ✓</th>
          <th width="10%">ໜີ້</th>
          <th width="10%">ມີ</th>
          <th colspan="2">ຈຳນວນເງິນ</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td rowspan="2" class="text-center font-bold">ລວມທັງໝົດ</td>
          <td rowspan="2" class="text-center">{{ po.debitAccount?.code || '' }}</td>
          <td rowspan="2" class="text-center">{{ po.creditAccount?.code || '' }}</td>
          <td width="20%" class="text-center font-bold">ໜີ້</td>
          <td width="20%" class="text-center font-bold">ມີ</td>
        </tr>
        <tr>
          <td class="text-center">{{ formatCurrency(po.totalAmount) }}</td>
          <td class="text-center">{{ formatCurrency(po.totalAmount) }}</td>
        </tr>
      </tbody>
    </table>

    <div class="signature-section">
      <table class="w-full no-border">
        <tbody>
          <tr>
            <td class="text-center">ອຳນວຍການ</td>
            <td class="text-center">ບັນຊີຄິດໄລ່</td>
            <td class="text-center">ຜູ້ຮັບເຄື່ອງ</td>
            <td class="text-center">ຜູ້ເບີກເຄື່ອງ</td>
          </tr>
          <tr>
            <td class="h-24"></td>
            <td class="h-24"></td>
            <td class="h-24"></td>
            <td class="h-24"></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.print-layout-container {
  padding: 1cm 1.5cm;
  background: #ffffff;
  color: #000000;
  font-size: 13px;
  line-height: 1.4;
  width: 21cm;
}

.custom-font {
  font-family: 'Phetsarath OT', 'Noto Sans Lao', sans-serif;
}

.header-text-center {
  text-align: center;
  margin-bottom: 10px;
}

.lao-national-motto {
  font-size: 14px;
  font-weight: bold;
}

.organization-info {
  font-size: 13px;
}

.document-title {
  text-align: center;
  font-size: 22px;
  font-weight: bold;
  margin: 30px 0 20px;
  text-transform: uppercase;
}

.info-line {
  border-top: 1px solid #000000;
  width: 100%;
  margin-top: 5px;
}

.min-w-150 { min-width: 150px; }
.min-w-100 { min-width: 100px; }
.pb-1 { padding-bottom: 0.25rem; }

.recipient-section, .reference-section {
  margin-bottom: 10px;
}

.flex-col { display: flex; flex-direction: column; }
.items-center { align-items: center; }
.items-stretch { align-items: stretch; }

.items-end { align-items: flex-end; }

.items-table, .accounting-table {
  width: 100%;
  border-collapse: collapse;
  border-spacing: 0;
  border: 1px solid #000000;
}

.items-table th, .items-table td, 
.accounting-table th, .accounting-table td {
  border: 1px solid #000000;
  padding: 6px 8px;
}

.items-table th {
  background: #f8f8f8;
  font-weight: bold;
}

.row-total {
  background: #f9fafb;
}

.no-border, .no-border td {
  border: none !important;
}

.signature-section {
  margin-top: 50px;
}

.text-center { text-align: center; }
.text-right { text-align: right; }
.font-bold { font-weight: bold; }
.mt-1 { margin-top: 0.25rem; }
.mt-2 { margin-top: 0.5rem; }
.mt-4 { margin-top: 1rem; }
.mb-4 { margin-bottom: 1rem; }
.mx-1 { margin-left: 0.25rem; margin-right: 0.25rem; }
.ml-2 { margin-left: 0.5rem; }
.flex-row { display: flex; flex-direction: row; }
.flex-grow { flex-grow: 1; }
.shrink-0 { flex-shrink: 0; }
.justify-between { justify-content: space-between; }
.justify-end { justify-content: flex-end; }
.items-baseline { align-items: baseline; }
.w-full { width: 100%; }
.h-24 { height: 6rem; }
.px-2 { padding-left: 0.5rem; padding-right: 0.5rem; }
</style>
