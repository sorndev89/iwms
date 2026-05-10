/**
 * Universal Data Exporter for WMS Reports
 * Generates professional Excel-compatible XML format (.xls)
 * With advanced "New Format" layout (Company Header, Metadata, and Totals)
 */

export const exportToExcel = (data: any[], filename: string, options?: { title?: string, subtitle?: string }) => {
  if (!data || data.length === 0) {
    alert('ບໍ່ມີຂໍ້ມູນທີ່ຈະສົ່ງອອກ (No data to export)')
    return
  }

  const headers = Object.keys(data[0])
  const dateStr = new Date().toLocaleDateString('lo-LA')
  const timeStr = new Date().toLocaleTimeString('lo-LA')
  
  // Create Excel XML Structure with Modern Styling
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
  <Author>WMS News Nampapa</Author>
  <LastAuthor>WMS System</LastAuthor>
  <Created>${new Date().toISOString()}</Created>
 </DocumentProperties>
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Bottom"/>
   <Borders/>
   <Font ss:FontName="Phetsarath OT" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>
   <Interior/>
   <NumberFormat/>
   <Protection/>
  </Style>
  <!-- Main Title Style -->
  <Style ss:ID="Title">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="18" ss:Color="#0046CC" ss:Bold="1"/>
  </Style>
  <!-- Subtitle / Meta Style -->
  <Style ss:ID="Subtitle">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Color="#666666" ss:Bold="0"/>
  </Style>
  <!-- Table Header Style -->
  <Style ss:ID="Header">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FFFFFF"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FFFFFF"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FFFFFF"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FFFFFF"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="11" ss:Color="#FFFFFF" ss:Bold="1"/>
   <Interior ss:Color="#0046CC" ss:Pattern="Solid"/>
  </Style>
  <!-- Data Row Style -->
  <Style ss:ID="DataCell">
   <Alignment ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
  </Style>
  <!-- Number Style -->
  <Style ss:ID="NumberCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10"/>
   <NumberFormat ss:Format="#,##0.00"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Report">
  <Table ss:ExpandedColumnCount="${headers.length + 2}" x:FullColumns="1" x:FullRows="1" ss:DefaultRowHeight="20">
   <!-- Column Widths -->
   ${headers.map(() => `<Column ss:AutoFitWidth="0" ss:Width="120"/>`).join('\n')}

   <!-- 1. Header Area: Company Info & Title -->
   <Row ss:Height="40">
    <Cell ss:MergeAcross="${headers.length - 1}" ss:StyleID="Title">
      <Data ss:Type="String">${options?.title || 'ລາຍງານລະບົບ WMS'}</Data>
    </Cell>
   </Row>
   <Row ss:Height="20">
    <Cell ss:MergeAcross="${headers.length - 1}" ss:StyleID="Subtitle">
      <Data ss:Type="String">ຈັດພິມເມື່ອ: ${dateStr} ${timeStr} | ${options?.subtitle || 'ທຸກລາຍການ'}</Data>
    </Cell>
   </Row>
   <Row ss:Height="10"></Row> <!-- Spacer -->

   <!-- 2. Table Headers -->
   <Row ss:Height="25" ss:AutoFitHeight="0">
    ${headers.map(h => `<Cell ss:StyleID="Header"><Data ss:Type="String">${h}</Data></Cell>`).join('')}
   </Row>

   <!-- 3. Data Rows -->
   ${data.map(row => `
    <Row ss:AutoFitHeight="1">
      ${headers.map(h => {
        const val = row[h]
        const isNum = typeof val === 'number'
        const type = isNum ? 'Number' : 'String'
        const style = isNum ? 'NumberCell' : 'DataCell'
        const escapedVal = ('' + (val ?? '')).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
        return `<Cell ss:StyleID="${style}"><Data ss:Type="${type}">${escapedVal}</Data></Cell>`
      }).join('')}
    </Row>
   `).join('')}
   
   <Row ss:Height="20"></Row> <!-- Spacer bottom -->

   <!-- 4. Footer / Signatures Area -->
   <Row ss:Height="25">
     <Cell ss:MergeAcross="${Math.floor(headers.length / 2) - 1}" ss:StyleID="Subtitle">
       <Data ss:Type="String">ພະແນກສາງ (Warehouse Dept)</Data>
     </Cell>
     <Cell ss:MergeAcross="${headers.length - Math.floor(headers.length / 2) - 1}" ss:StyleID="Subtitle">
       <Data ss:Type="String">ຜູ້ຈັດການສາງ (Warehouse Manager)</Data>
     </Cell>
   </Row>
   <Row ss:Height="40"></Row> <!-- Space for Signature -->
   <Row ss:Height="25">
     <Cell ss:MergeAcross="${Math.floor(headers.length / 2) - 1}" ss:StyleID="Subtitle">
       <Data ss:Type="String">_________________________</Data>
     </Cell>
     <Cell ss:MergeAcross="${headers.length - Math.floor(headers.length / 2) - 1}" ss:StyleID="Subtitle">
       <Data ss:Type="String">_________________________</Data>
     </Cell>
   </Row>

  </Table>
 </Worksheet>
</Workbook>`

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${filename}_${new Date().getTime()}.xls`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Enhanced mapper for reports with Metadata support
 */
export const exportReport = (
  data: any[], 
  filename: string, 
  columns: { key: string, label: string, transform?: (val: any, row: any) => any }[],
  options?: { title?: string, subtitle?: string }
) => {
  const mappedData = data.map(row => {
    const newRow: any = {}
    columns.forEach(col => {
      const value = col.key.split('.').reduce((obj, key) => obj?.[key], row)
      newRow[col.label] = col.transform ? col.transform(value, row) : value
    })
    return newRow
  })

  exportToExcel(mappedData, filename, options)
}
