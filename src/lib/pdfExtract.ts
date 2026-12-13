// Extract text from a PDF File using pdf.js v4
export async function extractTextFromPDF(file: File): Promise<string> {
  try {
    // pdf.js v4 — import the legacy build which has better compatibility
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs')

    // Point to the local worker we copied to /public
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

    const arrayBuffer = await file.arrayBuffer()
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) })
    const pdf = await loadingTask.promise

    const textParts: string[] = []

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      const pageText = content.items
        .map((item) => ('str' in item ? (item as { str: string }).str : ''))
        .join(' ')
      textParts.push(pageText)
    }

    const result = textParts.join('\n\n').trim()
    if (!result) throw new Error('No text found in PDF — it may be a scanned image.')
    return result

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('PDF extraction error:', msg)
    throw new Error(msg)
  }
}
