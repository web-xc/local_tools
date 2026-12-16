import { reactive } from 'vue'

interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

const dialog = reactive({
  visible: false,
  title: '',
  message: '',
  confirmText: '删除',
  cancelText: '取消',
  danger: true,
})

let resolveFn: ((value: boolean) => void) | null = null

function ask(options: ConfirmOptions): Promise<boolean> {
  dialog.title = options.title
  dialog.message = options.message
  dialog.confirmText = options.confirmText ?? '删除'
  dialog.cancelText = options.cancelText ?? '取消'
  dialog.danger = options.danger ?? true
  dialog.visible = true
  return new Promise((resolve) => { resolveFn = resolve })
}

function settle(value: boolean): void {
  dialog.visible = false
  resolveFn?.(value)
  resolveFn = null
}

export function useConfirm() {
  return { dialog, ask, settle }
}
