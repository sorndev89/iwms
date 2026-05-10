import { defineStore } from 'pinia'
import axios, { type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig, type AxiosResponse, type AxiosError } from 'axios'
import { useAuthStore } from './auth'
import { useToastStore } from './toast'
import { useRuntimeConfig } from '#app'

export const useApiStore = defineStore('api', () => {
  const config = useRuntimeConfig()
  const apiUrl = '/api'
  const toast = useToastStore()
  
  // ສ້າງ Axios Client
  const client: AxiosInstance = axios.create({
    baseURL: apiUrl as string,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }
  })

  // ແນບ Token ໃສ່ທຸກໆ Request ອັດຕະໂນມັດ
  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const auth = useAuthStore()
    if (auth.token && config.headers) {
      config.headers.Authorization = `Bearer ${auth.token}`
    }
    return config
  })

  // ຈັດການ Error ກາງ (ຖ້າຕ້ອງການ)
  client.interceptors.response.use(
    (response: AxiosResponse) => response,
    (error: AxiosError) => {
      // ກໍລະນີດຶງຂໍ້ມູນແລ້ວ Token ໝົດອາຍຸ ຫຼື 401 
      if (error.response?.status === 401) {
        const auth = useAuthStore()
        auth.logout()
      } else if (error.response?.status !== 422) {
        // ສະແດງຂໍ້ຄວາມຜິດພາດທົ່ວໄປ (ທີ່ບໍ່ແມ່ນ Validation Error)
        const msg = (error.response?.data as any)?.message || 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ລະບົບ'
        toast.error(msg)
      }
      return Promise.reject(error)
    }
  )

  // =====================================
  // ຟັງຊັນມາດຕະຖານ CRUD ທີ່ເອີ້ນໃຊ້ໄດ້ທຸກໜ້າ
  // =====================================

  // 1. GET (ດຶງຂໍ້ມູນທັງໝົດ ຫຼື ຄົ້ນຫາ, ແບ່ງໜ້າ)
  const get = async <T = any>(endpoint: string, params: Record<string, any> = {}, configObj?: AxiosRequestConfig): Promise<T> => {
    const response = await client.get<T>(endpoint, { params, ...configObj })
    return response.data
  }

  // 2. GET (ດຶງຂໍ້ມູນລາຍການດຽວ ຕາມ ID)
  const getById = async <T = any>(endpoint: string, id: string | number, configObj?: AxiosRequestConfig): Promise<T> => {
    const response = await client.get<T>(`${endpoint}/${id}`, configObj)
    return response.data
  }

  // 3. POST (ສ້າງຂໍ້ມູນໃໝ່)
  const create = async <T = any>(endpoint: string, data: any, configObj?: AxiosRequestConfig): Promise<T> => {
    const response = await client.post<T>(endpoint, data, configObj)
    return response.data
  }

  // 4. PUT (ແກ້ໄຂຂໍ້ມູນ)
  const update = async <T = any>(endpoint: string, id: string | number, data: any, configObj?: AxiosRequestConfig): Promise<T> => {
    const response = await client.put<T>(`${endpoint}/${id}`, data, configObj)
    return response.data
  }

  const putDirect = async <T = any>(endpoint: string, data: any, configObj?: AxiosRequestConfig): Promise<T> => {
    const response = await client.put<T>(endpoint, data, configObj)
    return response.data
  }

  // 5. DELETE (ລຶບຂໍ້ມູນ)
  const remove = async <T = any>(endpoint: string, id: string | number, configObj?: AxiosRequestConfig): Promise<T> => {
    const response = await client.delete<T>(`${endpoint}/${id}`, configObj)
    return response.data
  }

  // 6. PATCH (ອັບເດດບາງສ່ວນ)
  const patch = async <T = any>(endpoint: string, data?: any, configObj?: AxiosRequestConfig): Promise<T> => {
    const response = await client.patch<T>(endpoint, data, configObj)
    return response.data
  }

  // =====================================
  // ຟັງຊັນສຳລັບ Upload ແລະ Download
  // =====================================

  // 6. UPLOAD (ອັບໂຫຼດໄຟລ໌ FormData)
  const upload = async <T = any>(endpoint: string, formData: FormData, onUploadProgress?: (progressEvent: any) => void): Promise<T> => {
    const response = await client.post<T>(endpoint, formData, {
      headers: {
         // Axios ຈະຈັດການ Boundary ໃຫ້ເອງຖ້າເປັນວັດຖຸປະເພດ FormData
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress
    })
    return response.data
  }

  // 7. DOWNLOAD (ດາວໂຫຼດໄຟລ໌)
  const download = async (endpoint: string, filename: string, params: Record<string, any> = {}): Promise<void> => {
    const response = await client.get(endpoint, {
      params,
      responseType: 'blob' // ສຳຄັນທີ່ສຸດໃນການໂຫຼດໄຟລ໌ ຕ້ອງເປັນ Blob
    })
    
    // ສ້າງລິ້ງສຳລັບດາວໂຫຼດ (Download Link)
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', filename) // ກຳນົດຊື່ໄຟລ໌
    document.body.appendChild(link)
    link.click()
    
    // ເຮັດຄວາມສະອາດ (Cleanup)
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  return {
    client,
    baseUrl: apiUrl,
    get,
    getById,
    create,
    post: create,
    update,
    put: update,
    putDirect,
    remove,
    patch,
    upload,
    download
  }
})
