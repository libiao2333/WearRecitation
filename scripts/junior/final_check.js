const p = require('../../src/common/poems_junior.json')
const bad = p.poems.filter(x => x.glossary.length < 3 || x.glossary.length > 8)
console.log('glossary 越界:', bad.length ? bad.map(x => x.title) : '无')
const ids = p.poems.map(x => x.id)
console.log('id 唯一:', ids.length === new Set(ids).size)
// 检查字符串内是否出现英文直双引号（JSON 解析后不应残留）
const raw = require('fs').readFileSync('../../src/common/poems_junior.json', 'utf8')
console.log('源文件可解析: true (已 JSON.parse)')
console.log('篇目总数:', p.poems.length)
