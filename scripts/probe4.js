// 按内容特征句搜索古文库，找出标题不同的隐藏篇目
const fs = require('fs')
const path = require('path')

const DATA_DIR = 'E:/GlyphixOS/Ancientpoetry/guwen'

const probes = [
  ['穿井得一人', '宋之丁氏'],
  ['杞人忧天', '杞国有人忧天地'],
  ['十一月四日风雨大作', '僵卧孤村不自哀'],
  ['潼关', '终古高云簇此城'],
  ['富贵不能淫', '富贵不能淫'],
  ['梁甫行', '八方各异气'],
  ['北冥有鱼', '北冥有鱼'],
  ['虽有嘉肴', '虽有嘉肴'],
  ['南安军', '梅花南北路'],
  ['插秧歌', '田夫抛秧田妇接'],
  ['侍坐', '浴乎沂'],
  ['齐桓晋文之事', '齐桓晋文之事可得闻乎'],
  ['与妻书', '意映卿卿如晤'],
  ['促织', '宣德间'],
  ['促织', '宫中尚促织之戏'],
  ['答司马谏议书', '昨日蒙教'],
  ['游园', '良辰美景奈何天'],
  ['大学之道', '大学之道在明明德'],
  ['人皆有不忍人之心', '人皆有不忍人之心'],
  ['老子四章', '三十辐共一毂'],
  ['五石之瓠', '魏王贻我大瓠之种'],
  ['兼爱', '圣人以治天下为事者也'],
]

function loadGuwen() {
  const files = fs.readdirSync(DATA_DIR).filter(f => f.startsWith('guwen') && f.endsWith('.json'))
  const records = []
  for (const f of files) {
    const lines = fs.readFileSync(path.join(DATA_DIR, f), 'utf8').split('\n')
    for (const line of lines) {
      if (!line.trim()) continue
      try {
        const r = JSON.parse(line)
        records.push({ title: r.title || '', dynasty: r.dynasty || '', writer: r.writer || '', content: r.content || '' })
      } catch (e) {}
    }
  }
  return records
}

const pool = loadGuwen()
console.log(`guwen 记录总数: ${pool.length}\n`)

for (const [label, phrase] of probes) {
  const hits = pool.filter(r => r.content.includes(phrase))
  console.log(`■ ${label} (特征: ${phrase})`)
  if (hits.length === 0) {
    console.log('   (无)')
  } else {
    for (const r of hits.slice(0, 5)) {
      console.log(`   - ${r.title} | ${r.dynasty} | ${r.writer} | 内容${r.content.length}字`)
    }
  }
  console.log('')
}
