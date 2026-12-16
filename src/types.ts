export const PALETTES = [
  { id: 'liquid', label: '青绿', color: '#059e8e' },
  { id: 'claude', label: '暖陶', color: '#c15f3c' },
  { id: 'ocean', label: '海蓝', color: '#2563a8' },
  { id: 'forest', label: '森绿', color: '#3a8a58' },
  { id: 'sunset', label: '落日', color: '#e0662f' },
  { id: 'mono', label: '墨灰', color: '#3c4a59' },
  { id: 'azure', label: '天青', color: '#0d8b9c' },
  { id: 'ember', label: '琥珀', color: '#b06a2c' },
  { id: 'heo', label: '靛蓝', color: '#425aef' },
  { id: 'folio', label: '纸墨', color: '#b03a26' },
] as const

export type Palette = (typeof PALETTES)[number]['id']

export interface Notebook {
  id: string
  name: string
  color: string
  createdAt: number
}

export interface Note {
  id: string
  notebookId: string
  title: string
  content: string
  tags: string[]
  pinned: boolean
  favorite: boolean
  createdAt: number
  updatedAt: number
}

export type ViewKey = 'all' | 'favorites' | string

export type Theme = 'light' | 'dark'

export interface NotepadState {
  notebooks: Notebook[]
  notes: Note[]
  activeView: ViewKey
  activeNoteId: string | null
  theme: Theme
  palette: Palette
  collapsedGroups: Record<string, boolean>
  collapsedSections: Record<string, boolean>
  listCollapsed: boolean
  sidebarCollapsed: boolean
}

export type SaveStatus = 'saved' | 'saving'
