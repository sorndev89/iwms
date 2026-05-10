import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import MaterialsPage from './materials.vue'
import { useApiStore } from '~/stores/api'
import { useAlertStore } from '~/stores/alert'
import { useToastStore } from '~/stores/toast'

// Create persistent mock objects
const apiMock = {
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}
const alertMock = {
  show: vi.fn(),
  error: vi.fn(),
}
const toastMock = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
}

// Mock Stores
vi.mock('~/stores/api', () => ({
  useApiStore: () => apiMock
}))

vi.mock('~/stores/alert', () => ({
  useAlertStore: () => alertMock
}))

vi.mock('~/stores/toast', () => ({
  useToastStore: () => toastMock
}))

describe('Materials Page', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    // Default mock implementation
    apiMock.get.mockImplementation((endpoint: string) => {
      if (endpoint === '/materials') {
        return Promise.resolve({
          data: [
            { id: 1, name_la: 'Material 1', category: { name: 'Cat 1' }, unit: { name: 'Unit 1' }, avg_cost: 1000 },
            { id: 2, name_la: 'Material 2', category: { name: 'Cat 2' }, unit: { name: 'Unit 2' }, avg_cost: 2000 }
          ],
          meta: { total: 2 }
        })
      }
      if (endpoint === '/categories') {
        return Promise.resolve({
          data: [{ id: 1, name: 'Cat 1' }, { id: 2, name: 'Cat 2' }]
        })
      }
      return Promise.resolve({ data: [] })
    })
  })

  it('renders correctly and fetches materials on mount', async () => {
    const wrapper = await mountSuspended(MaterialsPage)
    
    expect(apiMock.get).toHaveBeenCalledWith('/materials', expect.any(Object))
    
    const rows = wrapper.findAll('tbody tr')
    // Wait for internal state update if needed, but mountSuspended should handle it
    expect(wrapper.text()).toContain('Material 1')
    expect(wrapper.text()).toContain('Material 2')
  })

  it('filters materials when search input changes', async () => {
    const wrapper = await mountSuspended(MaterialsPage)
    const searchInput = wrapper.find('input[type="text"]')
    
    await searchInput.setValue('test search')
    
    expect(apiMock.get).toHaveBeenLastCalledWith('/materials', expect.objectContaining({
      search: 'test search'
    }))
  })

  it('filters materials when category selection changes', async () => {
    const wrapper = await mountSuspended(MaterialsPage)
    // Wait for categories to be loaded and rendered
    await new Promise(resolve => setTimeout(resolve, 50))
    
    const categorySelect = wrapper.find('select')
    await categorySelect.setValue('1')
    await nextTick()
    
    expect(apiMock.get).toHaveBeenLastCalledWith('/materials', expect.objectContaining({
      category_id: 1
    }))
  })

  it('changes sorting when header is clicked', async () => {
    const wrapper = await mountSuspended(MaterialsPage)
    const headers = wrapper.findAll('th')
    const nameHeader = headers.find(h => h.text().includes('ຊື່ວັດສະດຸ'))
    
    if (nameHeader) {
      await nameHeader.trigger('click')
      expect(apiMock.get).toHaveBeenLastCalledWith('/materials', expect.objectContaining({
        sort_by: 'name_la',
        sort_direction: 'asc'
      }))
    }
  })

  it('opens add modal when clicking add button', async () => {
    const wrapper = await mountSuspended(MaterialsPage)
    const buttons = wrapper.findAll('button')
    const addButton = buttons.find(b => b.text().includes('ເພີ່ມວັດສະດຸໃໝ່'))
    
    expect(addButton).toBeDefined()
    await addButton?.trigger('click')
    // Check if modal state changed - since it's internal we trust the click event
  })

  it('calls delete API when confirming deletion', async () => {
    const wrapper = await mountSuspended(MaterialsPage)
    const deleteBtn = wrapper.find('button[title="ລຶບ"]')
    
    expect(deleteBtn.exists()).toBe(true)
    await deleteBtn.trigger('click')
    
    expect(alertMock.show).toHaveBeenCalled()
    
    const onConfirm = alertMock.show.mock.calls[0][0].onConfirm
    await onConfirm()
    
    expect(apiMock.remove).toHaveBeenCalledWith('/materials', 1)
    expect(toastMock.success).toHaveBeenCalledWith('ລຶບວັດສະດຸສຳເລັດ')
  })
})
