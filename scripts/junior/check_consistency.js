// 跨册一致性检查：id 连续、跨册作者覆盖、与 curriculum 清单比对
const fs = require('fs')
const path = require('path')
const dir = __dirname
const files = ['b7a.json','b7b.json','b8a.json','b8b.json','b9a.json','b9b.json']

const allPoems = []
const allAuthors = new Map()
const problems = []

for (const f of files) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
  for (const p of data.poems) allPoems.push(p)
  for (const a of data.authors) allAuthors.set(a.name, a)
}

// 1. id 连续性：j31 起
const ids = allPoems.map(p => p.id)
const nums = ids.map(id => parseInt(id.slice(1), 10)).sort((a,b)=>a-b)
let expected = 31
for (const n of nums) {
  if (n !== expected) problems.push(`id 不连续：期望 j${expected}，实际 j${n}`)
  expected++
}
const dup = ids.filter((x,i)=>ids.indexOf(x)!==i)
if (dup.length) problems.push(`id 重复: ${[...new Set(dup)].join(',')}`)

// 2. 跨册作者覆盖：每篇 author 必须在合并作者表中
for (const p of allPoems) {
  if (!allAuthors.has(p.author)) problems.push(`${p.title} 作者「${p.author}」缺失作者条目`)
}

// 3. 与 curriculum.json 比对待补清单
const cur = JSON.parse(fs.readFileSync(path.join(dir, '..', '..', 'src', 'common', 'curriculum.json'), 'utf8'))
const existing = new Set([...allPoems.map(p=>p.title)])
// 现库已有 30 篇标题（从 poems_junior.json 读取）
const old = JSON.parse(fs.readFileSync(path.join(dir, '..', '..', 'src', 'common', 'poems_junior.json'), 'utf8'))
for (const p of old.poems) existing.add(p.title)

const missing = []
const juniorBooks = ['七年级上册','七年级下册','八年级上册','八年级下册','九年级上册','九年级下册']
for (const g of cur.grades) {
  if (!juniorBooks.includes(g.name)) continue
  for (const sec of g.sections) {
    for (const item of sec.items) {
      if (!existing.has(item.title)) missing.push(`${g.name} / ${item.title} / ${item.author}`)
    }
  }
}

console.log('新生成 poems =', allPoems.length, ' 合并 authors =', allAuthors.size)
console.log('curriculum 初中清单中仍缺失的篇目：')
missing.forEach(m => console.log('  - ' + m))
if (problems.length) {
  console.log('\n=== 问题 ===')
  problems.forEach(p => console.log(' - ' + p))
  process.exit(1)
} else {
  console.log('\nid 连续、作者全覆盖 ✔')
}
