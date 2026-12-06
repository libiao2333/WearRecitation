// 为所有缺失篇目搜索古文库候选标题
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const DATA_DIR = 'E:/GlyphixOS/Ancientpoetry/guwen'
const CURRICULUM = path.join(ROOT, 'src/common/curriculum.json')
const MISSING_FILE = path.join(ROOT, 'build/missing.txt')

function normTitle(t) {
  if (!t) return ''
  return String(t)
    .replace(/[《》「」『』]/g, '')
    .replace(/[\s\u3000]+/g, '')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
}

function loadGuwen() {
  const files = fs.readdirSync(DATA_DIR).filter(f => f.startsWith('guwen') && f.endsWith('.json'))
  const records = []
  for (const f of files) {
    const lines = fs.readFileSync(path.join(DATA_DIR, f), 'utf8').split('\n')
    for (const line of lines) {
      if (!line.trim()) continue
      try {
        const r = JSON.parse(line)
        records.push({ title: r.title || '', dynasty: r.dynasty || '', writer: r.writer || '' })
      } catch (e) {}
    }
  }
  return records
}

// 解析 missing.txt 中的条目
const missingItems = fs.readFileSync(MISSING_FILE, 'utf8')
  .split('\n').filter(Boolean)
  .map(line => {
    const m = line.match(/^(.*?)\/(.*?)\/(.*?) \((.*)\)$/)
    return m ? { grade: m[1].trim(), section: m[2].trim(), title: m[3].trim(), author: m[4].trim() } : null
  })
  .filter(Boolean)

const pool = loadGuwen()
console.log(`guwen 记录总数: ${pool.length}, 缺失篇目: ${missingItems.length}\n`)

for (const it of missingItems) {
  const bare = it.title.replace(/[（(][^）)]*[）)]/g, '').trim()
  const keys = new Set()
  keys.add(it.title)
  keys.add(bare)
  for (let i = 2; i <= Math.min(6, bare.length); i++) keys.add(bare.slice(0, i))

  const hits = pool.filter(r => {
    const nt = normTitle(r.title)
    for (const k of keys) {
      if (!k) continue
      if (nt.includes(k) || k.includes(nt)) return true
      // 作者一致时放宽到任意两个相邻字
      if (it.author && r.writer === it.author && nt.length >= 2 && k.length >= 2 && nt.includes(k.slice(0, 2))) return true
    }
    return false
  })

  // 去重排序
  const seen = new Set()
  const uniq = hits.filter(r => {
    const key = r.title + '|' + r.writer
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).sort((a, b) => a.title.length - b.title.length)

  console.log(`■ ${it.grade} / ${it.section} / ${it.title} (${it.author})`)
  if (uniq.length === 0) {
    console.log('   (无候选)')
  } else {
    for (const r of uniq.slice(0, 8)) {
      console.log(`   - ${r.title} | ${r.dynasty} | ${r.writer}`)
    }
  }
  console.log('')
}
