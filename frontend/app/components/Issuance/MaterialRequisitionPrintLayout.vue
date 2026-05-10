<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  mr: any
  title?: string
}>()

const formatDate = (dateString: string) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('lo-LA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const items = computed(() => props.mr?.items || [])
const emptyRows = computed(() => Math.max(0, 10 - items.value.length))

const totalCount = computed(() => {
  return items.value.reduce((sum: number, item: any) => sum + Number(item.requestedQty || 0), 0)
})

const totalAmount = computed(() => {
  return items.value.reduce((sum: number, item: any) => sum + Number(item.total || 0), 0)
})

const cleanName = (name: string) => {
  if (!name) return ''
  // Strip leading numbers, dashes, and spaces (e.g., "01-ທໍ່" -> "ທໍ່")
  return name.replace(/^[0-9\-\s\.]+/, '').trim()
}

const branchName = computed(() => props.mr?.branchName || props.mr?.destinationLocation || '...')
const requesterName = computed(() => props.mr?.requesterName || (props.mr?.requester?.firstName ? `${props.mr.requester.firstName} ${props.mr.requester.lastName}` : '...'))
const warehouseName = computed(() => props.mr?.warehouseName || props.mr?.warehouse?.name || '...')
</script>

<template>
  <div v-if="mr" class="print-layout-container custom-font">
    
    <!-- HEADER SECTION (Different for each type) -->
    
    <!-- TYPE 1: INTERNAL ISSUE HEADER -->
    <template v-if="mr.type !== 'transfer'">
      <div class="header-text-center">
        <div class="lao-national-motto">
          ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ<br>
          ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ
        </div>
      </div>
      
      <div class="flex-row justify-between mt-2">
        <div class="organization-info flex-row items-start gap-2">
          <img src="/logo_npp.png" alt="Logo" style="width: 40px;">
          <div class="leading-tight text-[11px]">
            ແຂວງອຸດົມໄຊ<br>
            ພະແນກ ຍ ທ ຂ<br>
            ລັດວິສາຫະກິດນ້ຳປະປາ
          </div>
        </div>
        <div class="document-info text-right text-[11px]">
          <div>ເລກທີ: {{ mr.id }}</div>
          <div>ວັນທີ: {{ formatDate(mr.createdAt) }}</div>
        </div>
      </div>

      <div class="document-title">ໃບເບີກເຄື່ອງອອກສາງ</div>
      <div class="text-center text-[11px] mb-4">
         ປະເພດ: ..........................<span class="font-bold underline">{{ mr.job?.name || 'ອຸປະກອນທໍ່ນ້ຳ' }}</span>...............................
      </div>

      <table class="form-info-table w-full border border-black border-collapse text-[10px]">
        <tbody>
          <tr>
            <td width="35%" class="p-2 border border-black align-top">
              ໄດ້ເບີກຈ່າຍໃຫ້ທ່ານ: <span class="font-bold">{{ requesterName }}</span><br>
              ....................................................................<br>
              ປະຈຳຂະແໜງ: .....................................................
            </td>
            <td width="30%" class="p-2 border border-black align-top">
              ອີງຕາມໃບ: <span class="font-bold">{{ mr.referenceNumber || '....................' }}</span><br>
              ເລກທີ: ...........................................<br>
              ວັນທີ: <span class="font-bold">{{ mr.referenceDate ? formatDate(mr.referenceDate) : '......................' }}</span>
            </td>
            <td width="35%" class="p-2 border border-black align-top">
              ໝາຍເຫດ: {{ mr.notes || '................................' }}<br>
              ເບີກອອກສາງ: <span class="font-bold">{{ warehouseName }}</span><br>
              ເລກທີ MRF: <span class="font-bold">{{ mr.mrfNumber }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </template>

    <!-- TYPE 2: TRANSFER HEADER -->
    <template v-else>
      <div class="text-center mb-2">
        <img src="/logo_npp.png" alt="Logo" style="height: 60px; margin: 0 auto;">
      </div>
      <div class="header-text-center">
        <div class="lao-national-motto text-sm">
          ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ<br>
          ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ
        </div>
        <p class="text-xs">.....00000.....</p>
      </div>

      <div class="flex-row justify-between mt-2 text-[11px]">
        <div>
          ແຂວງອຸດົມໄຊ<br>
          ລັດວິສາຫະກິດນ້ຳປະປາ<br>
          ຂະແໜງວັດຖຸ-ກົນຈັກ
        </div>
        <div class="text-right">
          ເລກທີ {{ mr.mrfNumber }}/ວັດຖຸ<br>
          ອຸດົມໄຊ, ວັນທີ {{ formatDate(mr.createdAt) }}
        </div>
      </div>

      <div class="document-title text-xl mt-6 uppercase">
        ລາຍການສົ່ງເຄື່ອງໃຫ້ <span class=" decoration-1 underline-offset-4">{{ branchName }}</span>
      </div>

      <div class="mt-6 space-y-2 px-10 text-[11px]">
        <p class="pl-24"><strong>ຮຽນ:</strong> ທ່ານ ອຳນວຍການ ລັດວິສາຫະກິດ ນ້ຳປະປາ ທີ່ນັບຖື.</p>
        <div class="space-y-1">
          <p v-if="mr.referenceNumber" class="pl-16"><strong>- ອີງຕາມ</strong> ໜັງສືສະເໜີ ຂອງ <strong>{{ branchName }}</strong> ສະບັບເລກທີ {{ mr.referenceNumber }} ລົງວັນທີ {{ mr.referenceDate ? formatDate(mr.referenceDate) : '...' }}</p>
          <p class="pl-16"><strong>- ອີງຕາມ</strong> ການເຫັນດີຂອງທ່ານອຳນວຍການ ລົງວັນທີ {{ formatDate(mr.createdAt) }}</p>
          <p class="pl-12"><strong>ຂ້າພະເຈົ້າ</strong> {{ requesterName }}</p>
          <p><strong>ຈຸດປະສົງ:</strong> ສົ່ງວັດຖຸ-ອຸປະກອນນ້ຳປະປາ ໃຫ້ <strong>{{ branchName }}</strong>, ເພື່ອຮັບໃຊ້ວຽກງານປະຈຳວັນ.</p>
          <p>ເຊິ່ງມີລາຍການລະອຽດດັ່ງລຸ່ມນີ້:</p>
        </div>
      </div>
    </template>

    <!-- TABLE SECTION (Unified with slight variations) -->
    <table class="items-table mt-4 border border-black border-collapse w-full text-[10px]">
      <thead>
        <tr>
          <th rowspan="2" width="40" class="border border-black bg-gray-50">ລ/ດ</th>
          <th rowspan="2" class="border border-black bg-gray-50">ລາຍການ / ລະຫັດ</th>
          <th rowspan="2" width="60" class="border border-black bg-gray-50">ຫົວໜ່ວຍ</th>
          <th colspan="2" class="border border-black bg-gray-50 text-center">ຫົວໜ່ວຍ</th>
          <th rowspan="2" width="100" class="border border-black bg-gray-50 text-center">ເປັນເງິນ</th>
          <th rowspan="2" width="120" class="border border-black bg-gray-50 text-center">ເປົ້າໝາຍການ<br>ໃຊ້ຕົວຈິງ</th>
        </tr>
        <tr>
          <th width="60" class="border border-black bg-gray-50 text-center">ຈຳນວນ</th>
          <th width="80" class="border border-black bg-gray-50 text-center">ລາຄາ</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(item, index) in items" :key="item.id">
          <td class="text-center border border-black">{{ index + 1 }}</td>
          <td class="px-2 border border-black">
            <div class="font-bold">{{ cleanName(item.material?.nameLa) }}</div>
            <div class="text-[9px] text-gray-500">{{ item.material?.barcode || item.materialId }}</div>
          </td>
          <td class="text-center border border-black">{{ item.material?.unit?.name || 'ອັນ' }}</td>
          <td class="text-center font-bold border border-black">{{ Number(item.requestedQty).toLocaleString() }}</td>
          <td class="text-right px-2 border border-black">{{ Number(item.price || 0).toLocaleString() }}</td>
          <td class="text-right px-2 font-bold border border-black">{{ Number(item.total || 0).toLocaleString() }}</td>
          <td class="px-2 border border-black italic">{{ item.remark }}</td>
        </tr>
        <tr v-for="i in emptyRows" :key="'empty-'+i">
          <td class="text-center border border-black" style="color: #e5e7eb;">{{ items.length + i }}</td>
          <td class="border border-black">&nbsp;</td>
          <td class="border border-black"></td>
          <td class="border border-black"></td>
          <td class="border border-black"></td>
          <td class="border border-black"></td>
          <td class="border border-black"></td>
        </tr>
        <tr class="font-bold bg-gray-50">
          <td colspan="3" class="text-center border border-black">ລວມທັງໝົດ (Total):</td>
          <td class="text-center border border-black">{{ totalCount.toLocaleString() }}</td>
          <td class="border border-black"></td>
          <td class="text-right px-2 border border-black underline decoration-double">{{ totalAmount.toLocaleString() }}</td>
          <td class="border border-black"></td>
        </tr>
      </tbody>
    </table>

    <!-- ACCOUNTING SECTION (For Internal Only) -->
    <template v-if="mr.type !== 'transfer'">
      <table class="accounting-table w-full mt-[-1px] border border-black border-collapse text-[10px]">
        <thead>
          <tr class="bg-gray-50">
            <th width="12.5%" class="border border-black">ມູນຄ່າ</th>
            <th width="12.5%" class="border border-black">ເລກບັນຊີອື່ນໆ</th>
            <th width="12.5%" class="border border-black">ໜີ້</th>
            <th width="12.5%" class="border border-black">ມີ</th>
            <th width="50%" colspan="4" class="border border-black">ໜີ້ບັນຊີ</th>
          </tr>
        </thead>
        <tbody>
          <tr class="h-6">
            <td class="border border-black"></td>
            <td class="border border-black"></td>
            <td class="text-center font-bold border border-black">{{ mr.debitAccountCode || '-' }}</td>
            <td class="text-center font-bold border border-black">{{ mr.creditAccountCode || '-' }}</td>
            <td class="border border-black"></td>
            <td class="border border-black"></td>
            <td class="border border-black"></td>
            <td class="border border-black"></td>
          </tr>
          <tr class="h-6">
            <td class="border border-black"></td>
            <td class="border border-black"></td>
            <td class="border border-black"></td>
            <td class="border border-black"></td>
            <td class="border border-black"></td>
            <td class="border border-black"></td>
            <td class="border border-black"></td>
            <td class="border border-black"></td>
          </tr>
        </tbody>
      </table>
    </template>

    <!-- SIGNATURES SECTION -->
    <div class="signature-section mt-6">
      <!-- TYPE 1: INTERNAL SIGNATURES -->
      <table v-if="mr.type !== 'transfer'" class="w-full border border-black border-collapse text-[11px]">
        <tbody>
          <tr>
            <td class="text-center font-bold border border-black p-2" width="25%">ຜູ້ອຳນວຍການ</td>
            <td class="text-center font-bold border border-black p-2" width="25%">ບັນຊີວັດຖຸ</td>
            <td class="text-center font-bold border border-black p-2" width="25%">ຜູ້ເບີກເຄື່ອງ</td>
            <td class="text-center font-bold border border-black p-2" width="25%">ຜູ້ຮັບເຄື່ອງ</td>
          </tr>
          <tr>
            <td class="h-28 align-bottom text-center border border-black p-2">
              <div class="mb-4">........................................</div>
            </td>
            <td class="h-28 align-bottom text-center border border-black p-2">
              <div class="mb-4">........................................</div>
            </td>
            <td class="h-28 align-bottom text-center border border-black p-2">
              <div class="mb-4">........................................</div>
              <div class="font-bold">({{ mr.requester?.firstName }} {{ mr.requester?.lastName }})</div>
            </td>
            <td class="h-28 align-bottom text-center border border-black p-2">
              <div class="mb-4">........................................</div>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- TYPE 2: TRANSFER SIGNATURES -->
      <table v-else class="w-full no-border mt-8 text-[11px]">
        <tbody>
          <tr>
            <td class="text-center font-bold" width="25%">ອຳນວຍການ</td>
            <td class="text-center font-bold" width="25%">ຫົວໜ້າຂະແໜງວັດຖຸ-ກົນຈັກ</td>
            <td class="text-center font-bold" width="25%">ບັນຊີສາງ</td>
            <td class="text-center font-bold" width="25%">ຜູ້ຮັບເຄື່ອງ</td>
          </tr>
          <tr>
            <td class="h-28 align-bottom text-center">
              <div class="mb-4">........................................</div>
            </td>
            <td class="h-28 align-bottom text-center">
              <div class="mb-4">........................................</div>
            </td>
            <td class="h-28 align-bottom text-center">
              <div class="mb-4">........................................</div>
            </td>
            <td class="h-28 align-bottom text-center">
              <div class="mb-4">........................................</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="footer-print text-[8px] italic text-right mt-10 border-t pt-2" style="color: #9ca3af; border-color: #f3f4f6;">
      Printed at: {{ new Date().toLocaleString() }} | NexaFix ERP - WMS Module | Document ID: {{ mr.id }}
    </div>
  </div>
</template>

<style scoped>
.print-layout-container {
  padding: 0.5cm 1cm;
  background-color: #ffffff !important;
  color: #000000;
  font-size: 11px;
  line-height: 1.2;
  width: 100%;
  box-sizing: border-box;
}

.custom-font {
  font-family: 'Phetsarath OT', 'Noto Sans Lao', sans-serif;
}

.header-text-center {
  text-align: center;
  margin-bottom: 5px;
}

.lao-national-motto {
  font-weight: bold;
}

.document-title {
  text-align: center;
  font-weight: bold;
  margin: 10px 0;
  text-transform: uppercase;
}

.items-table th {
  font-weight: bold;
}

.signature-section {
  width: 100%;
}

.text-center { text-align: center; }
.text-right { text-align: right; }
.font-bold { font-weight: bold; }
.mt-2 { margin-top: 0.5rem; }
.mt-4 { margin-top: 1rem; }
.mt-6 { margin-top: 1.5rem; }
.mt-8 { margin-top: 2rem; }
.mt-10 { margin-top: 2.5rem; }
.mb-2 { margin-bottom: 0.5rem; }
.mb-4 { margin-bottom: 1rem; }
.px-2 { padding-left: 0.5rem; padding-right: 0.5rem; }
.px-10 { padding-left: 2.5rem; padding-right: 2.5rem; }
.pl-12 { padding-left: 3rem; }
.pl-16 { padding-left: 4rem; }
.pl-24 { padding-left: 6rem; }
.gap-2 { gap: 0.5rem; }
.flex-row { display: flex; flex-direction: row; }
.justify-between { justify-content: space-between; }
.items-start { align-items: flex-start; }
.h-28 { height: 7rem; }
.h-6 { height: 1.5rem; }
.underline { text-decoration: underline; }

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
