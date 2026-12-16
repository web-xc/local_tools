<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  ArrowLeft, Bold, CalendarDays, Check, Code2, Copy, Download, FileText,
  Heading2, Italic, Link2, List, ListChecks, PenLine, Pin, Printer,
  Quote, Star, Strikethrough, Table2, Trash2, X,
} from 'lucide-vue-next'
import { useNotepad } from '../composables/useNotepad'
import NotebookPicker from './NotebookPicker.vue'
import { renderMarkdown, htmlToMarkdown } from '../utils/markdown'
import { countWords, formatDate } from '../utils/format'
import type { Note } from '../types'

const props = defineProps<{ note: Note | null }>()
const emit = defineEmits<{ back: []; notify: [message: string] }>()

const { saveStatus, updateNote, exportNote, deleteNote, createNote } = useNotepad()

const editing = ref(false)
const liveHtml = ref('')
const liveTimer: { value: ReturnType<typeof setTimeout> | undefined } = { value: undefined }
const tagDraft = ref('')
const titleEl = ref<HTMLElement | null>(null)
const previewEl = ref<HTMLElement | null>(null)

function syncLive(): void {
  liveHtml.value = props.note?.content ? renderMarkdown(props.note.content) : ''
}

watch(
  () => props.note?.id,
  () => {
    editing.value = Boolean(props.note && !props.note.title && !props.note.content)
    tagDraft.value = ''
    clearTimeout(liveTimer.value)
    syncLive()
    nextTick(() => {
      if (titleEl.value && props.note) titleEl.value.textContent = props.note.title
    })
  },
  { immediate: true },
)

function flushLive(): void {
  const note = props.note
  const el = previewEl.value
  if (!note || !el || editing.value) return
  const md = htmlToMarkdown(el)
  if (md !== note.content) updateNote(note.id, { content: md })
}

function onLiveInput(): void {
  clearTimeout(liveTimer.value)
  liveTimer.value = setTimeout(flushLive, 220)
}

function onPreviewClick(event: MouseEvent): void {
  const target = event.target as HTMLElement
  if (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'checkbox') {
    requestAnimationFrame(flushLive)
  }
}

function toggleMode(): void {
  if (editing.value) {
    syncLive()
    editing.value = false
  } else {
    flushLive()
    editing.value = true
  }
}

function onKeydown(event: KeyboardEvent): void {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'e') {
    event.preventDefault()
    toggleMode()
  }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(liveTimer.value)
})

function exec(command: string, value?: string): void {
  previewEl.value?.focus()
  document.execCommand(command, false, value)
  flushLive()
}

function insertRich(kind: 'task' | 'table' | 'code'): void {
  previewEl.value?.focus()
  const html =
    kind === 'task'
      ? '<ul><li><input type="checkbox" class="task-check"> 待办事项</li></ul>'
      : kind === 'table'
        ? '<table><tbody><tr><td>列 1</td><td>列 2</td></tr><tr><td>内容</td><td>内容</td></tr></tbody></table><p><br></p>'
        : '<pre><code>在这里输入代码</code></pre><p><br></p>'
  document.execCommand('insertHTML', false, html)
  flushLive()
}

const tools = [
  { label: 'H1', hint: '一级标题', before: '# ', after: '', placeholder: '标题' },
  { label: 'H2', hint: '二级标题', before: '## ', after: '', placeholder: '标题' },
  { label: 'B', hint: '加粗', before: '**', after: '**', placeholder: '加粗文字' },
  { label: 'I', hint: '斜体', before: '*', after: '*', placeholder: '斜体文字' },
  { label: 'S', hint: '删除线', before: '~~', after: '~~', placeholder: '删除线文字' },
  { label: '❝', hint: '引用', before: '> ', after: '', placeholder: '引用文字' },
  { label: '•', hint: '无序列表', before: '- ', after: '', placeholder: '列表项' },
  { label: '✓', hint: '待办清单', before: '- [ ] ', after: '', placeholder: '待办事项' },
  { label: '</>', hint: '行内代码', before: '`', after: '`', placeholder: '代码' },
] as const

function insertMarkup(before: string, after: string, placeholder: string): void {
  const note = props.note
  const el = textarea.value
  if (!note || !el) return
  const start = el.selectionStart
  const end = el.selectionEnd
  const selected = note.content.slice(start, end) || placeholder
  const next = note.content.slice(0, start) + before + selected + after + note.content.slice(end)
  updateNote(note.id, { content: next })
  nextTick(() => {
    el.focus()
    const caret = start + before.length + selected.length
    el.setSelectionRange(caret, caret)
  })
}

function insertBlock(text: string): void {
  const note = props.note
  const el = textarea.value
  if (!note || !el) return
  const start = el.selectionStart
  const next = `${note.content.slice(0, start)}${text}${note.content.slice(el.selectionEnd)}`
  updateNote(note.id, { content: next })
  nextTick(() => {
    el.focus()
    el.setSelectionRange(start + text.length, start + text.length)
  })
}

const textarea = ref<HTMLTextAreaElement | null>(null)
const today = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })

function addTags(): void {
  const note = props.note
  if (!note) return
  const parts = tagDraft.value.split(/[,，\s]+/).map((tag) => tag.trim()).filter(Boolean)
  if (!parts.length) return
  updateNote(note.id, { tags: Array.from(new Set([...note.tags, ...parts])) })
  tagDraft.value = ''
}

function removeTag(tag: string): void {
  const note = props.note
  if (!note) return
  updateNote(note.id, { tags: note.tags.filter((item) => item !== tag) })
}

function onTitleInput(): void {
  const note = props.note
  if (!note || !titleEl.value) return
  updateNote(note.id, { title: titleEl.value.textContent ?? '' })
}

function onContentInput(event: Event): void {
  const note = props.note
  if (!note) return
  updateNote(note.id, { content: (event.target as HTMLTextAreaElement).value })
}

async function copyMarkdown(): Promise<void> {
  const note = props.note
  if (!note) return
  try {
    await navigator.clipboard.writeText(`# ${note.title || '未命名笔记'}\n\n${note.content}`)
  } catch {
    // 剪贴板不可用时静默失败
  }
}

function removeNote(): void {
  const note = props.note
  if (!note) return
  deleteNote(note.id)
  emit('notify', '笔记已删除')
}

const printStyles = `
  body { font-family: -apple-system, 'Segoe UI', 'Microsoft YaHei', sans-serif; color: #1c1c1c; line-height: 1.7; }
  h1 { font-size: 26px; margin: 0 0 6px; }
  .np-doc-meta { color: #888; font-size: 12px; margin-bottom: 24px; border-bottom: 1px solid #ddd; padding-bottom: 12px; }
  pre { background: #f5f5f5; padding: 12px; border-radius: 6px; overflow: auto; }
  code { font-family: Consolas, monospace; }
  blockquote { border-left: 3px solid #999; margin-left: 0; padding-left: 14px; color: #555; }
  table { border-collapse: collapse; }
  th, td { border: 1px solid #ccc; padding: 6px 10px; }
  input[type=checkbox] { margin-right: 6px; }
`

function docHtml(): string | null {
  const note = props.note
  if (!note) return null
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${note.title || '未命名笔记'}</title><style>${printStyles}</style></head><body>` +
    `<h1>${note.title || '未命名笔记'}</h1>` +
    `<div class="np-doc-meta">${note.tags.map((t) => `# ${t}`).join('　')}</div>` +
    renderMarkdown(note.content) +
    `</body></html>`
}

function printNote(): void {
  const html = docHtml()
  if (!html) return
  const win = window.open('', '_blank')
  if (!win) {
    emit('notify', '请允许弹窗后再试')
    return
  }
  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 250)
}

function exportWord(): void {
  const html = docHtml()
  if (!html) return
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${props.note?.title || '未命名笔记'}.doc`
  link.click()
  URL.revokeObjectURL(url)
  emit('notify', '已导出 Word 文档')
}

</script>

<template>
  <section class="editor">
    <template v-if="note">
      <header class="editor-header">
        <button class="icon-btn mobile-only" v-tooltip="'返回列表'" @click="emit('back')"><ArrowLeft :size="19" /></button>
        <div class="save-state" :class="{ saving: saveStatus === 'saving' }">
          <span class="status-dot" :class="{ busy: saveStatus === 'saving' }" />
          {{ saveStatus === 'saving' ? '保存中…' : '已保存' }}
        </div>
        <div class="editor-header-spacer" />
        <div class="header-actions">
          <button class="mode-switch" :class="{ editing }" v-tooltip="editing ? '返回所见即所得预览  Ctrl + E' : '切换到源码编辑  Ctrl + E'" @click="toggleMode">
            <PenLine v-if="!editing" :size="14" />
            <Check v-else :size="14" />
            {{ editing ? '预览' : '源码' }}
          </button>
          <button class="header-icon" :class="{ on: note.pinned }" v-tooltip="note.pinned ? '取消置顶' : '置顶笔记  Ctrl + Shift + P'" @click="updateNote(note.id, { pinned: !note.pinned }, false)"><Pin :size="17" /></button>
          <button class="header-icon" :class="{ on: note.favorite }" v-tooltip="note.favorite ? '取消收藏' : '收藏笔记  Ctrl + Shift + F'" @click="updateNote(note.id, { favorite: !note.favorite }, false)"><Star :size="17" /></button>
          <button class="header-icon optional" v-tooltip="'复制为 Markdown'" @click="copyMarkdown"><Copy :size="17" /></button>
          <button class="header-icon optional" v-tooltip="'打印 / 另存为 PDF'" @click="printNote"><Printer :size="17" /></button>
          <button class="header-icon optional" v-tooltip="'导出为 Word 文档'" @click="exportWord"><FileText :size="17" /></button>
          <button class="header-icon optional" v-tooltip="'导出为 Markdown'" @click="exportNote(note)"><Download :size="17" /></button>
          <button class="header-icon danger" v-tooltip="'删除笔记'" @click="removeNote"><Trash2 :size="17" /></button>
        </div>
      </header>

      <!-- 所见即所得预览：直接点击正文即可编辑 -->
      <div v-if="!editing" class="editor-body preview-body">
        <div class="preview-head">
          <h1 ref="titleEl" class="preview-title editable" contenteditable="true" spellcheck="false" placeholder="未命名笔记" @input="onTitleInput" @keydown.enter.prevent />
          <div class="note-meta">
            <NotebookPicker
              :model-value="note.notebookId"
              @update:model-value="updateNote(note.id, { notebookId: $event })"
            />
            <span class="meta-divider" />
            <span class="meta-date">更新于 {{ formatDate(note.updatedAt) }}</span>
          </div>
          <div class="tags-row">
            <span v-for="tag in note.tags" :key="tag" class="editor-tag">
              # {{ tag }}
              <button v-tooltip="'移除标签'" @click="removeTag(tag)"><X :size="12" /></button>
            </span>
            <input
              v-model="tagDraft"
              class="tag-input"
              placeholder="+ 添加标签"
              @keydown.enter.prevent="addTags"
              @blur="addTags"
            />
          </div>
        </div>

        <div class="rich-toolbar">
          <button v-tooltip="'加粗'" @click="exec('bold')"><Bold :size="15" /></button>
          <button v-tooltip="'斜体'" @click="exec('italic')"><Italic :size="15" /></button>
          <button v-tooltip="'删除线'" @click="exec('strikeThrough')"><Strikethrough :size="15" /></button>
          <button v-tooltip="'行内代码'" @click="exec('insertHTML', '<code>代码</code>')"><Code2 :size="15" /></button>
          <button v-tooltip="'链接'" @click="exec('createLink', 'https://')"><Link2 :size="15" /></button>
          <span class="tool-sep" />
          <button v-tooltip="'二级标题'" @click="exec('formatBlock', 'h2')"><Heading2 :size="15" /></button>
          <button v-tooltip="'引用'" @click="exec('formatBlock', 'blockquote')"><Quote :size="15" /></button>
          <button v-tooltip="'无序列表'" @click="exec('insertUnorderedList')"><List :size="15" /></button>
          <button v-tooltip="'待办清单'" @click="insertRich('task')"><ListChecks :size="15" /></button>
          <button v-tooltip="'插入表格'" @click="insertRich('table')"><Table2 :size="15" /></button>
          <button v-tooltip="'插入代码块'" @click="insertRich('code')"><FileText :size="15" /></button>
        </div>

        <div
          ref="previewEl"
          class="markdown-preview live-preview"
          :class="{ empty: !liveHtml }"
          v-html="liveHtml"
          contenteditable="true"
          spellcheck="false"
          @input="onLiveInput"
          @blur="flushLive"
          @click="onPreviewClick"
        />
        <div v-if="!liveHtml" class="live-placeholder">点击这里开始书写，所见即所得</div>
      </div>

      <!-- 源码编辑模式 -->
      <div v-else class="editor-body">
        <div class="title-wrap">
          <input
            class="note-title"
            :value="note.title"
            placeholder="未命名笔记"
            @input="updateNote(note.id, { title: ($event.target as HTMLInputElement).value })"
          />
          <div class="title-rule" />
        </div>

        <div class="note-meta">
          <NotebookPicker
            :model-value="note.notebookId"
            @update:model-value="updateNote(note.id, { notebookId: $event })"
          />
          <span class="meta-divider" />
          <span class="meta-date">更新于 {{ formatDate(note.updatedAt) }}</span>
        </div>

        <div class="tags-row">
          <span v-for="tag in note.tags" :key="tag" class="editor-tag">
            # {{ tag }}
            <button v-tooltip="'移除标签'" @click="removeTag(tag)"><X :size="12" /></button>
          </span>
          <input v-model="tagDraft" class="tag-input" placeholder="+ 添加标签" @keydown.enter.prevent="addTags" @blur="addTags" />
        </div>

        <div class="writing-area">
          <div class="editor-toolbar">
            <div class="tool-group">
              <button v-for="tool in tools" :key="tool.label" v-tooltip="`插入${tool.hint}`" @click="insertMarkup(tool.before, tool.after, tool.placeholder)">{{ tool.label }}</button>
              <span class="tool-sep" />
              <button v-tooltip="'插入表格'" @click="insertBlock('\n| 列 1 | 列 2 |\n| --- | --- |\n| 内容 | 内容 |\n')"><Table2 :size="14" /></button>
              <button v-tooltip="'插入代码块'" @click="insertBlock('\n```\n代码\n```\n')"><Code2 :size="14" /></button>
              <button v-tooltip="'插入今天日期'" @click="insertBlock(today)"><CalendarDays :size="14" /></button>
            </div>
            <button class="preview-toggle" v-tooltip="'返回所见即所得预览  Ctrl + E'" @click="toggleMode">
              <Check :size="15" /> 预览
            </button>
          </div>
          <textarea
            ref="textarea"
            class="note-content"
            :value="note.content"
            spellcheck="false"
            placeholder="在这里写下你的想法…支持 Markdown 语法"
            @input="onContentInput"
          />
        </div>
      </div>

      <footer class="editor-footer">
        <div class="footer-left">
          <span><FileText :size="14" /> {{ countWords(note.content) }} 字</span>
          <span class="meta-divider" />
          <span>{{ note.content.split('\n').length }} 行</span>
        </div>
        <div class="footer-right">
          <span class="mode-hint">{{ editing ? '源码编辑 · 更改自动保存在本机' : '预览模式 · 直接点击正文即可编辑' }}</span>
        </div>
      </footer>
    </template>

    <div v-else class="editor-empty">
      <div class="empty-ring"><FileText :size="34" /></div>
      <h2>选择一篇笔记</h2>
      <p>或从左侧开始一篇全新的记录</p>
      <button class="empty-action" @click="createNote()"><PenLine :size="16" /> 开始书写</button>
    </div>
  </section>
</template>
