<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  Calculator,
  Calendar,
  FileSpreadsheet,
  FileText,
  Landmark,
  Layers,
  Wallet
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'

definePageMeta({
  layout: 'default',
  permission: 'reports.accounting'
})

type ReportPeriod = 'monthly' | 'quarterly' | 'yearly'

type MatrixColumn = {
  id: number
  code: string
  name?: string
  nameLa?: string
  name_la?: string
}

type MatrixResult = {
  rowId: number
  rowCode: string
  rowName: string
  colId: number
  amount: number | string
}

type MatrixRow = {
  id: number
  code: string
  name: string
  values: Record<number, number>
}

const api = useApiStore()
const { formatCurrency } = useFormatter()

const isLoading = ref(false)
const rows = ref<MatrixRow[]>([])
const columns = ref<MatrixColumn[]>([])

const fixedCodes5 = ['501.1', '501.2', '501.3', '501.4', '501.5', '501.6', '2317', '2417', '24183']
const fixedCodes6 = ['602.1', '6012', '6013', '6014', '6016', '602.2.1', '602.2.2', '602.5']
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

const periodLabel = computed(() => {
  if (reportPeriod.value === 'monthly') {
    return `ລາຍງານລາຍຈ່າຍປະຈຳເດືອນ ${reportMonth.value} ປີ ${reportYear.value}`
  }

  if (reportPeriod.value === 'quarterly') {
    return `ລາຍງານລາຍຈ່າຍປະຈຳງວດ ${reportQuarter.value} ປີ ${reportYear.value}`
  }

  return `ລາຍງານລາຍຈ່າຍປະຈຳປີ ${reportYear.value}`
})

const sortColumnsByFixedOrder = (source: MatrixColumn[], fixedCodes: string[]) => {
  return fixedCodes
    .map(code => source.find(column => column.code === code))
    .filter((column): column is MatrixColumn => Boolean(column))
}

const cols5 = computed(() => sortColumnsByFixedOrder(columns.value, fixedCodes5))
const cols6 = computed(() => sortColumnsByFixedOrder(columns.value, fixedCodes6))

const getColumnName = (column: MatrixColumn) => column.nameLa || column.name_la || column.name || '-'

const normalizeMatrixRows = (matrixData: MatrixResult[]) => {
  const groupedRows: Record<string, MatrixRow> = {}

  matrixData.forEach(item => {
    const rowKey = String(item.rowId || item.rowCode)
    if (!groupedRows[rowKey]) {
      groupedRows[rowKey] = {
        id: Number(item.rowId || 0),
        code: item.rowCode,
        name: item.rowName,
        values: {}
      }
    }

    groupedRows[rowKey].values[Number(item.colId)] = Number(item.amount || 0)
  })

  return Object.values(groupedRows).sort((a, b) => a.code.localeCompare(b.code))
}

const fetchData = async () => {
  isLoading.value = true
  try {
    const res: any = await api.get('/reports/accounting/expense-matrix', periodRange.value)
    const payload = res?.data || res || {}
    const resultRows = Array.isArray(payload.data) ? payload.data : []

    columns.value = Array.isArray(payload.columns) ? payload.columns : []
    rows.value = normalizeMatrixRows(resultRows)
  } catch (err) {
    columns.value = []
    rows.value = []
  } finally {
    isLoading.value = false
  }
}

const getRawAmount = (row: MatrixRow, columnId: number) => Number(row.values[columnId] || 0)

const formatCellAmount = (value: number) => value > 0 ? formatCurrency(value) : '-'

const getRowTotal = (row: MatrixRow, targetColumns: MatrixColumn[]) => {
  return targetColumns.reduce((sum, column) => sum + getRawAmount(row, column.id), 0)
}

const getColumnTotal = (columnId: number) => {
  return rows.value.reduce((sum, row) => sum + getRawAmount(row, columnId), 0)
}

const getGrandTotal = (targetColumns: MatrixColumn[]) => {
  return rows.value.reduce((sum, row) => sum + getRowTotal(row, targetColumns), 0)
}

const total5 = computed(() => getGrandTotal(cols5.value))
const total6 = computed(() => getGrandTotal(cols6.value))
const totalAll = computed(() => total5.value + total6.value)

const escapeXml = (value: string | number | null | undefined) => {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

const textCell = (value: string | number | null | undefined, style = 'DataCell') => {
  return `<Cell ss:StyleID="${style}"><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`
}

const numberCell = (value: number, style = 'MoneyCell') => {
  return `<Cell ss:StyleID="${style}"><Data ss:Type="Number">${Number(value || 0)}</Data></Cell>`
}

const emptyCell = (style = 'DataCell') => `<Cell ss:StyleID="${style}"><Data ss:Type="String"></Data></Cell>`

const buildReportTableRows = (title: string, targetColumns: MatrixColumn[], includeRemark = false) => {
  const baseColumnCount = includeRemark ? 5 : 4
  const totalColumnCount = targetColumns.length + baseColumnCount
  const sectionRows = [
    `<Row ss:Height="28"><Cell ss:MergeAcross="${totalColumnCount - 1}" ss:StyleID="SectionTitle"><Data ss:Type="String">${escapeXml(title)}</Data></Cell></Row>`,
    `<Row ss:Height="34">
      ${textCell('ລ/ດ', 'HeaderCell')}
      ${textCell('ລາຍການ', 'HeaderCell')}
      ${textCell('ເລກບັນຊີ', 'HeaderCell')}
      ${targetColumns.map(column => textCell(`${column.code}\n${getColumnName(column)}`, 'HeaderCell')).join('')}
      ${textCell('ລວມ', 'HeaderCell')}
      ${includeRemark ? textCell('ໝາຍເຫດ', 'HeaderCell') : ''}
    </Row>`
  ]

  rows.value.forEach((row, index) => {
    sectionRows.push(`<Row>
      ${textCell(index + 1, 'CenterCell')}
      ${textCell(row.name)}
      ${textCell(row.code, 'CenterCell')}
      ${targetColumns.map(column => {
        const amount = getRawAmount(row, column.id)
        return amount > 0 ? numberCell(amount) : textCell('-', 'CenterCell')
      }).join('')}
      ${numberCell(getRowTotal(row, targetColumns), 'TotalMoneyCell')}
      ${includeRemark ? textCell('-', 'CenterCell') : ''}
    </Row>`)
  })

  sectionRows.push(`<Row>
    <Cell ss:MergeAcross="2" ss:StyleID="TotalLabelCell"><Data ss:Type="String">ລວມທັງໝົດ</Data></Cell>
    ${targetColumns.map(column => numberCell(getColumnTotal(column.id), 'TotalMoneyCell')).join('')}
    ${numberCell(getGrandTotal(targetColumns), 'TotalMoneyCell')}
    ${includeRemark ? emptyCell('TotalLabelCell') : ''}
  </Row>`)

  return sectionRows.join('\n')
}

const exportExcel = () => {
  if (rows.value.length === 0) {
    alert('ບໍ່ມີຂໍ້ມູນສຳລັບສົ່ງອອກ Excel')
    return
  }

  const reportTitle = 'ລາຍງານລາຍຈ່າຍມາດຕະຖານ'
  const generatedAt = new Date().toLocaleString('lo-LA')
  const maxColumnCount = Math.max(cols5.value.length + 4, cols6.value.length + 5, 8)
  const columnWidths = Array.from({ length: maxColumnCount }, (_, index) => {
    if (index === 0) return '<Column ss:Width="48"/>'
    if (index === 1) return '<Column ss:Width="190"/>'
    if (index === 2) return '<Column ss:Width="90"/>'
    return '<Column ss:Width="110"/>'
  }).join('\n')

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
   <Font ss:FontName="Phetsarath OT" x:Family="Swiss" ss:Size="10"/>
  </Style>
  <Style ss:ID="Title">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="16" ss:Bold="1" ss:Color="#0F766E"/>
  </Style>
  <Style ss:ID="Subtitle">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Color="#64748B"/>
  </Style>
  <Style ss:ID="SectionTitle">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="11" ss:Bold="1" ss:Color="#0F766E"/>
   <Interior ss:Color="#F0FDF4" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="HeaderCell">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#E2E8F0" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="DataCell">
   <Alignment ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
  </Style>
  <Style ss:ID="CenterCell">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
  </Style>
  <Style ss:ID="MoneyCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
   <NumberFormat ss:Format="#,##0&quot; LAK&quot;"/>
  </Style>
  <Style ss:ID="TotalLabelCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="3" ss:Color="#0F766E"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1" ss:Color="#0F766E"/>
   <Interior ss:Color="#ECFDF5" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TotalMoneyCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="3" ss:Color="#0F766E"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1" ss:Color="#0F766E"/>
   <Interior ss:Color="#ECFDF5" ss:Pattern="Solid"/>
   <NumberFormat ss:Format="#,##0&quot; LAK&quot;"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Expense Report">
  <Table ss:ExpandedColumnCount="${maxColumnCount}" x:FullColumns="1" x:FullRows="1" ss:DefaultRowHeight="22">
   ${columnWidths}
   <Row ss:Height="34"><Cell ss:MergeAcross="${maxColumnCount - 1}" ss:StyleID="Title"><Data ss:Type="String">${escapeXml(reportTitle)}</Data></Cell></Row>
   <Row ss:Height="24"><Cell ss:MergeAcross="${maxColumnCount - 1}" ss:StyleID="Subtitle"><Data ss:Type="String">${escapeXml(periodLabel.value)} | ${escapeXml(periodRange.value.startDate)} ຫາ ${escapeXml(periodRange.value.endDate)}</Data></Cell></Row>
   <Row ss:Height="22"><Cell ss:MergeAcross="${maxColumnCount - 1}" ss:StyleID="Subtitle"><Data ss:Type="String">ຈັດພິມເມື່ອ: ${escapeXml(generatedAt)} | ລວມທັງໝົດ: ${escapeXml(formatCurrency(totalAll.value))}</Data></Cell></Row>
   <Row ss:Height="10"></Row>
   ${buildReportTableRows(`${periodLabel.value} - ບັນຊີ 5xx... (Cost Matrix)`, cols5.value)}
   <Row ss:Height="14"></Row>
   ${buildReportTableRows(`${periodLabel.value} - ບັນຊີ 6xx... (Expense Matrix)`, cols6.value, true)}
  </Table>
 </Worksheet>
</Workbook>`

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `expense_transactions_standard_${reportYear.value}_${Date.now()}.xls`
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
          <Landmark class="w-5 h-5 text-emerald-600" />
        </div>
        <div>
          <h1 class="text-lg font-black text-emerald-700 tracking-tight leading-tight uppercase">
            ລາຍງານລາຍຈ່າຍມາດຕະຖານ (Expense Transactions)
          </h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">
            ຮູບແບບຕາຕະລາງ 5xx / 6xx ຕາມແບບຟອມລາຍງານເກົ່າ
          </p>
        </div>
      </div>

      <button
        @click="exportExcel"
        :disabled="isLoading || rows.length === 0"
        class="flex items-center justify-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-emerald-600/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest disabled:opacity-50 disabled:hover:scale-100"
      >
        <FileSpreadsheet class="w-4 h-4" />
        {{ isLoading ? 'ກຳລັງປະມວນຜົນ...' : 'ສົ່ງອອກ EXCEL' }}
      </button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="card p-5">
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Cost Matrix 5xx</p>
        <p class="text-2xl font-black text-emerald-600 tabular-nums">{{ formatCurrency(total5) }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Layers class="w-3.5 h-3.5 text-emerald-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">ບັນຊີ 5xx / ຕົ້ນທຶນ</span>
        </div>
      </div>

      <div class="card p-5">
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Expense Matrix 6xx</p>
        <p class="text-2xl font-black text-rose-600 tabular-nums">{{ formatCurrency(total6) }}</p>
        <div class="mt-4 flex items-center gap-1.5">
          <Wallet class="w-3.5 h-3.5 text-rose-400" />
          <span class="text-[11px] font-bold text-slate-400 uppercase">ບັນຊີ 6xx / ລາຍຈ່າຍ</span>
        </div>
      </div>

      <div class="card p-0 overflow-hidden relative border-t-4 border-t-indigo-500 shadow-lg shadow-indigo-900/5">
        <div class="p-5 relative">
          <p class="text-[11px] font-black text-indigo-400 uppercase tracking-widest mb-2">Grand Total</p>
          <div class="flex items-end gap-2">
            <p class="text-2xl font-black text-slate-900 tabular-nums tracking-tighter">{{ formatCurrency(totalAll) }}</p>
          </div>
        </div>
        <div class="px-5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <span class="text-[11px] font-black text-slate-400 uppercase tracking-widest">{{ rows.length }} ບັນຊີສາງ</span>
          <FileText class="w-3.5 h-3.5 text-indigo-500" />
        </div>
      </div>
    </div>

    <div class="table-container transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="p-4 border-b border-slate-100 bg-white flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div class="flex flex-wrap items-end gap-4">
          <div>
            <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">ປະເພດລາຍງານ</label>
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
          <span class="px-3 py-2 bg-slate-50 text-slate-500 rounded-xl text-[11px] font-black uppercase tracking-widest border border-slate-100">
            {{ periodLabel }}
          </span>
        </div>
      </div>

      <div class="p-5 space-y-8">
        <section>
          <div class="flex items-center justify-between gap-3 mb-3">
            <h2 class="flex items-center gap-2 text-sm font-black text-emerald-700 uppercase tracking-[0.18em]">
              <Calculator class="w-4 h-4" />
              {{ periodLabel }} - ບັນຊີ 5xx... (Cost Matrix)
            </h2>
            <span class="text-[11px] font-black text-emerald-600 tabular-nums">{{ formatCurrency(total5) }}</span>
          </div>

          <div class="overflow-x-auto custom-scrollbar border border-slate-200 rounded-2xl shadow-sm">
            <table class="w-full text-left border-collapse min-w-[1100px] text-xs">
              <thead>
                <tr class="bg-emerald-50/80 border-b border-emerald-100">
                  <th class="px-4 py-4 text-center w-[60px]">ລ/ດ</th>
                  <th class="px-4 py-4 min-w-[220px]">ລາຍການ</th>
                  <th class="px-4 py-4 text-center w-[120px]">ເລກບັນຊີ</th>
                  <th v-for="column in cols5" :key="column.id" class="px-3 py-4 text-center min-w-[110px]">
                    <div class="font-black text-slate-700">{{ column.code }}</div>
                    <div class="text-[10px] text-slate-400 font-bold mt-1 truncate max-w-[110px] mx-auto">{{ getColumnName(column) }}</div>
                  </th>
                  <th class="px-4 py-4 text-right w-[140px]">ລວມ</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-if="isLoading" v-for="index in 4" :key="`cost-loading-${index}`" class="animate-pulse">
                  <td :colspan="cols5.length + 4" class="p-5 bg-slate-50/50">&nbsp;</td>
                </tr>
                <tr v-else-if="rows.length === 0">
                  <td :colspan="cols5.length + 4" class="py-16 text-center text-slate-300">
                    <Landmark class="w-10 h-10 mx-auto mb-3" />
                    <p class="text-[11px] font-black uppercase tracking-widest italic">ບໍ່ມີຂໍ້ມູນໃນໄລຍະເວລານີ້</p>
                  </td>
                </tr>
                <tr v-for="(row, index) in rows" v-else :key="`cost-${row.id}-${row.code}`" class="hover:bg-emerald-50/40 transition-colors">
                  <td class="px-4 py-4 text-center font-bold text-slate-500">{{ index + 1 }}</td>
                  <td class="px-4 py-4 font-black text-slate-800">{{ row.name }}</td>
                  <td class="px-4 py-4 text-center font-bold text-slate-500">{{ row.code }}</td>
                  <td v-for="column in cols5" :key="column.id" class="px-3 py-4 text-right font-black tabular-nums text-slate-600">
                    {{ formatCellAmount(getRawAmount(row, column.id)) }}
                  </td>
                  <td class="px-4 py-4 text-right font-black text-emerald-700 tabular-nums">
                    {{ formatCellAmount(getRowTotal(row, cols5)) }}
                  </td>
                </tr>
              </tbody>
              <tfoot v-if="rows.length > 0 && !isLoading" class="bg-slate-900 text-white">
                <tr>
                  <td colspan="3" class="px-4 py-4 text-right font-black uppercase tracking-widest">ລວມທັງໝົດ</td>
                  <td v-for="column in cols5" :key="column.id" class="px-3 py-4 text-right font-black tabular-nums text-emerald-300">
                    {{ formatCurrency(getColumnTotal(column.id)) }}
                  </td>
                  <td class="px-4 py-4 text-right font-black tabular-nums text-emerald-300">
                    {{ formatCurrency(total5) }}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section>
          <div class="flex items-center justify-between gap-3 mb-3">
            <h2 class="flex items-center gap-2 text-sm font-black text-rose-700 uppercase tracking-[0.18em]">
              <Calculator class="w-4 h-4" />
              {{ periodLabel }} - ບັນຊີ 6xx... (Expense Matrix)
            </h2>
            <span class="text-[11px] font-black text-rose-600 tabular-nums">{{ formatCurrency(total6) }}</span>
          </div>

          <div class="overflow-x-auto custom-scrollbar border border-slate-200 rounded-2xl shadow-sm">
            <table class="w-full text-left border-collapse min-w-[1100px] text-xs">
              <thead>
                <tr class="bg-rose-50/80 border-b border-rose-100">
                  <th class="px-4 py-4 text-center w-[60px]">ລ/ດ</th>
                  <th class="px-4 py-4 min-w-[220px]">ລາຍການ</th>
                  <th class="px-4 py-4 text-center w-[120px]">ເລກບັນຊີ</th>
                  <th v-for="column in cols6" :key="column.id" class="px-3 py-4 text-center min-w-[110px]">
                    <div class="font-black text-slate-700">{{ column.code }}</div>
                    <div class="text-[10px] text-slate-400 font-bold mt-1 truncate max-w-[110px] mx-auto">{{ getColumnName(column) }}</div>
                  </th>
                  <th class="px-4 py-4 text-right w-[140px]">ລວມ</th>
                  <th class="px-4 py-4 text-center w-[120px]">ໝາຍເຫດ</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-if="isLoading" v-for="index in 4" :key="`expense-loading-${index}`" class="animate-pulse">
                  <td :colspan="cols6.length + 5" class="p-5 bg-slate-50/50">&nbsp;</td>
                </tr>
                <tr v-else-if="rows.length === 0">
                  <td :colspan="cols6.length + 5" class="py-16 text-center text-slate-300">
                    <Landmark class="w-10 h-10 mx-auto mb-3" />
                    <p class="text-[11px] font-black uppercase tracking-widest italic">ບໍ່ມີຂໍ້ມູນໃນໄລຍະເວລານີ້</p>
                  </td>
                </tr>
                <tr v-for="(row, index) in rows" v-else :key="`expense-${row.id}-${row.code}`" class="hover:bg-rose-50/40 transition-colors">
                  <td class="px-4 py-4 text-center font-bold text-slate-500">{{ index + 1 }}</td>
                  <td class="px-4 py-4 font-black text-slate-800">{{ row.name }}</td>
                  <td class="px-4 py-4 text-center font-bold text-slate-500">{{ row.code }}</td>
                  <td v-for="column in cols6" :key="column.id" class="px-3 py-4 text-right font-black tabular-nums text-slate-600">
                    {{ formatCellAmount(getRawAmount(row, column.id)) }}
                  </td>
                  <td class="px-4 py-4 text-right font-black text-rose-700 tabular-nums">
                    {{ formatCellAmount(getRowTotal(row, cols6)) }}
                  </td>
                  <td class="px-4 py-4 text-center font-bold text-slate-400">-</td>
                </tr>
              </tbody>
              <tfoot v-if="rows.length > 0 && !isLoading" class="bg-slate-900 text-white">
                <tr>
                  <td colspan="3" class="px-4 py-4 text-right font-black uppercase tracking-widest">ລວມທັງໝົດ</td>
                  <td v-for="column in cols6" :key="column.id" class="px-3 py-4 text-right font-black tabular-nums text-rose-300">
                    {{ formatCurrency(getColumnTotal(column.id)) }}
                  </td>
                  <td class="px-4 py-4 text-right font-black tabular-nums text-rose-300">
                    {{ formatCurrency(total6) }}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </div>
    </div>

    <div class="p-5 bg-indigo-50 border border-indigo-100 rounded-2xl flex gap-4 items-start shadow-sm">
      <div class="p-2 bg-indigo-100 rounded-xl text-indigo-600 shadow-sm">
        <Layers class="w-5 h-5" />
      </div>
      <div>
        <h4 class="text-xs font-black text-indigo-800 uppercase tracking-widest mb-1">ໝາຍເຫດການອ່ານລາຍງານ</h4>
        <p class="text-[11px] text-indigo-600 font-bold leading-relaxed opacity-80 uppercase tracking-tight">
          ຕາຕະລາງນີ້ຈັບຄູ່ຂໍ້ມູນຈາກ Journal Entries: ເຄຣດິດບັນຊີສາງ 13xx ກັບ ເດບິດບັນຊີຕົ້ນທຶນ/ລາຍຈ່າຍ 5xx ແລະ 6xx ໃນໄລຍະເວລາທີ່ເລືອກ.
        </p>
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
  background: #e2e8f0;
  border-radius: 10px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #cbd5e1;
}
</style>
