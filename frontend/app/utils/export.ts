/**
 * Universal Data Exporter for WMS Reports
 * Generates professional Excel-compatible XML format (.xls)
 * With advanced "New Format" layout (Company Header, Metadata, and Totals)
 */

/**
 * Helper to generate a single Worksheet XML string
 */
const generateWorksheetXml = (data: any[], name: string, options?: { title?: string, subtitle?: string, footer?: any[] }) => {
  if (!data || data.length === 0) return '';
  
  const config = useConfigStore();
  const dateFormat = config.settings.dateFormat || 'dd/mm/yyyy';
  const timeFormat = config.settings.timeFormat || 'HH:mm';

  const formatDate = (date: Date) => {
    let day = String(date.getDate()).padStart(2, '0');
    let month = String(date.getMonth() + 1).padStart(2, '0');
    let year = date.getFullYear();
    return dateFormat.replace('dd', day).replace('mm', month).replace('yyyy', String(year));
  };

  const formatTime = (date: Date) => {
    let hours = String(date.getHours()).padStart(2, '0');
    let minutes = String(date.getMinutes()).padStart(2, '0');
    return timeFormat.replace('HH', hours).replace('mm', minutes);
  };

  const headers = Object.keys(data[0]);
  const dateStr = formatDate(new Date());
  const timeStr = formatTime(new Date());

  return `
 <Worksheet ss:Name="${name.replace(/[\\/?*\[\]]/g, '')}">
  <Table ss:ExpandedColumnCount="${headers.length + 2}" x:FullColumns="1" x:FullRows="1" ss:DefaultRowHeight="20">
   ${headers.map(() => `<Column ss:AutoFitWidth="0" ss:Width="120"/>`).join('\n')}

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
   <Row ss:Height="10"></Row>

   <Row ss:Height="25" ss:AutoFitHeight="0">
    ${headers.map(h => `<Cell ss:StyleID="Header"><Data ss:Type="String">${h}</Data></Cell>`).join('')}
   </Row>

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
   
   ${options?.footer ? `
   <Row ss:Height="25">
     ${options.footer.map((val, idx) => {
       const isNum = typeof val === 'number'
       const type = isNum ? 'Number' : 'String'
       const style = 'TotalCell'
       const escapedVal = ('' + (val ?? '')).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
       return `<Cell ss:StyleID="${style}"><Data ss:Type="${type}">${escapedVal}</Data></Cell>`
     }).join('')}
   </Row>
   ` : ''}

   <Row ss:Height="20"></Row>

   <Row ss:Height="25">
     <Cell ss:MergeAcross="${Math.floor(headers.length / 2) - 1}" ss:StyleID="Subtitle">
       <Data ss:Type="String">ພະແນກສາງ (Warehouse Dept)</Data>
     </Cell>
     <Cell ss:MergeAcross="${headers.length - Math.floor(headers.length / 2) - 1}" ss:StyleID="Subtitle">
       <Data ss:Type="String">ຜູ້ຈັດການສາງ (Warehouse Manager)</Data>
     </Cell>
   </Row>
   <Row ss:Height="40"></Row>
   <Row ss:Height="25">
     <Cell ss:MergeAcross="${Math.floor(headers.length / 2) - 1}" ss:StyleID="Subtitle">
       <Data ss:Type="String">_________________________</Data>
     </Cell>
     <Cell ss:MergeAcross="${headers.length - Math.floor(headers.length / 2) - 1}" ss:StyleID="Subtitle">
       <Data ss:Type="String">_________________________</Data>
     </Cell>
   </Row>
  </Table>
 </Worksheet>`;
}

export const exportToExcel = (data: any[], filename: string, options?: { title?: string, subtitle?: string, footer?: any[] }) => {
  if (!data || data.length === 0) {
    alert('ບໍ່ມີຂໍ້ມູນທີ່ຈະສົ່ງອອກ (No data to export)')
    return
  }

  const worksheetXml = generateWorksheetXml(data, 'Report', options);
  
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
  <Style ss:ID="Title">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="18" ss:Color="#0046CC" ss:Bold="1"/>
  </Style>
  <Style ss:ID="Subtitle">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Color="#666666" ss:Bold="0"/>
  </Style>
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
  <Style ss:ID="TotalCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="3" ss:Color="#0046CC"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1" ss:Color="#0046CC"/>
   <Interior ss:Color="#F0F7FF" ss:Pattern="Solid"/>
   <NumberFormat ss:Format="#,##0.00"/>
  </Style>
 </Styles>
 ${worksheetXml}
</Workbook>`

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${filename}_${new Date().getTime()}.xls`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  link.remove()
}

/**
 * Multi-sheet Export Support
 */
export const exportMultiSheetExcel = (
  sheets: { name: string, data: any[], options?: { title?: string, subtitle?: string, footer?: any[] } }[],
  filename: string
) => {
  if (!sheets || sheets.length === 0) return;

  const worksheetXmls = sheets.map(s => generateWorksheetXml(s.data, s.name, s.options)).join('\n');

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
  <Style ss:ID="Title">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="18" ss:Color="#0046CC" ss:Bold="1"/>
  </Style>
  <Style ss:ID="Subtitle">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Color="#666666" ss:Bold="0"/>
  </Style>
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
  <Style ss:ID="TotalCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="3" ss:Color="#0046CC"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/>
   </Borders>
   <Font ss:FontName="Phetsarath OT" ss:Size="10" ss:Bold="1" ss:Color="#0046CC"/>
   <Interior ss:Color="#F0F7FF" ss:Pattern="Solid"/>
   <NumberFormat ss:Format="#,##0.00"/>
  </Style>
 </Styles>
 ${worksheetXmls}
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
  options?: { title?: string, subtitle?: string, footer?: any[] }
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

export const exportMultiSheetReport = (
  sheets: {
    name: string,
    data: any[],
    columns: { key: string, label: string, transform?: (val: any, row: any) => any }[],
    options?: { title?: string, subtitle?: string, footer?: any[] }
  }[],
  filename: string
) => {
  const mappedSheets = sheets.map(s => ({
    name: s.name,
    options: s.options,
    data: s.data.map(row => {
      const newRow: any = {}
      s.columns.forEach(col => {
        const value = col.key.split('.').reduce((obj, key) => obj?.[key], row)
        newRow[col.label] = col.transform ? col.transform(value, row) : value
      })
      return newRow
    })
  }))

  exportMultiSheetExcel(mappedSheets, filename)
}
