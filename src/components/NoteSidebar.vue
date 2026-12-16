<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import {
  Check, ChevronDown, Download, FileText, Keyboard, Moon, PanelLeftClose,
  PanelLeftOpen, Plus, Star, Sun, Trash2, Upload, X,
} from 'lucide-vue-next'
import { useNotepad } from '../composables/useNotepad'
import { useConfirm } from '../composables/useConfirm'
import { PALETTES } from '../types'
import type { Notebook } from '../types'

const emit = defineEmits<{
  close: []
  created: []
  'search-tag': [tag: string]
  notify: [message: string]
  shortcuts: []
}>()

const {
  state, setView, createNote, addNotebook, renameNotebook, deleteNotebook,
  noteCount, allTags, exportBackup, importBackup, setTheme, setPalette,
  toggleSection, toggleSidebarCollapsed,
} = useNotepad()

const { ask } = useConfirm()

const editingId = ref<string | null>(null)
const editingName = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const renameInput = ref<HTMLInputElement | null>(null)
const paletteOpen = ref(false)

const primaryViews = [
  { key: 'all', label: '全部笔记', icon: FileText },
  { key: 'favorites', label: '我的收藏', icon: Star },
] as const

function collapsed(id: string): boolean {
  return Boolean(state.collapsedSections[id])
}

function go(view: string): void {
  setView(view)
  emit('close')
}

function startRename(notebook: Notebook): void {
  editingId.value = notebook.id
  editingName.value = notebook.name
  nextTick(() => renameInput.value?.select())
}

function commitRename(): void {
  if (editingId.value) renameNotebook(editingId.value, editingName.value)
  editingId.value = null
}

function cancelRename(): void {
  editingId.value = null
}

async function removeNotebook(notebook: Notebook): Promise<void> {
  if (state.notebooks.length <= 1) {
    emit('notify', '至少需要保留一个笔记本')
    return
  }
  const ok = await ask({
    title: '删除笔记本',
    message: `「${notebook.name}」将被删除，其中的笔记会移动到其他笔记本。`,
  })
  if (ok) deleteNotebook(notebook.id)
}

async function onImport(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const result = await importBackup(file)
  emit('notify', result.message)
  input.value = ''
  if (result.ok) emit('close')
}

function closePaletteOnOutside(event: MouseEvent): void {
  const target = event.target as HTMLElement
  if (!target.closest('.appearance-wrap')) paletteOpen.value = false
}

onMounted(() => document.addEventListener('click', closePaletteOnOutside))
onUnmounted(() => document.removeEventListener('click', closePaletteOnOutside))
</script>

<template>
  <aside class="sidebar" :class="{ collapsed: state.sidebarCollapsed }">
    <div class="brand">
      <div class="brand-mark">纸</div>
      <div class="brand-text label">
        <strong>纸上</strong>
        <span>WEB NOTEBOOK</span>
      </div>
      <button
        class="icon-btn sidebar-toggle desktop-only"
        v-tooltip="state.sidebarCollapsed ? '展开侧栏' : '折叠侧栏'"
        @click="toggleSidebarCollapsed"
      >
        <PanelLeftOpen v-if="state.sidebarCollapsed" :size="17" />
        <PanelLeftClose v-else :size="17" />
      </button>
      <button class="icon-btn mobile-only" v-tooltip="'关闭菜单'" @click="emit('close')"><X :size="18" /></button>
    </div>

    <button
      class="new-note-btn"
      v-tooltip="'新建笔记  Ctrl + N'"
      @click="createNote(); emit('created'); emit('close')"
    >
      <Plus :size="17" :stroke-width="2.4" />
      <span class="label">新建笔记</span>
      <kbd class="label">Ctrl N</kbd>
    </button>

    <nav class="sidebar-nav">
      <button
        v-for="item in primaryViews"
        :key="item.key"
        class="nav-item"
        :class="{ active: state.activeView === item.key }"
        v-tooltip="item.label"
        @click="go(item.key)"
      >
        <component :is="item.icon" :size="17" />
        <span class="label">{{ item.label }}</span>
        <span class="nav-count label">{{ noteCount(item.key) }}</span>
      </button>
    </nav>

    <div class="sidebar-section">
      <div class="section-title">
        <button class="section-collapse" v-tooltip="collapsed('notebooks') ? '展开笔记本' : '折叠笔记本'" @click="toggleSection('notebooks')">
          <ChevronDown :size="13" class="section-caret" :class="{ collapsed: collapsed('notebooks') }" />
          <span class="label">笔记本</span>
        </button>
        <button class="icon-btn label" v-tooltip="'新建笔记本  Ctrl + Shift + N'" @click="addNotebook"><Plus :size="15" /></button>
      </div>
      <div v-show="!collapsed('notebooks')" class="notebook-list">
        <div
          v-for="notebook in state.notebooks"
          :key="notebook.id"
          class="notebook-row"
          :class="{ active: state.activeView === notebook.id }"
        >
          <button class="notebook-main" v-tooltip="notebook.name" @click="go(notebook.id)" @dblclick="startRename(notebook)">
            <span class="notebook-dot" :style="{ background: notebook.color }" />
            <input
              v-if="editingId === notebook.id"
              ref="renameInput"
              v-model="editingName"
              class="rename-input"
              @click.stop
              @keydown.enter.prevent="commitRename"
              @keydown.esc.prevent="cancelRename"
              @blur="commitRename"
            />
            <template v-else>
              <span class="notebook-name label">{{ notebook.name }}</span>
              <span class="nav-count label">{{ noteCount(notebook.id) }}</span>
            </template>
          </button>
          <button class="notebook-delete label" v-tooltip="'删除笔记本'" @click="removeNotebook(notebook)">
            <Trash2 :size="14" />
          </button>
        </div>
      </div>
    </div>

    <div v-if="allTags().length" class="sidebar-section tag-section">
      <div class="section-title">
        <button class="section-collapse" v-tooltip="collapsed('tags') ? '展开标签' : '折叠标签'" @click="toggleSection('tags')">
          <ChevronDown :size="13" class="section-caret" :class="{ collapsed: collapsed('tags') }" />
          <span class="label">标签</span>
        </button>
      </div>
      <div v-show="!collapsed('tags')" class="tag-cloud">
        <button v-for="tag in allTags()" :key="tag" class="tag-chip" v-tooltip="`筛选标签 ${tag}`" @click="emit('search-tag', tag); emit('close')">
          # {{ tag }}
        </button>
      </div>
    </div>

    <div class="sidebar-footer">
      <button class="footer-btn label" v-tooltip="'导出 JSON 备份'" @click="exportBackup"><Download :size="16" /> 导出备份</button>
      <button class="footer-btn label" v-tooltip="'导入 JSON 备份'" @click="fileInput?.click()"><Upload :size="16" /> 导入备份</button>
      <button class="footer-icon" v-tooltip="'快捷键说明  Ctrl + /'" @click="emit('shortcuts')"><Keyboard :size="16" /></button>

      <div class="appearance-wrap">
        <button
          class="palette-trigger"
          :class="{ open: paletteOpen }"
          v-tooltip="'配色与主题'"
          @click.stop="paletteOpen = !paletteOpen"
        >
          <span class="trigger-dot" />
        </button>
        <div v-if="paletteOpen" class="palette-panel" @click.stop>
          <div class="palette-heading">
            <span>配色方案</span>
            <span>10 套</span>
          </div>
          <div class="palette-grid">
            <button
              v-for="palette in PALETTES"
              :key="palette.id"
              class="palette-swatch"
              :class="{ active: state.palette === palette.id }"
              v-tooltip="palette.label"
              @click="setPalette(palette.id)"
            >
              <span class="palette-dot" :style="{ background: palette.color }">
                <Check v-if="state.palette === palette.id" :size="12" color="#fff" :stroke-width="3" />
              </span>
              <span class="palette-label">{{ palette.label }}</span>
            </button>
          </div>
          <div class="palette-theme">
            <button :class="{ active: state.theme === 'light' }" @click="setTheme('light')"><Sun :size="14" /> 浅色</button>
            <button :class="{ active: state.theme === 'dark' }" @click="setTheme('dark')"><Moon :size="14" /> 深色</button>
          </div>
        </div>
      </div>

      <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="onImport" />
    </div>
  </aside>
</template>
