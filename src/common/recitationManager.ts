import file from '@system.file'
import storage from '@system.storage'

export interface GlossaryItem {
  word: string
  explain: string
}

export interface Poem {
  id: string
  book: string
  title: string
  author: string
  content: string[]
  glossary: GlossaryItem[]
  translation: string[]
  analysis: string[]
}

export interface Author {
  name: string
  works: string
  bio: string[]
  achievements: string[]
  style: string[]
  masterpieces: string[]
}

interface PoemData {
  books: string[]
  poems: Poem[]
}

interface AuthorData {
  authors: Author[]
}

/** 上次阅读位置：篇目 + 停留在第几屏 */
export interface ReadingProgress {
  poemId: string
  tabIndex: number
}

/** 学龄段：senior 高中 / junior 初中 */
export type Stage = 'senior' | 'junior'

export interface StageInfo {
  key: Stage
  name: string
  desc: string
}

// 学龄段列表，供切换页展示
export const STAGES: StageInfo[] = [
  { key: 'senior', name: '高中', desc: '必修 + 选择性必修 · 共五册' },
  { key: 'junior', name: '初中', desc: '七至九年级 · 共六册' },
]

const STAGE_KEY = 'recite_stage'
const PROGRESS_KEY = 'recite_reading_progress'

// 数据文件位于资源包内的 /common 目录（绝对路径相对于项目 src 根目录）。
// 改为运行时读取而不是静态 import，可避免打包器把中文转义成 \uXXXX 造成的体积膨胀。
const STAGE_DATA: Record<Stage, { poems: string; authors: string }> = {
  senior: { poems: '/common/poems.json', authors: '/common/authors.json' },
  junior: { poems: '/common/poems_junior.json', authors: '/common/authors_junior.json' },
}

// 作者名归一化，便于与篇目 author 字段匹配
function normName(s: string): string {
  return String(s || '')
    .replace(/[《》「」『』\s\u3000]/g, '')
    .replace(/·/g, '')
    .trim()
}

export class RecitationManager {
  private poems: Poem[] = []
  private authors: Author[] = []
  private books: string[] = []
  private authorIndex: Record<string, Author> = {}
  private bookIndex: Record<string, Poem[]> = {}
  private loading: Promise<void> | null = null
  private ready = false

  // 当前学龄段：懒读取，避免模块初始化阶段访问存储
  private stage: Stage | null = null

  // 数据是否已加载完成
  isReady(): boolean {
    return this.ready
  }

  private ensureStage(): Stage {
    if (!this.stage) {
      this.stage = storage.get(STAGE_KEY) === 'junior' ? 'junior' : 'senior'
    }
    return this.stage
  }

  getStage(): Stage {
    return this.ensureStage()
  }

  getStageName(): string {
    return this.ensureStage() === 'junior' ? '初中' : '高中'
  }

  // 切换学龄段：清空当前数据与索引后按新学龄段重新加载
  setStage(stage: Stage): Promise<void> {
    const next: Stage = stage === 'junior' ? 'junior' : 'senior'
    if (next === this.ensureStage()) return this.load()
    this.stage = next
    storage.set(STAGE_KEY, next)
    this.poems = []
    this.authors = []
    this.books = []
    this.authorIndex = {}
    this.bookIndex = {}
    this.ready = false
    this.loading = null
    this.progress = undefined
    console.info('RECITE_STAGE=' + next)
    return this.load()
  }

  // 阅读进度按学龄段分开存，互不覆盖
  private progressKey(): string {
    const stage = this.ensureStage()
    return stage === 'senior' ? PROGRESS_KEY : PROGRESS_KEY + '_' + stage
  }

  // 上次阅读进度缓存：undefined 表示还没读过磁盘，null 表示确实没有记录
  private progress: ReadingProgress | null | undefined = undefined

  getProgress(): ReadingProgress | null {
    if (this.progress === undefined) {
      const saved = storage.get(this.progressKey()) as ReadingProgress | undefined
      this.progress = saved && saved.poemId ? saved : null
    }
    return this.progress
  }

  saveProgress(poemId: string, tabIndex: number) {
    if (!poemId) return
    this.progress = { poemId: poemId, tabIndex: tabIndex }
    storage.set(this.progressKey(), this.progress)
  }

  // 异步加载数据，只真正执行一次，后续调用复用同一个 Promise
  load(): Promise<void> {
    if (this.loading) return this.loading
    const data = STAGE_DATA[this.ensureStage()]
    this.loading = file
      .readText({ uri: data.poems })
      .then((poemText: string) => {
        const poemData = JSON.parse(poemText) as PoemData
        this.poems = (poemData && poemData.poems) || []
        this.books = (poemData && poemData.books) || []
        return file.readText({ uri: data.authors })
      })
      .then((authorText: string) => {
        const authorData = JSON.parse(authorText) as AuthorData
        this.authors = (authorData && authorData.authors) || []
        this.buildIndexes()
        this.ready = true
        console.info(
          'RECITE_LOAD stage=' +
            this.ensureStage() +
            ' poems=' +
            this.poems.length +
            ' authors=' +
            this.authors.length
        )
      })
      .catch((err: any) => {
        console.error('RECITE_LOAD_FAIL ' + (err && err.message ? err.message : err))
      })
    return this.loading
  }

  private buildIndexes() {
    for (const a of this.authors) {
      this.authorIndex[normName(a.name)] = a
    }
    for (const p of this.poems) {
      if (!this.bookIndex[p.book]) this.bookIndex[p.book] = []
      this.bookIndex[p.book].push(p)
    }
  }

  getBooks(): string[] {
    return this.books
  }

  getPoemsByBook(book: string): Poem[] {
    return this.bookIndex[book] || []
  }

  getBookCount(book: string): number {
    return (this.bookIndex[book] || []).length
  }

  getPoemById(id: string): Poem | undefined {
    return this.poems.find(p => p.id === id)
  }

  getAllPoems(): Poem[] {
    return this.poems
  }

  // 按作者名（含《诗经》等典籍）查找作者生平
  getAuthorByName(name: string): Author | undefined {
    if (!name) return undefined
    const n = normName(name)
    if (this.authorIndex[n]) return this.authorIndex[n]
    // 模糊匹配：作者名去括号后含于 key 或反之
    const keys = Object.keys(this.authorIndex)
    for (const k of keys) {
      if (k.includes(n) || n.includes(k)) return this.authorIndex[k]
    }
    return undefined
  }

  getAuthorForPoem(poem: Poem): Author | undefined {
    // 优先按作者字段匹配
    const a = this.getAuthorByName(poem.author)
    if (a) return a
    // 兜底：用篇目标题在作者代表作品里反查
    for (const au of this.authors) {
      if (au.works && au.works.includes(poem.title)) return au
    }
    return undefined
  }

  // 搜索：标题 / 作者 / 正文
  search(keyword: string): Poem[] {
    const k = String(keyword || '').trim()
    if (!k) return []
    const lower = k.toLowerCase()
    return this.poems.filter(p => {
      if (p.title.toLowerCase().includes(lower)) return true
      if (p.author.toLowerCase().includes(lower)) return true
      if (p.content.some(c => c.includes(k))) return true
      return false
    })
  }
}

export const recitationManager = new RecitationManager()
