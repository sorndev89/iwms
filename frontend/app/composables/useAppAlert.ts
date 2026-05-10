import { useAlertStore } from '~/stores/alert'

export const useAppAlert = () => {
  const store = useAlertStore()
  
  return {
    success: store.success,
    error: store.error,
    warning: store.warning,
    info: store.info,
    show: store.show
  }
}
