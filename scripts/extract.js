// 从 guwen NDJSON 库中匹配教材篇目，生成内置数据
// 用法: node scripts/extract.js
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const DATA_DIR = 'E:/GlyphixOS/Ancientpoetry/guwen'
const CURRICULUM = path.join(ROOT, 'src/common/curriculum.json')

// 归一化标题：去书名号/空格/全角括号转半角
function normTitle(t) {
  if (!t) return ''
  return String(t)
    .replace(/[《》「」『』]/g, '')
    .replace(/[\s\u3000]+/g, '')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
}

// 去括号内容版本（用于宽松匹配）："己亥杂诗（其五）" -> "己亥杂诗"
function stripBracket(t) {
  return normTitle(t).replace(/\([^)]*\)/g, '')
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
        records.push({
          title: r.title || '',
          dynasty: r.dynasty || '',
          writer: r.writer || '',
          content: r.content || '',
        })
      } catch (e) { /* 跳过坏行 */ }
    }
  }
  return records
}

function main() {
  const curriculum = JSON.parse(fs.readFileSync(CURRICULUM, 'utf8'))
  const pool = loadGuwen()
  console.log(`guwen 记录总数: ${pool.length}`)

  // 建立索引：归一化标题 -> 记录列表
  const exactIdx = new Map()   // normTitle -> records
  const looseIdx = new Map()   // stripBracket -> records
  for (const r of pool) {
    const n = normTitle(r.title)
    if (!n) continue
    if (!exactIdx.has(n)) exactIdx.set(n, [])
    exactIdx.get(n).push(r)
    const s = stripBracket(r.title)
    if (!looseIdx.has(s)) looseIdx.set(s, [])
    looseIdx.get(s).push(r)
  }

  const matched = []
  const missing = []
  const byTitle = new Map() // 去重：同一 guwen 记录只收录一次

  function pick(candidates, item) {
    // 优先作者一致，其次作者为空
    const a = String(item.author || '').replace(/[《》]/g, '')
    if (!candidates || candidates.length === 0) return null
    const withAuthor = candidates.find(c => c.writer === a)
    if (withAuthor) return withAuthor
    const emptyAuthor = candidates.find(c => !c.writer)
    if (emptyAuthor) return emptyAuthor
    // 只有一条候选就直接用
    if (candidates.length === 1) return candidates[0]
    // 多条且无作者信息：选内容最长的（更像完整篇目）
    return candidates.slice().sort((x, y) => y.content.length - x.content.length)[0]
  }

  for (const grade of curriculum.grades) {
    for (const section of grade.sections) {
      for (const item of section.items) {
        const n = normTitle(item.title)
        let rec = null
        // 1) 精确（全半角统一后）
        if (exactIdx.has(n)) rec = pick(exactIdx.get(n), item)
        // 2) 宽松：去括号
        if (!rec) {
          const s = stripBracket(item.title)
          if (looseIdx.has(s)) rec = pick(looseIdx.get(s), item)
        }
        // 3) 前缀包含（标题长度 >= 4 时，防止"狼""氓"这类误配）
        if (!rec && n.length >= 4) {
          for (const [k, v] of looseIdx) {
            if (k.includes(n)) {
              rec = pick(v, item)
              break
            }
          }
        }
        if (rec) {
          const key = `${normTitle(rec.title)}\u0000${rec.writer}`
          if (!byTitle.has(key)) {
            byTitle.set(key, true)
            matched.push({
              title: rec.title,
              dynasty: rec.dynasty,
              writer: rec.writer,
              content: rec.content.trim(),
            })
          }
          item.found = { title: rec.title, dynasty: rec.dynasty, writer: rec.writer }
        } else {
          missing.push(`${grade.name} / ${section.name} / ${item.title} (${item.author})`)
        }
      }
    }
  }

  // 输出教材数据（带分类结构）
  const textbook = {
    grades: curriculum.grades.map(g => ({
      name: g.name,
      sections: g.sections.map(s => ({
        name: s.name,
        items: s.items.map(it => ({
          title: it.found ? it.found.title : it.title,
          author: it.author,
          dynasty: it.found ? it.found.dynasty : (it.dynasty || ''),
          content: it.found ? (matched.find(m => m.title === it.found.title && m.writer === it.found.writer) || {}).content || '' : '',
        })),
      })),
    })),
  }

  fs.writeFileSync(path.join(ROOT, 'build/textbook.json'), JSON.stringify(textbook, null, 0), 'utf8')
  fs.writeFileSync(path.join(ROOT, 'build/missing.txt'), missing.join('\n'), 'utf8')

  const total = curriculum.grades.reduce((s, g) => s + g.sections.reduce((s2, sec) => s2 + sec.items.length, 0), 0)
  console.log(`篇目总数: ${total}, 匹配成功: ${matched.length}, 缺失: ${missing.length}`)
  if (missing.length) {
    console.log('\n== 未匹配清单 ==')
    console.log(missing.join('\n'))
  }
  const size = fs.statSync(path.join(ROOT, 'build/textbook.json')).size
  console.log(`\ntextbook.json 大小: ${(size / 1024).toFixed(1)} KB`)
}

main()
