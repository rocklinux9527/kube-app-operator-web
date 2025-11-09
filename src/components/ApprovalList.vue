<template>
  <div class="app-container">
    <div class="filter-container" style="margin-bottom:12px;">
      <el-input v-model="listQuery.title" placeholder="请输入内容" style="width: 200px;" class="filter-item"/>
      <el-button type="primary" icon="el-icon-search" @click="geSysUserLIst">搜索</el-button>
      <el-button style="margin-left:10px;" type="primary" icon="el-icon-edit" @click="handleCreate">新建</el-button>
    </div>

    <el-table :data="testData" border highlight-current-row style="width:100%">
      <el-table-column
        v-for="col in columns"
        :key="col.prop || col.name"
        :prop="col.prop || col.name"
        :label="col.label || col.alias"
        align="center"
        show-overflow-tooltip />
      <el-table-column label="操作" align="center" width="230">
        <template slot-scope="{ row }">
          <el-button v-if="row.status !== 'deleted'" size="mini" type="success" @click="goToApproval(row)">审批</el-button>
          <el-button type="primary" size="mini" @click="handleUpdate(row)">更新</el-button>
          <el-button type="danger" size="mini" @click="handleDelete(row)">下线</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div style="margin-top:12px;">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[5,10,20]"
        :page-size="listQuery.page_size"
        layout="total, sizes, prev, pager, next, jumper"
        :total="kube_total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange" />
    </div>

    <el-dialog :title="textMap[dialogStatus]" :visible.sync="dialogFormVisible">
      <el-form ref="dataForm" :rules="rules" :model="approvealFormData" label-position="left" label-width="100px">
        <el-form-item label="创建人" prop="created_by">
          <el-input v-model="approvealFormData.created_by" disabled />
        </el-form-item>

        <!-- 业务线 下拉框 -->
        <el-form-item label="业务线" prop="business_line">
          <el-select v-model="approvealFormData.business_line" :disabled="dialogStatus === 'update'" placeholder="请选择业务线">
            <el-option
              v-for="item in businessLines"
              :key="item.id"
              :label="item.name"
              :value="item.name">
            </el-option>
          </el-select>
        </el-form-item>

        <!-- 服务名称 下拉框 -->
        <el-form-item label="服务名称" prop="service_name">
          <el-select v-model="approvealFormData.service_name" :disabled="dialogStatus === 'update'" placeholder="请选择服务名称">
            <el-option
              v-for="item in serviceNames"
              :key="item.id"
              :label="item.name"
              :value="item.name">
            </el-option>
          </el-select>
        </el-form-item>

        <!-- 模版 下拉框 -->
        <el-form-item label="模版" prop="template_name">
          <el-select v-model="approvealFormData.template_name" :disabled="dialogStatus === 'update'" placeholder="请选择模版">
            <el-option
              v-for="item in templates"
              :key="item.id"
              :label="item.name"
              :value="item.name">
            </el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="镜像地址" prop="image">
          <el-input v-model="approvealFormData.image"/>
        </el-form-item>

        <el-form-item label="副本" prop="replicas">
          <el-input-number v-model="approvealFormData.replicas" :min="1" :max="20"/>
        </el-form-item>

        <el-form-item label="说明" prop="purpose">
          <el-input v-model="approvealFormData.purpose"/>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button @click="dialogFormVisible=false">取消</el-button>
        <el-button type="primary" @click="dialogStatus === 'create' ? createSysUserList() : updateSysUserList()">提交</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { get_approvals_list, create_approvals_list, submitApprovalRequest } from '@/api/approvals'
import { getUserName } from '@/utils/auth'
import { get_app_list } from '@/api/application'
import { get_namespaces_list } from '@/api/kube'
import { get_templates_list } from '@/api/template'

export default {
  data() {
    return {
      kube_total: 0,
      testData: [],
      columns: [],
      listQuery: { page: 1, page_size: 10, title: '' },
      approvealFormData: {
        id: '',
        created_by: '',
        business_line: '',
        service_name: '',
        image: '',
        replicas: 1,
        template_name: '',
        purpose: ''
      },
      dialogFormVisible: false,
      dialogStatus: '',
      textMap: { update: 'Edit', create: 'Add' },
      rules: {
        replicas: [{ required: true, message: '副本数不能为空', trigger: 'change' }]
      },
      // 下拉框数据
      businessLines: [],
      serviceNames: [],
      templates: []
    }
  },
  created() {
    this.geSysUserLIst()
    this.loadDropdownData()
  },
  methods: {
    // 加载下拉框数据
    loadDropdownData() {
      // 获取业务线列表
      get_app_list().then(res => {
        if (res && res.code === 20000) {
          this.serviceNames = res.data || []
        } else {
          this.$message.error('获取业务线数据失败')
        }
      }).catch(err => {
        console.error('获取业务线数据失败:', err)
        this.$message.error('获取业务线数据失败')
      })

      // 获取服务名称列表
      get_namespaces_list().then(res => {
        if (res && res.code === 20000) {
          this.businessLines= res.data || []
        } else {
          this.$message.error('获取服务名称数据失败')
        }
      }).catch(err => {
        console.error('获取服务名称数据失败:', err)
        this.$message.error('获取服务名称数据失败')
      })

      // 获取模板列表
      get_templates_list().then(res => {
        if (res && res.code === 20000) {
          this.templates = res.data || []
        } else {
          this.$message.error('获取模板数据失败')
        }
      }).catch(err => {
        console.error('获取模板数据失败:', err)
        this.$message.error('获取模板数据失败')
      })
    },

    handleSizeChange(val) {
      this.listQuery.page_size = val
      this.geSysUserLIst()
    },

    handleCurrentChange(val) {
      this.listQuery.page = val
      this.geSysUserLIst()
    },

    geSysUserLIst() {
      get_approvals_list(this.listQuery)
        .then(res => {
          if (res && res.code === 20000) {
            this.columns = Array.isArray(res.columns) && res.columns.length > 0
              ? res.columns
              : (res.data?.columns || [{ prop: 'service_name', label: '服务名' }])

            this.testData = Array.isArray(res.data?.items)
              ? res.data.items
              : (Array.isArray(res.data) ? res.data : [])

            this.kube_total = Number(res.total || res.data?.total || this.testData.length || 0)
          } else {
            this.$message.error(res?.message || '获取失败')
            this.testData = []
            this.kube_total = 0
          }
        })
        .catch(err => {
          console.error('接口异常:', err)
          this.$message.error('请求失败，请检查网络或后端服务')
          this.testData = []
          this.kube_total = 0
        })
    },

    // 创建
    createSysUserList() {
      this.$refs.dataForm.validate(valid => {
        if (!valid) return this.$message.error('请检查表单')
        create_approvals_list(this.approvealFormData)
          .then(res => {
            if (res && res.code === 20000) {
              this.$message.success('创建成功')
              this.dialogFormVisible = false
              this.geSysUserLIst()
            } else {
              this.$message.error(res?.message || '创建失败')
            }
          })
          .catch(err => {
            console.error('创建接口异常:', err)
            this.$message.error('创建失败，网络错误')
          })
      })
    },

    handleUpdate(row) {
      this.approvealFormData = Object.assign({}, row)
      this.dialogStatus = 'update'
      this.dialogFormVisible = true
    },

    handleCreate() {
      this.approvealFormData = {
        id: '',
        created_by: getUserName() || '未知用户',
        business_line: '',
        service_name: '',
        image: '',
        replicas: 1,
        template_name: '',
        purpose: ''
      }
      this.dialogStatus = 'create'
      this.dialogFormVisible = true
    },

    goToApproval(row) {
      if (!row || (!row.request_id && !row.id)) {
        this.$message.error('缺少审批 ID')
        return
      }
      const id = row.request_id || row.id
      this.$router.push({
        name: 'ApprovalFlow',
        params: { request_id: id }
      })
    },

    updateSysUserList() {
      this.$refs.dataForm.validate(valid => {
        if (!valid) return this.$message.error('请检查表单')
        submitApprovalRequest(this.approvealFormData, 'UPDATE')
          .then(res => {
            if (res && res.code === 20000) {
              this.$message.success('更新申请已提交，等待审批')
              this.dialogFormVisible = false
              const requestId = res.data?.request_id
              if (requestId) {
                this.$router.push({ name: 'ApprovalFlow', params: { request_id: requestId } })
              }
            } else {
              this.$message.error(res?.message || '更新失败')
            }
          })
          .catch(err => {
            console.error('更新接口异常:', err)
            this.$message.error('网络错误，更新失败')
          })
      })
    },

    handleDelete(row) {
      this.$confirm(`确认下线服务 ${row.service_name} 吗？此操作会进入审批流。`, '提示', {
        type: 'warning'
      }).then(() => {
        submitApprovalRequest(row, 'DELETE')
          .then(res => {
            if (res && res.code === 20000) {
              this.$message.success('下线申请已提交，等待审批')
              const requestId = res.data?.request_id
              if (requestId) {
                this.$router.push({ name: 'ApprovalFlow', params: { request_id: requestId } })
              }
            } else {
              this.$message.error(res?.message || '下线失败')
            }
          })
          .catch(err => {
            console.error('删除接口异常:', err)
            this.$message.error('网络错误，下线失败')
          })
      }).catch(() => {
        // 用户取消
      })
    }
  }
}
</script>

<style scoped>
.app-container { background:#fff; padding:12px; border-radius:6px; }
</style>
