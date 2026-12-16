import { computed, reactive, ref, watch } from 'vue'
import type { Note, Notebook, NotepadState, Palette, SaveStatus, Theme, ViewKey } from '../types'

const STORAGE_KEY = 'vue-notepad:v6'
const LEGACY_KEY = 'vue-notepad:v1'
const NOTEBOOK_COLORS = ['#2f7d73', '#b07d3c', '#4a6fa5', '#a95f68', '#7a8b4f', '#8c6b4a']

function uid(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

/** 默认示例：一篇笔记里集中展示全部 Markdown 语法与功能 */
const DEMO_CONTENT = `# 纸上 · 使用指南与示例

> 所有内容都保存在浏览器的**本地存储**中，不会上传到任何服务器；关掉页面再打开也不会丢失。

## 一、快速上手

- 默认进入**所见即所得预览**，直接点击正文就能修改，不会看到 \`#\`、\`**\` 这类原始符号
- 点右上角「源码」切换 Markdown 源码编辑（Ctrl + E）
- 侧栏的「笔记本」「标签」与中间笔记列表都能折叠，分组标题也可以折叠
- 左下角小圆点可切换 **10 套配色**与明暗主题，按 Ctrl + / 查看全部快捷键
- 搜索框同时匹配标题、正文与标签，支持按最近编辑 / 创建时间 / 标题排序

| 功能 | 快捷键 | 说明 |
| --- | --- | --- |
| 新建笔记 | Ctrl + N | 新建一篇空白笔记 |
| 手动保存 | Ctrl + S | 立即写入本地存储 |
| 搜索 | Ctrl + F | 聚焦搜索框 |
| 源码模式 | Ctrl + E | 在预览与源码之间切换 |
| 快捷键面板 | Ctrl + / | 查看全部快捷键 |

## 二、文本样式

**加粗**、*斜体*、~~删除线~~、\`行内代码\`，以及[外部链接](https://github.com/web-xc/local_tools)。

---

## 三、待办清单

- [x] 试试直接点击这段文字修改它
- [x] 切换一套喜欢的配色
- [ ] 按 Ctrl + / 打开快捷键面板
- [ ] 导出一份 JSON 备份

## 四、代码片段

\`\`\`js
function debounce(fn, delay = 300) {
  let timer = null
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}
\`\`\`

## 五、文章片段 · 秋日随笔

清晨的地铁还没有那么拥挤，窗外的行道树把影子拉得很长。我喜欢在这个季节走路回家，风有一点凉，落叶踩上去会发出清脆的声响。

> "生活不是等待暴风雨过去，而是学会在雨中跳舞。"

愿我们都能在忙碌里，留住一点属于自己的时间。

## 六、灵感碎片

1. 做一个只在深夜出现的博客主题
2. 把旅行照片做成时间轴地图
3. 给常用的命令行工具写一份中文速查表
`

function seedState(): NotepadState {
  const now = Date.now()
  const draftId = uid()
  const demoId = uid()
  const defaultNotebook = { id: uid(), name: '我的笔记', color: NOTEBOOK_COLORS[0], createdAt: now }
  const codeNotebook = { id: uid(), name: '代码片段', color: NOTEBOOK_COLORS[2], createdAt: now }
  const writingNotebook = { id: uid(), name: '写作灵感', color: NOTEBOOK_COLORS[1], createdAt: now }

  return {
    notebooks: [defaultNotebook, codeNotebook, writingNotebook],
    notes: [
      {
        id: draftId,
        notebookId: defaultNotebook.id,
        title: '',
        content: '',
        tags: [],
        pinned: false,
        favorite: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: demoId,
        notebookId: defaultNotebook.id,
        title: '纸上 · 使用指南与示例',
        content: DEMO_CONTENT,
        tags: ['使用指南', '示例'],
        pinned: true,
        favorite: true,
        createdAt: now - 60_000,
        updatedAt: now - 60_000,
      },
    ],
    activeView: 'all',
    activeNoteId: draftId,
    theme: 'light',
    palette: 'heo',
    collapsedGroups: {},
    collapsedSections: {},
    listCollapsed: false,
    sidebarCollapsed: false,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

const PALETTE_IDS = ['liquid', 'claude', 'ocean', 'forest', 'sunset', 'mono', 'azure', 'ember', 'heo', 'folio']

function normalizeState(raw: unknown): NotepadState | null {
  if (!isRecord(raw) || !Array.isArray(raw.notebooks) || !Array.isArray(raw.notes)) return null

  const notebooks: Notebook[] = raw.notebooks.filter(isRecord).map((item) => ({
    id: String(item.id ?? uid()),
    name: String(item.name ?? '未命名笔记本'),
    color: typeof item.color === 'string' ? item.color : NOTEBOOK_COLORS[0],
    createdAt: Number(item.createdAt) || Date.now(),
  }))

  // v1 备份里被丢进回收站的笔记，迁移时直接丢弃
  const notes: Note[] = raw.notes.filter((item) => {
    if (!isRecord(item)) return false
    return !(typeof item.deletedAt === 'number' && item.deletedAt > 0)
  }).map((item) => ({
    id: String((item as Record<string, unknown>).id ?? uid()),
    notebookId: String((item as Record<string, unknown>).notebookId ?? notebooks[0]?.id ?? ''),
    title: String((item as Record<string, unknown>).title ?? ''),
    content: String((item as Record<string, unknown>).content ?? ''),
    tags: Array.isArray((item as Record<string, unknown>).tags)
      ? ((item as Record<string, unknown>).tags as unknown[]).map((tag) => String(tag)).filter(Boolean)
      : [],
    pinned: Boolean((item as Record<string, unknown>).pinned),
    favorite: Boolean((item as Record<string, unknown>).favorite),
    createdAt: Number((item as Record<string, unknown>).createdAt) || Date.now(),
    updatedAt: Number((item as Record<string, unknown>).updatedAt) || Date.now(),
  }))

  if (!notebooks.length) return null

  const collapsed: Record<string, boolean> = {}
  if (isRecord(raw.collapsedGroups)) {
    Object.entries(raw.collapsedGroups).forEach(([key, value]) => {
      if (typeof value === 'boolean') collapsed[key] = value
    })
  }
  const collapsedSections: Record<string, boolean> = {}
  if (isRecord(raw.collapsedSections)) {
    Object.entries(raw.collapsedSections).forEach(([key, value]) => {
      if (typeof value === 'boolean') collapsedSections[key] = value
    })
  }

  return {
    notebooks,
    notes,
    activeView: typeof raw.activeView === 'string' && raw.activeView !== 'trash' ? raw.activeView : 'all',
    activeNoteId: typeof raw.activeNoteId === 'string' ? raw.activeNoteId : null,
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    palette: typeof raw.palette === 'string' && PALETTE_IDS.includes(raw.palette) ? raw.palette as Palette : 'heo',
    collapsedGroups: collapsed,
    collapsedSections,
    listCollapsed: Boolean(raw.listCollapsed),
    sidebarCollapsed: Boolean(raw.sidebarCollapsed),
  }
}

function loadState(): NotepadState {
  try {
    for (const key of [STORAGE_KEY, LEGACY_KEY]) {
      const stored = localStorage.getItem(key)
      if (!stored) continue
      const parsed = normalizeState(JSON.parse(stored))
      if (parsed) return parsed
    }
  } catch {
    // 数据损坏时回退到初始状态
  }
  return seedState()
}

const state = reactive<NotepadState>(loadState())
const saveStatus = ref<SaveStatus>('saved')
let persistTimer: ReturnType<typeof setTimeout> | undefined

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    saveStatus.value = 'saved'
  } catch {
    saveStatus.value = 'saving'
  }
}

watch(
  state,
  () => {
    saveStatus.value = 'saving'
    clearTimeout(persistTimer)
    persistTimer = setTimeout(persist, 350)
  },
  { deep: true },
)

function activeNotes(): Note[] {
  const live = state.notes
  if (state.activeView === 'favorites') return live.filter((note) => note.favorite)
  if (state.activeView === 'all') return live
  return live.filter((note) => note.notebookId === state.activeView)
}

const visibleNotes = computed<Note[]>(() => {
  const list = activeNotes().slice()
  return list.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return b.updatedAt - a.updatedAt
  })
})

const currentNote = computed<Note | null>(
  () => state.notes.find((note) => note.id === state.activeNoteId) ?? null,
)

const currentNotebook = computed<Notebook | null>(
  () => state.notebooks.find((notebook) => notebook.id === state.activeView) ?? null,
)

/** 空白笔记：无标题、无正文、无标签，离开时自动丢弃 */
function isBlankNote(note: Note): boolean {
  return !note.title.trim() && !note.content.trim() && note.tags.length === 0
}

function discardBlankNote(): void {
  const id = state.activeNoteId
  if (!id) return
  const index = state.notes.findIndex((note) => note.id === id)
  if (index === -1) return
  if (isBlankNote(state.notes[index])) {
    state.notes.splice(index, 1)
    state.activeNoteId = null
  }
}

function setView(view: ViewKey): void {
  discardBlankNote()
  state.activeView = view
  const first = visibleNotes.value[0]
  state.activeNoteId = first?.id ?? null
}

function selectNote(id: string): void {
  if (id === state.activeNoteId) return
  discardBlankNote()
  state.activeNoteId = id
}

function createNote(notebookId?: string): void {
  discardBlankNote()
  const target =
    notebookId ?? (state.activeView !== 'all' && state.activeView !== 'favorites' ? state.activeView : state.notebooks[0]?.id)
  if (!target) return
  const now = Date.now()
  const note: Note = {
    id: uid(),
    notebookId: target,
    title: '',
    content: '',
    tags: [],
    pinned: false,
    favorite: false,
    createdAt: now,
    updatedAt: now,
  }
  state.notes.unshift(note)
  if (state.activeView === 'favorites') state.activeView = 'all'
  state.activeNoteId = note.id
}

function updateNote(id: string, patch: Partial<Omit<Note, 'id' | 'createdAt'>>, touch = true): void {
  const note = state.notes.find((item) => item.id === id)
  if (!note) return
  Object.assign(note, patch)
  if (touch) note.updatedAt = Date.now()
}

function deleteNote(id: string): void {
  const index = state.notes.findIndex((note) => note.id === id)
  if (index === -1) return
  state.notes.splice(index, 1)
  if (state.activeNoteId === id) state.activeNoteId = visibleNotes.value[0]?.id ?? null
}

function addNotebook(): void {
  const name = `新笔记本 ${state.notebooks.length + 1}`
  const notebook: Notebook = {
    id: uid(),
    name,
    color: NOTEBOOK_COLORS[state.notebooks.length % NOTEBOOK_COLORS.length],
    createdAt: Date.now(),
  }
  state.notebooks.push(notebook)
  setView(notebook.id)
}

function renameNotebook(id: string, name: string): void {
  const notebook = state.notebooks.find((item) => item.id === id)
  if (notebook && name.trim()) notebook.name = name.trim()
}

function deleteNotebook(id: string): void {
  if (state.notebooks.length <= 1) return
  const index = state.notebooks.findIndex((notebook) => notebook.id === id)
  if (index === -1) return
  state.notebooks.splice(index, 1)
  const fallback = state.notebooks[0]?.id
  if (!fallback) return
  state.notes.forEach((note) => {
    if (note.notebookId === id) note.notebookId = fallback
  })
  if (state.activeView === id) state.activeView = 'all'
}

function setTheme(theme: Theme): void {
  state.theme = theme
}

function setPalette(palette: Palette): void {
  state.palette = palette
}

function toggleGroup(id: string): void {
  state.collapsedGroups[id] = !state.collapsedGroups[id]
}

function toggleSection(id: string): void {
  state.collapsedSections[id] = !state.collapsedSections[id]
}

function toggleListCollapsed(): void {
  state.listCollapsed = !state.listCollapsed
}

function toggleSidebarCollapsed(): void {
  state.sidebarCollapsed = !state.sidebarCollapsed
}

function noteCount(view: ViewKey): number {
  if (view === 'all') return state.notes.length
  if (view === 'favorites') return state.notes.filter((note) => note.favorite).length
  return state.notes.filter((note) => note.notebookId === view).length
}

function allTags(): string[] {
  const tags = new Set<string>()
  state.notes.forEach((note) => note.tags.forEach((tag) => tags.add(tag)))
  return Array.from(tags).sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

function exportBackup(): void {
  const payload = JSON.stringify(
    { app: '纸上 · Web 记事本', version: 2, exportedAt: new Date().toISOString(), data: state },
    null,
    2,
  )
  downloadFile(`notepad-backup-${new Date().toISOString().slice(0, 10)}.json`, payload, 'application/json')
}

function exportNote(note: Note): void {
  const body = `# ${note.title || '未命名笔记'}\n\n${note.content}\n\n---\n标签：${note.tags.join('、') || '无'}`
  downloadFile(`${note.title || '未命名笔记'}.md`, body, 'text/markdown;charset=utf-8')
}

function downloadFile(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

async function importBackup(file: File): Promise<{ ok: boolean; message: string }> {
  try {
    const parsed = JSON.parse(await file.text())
    const candidate = parsed?.data ?? parsed
    const normalized = normalizeState(candidate)
    if (!normalized) return { ok: false, message: '文件格式不正确，未找到有效笔记数据' }
    state.notebooks = normalized.notebooks
    state.notes = normalized.notes
    state.activeView = 'all'
    state.activeNoteId = normalized.notes[0]?.id ?? null
    state.theme = normalized.theme
    state.palette = normalized.palette
    state.collapsedGroups = normalized.collapsedGroups
    state.collapsedSections = normalized.collapsedSections
    state.listCollapsed = normalized.listCollapsed
    state.sidebarCollapsed = normalized.sidebarCollapsed
    return { ok: true, message: `已导入 ${normalized.notes.length} 篇笔记` }
  } catch {
    return { ok: false, message: '无法解析该文件，请确认是 JSON 备份' }
  }
}

function flush(): void {
  discardBlankNote()
  clearTimeout(persistTimer)
  persist()
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    if (saveStatus.value !== 'saving') return
    discardBlankNote()
    clearTimeout(persistTimer)
    persist()
  })
}

export function useNotepad() {
  return {
    state,
    saveStatus,
    visibleNotes,
    currentNote,
    currentNotebook,
    setView,
    selectNote,
    createNote,
    updateNote,
    deleteNote,
    addNotebook,
    renameNotebook,
    deleteNotebook,
    setTheme,
    setPalette,
    toggleGroup,
    toggleSection,
    toggleListCollapsed,
    toggleSidebarCollapsed,
    noteCount,
    allTags,
    exportBackup,
    exportNote,
    importBackup,
    flush,
  }
}
