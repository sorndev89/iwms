/**
 * Composable for handling PDF and Excel exports using a unified approach.
 * Note: Requires jspdf, jspdf-autotable, and xlsx libraries.
 */
export const usePdfExport = () => {
  const toast = useToast()

  const exportTableToPdf = async (title: string, columns: any[], data: any[], filename: string) => {
    try {
      // Lazy load to keep bundle size small
      const { jsPDF } = await import('jspdf')
      const autoTable = (await import('jspdf-autotable')).default

      const doc = new jsPDF()
      
      // Add Lao Font Support (Needs font file converted to base64)
      // doc.addFileToVFS('LaoSerif.ttf', BASE64_STRING)
      // doc.addFont('LaoSerif.ttf', 'LaoSerif', 'normal')
      // doc.setFont('LaoSerif')

      doc.text(title, 14, 15)
      
      autoTable(doc, {
        head: [columns.map(c => c.label)],
        body: data.map(item => columns.map(c => item[c.key])),
        startY: 20,
        styles: { font: 'helvetica', fontSize: 8 }, // Swap with LaoSerif if available
        headStyles: { fillColor: [43, 67, 208] } // primary color
      })

      doc.save(`${filename}.pdf`)
      toast.success('ດາວໂຫຼດ PDF ສຳເລັດ')
    } catch (err) {
      console.error('PDF Export Error:', err)
      toast.error('ບໍ່ສາມາດສ້າງ PDF ໄດ້')
    }
  }

  const exportTableToExcel = async (data: any[], filename: string) => {
    try {
      const XLSX = await import('xlsx')
      const worksheet = XLSX.utils.json_to_sheet(data)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Data')
      XLSX.writeFile(workbook, `${filename}.xlsx`)
      toast.success('ດາວໂຫຼດ Excel ສຳເລັດ')
    } catch (err) {
      toast.error('ບໍ່ສາມາດສ້າງ Excel ໄດ້')
    }
  }

  return {
    exportTableToPdf,
    exportTableToExcel
  }
}
