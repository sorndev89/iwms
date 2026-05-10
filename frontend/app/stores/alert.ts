import { defineStore } from 'pinia'
import { ref } from 'vue'

export type DialogType = 'success' | 'info' | 'warning' | 'error'

interface DialogButton {
  text: string
  class?: string
  action: () => void | Promise<void>
}

interface DialogState {
  show: boolean
  title: string
  message: string
  html?: string
  type: DialogType
  confirmText: string
  cancelText: string
  onConfirm: (() => void) | null
  onCancel: (() => void) | null
  customButtons?: DialogButton[]
}

export const useAlertStore = defineStore('alert', () => {
  const state = ref<DialogState>({
    show: false,
    title: '',
    message: '',
    html: '',
    type: 'info',
    confirmText: 'ຕົກລົງ',
    cancelText: 'ຍົກເລີກ',
    onConfirm: null,
    onCancel: null,
    customButtons: []
  })

  function show(options: Partial<Omit<DialogState, 'show'>>) {
    // Reset optional fields to prevent persistence from previous calls
    state.value.html = ''
    state.value.customButtons = []
    state.value.onConfirm = null
    state.value.onCancel = null
    state.value.message = ''
    
    state.value = {
      ...state.value,
      ...options,
      show: true
    }
  }

  function success(message: string, title = 'ສຳເລັດ') {
    show({ title, message, type: 'success', confirmText: 'ຕົກລົງ' })
  }

  function error(message: string, title = 'ເກີດຂໍ້ຜິດພາດ') {
    show({ title, message, type: 'error', confirmText: 'ເຂົ້າໃຈແລ້ວ' })
  }

  function warning(message: string, title = 'ຄຳເຕືອນ') {
    show({ title, message, type: 'warning', confirmText: 'ຕົກລົງ' })
  }

  function info(message: string, title = 'ຂໍ້ມູນ') {
    show({ title, message, type: 'info', confirmText: 'ຕົກລົງ' })
  }

  function close() {
    if (state.value.onCancel) state.value.onCancel()
    state.value.show = false
  }

  function confirm() {
    if (state.value.onConfirm) state.value.onConfirm()
    state.value.show = false
  }

  function dismiss() {
    state.value.show = false
  }

  return { state, success, error, warning, info, close, confirm, dismiss, show }
})
