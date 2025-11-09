<template>
  <div class="app-container">
    <div class="filter-container" style="margin-bottom:12px;">
      <el-input v-model="listQuery.title" placeholder="请输入内容" style="width: 200px;" class="filter-item"/>
      <el-button class="filter-item" type="primary" icon="el-icon-search" @click="geSysUserLIst">搜索</el-button>
      <el-button class="filter-item" style="margin-left: 10px;" type="primary" icon="el-icon-edit" @click="handleCreate">新建</el-button>
    </div>

    <el-table :data="testData" border highlight-current-row style="width:100%">
      <el-table-column v-for="col in columns" :key="col.prop || col.name" :prop="col.prop || col.name" :label="col.label || col.alias" align="center" show-overflow-tooltip/>
      <el-table-column label="操作" align="center" width="230">
        <template slot-scope="{row}">
          <el-button type="primary" size="mini" @click="handleUpdate(row)">修改</el-button>
          <el-button v-if="row.status!=='deleted'" size="mini" type="danger" @click="deleteSysUserList(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div style="margin-top:12px;">
      <el-pagination :current-page="listQuery.page" :page-sizes="[5,10,20,50]" :page-size="listQuery.page_size" layout="total, sizes, prev, pager, next, jumper" :total="kube_total" @size-change="handleSizeChange" @current-change="handleCurrentChange" />
    </div>

    <el-dialog :title="textMap[dialogStatus]" :visible.sync="dialogFormVisible">
      <el-form ref="dataForm" :rules="rules" :model="sysUserData" label-position="left" label-width="80px">
        <el-form-item label="用户名称" prop="name"><el-input v-model="sysUserData.name" /></el-form-item>
        <el-form-item label="用户邮箱" prop="email"><el-input v-model="sysUserData.email" /></el-form-item>
        <el-form-item label="用户密码" prop="password"><el-input v-model="sysUserData.password" /></el-form-item>
        <el-form-item label="设置角色" prop="roles">
          <el-select v-model="sysUserData.roles" placeholder="请选择用户角色" multiple>
            <el-option v-for="role in roleOptions" :key="role" :label="role" :value="role" />
          </el-select>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button @click="dialogFormVisible = false">取消</el-button>
        <el-button type="primary" @click="dialogStatus==='create'?createSysUserList() : updateSysUserList()">提交</el-button>
      </div>
    </el-dialog> 
  </div>
</template>

<script>
import { get_user_list, create_user_list, update_user_list, delete_user_list } from '@/api/user'

export default {
  data() {
    const validatePassword = (rule, value, callback) => {
      if (!value || value.length < 6) callback(new Error('输入密码至少需要6位'))
      else callback()
    }
    return {
      kube_total: 0,
      testData: [],
      columns: [],
      listLoading: true,
      listQuery: { page: 1, page_size: 10, title: '' },
      sysUserData: { id: '', name: '', password: '', email: '', roles: ['OPS'] },
      roleOptions: ['ADMIN', 'OPS', 'SRE', 'K8S'],
      dialogFormVisible: false,
      dialogStatus: '',
      textMap: { update: 'Edit', create: 'Add' },
      rules: {
        name: [{ required: true, message: '用户名不能为空', trigger: 'blur' }],
        password: [{ required: true, trigger: 'blur', validator: validatePassword }],
        email: [{ required: true, message: '用户邮箱不能为空', trigger: 'blur' }]
      }
    }
  },
  created() { this.geSysUserLIst() },
  methods: {
    handleSizeChange(val) { this.listQuery.page_size = val; this.geSysUserLIst() },
    handleCurrentChange(val) { this.listQuery.page = val; this.geSysUserLIst() },
    geSysUserLIst() {
      this.listLoading = true
      get_user_list(this.listQuery).then(res => {
        if (res.code === 20000) {
          this.columns = res.columns || (res.data && res.data.columns) || [{ prop: 'name', label: '用户名' }, { prop: 'email', label: '邮箱' }]
          this.testData = (res.data && res.data.users) || res.data || res.users || []
          this.kube_total = (res.data && res.data.total) || res.total || this.testData.length
        } else {
          this.$message.error(res.message || '获取失败')
        }
        this.listLoading = false
      }).catch(err => {
        console.error(err)
        this.$message.error('请求失败')
        this.listLoading = false
      })
    },
    createSysUserList() {
      this.$refs.dataForm.validate(valid => {
        if (!valid) return this.$message.error('请检查表单')
        create_user_list(this.sysUserData).then(res => {
          if (res.code === 20000) {
            this.$message.success('创建成功')
            this.dialogFormVisible = false
            this.geSysUserLIst()
          } else {
            this.$message.error(res.message || '创建失败')
          }
        }).catch(err => {
          console.error(err)
          this.$message.error('创建失败')
        })
      })
    },
    deleteSysUserList(row) {
      if (!row || !row.id) { return this.$message.error('缺少用户 ID') }
      this.$confirm('此操作将永久删除该条数据, 是否继续?', '提示', { type: 'warning' })
        .then(() => {
          delete_user_list(row.id).then(res => {
            if (res.code === 20000) {
              this.$message.success('删除成功')
              this.geSysUserLIst()
            } else {
              this.$message.error(res.message || '删除失败')
            }
          }).catch(err => { console.error(err); this.$message.error('删除请求失败') })
        }).catch(() => { this.$message.info('已取消删除') })
    },
    updateSysUserList() {
      if (!this.sysUserData.id) return this.$message.error('用户ID不存在')
      this.$confirm('是否确认修改？', '提示').then(() => {
        const payload = { name: this.sysUserData.name, email: this.sysUserData.email, password: this.sysUserData.password, roles: this.sysUserData.roles }
        update_user_list(this.sysUserData.id, payload).then(res => {
          if (res.code === 20000) {
            this.$message.success('修改成功')
            this.dialogFormVisible = false
            this.geSysUserLIst()
          } else {
            this.$message.error(res.message || '修改失败')
          }
        }).catch(err => { console.error(err); this.$message.error('修改失败') })
      }).catch(() => {})
    },
    handleUpdate(row) {
      this.sysUserData = Object.assign({}, row)
      this.dialogStatus = 'update'
      this.dialogFormVisible = true
      this.$nextTick(() => { this.$refs['dataForm'] && this.$refs['dataForm'].clearValidate() })
    },
    resetTemp() {
      this.sysUserData = { id: '', name: '', password: '', email: '', roles: ['OPS'] }
    },
    handleCreate() {
      this.resetTemp()
      this.dialogStatus = 'create'
      this.dialogFormVisible = true
    }
  }
}
</script>

<style scoped>
.app-container { background:#fff;padding:12px;border-radius:6px; }
</style>
