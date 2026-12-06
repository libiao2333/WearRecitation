// 第二轮探查：宽松匹配缺失篇目（2字标题 + 作者/前缀/关键词变体）
// 用法: node scripts/probe2.js
const fs = require('fs')
const path = require('path')

const DATA_DIR = 'E:/GlyphixOS/Ancientpoetry/guwen'
const MISSING = fs.readFileSync(path.resolve(__dirname, '../build/missing.txt'), 'utf8')
  .split('\n').filter(Boolean)
  .map(line => line.split(' / ').pop())
  .map(s => { const m = s.match(/^(.*) \((.*)\)$/) ; return m ? { title: m[1], author: m[2] } : { title: s, author: '' } })

const pool = []
for (const f of fs.readdirSync(DATA_DIR).filter(f => f.startsWith('guwen') && f.endsWith('.json'))) {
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
  const short = bare.slice(0, 2)
  const hits = pool.filter(r =>
    r.title.includes(bare) ||
    r.title.includes(short) ||
    (it.author && r.writer === it.author && (r.title.includes(short) || bare.includes(r.title.slice(0, 2)))) ||
    (it.author && r.writer.includes(it.author))
  ).slice(0, 5)
  console.log(`\n== ${it.title} (${it.author}) [短词:${short}] ==`)
  for (const h of hits) console.log(`   [${h.dynasty}] ${h.title} - ${h.writer} (${h.content}字)`)
  if (!hits.length) console.log('   (无候选)')
}
