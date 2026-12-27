const key = 'documind_guest'
const documents = new Map()
try {
  for (const doc of JSON.parse(sessionStorage.getItem(key) || '[]')) documents.set(doc.id, doc)
} catch { /* Storage may be disabled. */ }

function save() {
  try {
    sessionStorage.removeItem(key)
    sessionStorage.setItem(key, JSON.stringify([...documents.values()]))
  } catch { /* Large documents remain in memory until reload. */ }
}

function lookup(id) {
  const doc = documents.get(id)
  if (!doc) throw new Error('Guest document unavailable. Open the PDF again.')
  return doc
}

export async function uploadPDF(file) {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const task = pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false })
  try {
    const pdf = await task.promise
    const chunks = []
    for (let page = 1; page <= pdf.numPages; page++) {
      const content = await (await pdf.getPage(page)).getTextContent()
      const text = content.items.map(item => item.str).join(' ').replace(/\s+/g, ' ').trim()
      for (const passage of text.match(/.{1,500}(?:\s|$)|.{500}/gu) || []) {
        chunks.push({ page, passage })
      }
    }
    if (!chunks.length) throw new Error('No searchable text found. Choose a PDF with selectable text.')
    const id = crypto.randomUUID()
    documents.set(id, {
      id, filename: file.name, total_pages: pdf.numPages, uploaded_at: new Date().toISOString(),
      doc_type: 'PDF', total_chunks: chunks.length, chunks, messages: [],
    })
    return { doc_id: id, filename: file.name, total_pages: pdf.numPages }
  } finally {
    await task.destroy()
  }
}

export async function ingestDocument(id) {
  const doc = lookup(id)
  doc.ready = true
  save()
  return { total_chunks: doc.total_chunks, doc_type_detected: doc.doc_type }
}

export async function getDocuments() {
  return { documents: [...documents.values()].filter(doc => doc.ready).reverse() }
}

export async function deleteDocument(id) {
  documents.delete(id)
  save()
}

export async function checkIngestStatus(id) {
  return { ingested: !!documents.get(id)?.ready }
}

export async function getChatHistory(id) {
  return { messages: lookup(id).messages }
}

export async function sendMessage(id, question) {
  const doc = lookup(id)
  const terms = [...new Set(question.toLowerCase().match(/[\p{L}\p{N}]+/gu))]
  const matches = doc.chunks.map(chunk => {
    const text = chunk.passage.toLowerCase()
    return { ...chunk, score: terms.filter(term => text.includes(term)).length }
  }).filter(chunk => chunk.score).sort((a, b) => b.score - a.score).slice(0, 3)
  const answer = matches.map(({ page, passage }) => 'Page ' + page + ' — ' + passage).join('\n\n')
    || 'No matching passages. Try a keyword from the PDF.'
  const citations = [...new Set(matches.map(chunk => chunk.page))]
  doc.messages.push(
    { id: crypto.randomUUID(), role: 'user', content: question },
    { id: crypto.randomUUID(), role: 'assistant', content: answer, citations },
  )
  save()
  return { answer, citations, chunks_used: matches.length }
}
