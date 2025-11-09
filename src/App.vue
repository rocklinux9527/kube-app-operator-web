<template>
  <div id="app">
    <el-container style="min-height:100vh;">
      <el-header v-if="isLoggedIn" style="background:#324057;color:#fff;padding:10px;">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <!-- 左侧按钮组 -->
          <div>
            <el-button size="mini" @click="$router.push('/users')">用户管理</el-button>
            <el-button size="mini" @click="$router.push('/Approvals')">审批管理</el-button>
            <el-button size="mini" @click="$router.push('/ResourceQuery')">资源管理</el-button>
            <el-button size="mini" @click="$router.push('/App')">应用管理</el-button>
            <el-button size="mini" @click="$router.push('/Template')">模版管理</el-button>
          </div>

          <!-- 中间标题 -->
          <div style="flex:1; text-align:center; font-weight:700;">K8S Operator 管理平台</div>

          <!-- 右侧登出按钮 -->
          <div>
            <el-button size="mini" @click="logout">登出</el-button>
          </div>
        </div>
      </el-header>

      <el-main style="padding:20px;">
        <router-view />
      </el-main>
    </el-container>
  </div>
</template>

<script>
import { getToken, removeToken } from '@/utils/auth'
export default {
  computed: {
    isLoggedIn() { return !!getToken() }
  },
  methods: {
    logout() {
      removeToken()
      this.$router.replace('/login')
    }
  }
}
</script>
