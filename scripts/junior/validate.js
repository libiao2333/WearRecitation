// 校验分册 JSON：合法性、段数一致、glossary 数量、作者覆盖、id 连续
const fs = require('fs')
const path = require('path')

const dir = __dirname
const files = fs.readdirSync(dir).filter(f => /^b\d[a-z]+\.json$/.test(f)).sort()

let problems = []
let totalPoems = 0
let totalAuthors = 0

for (const f of files) {
  const raw = fs.readFileSync(path.join(dir, f), 'utf8')
  let data
  try {
    data = JSON.parse(raw)
  } catch (e) {
    problems.push(`[${f}] JSON 解析失败: ${e.message}`)
    continue
  }
  const { book, poems, authors } = data
  console.log(`== ${book} == poems=${poems.length} authors=${authors.length}`)
  totalPoems += poems.length
  totalAuthors += authors.length

  const authorNames = new Set(authors.map(a => a.name))
  for (const p of poems) {
    if (p.content.length !== p.translation.length) {
      problems.push(`[${f}] ${p.title} content(${p.content.length}) 与 translation(${p.translation.length}) 段数不一致`)
    }
    if (p.glossary.length < 3 || p.glossary.length > 8) {
      problems.push(`[${f}] ${p.title} glossary 数量=${p.glossary.length}（应 3~8）`)
    }
    if (!authorNames.has(p.author)) {
      problems.push(`[${f}] ${p.title} 作者「${p.author}」未在 authors 中出现`)
    }
    if (!p.analysis || p.analysis.length < 1) {
      problems.push(`[${f}] ${p.title} 缺少 analysis`)
    }
  }
  // id 检查（仅本册内唯一）
  const ids = poems.map(p => p.id)
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i)
  if (dup.length) problems.push(`[${f}] id 重复: ${dup.join(',')}`)
}

console.log(`\n合计 poems=${totalPoems} authors=${totalAuthors}`)
if (problems.length) {
  console.log('\n=== 问题 ===')
  problems.forEach(p => console.log(' - ' + p))
  process.exit(1)
} else {
  console.log('\n全部通过 ✔')
}
