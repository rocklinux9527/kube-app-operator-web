const TOKEN_KEY = 'simple_admin_token'
const USER_KEY = 'simple_admin_user'
const ROLES_KEY = 'simple_admin_roles'   // ✅ 新增

export function setToken(token) {
  if (token) window.localStorage.setItem(TOKEN_KEY, token)
}
export function getToken() {
  return window.localStorage.getItem(TOKEN_KEY) || ''
}

export function removeToken() {
  window.localStorage.removeItem(TOKEN_KEY)
  window.localStorage.removeItem(USER_KEY)
  window.localStorage.removeItem(ROLES_KEY) // ✅ 清除 roles
}

export function setUser(user) {
  if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user))
}
export function getUser() {
  try {
    return JSON.parse(window.localStorage.getItem(USER_KEY) || '{}')
  } catch (e) {
    return {}
  }
}

// 角色相关
export function setRoles(roles) {
  if (roles) window.localStorage.setItem(ROLES_KEY, JSON.stringify(roles))
}
export function getRoles() {
  try {
    return JSON.parse(window.localStorage.getItem(ROLES_KEY) || '[]')
  } catch (e) {
    return []
  }
}

export function clearAuth() {
  removeToken()
}


// 用户名相关

const USERNAME_KEY = 'current_user_name'

export function setUserName(name) {
  if (name) window.localStorage.setItem(USERNAME_KEY, name)
}

export function getUserName() {
  return window.localStorage.getItem(USERNAME_KEY) || ''
}

export function clearUserName() {
  window.localStorage.removeItem(USERNAME_KEY)
}