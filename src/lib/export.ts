export async function exportToPDF(text: string, jobTitle: string, company: string): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })

  const margin = 48
  const pageWidth = doc.internal.pageSize.getWidth()
  const usableWidth = pageWidth - margin * 2
  const lineHeight = 14
  let y = margin

  // Header
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(15, 24, 61) // Navy
  doc.text('TailorCV — Tailored Resume', margin, y)
  y += 24

  if (jobTitle || company) {
    doc.setFontSize(12)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 100, 100)
    doc.text(`${jobTitle}${company ? ' @ ' + company : ''}`, margin, y)
    y += 20
  }

  // Divider
  doc.setDrawColor(255, 48, 136) // Pink
  doc.setLineWidth(1.5)
  doc.line(margin, y, pageWidth - margin, y)
  y += 16

  // Body text
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(40, 40, 40)

  const lines = doc.splitTextToSize(text, usableWidth) as string[]
  const pageHeight = doc.internal.pageSize.getHeight()

  for (const line of lines) {
    if (y + lineHeight > pageHeight - margin) {
      doc.addPage()
      y = margin
    }
    doc.text(line, margin, y)
    y += lineHeight
  }

  const filename = `tailorcv_${(jobTitle || 'cv').toLowerCase().replace(/\s+/g, '-')}.pdf`
  doc.save(filename)
}

export function exportToText(text: string, jobTitle: string): void {
  // Copy to clipboard
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => {
      alert('CV text copied to clipboard!')
    })
  } else {
    // Fallback: download as .txt
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tailorcv_${(jobTitle || 'cv').toLowerCase().replace(/\s+/g, '-')}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }
}
