// 合并新生成的六册数据进 poems_junior.json / authors_junior.json，按 name 去重
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..', '..')
const poemsPath = path.join(root, 'src', 'common', 'poems_junior.json')
const authorsPath = path.join(root, 'src', 'common', 'authors_junior.json')

const oldPoems = JSON.parse(fs.readFileSync(poemsPath, 'utf8'))
const oldAuthors = JSON.parse(fs.readFileSync(authorsPath, 'utf8'))

const files = ['b7a.json','b7b.json','b8a.json','b8b.json','b9a.json','b9b.json']
const newPoems = []
const newAuthors = []
for (const f of files) {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'))
  newPoems.push(...data.poems)
  newAuthors.push(...data.authors)
}

// 合并 poems：按 id 去重（新数据优先）
const poemById = new Map()
for (const p of oldPoems.poems) poemById.set(p.id, p)
for (const p of newPoems) poemById.set(p.id, p)
const mergedPoems = [...poemById.values()]

// 合并 authors：按 name 去重（新数据优先，保留旧条目未覆盖字段）
const authorByName = new Map()
for (const a of oldAuthors.authors) authorByName.set(a.name, a)
for (const a of newAuthors) authorByName.set(a.name, a)
const mergedAuthors = [...authorByName.values()]

// 校验：每篇 poem 的 author 都能在 authors 中找到
const names = new Set(mergedAuthors.map(a => a.name))
const missing = mergedPoems.filter(p => !names.has(p.author))
if (missing.length) {
  console.error('作者缺失：', missing.map(p => `${p.title}(${p.author})`))
  process.exit(1)
}

// 写回（保持 books 顺序）
const outPoems = { books: oldPoems.books, poems: mergedPoems }
const outAuthors = { authors: mergedAuthors }

fs.writeFileSync(poemsPath, JSON.stringify(outPoems, null, 2), 'utf8')
fs.writeFileSync(authorsPath, JSON.stringify(outAuthors, null, 2), 'utf8')

console.log(`poems: ${oldPoems.poems.length} -> ${mergedPoems.length}`)
console.log(`authors: ${oldAuthors.authors.length} -> ${mergedAuthors.length}`)
console.log('合并完成 ✔')
