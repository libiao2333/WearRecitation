// 探查缺失篇目在 guwen 库中的实际标题形式
// 用法: node scripts/probe.js
const fs = require('fs')
const path = require('path')

const DATA_DIR = 'E:/GlyphixOS/Ancientpoetry/guwen'
const MISSING = fs.readFileSync(path.resolve(__dirname, '../build/missing.txt'), 'utf8')
  .split('\n').filter(Boolean)
  .map(line => line.split(' / ').pop()) // 取篇目+作者
  .map(s => { const m = s.match(/^(.*) \((.*)\)$/) ; return m ? { title: m[1], author: m[2] } : { title: s, author: '' } })

// 从缺失清单提取关键词（去括号版本前 4 字 + 部分关键词）
const keys = new Set()
for (const it of MISSING) {
  const bare = it.title.replace(/[（(][^）)]*[）)]/g, '').trim()
  keys.add(bare)
  if (bare.length > 6) keys.add(bare.slice(0, 6))
  if (bare.length > 4) keys.add(bare.slice(0, 4))
  keys.add(it.author)
}

const pool = []
const files = fs.readdirSync(DATA_DIR).filter(f => f.startsWith('guwen') && f.endsWith('.json'))
for (const f of files) {
  for (const line of fs.readFileSync(path.join(DATA_DIR, f), 'utf8').split('\n')) {
    if (!line.trim()) continue
    try {
      const r = JSON.parse(line)
      pool.push({ title: r.title || '', dynasty: r.dynasty || '', writer: r.writer || '', content: (r.content || '').length })
    } catch (e) {}
  }
}

for (const it of MISSING) {
  const bare = it.title.replace(/[（(][^）)]*[）)]/g, '').trim()
  const hits = pool.filter(r =>
    r.title.includes(it.author) ||
    (bare.length >= 3 && r.title.includes(bare)) ||
    (it.author && r.writer === it.author && r.title.includes(bare.slice(0, 2)))
  ).slice(0, 6)
  console.log(`\n== ${it.title} (${it.author}) ==`)
  for (const h of hits) console.log(`   [${h.dynasty}] ${h.title} - ${h.writer} (${h.content}字)`)
  if (!hits.length) console.log('   (无候选)')
}
