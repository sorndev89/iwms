<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { 
  FileText, Warehouse, Download, Search, Box, Tag, 
  Calendar, ChevronDown, FileSpreadsheet, FileType,
  Filter, ArrowUpDown, Info
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import { exportToExcel } from '~/utils/export'
import { nextTick } from 'vue'
import { usePermission } from '~/composables/usePermission'
import { useFormatter } from '~/composables/useFormatter'

interface ReportItem {
  materialId: number
  materialCode: string
  materialName: string
  categoryId: number
  categoryName: string
  unitName: string
  avgCost: number
  beginningBalance: number
  inward: number
  outward: number
  closingBalance: number
}

interface GroupedRow extends Partial<ReportItem> {
  isHeader: boolean
  name?: string
  index?: number
}

definePageMeta({ 
  layout: 'default',
  permission: 'reports.inventory'
})

const api = useApiStore()
const { can } = usePermission()
const { formatNumber, formatCurrency } = useFormatter()
const isLoading = ref(false)
const warehouseId = ref('')
const search = ref('')
const warehouses = ref<any[]>([])

// Filters
const reportYear = ref(new Date().getFullYear())
const reportPeriod = ref('monthly') // monthly, quarterly, yearly
const reportMonth = ref(new Date().getMonth() + 1)
const reportQuarter = ref(1)

const items = ref<ReportItem[]>([])

const years = computed(() => {
  const current = new Date().getFullYear()
  return Array.from({ length: 5 }, (_, i) => current - i)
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

const getDateRange = () => {
  let start = ''
  let end = ''
  
  if (reportPeriod.value === 'monthly') {
    start = `${reportYear.value}-${String(reportMonth.value).padStart(2, '0')}-01`
    const lastDay = new Date(reportYear.value, reportMonth.value, 0).getDate()
    end = `${reportYear.value}-${String(reportMonth.value).padStart(2, '0')}-${lastDay}`
  } else if (reportPeriod.value === 'quarterly') {
    const startMonth = (reportQuarter.value - 1) * 3 + 1
    const endMonth = reportQuarter.value * 3
    start = `${reportYear.value}-${String(startMonth).padStart(2, '0')}-01`
    const lastDay = new Date(reportYear.value, endMonth, 0).getDate()
    end = `${reportYear.value}-${String(endMonth).padStart(2, '0')}-${lastDay}`
  } else {
    start = `${reportYear.value}-01-01`
    end = `${reportYear.value}-12-31`
  }
  
  return { startDate: start, endDate: end }
}

const fetchData = async () => {
  isLoading.value = true
  const { startDate, endDate } = getDateRange()
  try {
    const [summaryRes, warRes] = await Promise.all([
      api.get('/reports/inventory/summary', {
        startDate,
        endDate,
        warehouseId: warehouseId.value
      }),
      api.get('/warehouses', { limit: 100 })
    ])

    items.value = summaryRes.data || []
    warehouses.value = warRes.data?.data || warRes.data || []
  } catch (err) {
    // Error handled by store
  } finally {
    isLoading.value = false
  }
}

const filteredItems = computed(() => {
  if (!search.value) return items.value
  const s = search.value.toLowerCase()
  return items.value.filter(i => 
    i.materialName?.toLowerCase().includes(s) || 
    i.materialCode?.toLowerCase().includes(s)
  )
})

const groupedItems = computed(() => {
  const groups: GroupedRow[] = []
  let currentCategoryId: number | null = null
  let currentCategoryName: string | null = null
  let itemIndex = 1
  
  // Grouping logic with subtotals
  const itemsByCategory: Record<number, ReportItem[]> = {}
  const categoryNames: Record<number, string> = {}
  
  filteredItems.value.forEach(item => {
    const catId = item.categoryId || 0
    if (!itemsByCategory[catId]) {
      itemsByCategory[catId] = []
      categoryNames[catId] = item.categoryName || 'ໝວດໝູ່ທົ່ວໄປ (General)'
    }
    itemsByCategory[catId]!.push(item)
  })

  Object.entries(itemsByCategory).forEach(([catIdStr, catItems]) => {
    const catId = Number(catIdStr)
    const catName = categoryNames[catId] || 'Unknown'
    
    // Header
    groups.push({ isHeader: true, name: catName } as any)
    
    // Items
    catItems.forEach(item => {
      groups.push({ ...item, isHeader: false, index: itemIndex++ } as any)
    })
    
    // Subtotal Row
    const subBeg = catItems.reduce((acc, cur) => acc + Number(cur.beginningBalance), 0)
    const subIn = catItems.reduce((acc, cur) => acc + Number(cur.inward), 0)
    const subOut = catItems.reduce((acc, cur) => acc + Number(cur.outward), 0)
    const subClose = catItems.reduce((acc, cur) => acc + Number(cur.closingBalance), 0)
    const subVal = catItems.reduce((acc, cur) => acc + (Number(cur.closingBalance) * Number(cur.avgCost)), 0)
    
    groups.push({
      isHeader: false,
      isSubtotal: true,
      name: `ລວມ ${catName}`,
      beginningBalance: subBeg,
      inward: subIn,
      outward: subOut,
      closingBalance: subClose,
      totalValue: subVal // Custom field for subtotal
    } as any)
  })
  
  return groups
})

const reportTitle = computed(() => {
  const year = reportYear.value
  if (reportPeriod.value === 'monthly') {
    return `ບົດສະຫຼຸບເຄື່ອງໃນສາງປະຈຳເດືອນ ${reportMonth.value} ປີ ${year}`
  } else if (reportPeriod.value === 'quarterly') {
    return `ບົດສະຫຼຸບເຄື່ອງໃນສາງປະຈຳງວດ ${reportQuarter.value} ປີ ${year}`
  } else {
    return `ບົດສະຫຼຸບເຄື່ອງໃນສາງປະຈຳ ປີ ${year}`
  }
})

watch([warehouseId, reportYear, reportPeriod, reportMonth, reportQuarter], fetchData)
onMounted(fetchData)

const exportExcel = () => {
  const { startDate, endDate } = getDateRange()
  const year = reportYear.value
  const prevYear = year - 1
  
  let lastMonthOfPeriod = reportMonth.value
  if (reportPeriod.value === 'quarterly') {
    lastMonthOfPeriod = reportQuarter.value * 3
  } else if (reportPeriod.value === 'yearly') {
    lastMonthOfPeriod = 12
  }
  
  const lastMonthYear = `${String(lastMonthOfPeriod).padStart(2, '0')}.${String(year).slice(-2)}`
  
  const title = reportTitle.value

  // Build XML manually for maximum control over template matching
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Bottom"/>
   <Borders/>
   <Font ss:FontName="Phetsarath OT" ss:Size="11"/>
  </Style>
  <Style ss:ID="TitleCenter">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="12" ss:Bold="1"/>
  </Style>
  <Style ss:ID="TextLeft">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
  </Style>
  <Style ss:ID="TextRight">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
  </Style>
  <Style ss:ID="TableHeader">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1"/>
   <Interior ss:Color="#E5E7EB" ss:Pattern="Solid"/>
  </Style>
   <Style ss:ID="CategoryHeader">
    <Alignment ss:Vertical="Center"/>
    <Borders>
     <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/>
     <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"/>
     <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"/>
     <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"/>
    </Borders>
    <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1"/>
    <Interior ss:Color="#F9FAFB" ss:Pattern="Solid"/>
   </Style>
  <Style ss:ID="DataCell">
   <Alignment ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
  </Style>
  <Style ss:ID="NumberCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
   <NumberFormat ss:Format="#,##0"/>
  </Style>
  <Style ss:ID="TotalCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1"/>
   <Interior ss:Color="#F3F4F6" ss:Pattern="Solid"/>
   <NumberFormat ss:Format="#,##0"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Report">
  <Table ss:ExpandedColumnCount="10" x:FullColumns="1" x:FullRows="1" ss:DefaultRowHeight="18">
   <Column ss:Width="30"/>
   <Column ss:Width="250"/>
   <Column ss:Width="60"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Column ss:Width="100"/>
   <Column ss:Width="80"/>

   <!-- Official Header -->
   <Row><Cell ss:MergeAcross="9" ss:StyleID="TitleCenter"><Data ss:Type="String">ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ</Data></Cell></Row>
   <Row><Cell ss:MergeAcross="9" ss:StyleID="TitleCenter"><Data ss:Type="String">ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ</Data></Cell></Row>
   <Row ss:Index="5"></Row>
   <Row>
    <Cell ss:MergeAcross="4" ss:StyleID="TextLeft"><Data ss:Type="String">ລັດວິສາຫະກິດ ນ້ຳປະປາ</Data></Cell>
    <Cell ss:MergeAcross="4" ss:StyleID="TextRight"><Data ss:Type="String">ເລກທີ ........../ນປປ,ວຖ</Data></Cell>
   </Row>
   <Row><Cell ss:MergeAcross="9" ss:StyleID="TextLeft"><Data ss:Type="String">ຂະແໜງວັດຖຸ-ກົນຈັກ</Data></Cell></Row>
   <Row ss:Height="25"><Cell ss:MergeAcross="9" ss:StyleID="TitleCenter"><Data ss:Type="String">${title}</Data></Cell></Row>
   <Row ss:Index="10"></Row>

   <!-- Table Header -->
   <Row ss:Height="30">
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">ລ/ດ</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">ລາຍການເຄື່ອງ</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">ຫົວໜ່ວຍ</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">ຍອດເຫຼືອ ທ້າຍ ${prevYear}</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">ຮັບເຂົ້າປີ ${year}</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">ຈ່າຍໃນປີ ${year}</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">ຍອດເຫຼືອທ້າຍເດືອນ ${lastMonthYear}</Data></Cell>
    ${can('dashboard.valuation') ? `
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">ລາຄາຫົວໜ່ວຍ</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">ລວມເງິນ</Data></Cell>
    ` : ''}
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">ໝາຍເຫດ</Data></Cell>
   </Row>

   <!-- Data Rows -->
   ${groupedItems.value.map((item: any) => {
     if (item.isHeader) {
       return `
    <Row ss:Height="20">
     <Cell ss:StyleID="CategoryHeader"></Cell>
     <Cell ss:MergeAcross="8" ss:StyleID="CategoryHeader"><Data ss:Type="String">${item.name}</Data></Cell>
    </Row>`
     } else if (item.isSubtotal) {
       return `
    <Row ss:Height="20">
     <Cell ss:MergeAcross="2" ss:StyleID="TotalCell"><Data ss:Type="String">${item.name}</Data></Cell>
     <Cell ss:StyleID="TotalCell"><Data ss:Type="Number">${Number(item.beginningBalance)}</Data></Cell>
     <Cell ss:StyleID="TotalCell"><Data ss:Type="Number">${Number(item.inward)}</Data></Cell>
     <Cell ss:StyleID="TotalCell"><Data ss:Type="Number">${Number(item.outward)}</Data></Cell>
     <Cell ss:StyleID="TotalCell"><Data ss:Type="Number">${Number(item.closingBalance)}</Data></Cell>
     ${can('dashboard.valuation') ? `
     <Cell ss:StyleID="TotalCell"><Data ss:Type="String"></Data></Cell>
     <Cell ss:StyleID="TotalCell"><Data ss:Type="Number">${Number(item.totalValue)}</Data></Cell>
     ` : ''}
     <Cell ss:StyleID="TotalCell"><Data ss:Type="String"></Data></Cell>
    </Row>`
     } else {
       return `
    <Row>
     <Cell ss:StyleID="DataCell"><Data ss:Type="Number">${item.index}</Data></Cell>
     <Cell ss:StyleID="DataCell"><Data ss:Type="String">${item.materialName}</Data></Cell>
     <Cell ss:StyleID="DataCell"><Data ss:Type="String">${item.unitName}</Data></Cell>
     <Cell ss:StyleID="NumberCell"><Data ss:Type="Number">${Number(item.beginningBalance)}</Data></Cell>
     <Cell ss:StyleID="NumberCell"><Data ss:Type="Number">${Number(item.inward)}</Data></Cell>
     <Cell ss:StyleID="NumberCell"><Data ss:Type="Number">${Number(item.outward)}</Data></Cell>
     <Cell ss:StyleID="NumberCell"><Data ss:Type="Number">${Number(item.closingBalance)}</Data></Cell>
     ${can('dashboard.valuation') ? `
     <Cell ss:StyleID="NumberCell"><Data ss:Type="Number">${Number(item.avgCost)}</Data></Cell>
     <Cell ss:StyleID="NumberCell"><Data ss:Type="Number">${Number(item.closingBalance) * Number(item.avgCost)}</Data></Cell>
     ` : ''}
     <Cell ss:StyleID="DataCell"><Data ss:Type="String"></Data></Cell>
    </Row>`
     }
   }).join('')}

   <!-- Total Row -->
   <Row ss:Height="20">
    <Cell ss:MergeAcross="2" ss:StyleID="TotalCell"><Data ss:Type="String">ລວມທັງໝົດ</Data></Cell>
    <Cell ss:StyleID="TotalCell"><Data ss:Type="Number">${filteredItems.value.reduce((acc, cur) => acc + Number(cur.beginningBalance), 0)}</Data></Cell>
    <Cell ss:StyleID="TotalCell"><Data ss:Type="Number">${filteredItems.value.reduce((acc, cur) => acc + Number(cur.inward), 0)}</Data></Cell>
    <Cell ss:StyleID="TotalCell"><Data ss:Type="Number">${filteredItems.value.reduce((acc, cur) => acc + Number(cur.outward), 0)}</Data></Cell>
    <Cell ss:StyleID="TotalCell"><Data ss:Type="Number">${filteredItems.value.reduce((acc, cur) => acc + Number(cur.closingBalance), 0)}</Data></Cell>
    ${can('dashboard.valuation') ? `
    <Cell ss:StyleID="TotalCell"><Data ss:Type="String"></Data></Cell>
    <Cell ss:StyleID="TotalCell"><Data ss:Type="Number">${filteredItems.value.reduce((acc, cur) => acc + (Number(cur.closingBalance) * Number(cur.avgCost)), 0)}</Data></Cell>
    ` : ''}
    <Cell ss:StyleID="TotalCell"><Data ss:Type="String"></Data></Cell>
   </Row>

   <Row ss:Index="${groupedItems.value.length + 15}"></Row>
   <!-- Signatures -->
   <Row ss:Height="25">
    <Cell ss:MergeAcross="1" ss:StyleID="TitleCenter"><Data ss:Type="String">ອຳນວຍການ</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="TitleCenter"><Data ss:Type="String">ຫົວໜ້າ ຂະແໜງວັດຖຸ-ກົນຈັກ</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="TitleCenter"><Data ss:Type="String">ບັນຊີວັດຖຸ</Data></Cell>
    <Cell ss:MergeAcross="2" ss:StyleID="TitleCenter"><Data ss:Type="String">ນາຍສາງ</Data></Cell>
   </Row>
  </Table>
 </Worksheet>
</Workbook>`

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `inventory_summary_${year}.xls`
  link.click()
}

const reportContent = ref<HTMLElement | null>(null)
const isGeneratingPdf = ref(false)
const toast = useToastStore()

const getReportHtml = () => {
  const { startDate, endDate } = getDateRange()
  const year = reportYear.value
  
  // Use the discovered logo or a placeholder if not found
  const logoUrl = '/uploads/logos/logo-1778404064983-366975482.png'
  
  // Professional HTML Template with Inline Styles
  let html = `
    <div style="font-family: 'Phetsarath OT', Arial, sans-serif; padding: 10mm; background: white; color: #000;">
      <!-- Header Section -->
      <table style="width: 100%; margin-bottom: 20px;">
        <tr>
          <td style="width: 20%; vertical-align: top;">
            <img src="${logoUrl}" style="height: 60px; object-fit: contain;" />
          </td>
          <td style="width: 60%; text-align: center;">
            <h2 style="font-size: 14px; font-weight: bold; margin: 0; text-transform: uppercase;">ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ</h2>
            <h3 style="font-size: 12px; font-weight: bold; margin: 5px 0; text-transform: uppercase;">ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ</h3>
            <div style="margin-top: 15px;">
              <h1 style="font-size: 16px; font-weight: bold; margin: 0;">${reportTitle.value}</h1>
              <p style="font-size: 11px; color: #444; margin: 5px 0;">ໄລຍະເວລາ: ${startDate} ຫາ ${endDate}</p>
            </div>
          </td>
          <td style="width: 20%; text-align: right; vertical-align: top; font-size: 10px;">
            <p style="margin: 0;">ເລກທີ: ........../ນປປ.ວຖ</p>
            <p style="margin: 5px 0 0 0;">ວັນທີ: ${new Date().toLocaleDateString('lo-LA')}</p>
          </td>
        </tr>
      </table>

      <table style="width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 30px;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="border: 1px solid #000; padding: 8px; text-align: center;">#</th>
            <th style="border: 1px solid #000; padding: 8px; text-align: left;">ລະຫັດສິນຄ້າ</th>
            <th style="border: 1px solid #000; padding: 8px; text-align: left;">ຊື່ສິນຄ້າ</th>
            <th style="border: 1px solid #000; padding: 8px; text-align: center;">ຫົວໜ່ວຍ</th>
            <th style="border: 1px solid #000; padding: 8px; text-align: right;">ຍົກມາ</th>
            <th style="border: 1px solid #000; padding: 8px; text-align: right;">ຮັບເຂົ້າ</th>
            <th style="border: 1px solid #000; padding: 8px; text-align: right;">ຈ່າຍອອກ</th>
            <th style="border: 1px solid #000; padding: 8px; text-align: right;">ຄົງເຫຼືອ</th>
            ${can('dashboard.valuation') ? '<th style="border: 1px solid #000; padding: 8px; text-align: right;">ມູນຄ່າລວມ</th>' : ''}
          </tr>
        </thead>
        <tbody>
          ${groupedItems.value.map((item: any) => {
            if (item.isHeader) {
              return `
                <tr style="background-color: #f8fafc; font-weight: bold;">
                  <td style="border: 1px solid #000; padding: 6px;"></td>
                  <td colspan="2" style="border: 1px solid #000; padding: 6px; text-transform: uppercase;">${item.name}</td>
                  <td colspan="6" style="border: 1px solid #000; padding: 6px;"></td>
                </tr>
              `
            } else if (item.isSubtotal) {
              return `
                <tr style="background-color: #f1f5f9; font-weight: bold;">
                  <td colspan="4" style="border: 1px solid #000; padding: 6px; text-align: right;">${item.name}</td>
                  <td style="border: 1px solid #000; padding: 6px; text-align: right;">${formatNumber(item.beginningBalance)}</td>
                  <td style="border: 1px solid #000; padding: 6px; text-align: right;">${formatNumber(item.inward)}</td>
                  <td style="border: 1px solid #000; padding: 6px; text-align: right;">${formatNumber(item.outward)}</td>
                  <td style="border: 1px solid #000; padding: 6px; text-align: right;">${formatNumber(item.closingBalance)}</td>
                  ${can('dashboard.valuation') ? `<td style="border: 1px solid #000; padding: 6px; text-align: right;">${formatCurrency(item.totalValue)}</td>` : ''}
                </tr>
              `
            } else {
              return `
                <tr>
                  <td style="border: 1px solid #000; padding: 6px; text-align: center;">${item.index}</td>
                  <td style="border: 1px solid #000; padding: 6px;">${item.materialCode}</td>
                  <td style="border: 1px solid #000; padding: 6px;">${item.materialName}</td>
                  <td style="border: 1px solid #000; padding: 6px; text-align: center;">${item.unitName}</td>
                  <td style="border: 1px solid #000; padding: 6px; text-align: right;">${formatNumber(item.beginningBalance)}</td>
                  <td style="border: 1px solid #000; padding: 6px; text-align: right;">${formatNumber(item.inward)}</td>
                  <td style="border: 1px solid #000; padding: 6px; text-align: right;">${formatNumber(item.outward)}</td>
                  <td style="border: 1px solid #000; padding: 6px; text-align: right; font-weight: bold;">${formatNumber(item.closingBalance)}</td>
                  ${can('dashboard.valuation') ? `<td style="border: 1px solid #000; padding: 6px; text-align: right;">${formatCurrency(Number(item.closingBalance) * Number(item.avgCost))}</td>` : ''}
                </tr>
              `
            }
          }).join('')}
        </tbody>
        <tfoot style="background-color: #f1f5f9; font-weight: bold;">
          <tr>
            <td colspan="4" style="border: 1px solid #000; padding: 8px; text-align: right;">ລວມທັງໝົດ (Total Summary)</td>
            <td style="border: 1px solid #000; padding: 8px; text-align: right;">${formatNumber(filteredItems.value.reduce((acc, cur) => acc + Number(cur.beginningBalance), 0))}</td>
            <td style="border: 1px solid #000; padding: 8px; text-align: right;">${formatNumber(filteredItems.value.reduce((acc, cur) => acc + Number(cur.inward), 0))}</td>
            <td style="border: 1px solid #000; padding: 8px; text-align: right;">${formatNumber(filteredItems.value.reduce((acc, cur) => acc + Number(cur.outward), 0))}</td>
            <td style="border: 1px solid #000; padding: 8px; text-align: right;">${formatNumber(filteredItems.value.reduce((acc, cur) => acc + Number(cur.closingBalance), 0))}</td>
            ${can('dashboard.valuation') ? `<td style="border: 1px solid #000; padding: 8px; text-align: right;">${formatCurrency(filteredItems.value.reduce((acc, cur) => acc + (Number(cur.closingBalance) * Number(cur.avgCost)), 0))}</td>` : ''}
          </tr>
        </tfoot>
      </table>

      <div style="display: table; width: 100%; margin-top: 50px; text-align: center; font-size: 11px;">
        <div style="display: table-cell; width: 25%; vertical-align: top;">
          <p style="font-weight: bold; margin-bottom: 50px;">ນາຍສາງ</p>
          <p>...................................</p>
        </div>
        <div style="display: table-cell; width: 25%; vertical-align: top;">
          <p style="font-weight: bold; margin-bottom: 50px;">ບັນຊີວັດຖຸ</p>
          <p>...................................</p>
        </div>
        <div style="display: table-cell; width: 25%; vertical-align: top;">
          <p style="font-weight: bold; margin-bottom: 50px;">ຫົວໜ້າ ຂະແໜງວັດຖຸ-ກົນຈັກ</p>
          <p>...................................</p>
        </div>
        <div style="display: table-cell; width: 25%; vertical-align: top;">
          <p style="font-weight: bold; margin-bottom: 50px;">ອຳນວຍການ</p>
          <p>...................................</p>
        </div>
      </div>
    </div>
  `
  return html
}

const downloadPdf = async () => {
  if (isGeneratingPdf.value) return
  isGeneratingPdf.value = true
  toast.info('ກຳລັງກຽມຂໍ້ມູນ PDF...')
  
  // Brute force fix for Tailwind 4 oklab/oklch errors
  const head = document.head
  const styles = Array.from(head.querySelectorAll('style, link[rel="stylesheet"]'))
  
  try {
    // Temporarily remove stylesheets to prevent html2canvas parsing errors
    styles.forEach(s => s.remove())

    const html2pdfModule = await import('html2pdf.js')
    const html2pdf = html2pdfModule.default || html2pdfModule
    
    const elementHtml = getReportHtml()

    const opt = {
      margin: 0,
      filename: `inventory_summary_${reportYear.value}_${new Date().getTime()}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { 
        scale: 2, 
        useCORS: true, 
        letterRendering: true,
        logging: false,
        allowTaint: false
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' as const }
    }

    await html2pdf().set(opt).from(elementHtml).save()
    toast.success('ດາວໂຫຼດ PDF ສຳເລັດ')
  } catch (err: any) {
    console.error('PDF Export Error:', err)
    toast.error(err.message || 'ບໍ່ສາມາດສົ່ງອອກ PDF ໄດ້')
  } finally {
    // Restore stylesheets
    styles.forEach(s => head.appendChild(s))
    isGeneratingPdf.value = false
  }
}

const printPdf = () => {
  window.print()
}
</script>

<template>
  <div ref="reportContent" :class="{ 'is-pdf-exporting': isGeneratingPdf }" class="space-y-6 font-lao print:space-y-0">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1 print:hidden">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <FileText class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ລາຍງານສັງລວມເຄື່ອງໃນສາງ (Inventory Summary)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">Inventory Movement & Balance Summary Report</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button 
          @click="downloadPdf"
          :disabled="isGeneratingPdf"
          class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-black transition-all active:scale-95 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] group disabled:opacity-50"
        >
          <FileType v-if="!isGeneratingPdf" class="w-3.5 h-3.5 opacity-60 group-hover:scale-110 transition-transform" />
          <div v-else class="w-3.5 h-3.5 border-2 border-slate-200 border-t-blue-500 rounded-full animate-spin"></div>
          {{ isGeneratingPdf ? 'ກຳລັງສ້າງ PDF...' : 'DOWNLOAD PDF' }}
        </button>
        <button 
          @click="exportExcel" 
          class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-black transition-all active:scale-95 bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm hover:shadow-md text-[11px] group"
        >
          <FileSpreadsheet class="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
          ສົ່ງອອກ EXCEL
        </button>
      </div>
    </div>

    <!-- Filter Bar (Hide on Print) -->
    <div class="card p-4 flex flex-wrap items-center gap-6 print:hidden mb-6">
      <!-- Period Type -->
      <div class="flex flex-col gap-1.5">
        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
          <Filter class="w-3 h-3" /> ປະເພດລາຍງານ
        </label>
        <div class="flex bg-slate-100 p-1 rounded-xl">
          <button 
            v-for="p in ['monthly', 'quarterly', 'yearly']" 
            :key="p"
            @click="reportPeriod = p"
            :class="[
              'px-4 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all',
              reportPeriod === p ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            ]"
          >
            {{ p === 'monthly' ? 'ເດືອນ' : p === 'quarterly' ? 'ງວດ' : 'ປີ' }}
          </button>
        </div>
      </div>

      <!-- Year Selector -->
      <div class="flex flex-col gap-1.5">
        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest">ປີ</label>
        <select v-model="reportYear" class="text-[11px] font-bold bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl outline-none focus:border-blue-500">
          <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
        </select>
      </div>

      <!-- Month Selector -->
      <div v-if="reportPeriod === 'monthly'" class="flex flex-col gap-1.5 animate-in fade-in slide-in-from-left-2">
        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest">ເດືອນ</label>
        <select v-model="reportMonth" class="text-[11px] font-bold bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl outline-none focus:border-blue-500">
          <option v-for="m in months" :key="m.value" :value="m.value">{{ m.label }}</option>
        </select>
      </div>

      <!-- Quarter Selector -->
      <div v-if="reportPeriod === 'quarterly'" class="flex flex-col gap-1.5 animate-in fade-in slide-in-from-left-2">
        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest">ງວດ</label>
        <select v-model="reportQuarter" class="text-[11px] font-bold bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl outline-none focus:border-blue-500">
          <option v-for="q in quarters" :key="q.value" :value="q.value">{{ q.label }}</option>
        </select>
      </div>

      <!-- Warehouse -->
      <div class="flex flex-col gap-1.5">
        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
          <Warehouse class="w-3 h-3" /> ສາງ
        </label>
        <select v-model="warehouseId" class="text-[11px] font-bold bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl outline-none focus:border-blue-500 min-w-[150px]">
          <option value="">ທຸກສາງ</option>
          <option v-for="w in warehouses" :key="w.id" :value="w.id">{{ w.name }}</option>
        </select>
      </div>

      <!-- Search -->
      <div class="flex flex-col gap-1.5 ml-auto">
        <label class="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
          <Search class="w-3 h-3" /> ຄົ້ນຫາ
        </label>
        <div class="relative">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
          <input 
            v-model="search"
            type="text" 
            placeholder="ລະຫັດ ຫຼື ຊື່ສິນຄ້າ..." 
            class="pl-8 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none focus:border-blue-500 w-[200px]"
          />
        </div>
      </div>
    </div>

    <!-- Report Table Container -->
    <div class="table-container transition-all hover:shadow-md hover:shadow-gray-100/50">
      <!-- Print Header (Visible only on print) -->
      <div class="hidden print:block p-8 text-center space-y-2">
         <h2 class="text-lg font-black uppercase">ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ</h2>
         <h3 class="text-md font-bold uppercase">ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ</h3>
          <div class="py-4">
            <h1 class="text-xl font-black uppercase tracking-tight">{{ reportTitle }}</h1>
            <p class="text-sm">
               ໄລຍະເວລາ: {{ getDateRange().startDate }} ຫາ {{ getDateRange().endDate }}
            </p>
         </div>
      </div>

      <div class="overflow-x-auto flex-grow">
        <table class="w-full text-xs border-collapse">
          <thead>
            <tr class="bg-slate-50/50 border-b border-slate-200">
              <th class="w-12 py-4 px-4 text-center border-r border-slate-100 font-black text-slate-400 uppercase tracking-widest text-[9px]">#</th>
              <th class="py-4 px-4 text-left border-r border-slate-100 font-black text-slate-400 uppercase tracking-widest text-[9px]">ລະຫັດສິນຄ້າ</th>
              <th class="py-4 px-4 text-left border-r border-slate-100 font-black text-slate-400 uppercase tracking-widest text-[9px]">ຊື່ສິນຄ້າ</th>
              <th class="py-4 px-4 text-center border-r border-slate-100 font-black text-slate-400 uppercase tracking-widest text-[9px]">ຫົວໜ່ວຍ</th>
              <th class="py-4 px-4 text-right border-r border-slate-100 font-black text-blue-600 uppercase tracking-widest text-[9px] bg-blue-50/30">ຍົກມາ</th>
              <th class="py-4 px-4 text-right border-r border-slate-100 font-black text-emerald-600 uppercase tracking-widest text-[9px] bg-emerald-50/30">ຮັບເຂົ້າ</th>
              <th class="py-4 px-4 text-right border-r border-slate-100 font-black text-rose-600 uppercase tracking-widest text-[9px] bg-rose-50/30">ຈ່າຍອອກ</th>
              <th class="py-4 px-4 text-right border-r border-slate-100 font-black text-slate-900 uppercase tracking-widest text-[9px] bg-slate-50">ຄົງເຫຼືອ</th>
              <th v-if="can('dashboard.valuation')" class="py-4 px-4 text-right font-black text-blue-800 uppercase tracking-widest text-[9px] bg-blue-50/20">ມູນຄ່າລວມ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <template v-for="(item, idx) in groupedItems" :key="idx">
              <!-- Category Header Row -->
              <tr v-if="item.isHeader" class="bg-slate-50 font-black text-slate-800">
                <td class="py-3 px-4 border-r border-slate-100"></td>
                <td colspan="2" class="py-3 px-4 border-r border-slate-100 uppercase tracking-tight text-[10px]">{{ item.name }}</td>
                <td colspan="7" class="py-3 px-4"></td>
              </tr>
              
              <!-- Subtotal Row -->
              <tr v-else-if="(item as any).isSubtotal" class="bg-slate-50/50 font-black text-slate-900 border-b border-slate-200">
                <td colspan="4" class="py-3 px-4 text-right border-r border-slate-100 text-[10px] uppercase tracking-widest text-slate-500 italic">{{ item.name }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-blue-600 border-r border-slate-50">{{ formatNumber(item.beginningBalance) }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-emerald-600 border-r border-slate-50">{{ formatNumber(item.inward) }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-rose-600 border-r border-slate-50">{{ formatNumber(item.outward) }}</td>
                <td class="py-3 px-4 text-right tabular-nums text-slate-900 border-r border-slate-50">{{ formatNumber(item.closingBalance) }}</td>
                <td v-if="can('dashboard.valuation')" class="py-3 px-4 text-right tabular-nums text-blue-800">
                  {{ formatCurrency((item as any).totalValue) }}
                </td>
              </tr>

              <!-- Data Row -->
              <tr v-else class="hover:bg-slate-50/50 transition-colors group">
                <td class="py-3 px-4 text-center text-[11px] font-bold text-slate-400 border-r border-slate-50 font-mono">{{ item.index }}</td>
                <td class="py-3 px-4 font-bold text-slate-700 border-r border-slate-50">{{ item.materialCode }}</td>
                <td class="py-3 px-4 font-bold text-slate-900 border-r border-slate-50">{{ item.materialName }}</td>
                <td class="py-3 px-4 text-center font-bold text-slate-500 border-r border-slate-50">{{ item.unitName }}</td>
                <td class="py-3 px-4 text-right font-black tabular-nums text-blue-600 border-r border-slate-50">{{ formatNumber(item.beginningBalance) }}</td>
                <td class="py-3 px-4 text-right font-black tabular-nums text-emerald-600 border-r border-slate-50">{{ formatNumber(item.inward) }}</td>
                <td class="py-3 px-4 text-right font-black tabular-nums text-rose-600 border-r border-slate-50">{{ formatNumber(item.outward) }}</td>
                <td class="py-3 px-4 text-right font-black tabular-nums text-slate-900 border-r border-slate-50 bg-slate-50/30">{{ formatNumber(item.closingBalance) }}</td>
                <td v-if="can('dashboard.valuation')" class="py-3 px-4 text-right font-black tabular-nums text-blue-800 bg-blue-50/10">
                  {{ formatCurrency(Number(item.closingBalance) * Number(item.avgCost || 0)) }}
                </td>
              </tr>
            </template>
            
            <tr v-if="groupedItems.length === 0" class="h-64">
              <td colspan="9" class="text-center">
                <div class="flex flex-col items-center justify-center opacity-20">
                  <Box class="w-12 h-12 mb-2" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic">No inventory movement found</p>
                </div>
              </td>
            </tr>
          </tbody>
          <tfoot v-if="filteredItems.length > 0" class="bg-slate-50/80 font-black border-t-2 border-slate-200">
             <tr>
                <td colspan="4" class="py-4 px-6 text-right uppercase tracking-widest text-[10px] text-slate-400">Total Summary</td>
                <td class="py-4 px-4 text-right tabular-nums text-blue-600 border-r border-slate-200">
                   {{ formatNumber(filteredItems.reduce((acc, cur) => acc + Number(cur.beginningBalance), 0)) }}
                </td>
                <td class="py-4 px-4 text-right tabular-nums text-emerald-600 border-r border-slate-200">
                   {{ formatNumber(filteredItems.reduce((acc, cur) => acc + Number(cur.inward), 0)) }}
                </td>
                <td class="py-4 px-4 text-right tabular-nums text-rose-600 border-r border-slate-200">
                   {{ formatNumber(filteredItems.reduce((acc, cur) => acc + Number(cur.outward), 0)) }}
                </td>
                <td class="py-4 px-4 text-right tabular-nums text-slate-900 border-r border-slate-200">
                   {{ formatNumber(filteredItems.reduce((acc, cur) => acc + Number(cur.closingBalance), 0)) }}
                </td>
                <td v-if="can('dashboard.valuation')" class="py-4 px-4 text-right tabular-nums text-blue-800">
                   {{ formatCurrency(filteredItems.reduce((acc, cur) => acc + (Number(cur.closingBalance) * Number(cur.avgCost)), 0)) }}
                </td>
             </tr>
          </tfoot>
        </table>
      </div>

      <!-- Footer Info -->
      <div class="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between print:hidden">
        <div class="flex items-center gap-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic opacity-60">
          <div class="flex items-center gap-1.5">
            <div class="w-2 h-2 rounded-full bg-blue-500"></div> Beginning Balance
          </div>
          <div class="flex items-center gap-1.5">
            <div class="w-2 h-2 rounded-full bg-emerald-500"></div> Receipts (In)
          </div>
          <div class="flex items-center gap-1.5">
            <div class="w-2 h-2 rounded-full bg-rose-500"></div> Issues (Out)
          </div>
        </div>
        <div class="text-[10px] font-black text-slate-500 flex items-center gap-2">
           <Info class="w-3 h-3 text-blue-500" />
           AUTO-CALCULATED FROM TRANSACTION LOGS
        </div>
      </div>
    </div>
    
    <!-- Signatures (Visible on print only) -->
    <div class="hidden print:grid grid-cols-4 gap-4 mt-12 px-2 text-center text-[10px] font-bold">
       <div class="space-y-12">
          <p>ອຳນວຍການ</p>
          <p class="pt-8">...................................</p>
       </div>
       <div class="space-y-12">
          <p>ຫົວໜ້າ ຂະແໜງວັດຖຸ-ກົນຈັກ</p>
          <p class="pt-8">...................................</p>
       </div>
       <div class="space-y-12">
          <p>ບັນຊີວັດຖຸ</p>
          <p class="pt-8">...................................</p>
       </div>
       <div class="space-y-12">
          <p>ນາຍສາງ</p>
          <p class="pt-8">...................................</p>
       </div>
    </div>
  </div>
</template>

<style scoped>
@media print {
  @page {
    size: A4 landscape;
    margin: 10mm;
  }
  .table-container {
    border: none !important;
    box-shadow: none !important;
  }
  th, td {
    border: 1px solid #000 !important;
  }
  .bg-slate-50, .bg-blue-50, .bg-emerald-50, .bg-rose-50 {
    background-color: transparent !important;
  }
  .text-blue-600, .text-emerald-600, .text-rose-600, .text-blue-800 {
    color: #000 !important;
  }
}

/* PDF Export Styles (Fix for oklch unsupported error in html2canvas) */
.is-pdf-exporting .print\:hidden {
  display: none !important;
}
.is-pdf-exporting .print\:block {
  display: block !important;
}
.is-pdf-exporting .print\:grid {
  display: grid !important;
}
.is-pdf-exporting {
  background: #ffffff !important;
  color: #000000 !important;
  padding: 15mm;
}

/* Force Hex colors for PDF capture to avoid oklch errors */
.is-pdf-exporting .bg-blue-500 { background-color: #3b82f6 !important; }
.is-pdf-exporting .bg-emerald-600 { background-color: #059669 !important; }
.is-pdf-exporting .bg-slate-50 { background-color: #f8fafc !important; }
.is-pdf-exporting .bg-blue-50\/30 { background-color: rgba(239, 246, 255, 0.3) !important; }
.is-pdf-exporting .bg-emerald-50\/30 { background-color: rgba(236, 253, 245, 0.3) !important; }
.is-pdf-exporting .bg-rose-50\/30 { background-color: rgba(255, 241, 242, 0.3) !important; }
.is-pdf-exporting .bg-blue-50\/20 { background-color: rgba(239, 246, 255, 0.2) !important; }
.is-pdf-exporting .bg-blue-50\/10 { background-color: rgba(239, 246, 255, 0.1) !important; }

.is-pdf-exporting .text-slate-900 { color: #0f172a !important; }
.is-pdf-exporting .text-slate-500 { color: #64748b !important; }
.is-pdf-exporting .text-slate-400 { color: #94a3b8 !important; }
.is-pdf-exporting .text-blue-600 { color: #2563eb !important; }
.is-pdf-exporting .text-emerald-600 { color: #059669 !important; }
.is-pdf-exporting .text-rose-600 { color: #e11d48 !important; }
.is-pdf-exporting .text-blue-800 { color: #1e40af !important; }

.is-pdf-exporting .border-slate-200 { border-color: #e2e8f0 !important; }
.is-pdf-exporting .border-slate-100 { border-color: #f1f5f9 !important; }
.is-pdf-exporting .divide-slate-100 > * + * { border-color: #f1f5f9 !important; }

/* Ensure table displays correctly */
.is-pdf-exporting table {
  border-collapse: collapse !important;
  width: 100% !important;
}
.is-pdf-exporting th, .is-pdf-exporting td {
  border: 1px solid #e2e8f0 !important;
}
</style>
