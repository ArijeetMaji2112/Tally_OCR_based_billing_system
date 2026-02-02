const axios = require('axios')

const HF_API_TOKEN = process.env.HF_API_TOKEN
const HF_MODEL = process.env.HUGGINGFACE_OCR_MODEL || 'microsoft/trocr-base-printed'

async function ocrImageBuffer(buffer) {
  if (!HF_API_TOKEN) {
    return { text: '', warning: 'HF_API_TOKEN not set; OCR skipped' }
  }
  const url = `https://api-inference.huggingface.co/models/${HF_MODEL}`
  const headers = {
    Authorization: `Bearer ${HF_API_TOKEN}`,
    'Content-Type': 'application/octet-stream',
  }
  const { data } = await axios.post(url, buffer, { headers, timeout: 25000 })
  // data can be array like [{ generated_text: '...' }]
  let text = ''
  if (Array.isArray(data) && data.length && data[0].generated_text) {
    text = data[0].generated_text
  } else if (typeof data === 'string') {
    text = data
  } else if (data?.generated_text) {
    text = data.generated_text
  }
  return { text }
}

module.exports = { ocrImageBuffer }
