<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch, watchEffect } from 'vue'
import NoteSidebar from './components/NoteSidebar.vue'
import NoteList from './components/NoteList.vue'
import NoteEditor from './components/NoteEditor.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import ShortcutsDialog from './components/ShortcutsDialog.vue'
import { useNotepad } from './composables/useNotepad'
import type { Note } from './types'

const { state, visibleNotes, currentNote, currentNotebook, createNote, addNotebook, updateNote, flush, selectNote } = useNotepad()

const searchQuery = ref('')
const sortMode = ref<'updated' | 'created' | 'title'>('updated')
const sidebarOpen = ref(false)
const shortcutsOpen = ref(false)
const mobilePane = ref<'list' | 'editor'>('list')
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

const viewTitle = computed(() => {
  if (state.activeView === 'all') return '全部笔记'
  if (state.activeView === 'favorites') return '我的收藏'
  return currentNotebook.value?.name ?? '笔记本'
})

const grouped = computed(() => state.activeView === 'all' || state.activeView === 'favorites')

const filteredNotes = computed<Note[]>(() => {
  const keyword = searchQuery.value.trim().toLowerCase()
  let list = visibleNotes.value
  if (keyword) {
    list = list.filter((note) =>
      note.title.toLowerCase().includes(keyword) ||
      note.content.toLowerCase().includes(keyword) ||
      note.tags.some((tag) => tag.toLowerCase().includes(keyword)),
    )
  }
  const copy = list.slice()
  if (sortMode.value === 'title') {
    copy.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))
  } else if (sortMode.value === 'created') {
    copy.sort((a, b) => b.createdAt - a.createdAt)
  }
  return copy
})

function notify(message: string): void {
  toast.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = '' }, 2600)
}

function openNote(id: string): void {
  selectNote(id)
  mobilePane.value = 'editor'
}

function handleCreated(): void {
  nextTick(() => { mobilePane.value = 'editor' })
}

function searchTag(tag: string): void {
  searchQuery.value = tag
  sortMode.value = 'updated'
}

watch(() => state.activeView, () => {
  sidebarOpen.value = false
  mobilePane.value = 'list'
})

// 始终保留一篇可直接书写的空白笔记；空白笔记被丢弃后自动补一篇
watch(currentNote, (note) => {
  if (!note) createNote()
})

watchEffect(() => {
  document.documentElement.dataset.theme = state.theme
  document.documentElement.dataset.palette = state.palette
})

function onKeydown(event: KeyboardEvent): void {
  const mod = event.ctrlKey || event.metaKey
  const key = event.key.toLowerCase()

  if (mod && event.shiftKey && key === 'n') {
    event.preventDefault()
    addNotebook()
    notify('已新建笔记本')
    return
  }
  if (mod && event.shiftKey && key === 'p' && currentNote.value) {
    event.preventDefault()
    const note = currentNote.value
    updateNote(note.id, { pinned: !note.pinned }, false)
    notify(note.pinned ? '已取消置顶' : '已置顶笔记')
    return
  }
  if (mod && event.shiftKey && key === 'f' && currentNote.value) {
    event.preventDefault()
    const note = currentNote.value
    updateNote(note.id, { favorite: !note.favorite }, false)
    notify(note.favorite ? '已取消收藏' : '已收藏笔记')
    return
  }
  if (mod && !event.shiftKey && key === 'n') {
    event.preventDefault()
    createNote()
    mobilePane.value = 'editor'
    return
  }
  if (mod && !event.shiftKey && key === 's') {
    event.preventDefault()
    flush()
    notify('已保存到本机')
    return
  }
  if (mod && !event.shiftKey && key === 'f') {
    event.preventDefault()
    document.querySelector<HTMLInputElement>('.search-box input')?.focus()
    return
  }
  if (mod && event.key === '/') {
    event.preventDefault()
    shortcutsOpen.value = !shortcutsOpen.value
    return
  }
  if (event.key === 'Escape') {
    sidebarOpen.value = false
    shortcutsOpen.value = false
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="app-shell">
    <NoteSidebar
      :class="{ open: sidebarOpen }"
      @close="sidebarOpen = false"
      @created="handleCreated"
      @search-tag="searchTag"
      @notify="notify"
      @shortcuts="shortcutsOpen = true"
    />
    <div v-if="sidebarOpen" class="mobile-backdrop" @click="sidebarOpen = false" />

    <main class="workspace" :class="{ 'show-editor': mobilePane === 'editor' }">
      <NoteList
        v-model="searchQuery"
        v-model:sort="sortMode"
        :notes="filteredNotes"
        :active-id="state.activeNoteId"
        :title="viewTitle"
        :total="visibleNotes.length"
        :grouped="grouped"
        @select="openNote"
        @created="handleCreated"
        @open-menu="sidebarOpen = true"
        @select-tag="searchTag"
        @notify="notify"
      />
      <NoteEditor :note="currentNote" @back="mobilePane = 'list'" @notify="notify" />
    </main>

    <transition name="toast">
      <div v-if="toast" class="toast">{{ toast }}</div>
    </transition>
    <ConfirmDialog />
    <ShortcutsDialog :open="shortcutsOpen" @close="shortcutsOpen = false" />
  </div>
</template>
