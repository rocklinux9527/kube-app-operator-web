<template>
  <div class="login-container">
    <el-form ref="loginForm" :model="loginForm" :rules="loginRules" class="login-form" autocomplete="on" label-position="left">
      <div class="title-container">
        <h3 class="title">欢迎登陆 k8s operator 管理平台</h3>
      </div>

      <el-form-item prop="email">
        <i class="el-icon-user svg-container" />
        <el-input ref="email" v-model="loginForm.email" placeholder="请输入登陆邮箱" name="email" type="text" tabindex="1" autocomplete="on" />
      </el-form-item>

      <el-form-item prop="password">
        <i class="el-icon-lock svg-container" />
        <el-input ref="password" v-model="loginForm.password" :type="passwordType" placeholder="Password" name="password" tabindex="2" autocomplete="on" @keyup.native="checkCapslock" @blur="capsTooltip = false" @keyup.enter.native="handleLogin" />
        <span class="show-pwd" @click="showPwd"><i :class="passwordType === 'password' ? 'el-icon-view' : 'el-icon-view-off'"/></span>
      </el-form-item>

      <el-button :loading="loading" type="primary" style="width:100%;margin-bottom:30px;" @click.native.prevent="handleLogin">Login</el-button>
    </el-form>
  </div>
</template>

<script>
import { validEmail } from '@/utils/validate'
import { login, getInfo } from '@/api/user'
import { setToken, setUser, setRoles,setUserName } from '@/utils/auth'

export default {
  name: 'Login',
  data() {
    const validateEmail = (rule, value, callback) => {
      if (!validEmail(value)) callback(new Error('请输入有效的邮箱地址'))
      else callback()
    }
    const validatePassword = (rule, value, callback) => {
      if (!value || value.length < 6) callback(new Error('密码至少6位'))
      else callback()
    }
    return {
      loginForm: { email: '', password: '' },
      loginRules: {
        email: [{ required: true, trigger: 'blur', validator: validateEmail }],
        password: [{ required: true, trigger: 'blur', validator: validatePassword }]
      },
      passwordType: 'password',
      capsTooltip: false,
      loading: false
    }
  },
  mounted() {
    this.$nextTick(() => { this.$refs.email && this.$refs.email.focus() })
  },
  methods: {
    checkCapslock(e) {
      const { key } = e
      this.capsTooltip = key && key.length === 1 && (key >= 'A' && key <= 'Z')
    },
    showPwd() {
      this.passwordType = this.passwordType === 'password' ? 'text' : 'password'
      this.$nextTick(() => { this.$refs.password && this.$refs.password.focus() })
    },
    async handleLogin() {
      this.$refs.loginForm.validate(async valid => {
        if (!valid) return
        this.loading = true
        try {
          const res = await login(this.loginForm)
          
          // 取 token 的兼容写法：后端有固定字段请替换下面逻辑
          const token = (res && (res.data && res.data.token)) || res.token || res.access_token || (res.data && res.data.access_token)

          if (!token && res.code !== 20000) {
            this.$message.error(res.message || '登陆失败')
            this.loading = false
            return
          }

          if (token) setToken(token)

          try {
            const info = await getInfo(token)
            console.log("user_info", info)
            if (info && info.code === 20000) {
              // 存完整用户信息（已有）
              setUser(info.data || {})
             
              // 额外存储 roles
              if (info.data && info.data.roles) {
                setRoles(info.data.roles || [])
              }

              // 额外存储 用户名称
             if (info.data && info.data.name) {
                  setUserName(info.data.name || '未命名用户')
               }
            }
          } catch (e) { 
            console.error('getInfo error', e)
          }

          this.$message.success('登录成功')
          const redirect = this.$route.query.redirect || '/approvals'
          // this.$router.replace(redirect)
          this.$router.replace(redirect).then(() => {
            window.location.reload()
           })
        } catch (err) {
          console.error('login error', err)
          this.$message.error('登录失败：' + (err.message || '网络错误'))
        } finally {
          this.loading = false
        }
      })
    }
  }
}
</script>

<style scoped>
.login-container { min-height: 100vh; background: #2d3a4b; display: flex; align-items: center; justify-content: center; }
.login-form { width: 420px; padding: 40px; background: rgba(255,255,255,0.03); border-radius: 6px; }
.title { color:#fff; text-align:center; margin-bottom:20px; font-size:20px }
.svg-container { color: #bfcbd9; margin-right:8px; font-size:18px; vertical-align: middle; }
.show-pwd { position:absolute; right:18px; top:110px; cursor:pointer; }
</style>
