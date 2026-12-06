// 解析高中古诗文全集 + 作者生平，生成手表端内置数据
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const SRC = path.join(ROOT, 'build/gaozhong.md')
const AUTHOR_SRC = path.join(ROOT, 'build/author.md')
const OUT = path.join(ROOT, 'src/common/poems.json')
const AUTHOR_OUT = path.join(ROOT, 'src/common/authors.json')

// ---------- 工具 ----------
function clean(s) {
  if (!s) return ''
  return String(s)
    .replace(/\\-/g, '-')            // pandoc 转义的连字符
    .replace(/\\\[/g, '[').replace(/\\\]/g, ']')
    .replace(/\\"/g, '"')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim()
}

// 字词解析：pandoc 把列表压成内联或跨行 "- **词**：释。"，统一按 **词**：释 提取
function parseGlossary(raw) {
  // 把整块拼成一行（跨行条目会因为换行断开）
  // 注意：pandoc 会输出 "- \n**词**" 这种把 "- " 与 ** 拆到两行的情况，
  // 因此先把行尾孤立的 "-" 与下一行拼接，再整体压成一行。
  let t = raw
    .replace(/-\s*\n\s*/g, '- ')      // 把 "- \n" 拼回 "- "
    .replace(/\*\*\s*\n\s*/g, '**')   // 把 **\n 拼回 **
    .replace(/\n+/g, ' ')
  t = t.replace(/\\-/g, '-').replace(/\\"/g, '"').replace(/\\\[/g, '[').replace(/\\\]/g, ']')
  t = t.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()

  const out = []
  // 先按 " - " 切分为条目（分隔符只在条目之间出现）
  const parts = t.split(/\s+-\s+/)
  for (let p of parts) {
    p = p.trim()
    // 仅去除开头的转义连字符 "- "，绝不能吃掉 ** 标记
    p = p.replace(/^\\?-\s*/, '')
    if (!p) continue
    const m = p.match(/^\*\*(.+?)\*\*\s*[：:]?\s*([\s\S]*)$/)
    if (!m) continue
    const word = clean(m[1])
    const explain = clean(m[2]).replace(/^[：:]\s*/, '').trim()
    if (!word) continue
    out.push({ word, explain })
  }
  return out
}

// 翻译/评析：按空行分段
function parseParagraphs(raw) {
  return raw.split(/\n\s*\n/).map(clean).filter(Boolean)
}

function normTitle(t) {
  return String(t || '')
    .replace(/[《》「」『』]/g, '')
    .replace(/\[\]/g, '')
    .replace(/[\s\u3000]+/g, '')
    .replace(/·/g, '·')
    .trim()
}

// ---------- 解析正文 ----------
const lines = fs.readFileSync(SRC, 'utf8').split(/\r?\n/)

const BOOKS = ['必修上册', '必修下册', '选择性必修上册', '选择性必修中册', '选择性必修下册']

const poems = []
let curBook = null
let cur = null
let field = null
const buf = { '一': [], '二': [], '三': [], '四': [] }

const FIELD_MAP = {
  '一、原文': '原文',
  '二、字词解析': '字词解析',
  '二、字词分析': '字词解析',
  '二、注释': '字词解析',
  '三、翻译': '翻译',
  '四、评析': '解析',
  '四、赏析': '解析',
  '三、评析': '解析',
}

function flush() {
  if (!cur) return
  const rawYuan = buf['一'].join('\n')
  cur.content = parseParagraphs(rawYuan)
  cur.glossary = parseGlossary(buf['二'].join('\n'))
  cur.translation = parseParagraphs(buf['三'].join('\n'))
  cur.analysis = parseParagraphs(buf['四'].join('\n'))
  poems.push(cur)
  buf['一'] = []; buf['二'] = []; buf['三'] = []; buf['四'] = []
}

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim()
  if (!line) { if (field) buf[field].push(''); continue }

  // 跳过封面 / 目录
  const isTocLine = /^[.．\s]*\d+篇$/.test(line)
  const mBookHead = line.match(/^\*\*(必修上册|必修下册|选择性必修上册|选择性必修中册|选择性必修下册)\*\*$/)
  const mPoem = line.match(/^\*\*第(\d+)篇\.\s*(.+?)\*\*$/)

  if (isTocLine) continue

  if (mPoem) {
    flush()
    const rawName = clean(mPoem[2])
    // 拆出 作者：形如 "沁园春·长沙（毛泽东）"
    let title = rawName, author = ''
    const am = rawName.match(/^(.*?)[（(]([^（()）]+)[）)]\s*$/)
    if (am) { title = am[1].trim(); author = am[2].trim() }
    cur = {
      id: '',
      book: curBook || BOOKS[0],
      title: clean(title),
      author: clean(author),
      content: [], glossary: [], translation: [], analysis: [],
    }
    field = null
    continue
  }

  if (mBookHead) {
    // 目录中的书籍名后紧跟省略号行，这里只认正文中的（正文标题后会有篇目）
    // 目录区在 "目 录" 与第一个 "第1篇" 之间，通过 cur==null 且尚未出现篇目判断
    if (!cur && poems.length === 0) { curBook = mBookHead[1]; continue }
    curBook = mBookHead[1]
    continue
  }

  const fm = FIELD_MAP[line.replace(/\*\*/g, '')]
  if (fm && cur) {
    field = fm === '原文' ? '一' : fm === '字词解析' ? '二' : fm === '翻译' ? '三' : '四'
    continue
  }

  // 忽略分隔线
  if (/^-{2,}$/.test(line) || line === '---') continue

  if (field && cur) {
    buf[field].push(line)
  }
}
flush()

// 去重（同一篇可能因格式重复），并加 id
const seen = new Set()
const finalPoems = []
for (const p of poems) {
  const key = p.book + '|' + normTitle(p.title)
  if (seen.has(key)) continue
  seen.add(key)
  p.id = 'p' + String(finalPoems.length + 1)
  p.author = p.author.replace(/^《|》$/g, '')
  finalPoems.push(p)
}

// ---------- 解析作者生平 ----------
const aLines = fs.readFileSync(AUTHOR_SRC, 'utf8').split(/\r?\n/)
const authors = []
let aCur = null
let aField = null
for (let i = 0; i < aLines.length; i++) {
  const line = aLines[i].trim()
  if (!line) continue
  const mh = line.match(/^\*\*(\d+)\.\s*(.+?)\*\*$/)
  if (mh) {
    // 形如 "毛泽东（《沁园春·长沙》）" 或 "苏轼（...）"
    const raw = clean(mh[2])
    const nm = raw.match(/^(.*?)[（(](.*)[）)]\s*$/)
    aCur = {
      name: nm ? clean(nm[1]) : raw,
      works: nm ? clean(nm[2]).replace(/《|》/g, '') : '',
      bio: [], achievements: [], style: [], masterpieces: [],
    }
    authors.push(aCur)
    aField = null
    continue
  }
  const isSection = /^\*\*(生平|文学成就|风格特点|代表作品|人物与典籍|代表篇目|人物简介)\*\*$/.test(line)
  if (isSection && aCur) {
    const name = line.replace(/\*\*/g, '')
    aField = /生平|人物/.test(name) ? 'bio'
      : /成就/.test(name) ? 'achievements'
        : /风格/.test(name) ? 'style' : 'masterpieces'
    continue
  }
  if (aField && aCur && !/^\\?-{2,}$/.test(line)) {
    aCur[aField].push(clean(line))
  }
}

// 输出
fs.writeFileSync(OUT, JSON.stringify({ books: BOOKS, poems: finalPoems }), 'utf8')
fs.writeFileSync(AUTHOR_OUT, JSON.stringify({ authors }), 'utf8')

console.log('篇目总数:', finalPoems.length)
const byBook = {}
for (const p of finalPoems) byBook[p.book] = (byBook[p.book] || 0) + 1
console.log('分册统计:', JSON.stringify(byBook))
console.log('作者总数:', authors.length)
console.log('样例:', JSON.stringify(finalPoems[0], null, 2).slice(0, 900))
console.log('作者样例:', JSON.stringify(authors[0], null, 2).slice(0, 600))
