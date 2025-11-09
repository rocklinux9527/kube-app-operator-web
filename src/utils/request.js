import axios from 'axios'
import { Message, MessageBox } from 'element-ui'
import { getToken, removeToken } from './auth'

const service = axios.create({
  baseURL: 'http://192.168.254.103:8088',
  // baseURL: process.env.VUE_APP_BASE_API || '/api',
  timeout: 15000
})

service.interceptors.request.use(
  config => {
    const token = getToken()
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

service.interceptors.response.use(
  response => response.data,
  error => {
    if (error && error.response) {
      const status = error.response.status
      if (status === 401) {
        MessageBox.alert('未登录或登录已过期，请重新登录', '提示', {
          confirmButtonText: '确定',
          callback: () => {
            removeToken()
            window.location.href = '/#/login'
            window.location.reload()
          }
        })
      } else {
        Message.error(`网络或服务器错误: ${status}`)
      }
    } else {
      Message.error('网络错误，无法连接服务器')
    }
    return Promise.reject(error)
  }
)

export default service
