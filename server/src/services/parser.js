function parseLine(line) {
  // Try to extract: name, quantity, price from common bill formats
  // Heuristics: look for qty like 'x2' or '2 pcs' or a trailing number
  const cleaned = line.trim().replace(/\s{2,}/g, ' ')
  if (!cleaned) return null
  const qtyMatch = cleaned.match(/\b(x\s?\d+|\d+\s?(pcs|pc|qty))\b/i)
  const priceMatch = cleaned.match(/(\d+[.,]?\d*)\s*(INR|Rs|₹)?$/i)

  let quantity = 1
  if (qtyMatch) {
    const q = qtyMatch[0].match(/\d+/)
    if (q) quantity = parseInt(q[0], 10)
  }

  let price = null
  if (priceMatch) {
    price = parseFloat(priceMatch[1].replace(',', ''))
  }

  // name is line minus qty and price tokens
  let name = cleaned
    .replace(qtyMatch ? qtyMatch[0] : '', '')
    .replace(priceMatch ? priceMatch[0] : '', '')
    .replace(/[-–—]+/g, '')
    .trim()

  if (!name && price == null) return null
  return { name: name || 'Item', quantity, price }
}

function parseOcrTextToItems(text) {
  const lines = text.split(/\r?\n|\s{2,}/)
  const items = []
  for (const l of lines) {
    const it = parseLine(l)
    if (it && (it.name || it.price)) {
      items.push({ ...it, category: 'Uncategorized' })
    }
  }
  // Basic dedupe by name
  const merged = []
  for (const it of items) {
    const idx = merged.findIndex(m => m.name.toLowerCase() === it.name.toLowerCase())
    if (idx >= 0) {
      merged[idx].quantity += it.quantity || 0
      if (it.price) merged[idx].price = it.price
    } else {
      merged.push(it)
    }
  }
  return merged.slice(0, 50)
}

module.exports = { parseOcrTextToItems }