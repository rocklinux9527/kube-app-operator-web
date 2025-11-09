import request from '@/utils/request'

export function get_user_list(query) {
  return request({ url: '/users/query', method: 'get', params: query })
}

export function create_user_list(data) {
  return request({ url: '/users/create', method: 'post', data })
}

export function update_user_list(id, data) {
  return request({ url: `/users/update/${id}`, method: 'put', data })
}

export const update_user = (id, data) => update_user_list(id, data)

export function delete_user_list(id) {
  return request({ url: `/users/delete/${id}`, method: 'delete' })
}

export function login(data) {
  return request({ url: '/users/login', method: 'post', data })
}

export function getInfo(token) {
  return request({ url: '/users/info', method: 'get', params: { token } })
}

export function logout() {
  return request({ url: '/users/logout', method: 'post' })
}
