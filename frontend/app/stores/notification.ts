import { defineStore } from 'pinia'
import { useApiStore } from './api'

export interface Notification {
  id: number
  userId: number
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error' | 'low_stock' | 'approval' | 'transfer'
  isRead: boolean
  link?: string
  createdAt: string
}

export const useNotificationStore = defineStore('notification', {
  state: () => ({
    notifications: [] as Notification[],
    unreadCount: 0,
    loading: false
  }),

  actions: {
    async fetchNotifications() {
      const api = useApiStore()
      this.loading = true
      try {
        const res = await api.get<{ data: Notification[], unreadCount: number }>('/notifications')
        this.notifications = res.data || []
        this.unreadCount = res.unreadCount || 0
      } catch (err) {
        console.error('Fetch notifications error:', err)
      } finally {
        this.loading = false
      }
    },

    async markAsRead(id: number) {
      const api = useApiStore()
      try {
        await api.patch(`/notifications/${id}/read`, {})
        const index = this.notifications.findIndex(n => n.id === id)
        if (index !== -1 && !this.notifications[index].isRead) {
          this.notifications[index].isRead = true
          this.unreadCount = Math.max(0, this.unreadCount - 1)
        }
      } catch (err) {
        console.error('Mark as read error:', err)
      }
    },

    async markAllAsRead() {
      const api = useApiStore()
      try {
        await api.patch('/notifications/read-all', {})
        this.notifications.forEach(n => n.isRead = true)
        this.unreadCount = 0
      } catch (err) {
        console.error('Mark all as read error:', err)
      }
    }
  }
})
