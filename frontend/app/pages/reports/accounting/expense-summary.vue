<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { BarChart3, Calendar, FileSpreadsheet, FileText } from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'

definePageMeta({
  layout: 'default',
  permission: 'reports.accounting'
})

type ReportPeriod = 'monthly' | 'quarterly' | 'yearly'

type ExpenseSummaryRow = {
  account_id?: number
  account_code: string
  account_name: string
  beginning_balance: number | string
  received: number | string
  issued: number | string
  ending_balance: number | string
  note?: string
}

const api = useApiStore()

const isLoading = ref(false)
const reportData = ref<ExpenseSummaryRow[]>([])

const monthNames = [
  'ມັງກອນ',
  'ກຸມພາ',
  'ມີນາ',
  'ເມສາ',
  'ພຶດສະພາ',
  'ມິຖຸນາ',
  'ກໍລະກົດ',
  'ສິງຫາ',
  'ກັນຍາ',
  'ຕຸລາ',
  'ພະຈິກ',
  'ທັນວາ'
]

const reportYear = ref(new Date().getFullYear())
const reportPeriod = ref<ReportPeriod>('monthly')
const reportMonth = ref(new Date().getMonth() + 1)
const reportQuarter = ref(1)

const years = computed(() => {
  const currentYear = new Date().getFullYear()
  return Array.from({ length: 6 }, (_, index) => currentYear - index)
})

const quarters = [
  { label: 'ງວດ I (ເດືອນ 1-3)', value: 1 },
  { label: 'ງວດ II (ເດືອນ 4-6)', value: 2 },
  { label: 'ງວດ III (ເດືອນ 7-9)', value: 3 },
  { label: 'ງວດ IV (ເດືອນ 10-12)', value: 4 }
]

const months = [
  { label: 'ເດືອນ 1', value: 1 }, { label: 'ເດືອນ 2', value: 2 }, { label: 'ເດືອນ 3', value: 3 },
  { label: 'ເດືອນ 4', value: 4 }, { label: 'ເດືອນ 5', value: 5 }, { label: 'ເດືອນ 6', value: 6 },
  { label: 'ເດືອນ 7', value: 7 }, { label: 'ເດືອນ 8', value: 8 }, { label: 'ເດືອນ 9', value: 9 },
  { label: 'ເດືອນ 10', value: 10 }, { label: 'ເດືອນ 11', value: 11 }, { label: 'ເດືອນ 12', value: 12 }
]

const toDateString = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getDateRange = () => {
  if (reportPeriod.value === 'yearly') {
    return {
      startDate: `${reportYear.value}-01-01`,
      endDate: `${reportYear.value}-12-31`
    }
  }

  if (reportPeriod.value === 'quarterly') {
    const quarter = Math.min(Math.max(Number(reportQuarter.value || 1), 1), 4)
    const startMonthIndex = (quarter - 1) * 3
    const start = new Date(reportYear.value, startMonthIndex, 1)
    const end = new Date(reportYear.value, startMonthIndex + 3, 0)
    return {
      startDate: toDateString(start),
      endDate: toDateString(end)
    }
  }

  const monthIndex = Math.min(Math.max(Number(reportMonth.value || 1), 1), 12) - 1
  const start = new Date(reportYear.value, monthIndex, 1)
  const end = new Date(reportYear.value, monthIndex + 1, 0)
  return {
    startDate: toDateString(start),
    endDate: toDateString(end)
  }
}

const periodRange = computed(getDateRange)

const periodShortLabel = computed(() => {
  if (reportPeriod.value === 'monthly') {
    return `ເດືອນ ${reportMonth.value} ${reportYear.value}`
  }

  if (reportPeriod.value === 'quarterly') {
    return `ງວດ ${reportQuarter.value} ${reportYear.value}`
  }

  return `${reportYear.value}`
})

const previousPeriodLabel = computed(() => {
  if (reportPeriod.value === 'monthly') {
    let previousMonth = reportMonth.value - 1
    let previousYear = reportYear.value
    if (previousMonth === 0) {
      previousMonth = 12
      previousYear -= 1
    }
    return `${monthNames[previousMonth - 1]} ${previousYear}`
  }

  if (reportPeriod.value === 'quarterly') {
    let previousQuarter = reportQuarter.value - 1
    let previousYear = reportYear.value
    if (previousQuarter === 0) {
      previousQuarter = 4
      previousYear -= 1
    }
    return `ງວດ ${previousQuarter} ${previousYear}`
  }

  return `${reportYear.value - 1}`
})

const reportTitle = computed(() => {
  if (reportPeriod.value === 'monthly') {
    return `ບົດສະຫຼຸບລາຍຮັບ-ລາຍຈ່າຍ ອຸປະກອນທໍ່ນ້ຳ ແລະ ສານເຄມີ ປະຈຳເດືອນ ${reportMonth.value} ປີ ${reportYear.value}`
  }

  if (reportPeriod.value === 'quarterly') {
    return `ບົດສະຫຼຸບລາຍຮັບ-ລາຍຈ່າຍ ອຸປະກອນທໍ່ນ້ຳ ແລະ ສານເຄມີ ປະຈຳງວດ ${reportQuarter.value} ປີ ${reportYear.value}`
  }

  return `ບົດສະຫຼຸບລາຍຮັບ-ລາຍຈ່າຍ ອຸປະກອນທໍ່ນ້ຳ ແລະ ສານເຄມີ ປະຈຳປີ ${reportYear.value}`
})

const normalizedRows = computed(() => {
  return reportData.value.map(row => ({
    ...row,
    beginning_balance: Number(row.beginning_balance || 0),
    received: Number(row.received || 0),
    issued: Number(row.issued || 0),
    ending_balance: Number(row.ending_balance || 0),
    note: row.note || '-'
  }))
})

const totals = computed(() => {
  return normalizedRows.value.reduce(
    (summary, row) => {
      summary.beginning += Number(row.beginning_balance || 0)
      summary.received += Number(row.received || 0)
      summary.issued += Number(row.issued || 0)
      summary.ending += Number(row.ending_balance || 0)
      return summary
    },
    { beginning: 0, received: 0, issued: 0, ending: 0 }
  )
})

const formatAmount = (value: number | string | null | undefined) => {
  const amount = Number(value || 0)
  if (!amount || Number.isNaN(amount)) return '-'
  return new Intl.NumberFormat('lo-LA', { maximumFractionDigits: 0 }).format(amount)
}

const formatLaoDate = (date = new Date()) => {
  return `${String(date.getDate()).padStart(2, '0')} ${monthNames[date.getMonth()]} ${date.getFullYear()}`
}

const fetchData = async () => {
  isLoading.value = true
  try {
    const res: any = await api.get('/reports/accounting/expense-summary', periodRange.value)
    reportData.value = Array.isArray(res?.data) ? res.data : []
  } catch (err) {
    reportData.value = []
  } finally {
    isLoading.value = false
  }
}

const escapeXml = (value: string | number | null | undefined) => {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

const textCell = (value: string | number | null | undefined, style = 'DataCell', extra = '') => {
  return `<Cell ss:StyleID="${style}"${extra}><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`
}

const numberCell = (value: number, style = 'MoneyCell') => {
  return `<Cell ss:StyleID="${style}"><Data ss:Type="Number">${Number(value || 0)}</Data></Cell>`
}

const buildExcelRows = () => {
  const rows = [
    `<Row ss:Height="32">
      ${textCell('ລ/ດ', 'HeaderCell', ' ss:MergeDown="1"')}
      ${textCell('ລາຍການ', 'HeaderCell', ' ss:MergeDown="1"')}
      ${textCell('ເລກບັນຊີ', 'HeaderCell', ' ss:MergeDown="1"')}
      ${textCell(`ຍອດຍົກມາ ${previousPeriodLabel.value}`, 'HeaderCell', ' ss:MergeDown="1"')}
      ${textCell(`ການເຄື່ອນໄຫວໃນ ${periodShortLabel.value}`, 'HeaderCell', ' ss:MergeAcross="1"')}
      ${textCell('ຍອດເຫຼືອທ້າຍ', 'HeaderCell', ' ss:MergeDown="1"')}
      ${textCell('ໝາຍເຫດ', 'HeaderCell', ' ss:MergeDown="1"')}
    </Row>`,
    `<Row ss:Height="26">
      <Cell ss:Index="5" ss:StyleID="HeaderCell"><Data ss:Type="String">ຮັບ</Data></Cell>
      ${textCell('ຈ່າຍ', 'HeaderCell')}
    </Row>`
  ]

  normalizedRows.value.forEach((row, index) => {
    rows.push(`<Row>
      ${textCell(index + 1, 'CenterCell')}
      ${textCell(row.account_name)}
      ${textCell(row.account_code, 'CenterCell')}
      ${numberCell(Number(row.beginning_balance || 0))}
      ${numberCell(Number(row.received || 0))}
      ${numberCell(Number(row.issued || 0))}
      ${numberCell(Number(row.ending_balance || 0), 'BoldMoneyCell')}
      ${textCell(row.note || '-', 'CenterCell')}
    </Row>`)
  })

  rows.push(`<Row>
    <Cell ss:MergeAcross="2" ss:StyleID="TotalLabelCell"><Data ss:Type="String">ລວມທັງໝົດ</Data></Cell>
    ${numberCell(totals.value.beginning, 'TotalMoneyCell')}
    ${numberCell(totals.value.received, 'TotalMoneyCell')}
    ${numberCell(totals.value.issued, 'TotalMoneyCell')}
    ${numberCell(totals.value.ending, 'TotalMoneyCell')}
    ${textCell('', 'TotalLabelCell')}
  </Row>`)

  return rows.join('\n')
}

const exportExcel = () => {
  if (normalizedRows.value.length === 0) {
    alert('ບໍ່ມີຂໍ້ມູນສຳລັບສົ່ງອອກ Excel')
    return
  }

  const generatedDate = formatLaoDate()
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
  <Author>IWMS PRO</Author>
  <LastAuthor>IWMS PRO</LastAuthor>
  <Created>${new Date().toISOString()}</Created>
 </DocumentProperties>
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" x:Family="Swiss" ss:Size="11"/>
  </Style>
  <Style ss:ID="GovHeader">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="11" ss:Bold="1"/>
  </Style>
  <Style ss:ID="OrgHeader">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="11"/>
  </Style>
  <Style ss:ID="RightHeader">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="11"/>
  </Style>
  <Style ss:ID="Title">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="16" ss:Bold="1" ss:Underline="Single"/>
  </Style>
  <Style ss:ID="HeaderCell">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="11" ss:Bold="1"/>
  </Style>
  <Style ss:ID="DataCell">
   <Alignment ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
  </Style>
  <Style ss:ID="CenterCell">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
  </Style>
  <Style ss:ID="MoneyCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
   <NumberFormat ss:Format="#,##0"/>
  </Style>
  <Style ss:ID="BoldMoneyCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1"/>
   <NumberFormat ss:Format="#,##0"/>
  </Style>
  <Style ss:ID="TotalLabelCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1"/>
  </Style>
  <Style ss:ID="TotalMoneyCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1"/>
   <NumberFormat ss:Format="#,##0"/>
  </Style>
  <Style ss:ID="Signature">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="12" ss:Bold="1"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Expense Summary">
  <Table ss:ExpandedColumnCount="8" x:FullColumns="1" x:FullRows="1" ss:DefaultRowHeight="22">
   <Column ss:Width="38"/>
   <Column ss:Width="210"/>
   <Column ss:Width="75"/>
   <Column ss:Width="125"/>
   <Column ss:Width="105"/>
   <Column ss:Width="105"/>
   <Column ss:Width="125"/>
   <Column ss:Width="75"/>
   <Row ss:Height="20"><Cell ss:MergeAcross="7" ss:StyleID="GovHeader"><Data ss:Type="String">ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ</Data></Cell></Row>
   <Row ss:Height="20"><Cell ss:MergeAcross="7" ss:StyleID="GovHeader"><Data ss:Type="String">ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ</Data></Cell></Row>
   <Row ss:Height="10"></Row>
   <Row><Cell ss:MergeAcross="3" ss:StyleID="OrgHeader"><Data ss:Type="String">ແຂວງ ອຸດົມໄຊ</Data></Cell><Cell ss:Index="6" ss:MergeAcross="2" ss:StyleID="RightHeader"><Data ss:Type="String">ເລກທີ:..............</Data></Cell></Row>
   <Row><Cell ss:MergeAcross="3" ss:StyleID="OrgHeader"><Data ss:Type="String">ພະແນກ ຍ ທ ຂ</Data></Cell><Cell ss:Index="6" ss:MergeAcross="2" ss:StyleID="RightHeader"><Data ss:Type="String">ລົງວັນທີ: ${escapeXml(generatedDate)}</Data></Cell></Row>
   <Row><Cell ss:MergeAcross="3" ss:StyleID="OrgHeader"><Data ss:Type="String">ລັດວິສາຫະກິດ ນ້ຳປະປາ</Data></Cell></Row>
   <Row><Cell ss:MergeAcross="3" ss:StyleID="OrgHeader"><Data ss:Type="String">ຂະແໜງວັດຖຸ-ກົນຈັກ</Data></Cell></Row>
   <Row ss:Height="14"></Row>
   <Row ss:Height="48"><Cell ss:MergeAcross="7" ss:StyleID="Title"><Data ss:Type="String">${escapeXml(reportTitle.value)}</Data></Cell></Row>
   <Row ss:Height="12"></Row>
   ${buildExcelRows()}
   <Row ss:Height="30"></Row>
   <Row ss:Height="24"><Cell ss:MergeAcross="1" ss:StyleID="Signature"><Data ss:Type="String">ຜູ້ອຳນວຍການ</Data></Cell><Cell ss:Index="4" ss:MergeAcross="1" ss:StyleID="Signature"><Data ss:Type="String">ຫົວໜ້າພະແນກບັນຊີ</Data></Cell><Cell ss:Index="7" ss:MergeAcross="1" ss:StyleID="Signature"><Data ss:Type="String">ຜູ້ສ້າງລາຍງານ</Data></Cell></Row>
  </Table>
 </Worksheet>
</Workbook>`

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `expense_summary_original_${reportYear.value}_${Date.now()}.xls`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

watch([reportPeriod, reportYear, reportMonth, reportQuarter], fetchData)

onMounted(fetchData)
</script>

<template>
  <div class="space-y-6 font-lao">
    <div class="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100 shadow-sm">
          <BarChart3 class="w-5 h-5 text-emerald-600" />
        </div>
        <div>
          <h1 class="text-lg font-black text-emerald-700 tracking-tight leading-tight uppercase">
            ລາຍງານສະຫຼຸບລາຍຈ່າຍ
          </h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">
            ຮູບແບບຕາມຕົ້ນສະບັບ: ຍອດຍົກມາ / ຮັບ / ຈ່າຍ / ຍອດເຫຼືອທ້າຍ
          </p>
        </div>
      </div>

      <button
        @click="exportExcel"
        :disabled="isLoading || normalizedRows.length === 0"
        class="flex items-center justify-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-emerald-600/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest disabled:opacity-50 disabled:hover:scale-100"
      >
        <FileSpreadsheet class="w-4 h-4" />
        {{ isLoading ? 'ກຳລັງປະມວນຜົນ...' : 'ສົ່ງອອກ EXCEL' }}
      </button>
    </div>

    <div class="table-container transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="p-4 border-b border-slate-100 bg-white flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div class="flex flex-wrap items-end gap-4">
          <div>
            <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">ປະເພດ</label>
            <select
              v-model="reportPeriod"
              class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all min-w-[150px]"
            >
              <option value="monthly">ປະຈຳເດືອນ</option>
              <option value="quarterly">ປະຈຳງວດ</option>
              <option value="yearly">ປະຈຳປີ</option>
            </select>
          </div>

          <div>
            <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">ປີ</label>
            <select
              v-model="reportYear"
              class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all min-w-[110px]"
            >
              <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
            </select>
          </div>

          <div v-if="reportPeriod === 'monthly'">
            <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">ເດືອນ</label>
            <select
              v-model="reportMonth"
              class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all min-w-[140px]"
            >
              <option v-for="month in months" :key="month.value" :value="month.value">
                {{ month.label }}
              </option>
            </select>
          </div>

          <div v-if="reportPeriod === 'quarterly'">
            <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">ງວດ</label>
            <select
              v-model="reportQuarter"
              class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-indigo-500 focus:bg-white transition-all min-w-[140px]"
            >
              <option v-for="quarter in quarters" :key="quarter.value" :value="quarter.value">
                {{ quarter.label }}
              </option>
            </select>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center gap-3">
          <span class="inline-flex items-center gap-2 px-3 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-[11px] font-black uppercase tracking-widest border border-indigo-100">
            <Calendar class="w-3.5 h-3.5" />
            {{ periodRange.startDate }} ຫາ {{ periodRange.endDate }}
          </span>
        </div>
      </div>

      <div class="p-5 space-y-4">
        <div class="flex items-center gap-2 text-sm font-black text-emerald-700">
          <FileText class="w-4 h-4" />
          {{ reportTitle }}
        </div>

        <div class="overflow-x-auto custom-scrollbar border border-slate-300 rounded-2xl shadow-sm">
          <table class="w-full text-left border-collapse min-w-[980px] text-xs">
            <thead>
              <tr class="bg-slate-50">
                <th rowspan="2" class="px-3 py-4 text-center border border-slate-300 w-[55px] align-middle">ລ/ດ</th>
                <th rowspan="2" class="px-3 py-4 border border-slate-300 min-w-[260px] align-middle">ລາຍການ</th>
                <th rowspan="2" class="px-3 py-4 text-center border border-slate-300 w-[110px] align-middle">ເລກບັນຊີ</th>
                <th rowspan="2" class="px-3 py-4 text-right border border-slate-300 w-[150px] align-middle">
                  ຍອດຍົກມາ {{ previousPeriodLabel }}
                </th>
                <th colspan="2" class="px-3 py-3 text-center border border-slate-300">
                  ການເຄື່ອນໄຫວໃນ {{ periodShortLabel }}
                </th>
                <th rowspan="2" class="px-3 py-4 text-right border border-slate-300 w-[150px] align-middle">ຍອດເຫຼືອທ້າຍ</th>
                <th rowspan="2" class="px-3 py-4 text-center border border-slate-300 w-[100px] align-middle">ໝາຍເຫດ</th>
              </tr>
              <tr class="bg-slate-50">
                <th class="px-3 py-3 text-right border border-slate-300 w-[130px]">ຮັບ</th>
                <th class="px-3 py-3 text-right border border-slate-300 w-[130px]">ຈ່າຍ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="isLoading" v-for="index in 5" :key="`summary-loading-${index}`" class="animate-pulse">
                <td colspan="8" class="p-5 bg-slate-50/50 border border-slate-300">&nbsp;</td>
              </tr>
              <tr v-else-if="normalizedRows.length === 0">
                <td colspan="8" class="py-16 text-center text-slate-400 border border-slate-300">
                  ບໍ່ພົບຂໍ້ມູນລາຍງານໃນໄລຍະເວລານີ້.
                </td>
              </tr>
              <tr v-for="(row, index) in normalizedRows" v-else :key="row.account_code" class="hover:bg-emerald-50/30 transition-colors">
                <td class="px-3 py-3 text-center text-slate-500 border border-slate-300">{{ index + 1 }}</td>
                <td class="px-3 py-3 border border-slate-300">{{ row.account_name }}</td>
                <td class="px-3 py-3 text-center border border-slate-300">{{ row.account_code }}</td>
                <td class="px-3 py-3 text-right tabular-nums border border-slate-300">{{ formatAmount(row.beginning_balance) }}</td>
                <td class="px-3 py-3 text-right tabular-nums border border-slate-300">{{ formatAmount(row.received) }}</td>
                <td class="px-3 py-3 text-right tabular-nums border border-slate-300">{{ formatAmount(row.issued) }}</td>
                <td class="px-3 py-3 text-right font-black tabular-nums border border-slate-300">{{ formatAmount(row.ending_balance) }}</td>
                <td class="px-3 py-3 text-center text-slate-500 border border-slate-300">{{ row.note }}</td>
              </tr>
            </tbody>
            <tfoot v-if="normalizedRows.length > 0 && !isLoading">
              <tr class="font-black bg-slate-50">
                <td colspan="3" class="px-3 py-4 text-right border border-slate-300">ລວມທັງໝົດ</td>
                <td class="px-3 py-4 text-right border border-slate-300 tabular-nums">{{ formatAmount(totals.beginning) }}</td>
                <td class="px-3 py-4 text-right border border-slate-300 tabular-nums">{{ formatAmount(totals.received) }}</td>
                <td class="px-3 py-4 text-right border border-slate-300 tabular-nums">{{ formatAmount(totals.issued) }}</td>
                <td class="px-3 py-4 text-right border border-slate-300 tabular-nums text-emerald-700">{{ formatAmount(totals.ending) }}</td>
                <td class="border border-slate-300"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  height: 8px;
  width: 8px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: #f8fafc;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 10px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}
</style>
