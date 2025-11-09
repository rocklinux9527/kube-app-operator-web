/* eslint-disable */
<template>
  <div class="approval-page">
    <el-card>
      <div slot="header" class="clearfix">
        <span>审批请求 — {{ requestId }}</span>
        <el-button style="float:right" type="text" @click="$router.back()">返回</el-button>
      </div>

      <el-row :gutter="20" v-if="loaded">
        <el-col :span="14">
          <el-descriptions title="请求信息" :column="1" border>
            <el-descriptions-item label="Request ID">{{ data.request_id }}</el-descriptions-item>
            <el-descriptions-item label="申请人">{{ data.created_by }}</el-descriptions-item>
            <el-descriptions-item label="业务线">{{ data.business_line }}</el-descriptions-item>
            <el-descriptions-item label="服务名">{{ data.service_name }}</el-descriptions-item>
            <el-descriptions-item label="镜像">{{ data.image }}</el-descriptions-item>
            <el-descriptions-item label="副本数">{{ data.replicas }}</el-descriptions-item>
            <el-descriptions-item label="操作类型">{{ data.operation }}</el-descriptions-item>
            <el-descriptions-item label="当前状态">
              <el-tag :type="statusTagType(data.status)">{{ data.status }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="最后更新时间">{{ data.last_updated }}</el-descriptions-item>
          </el-descriptions>
        </el-col>

        <el-col :span="10">
          <div>
            <h4>审批进度</h4>
            <el-steps :active="activeStep" finish-status="success">
              <el-step
                v-for="(s, idx) in displaySteps"
                :key="idx"
                :title="s.description"
                :description="s.role"
                :status="stepStatus(idx)"
              />
            </el-steps>
          </div>

          <div style="margin-top:20px;">
            <h4>操作</h4>
            <div v-if="isCurrentApprover">
              <el-button type="primary" @click="openApproveModal('APPROVE')" :loading="submitting">通过</el-button>
              <el-button type="danger" @click="openApproveModal('REJECT')" :loading="submitting">驳回</el-button>
            </div>
            <div v-else>
              <el-alert title="此阶段无需审批或者缺少权限审批" type="info" show-icon />
            </div>
          </div>
        </el-col>
      </el-row>

      <div v-else style="text-align:center; padding:40px 0;">
        <el-spinner /> 加载中...
      </div>
    </el-card>

    <!-- 审批弹窗 -->
    <el-dialog :title="modalTitle" :visible.sync="modalVisible">
      <el-form :model="form" ref="formRef">
        <!-- 审批人名称（只读展示，不让用户输入） -->
        <el-form-item label="审批人名称" :label-width="formLabelWidth">
          <el-input v-model="form.approver_name" disabled></el-input>
        </el-form-item>

        <el-form-item label="审批角色" :label-width="formLabelWidth">
          <el-select v-model="form.approver_role" placeholder="选择角色">
            <el-option
              v-for="r in allowedRolesForAction"
              :key="r"
              :label="r"
              :value="r"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="意见" :label-width="formLabelWidth">
          <el-input type="textarea" v-model="form.comment" placeholder="填写审批说明"></el-input>
        </el-form-item>
      </el-form>

      <div slot="footer" class="dialog-footer">
        <el-button @click="modalVisible = false">取消</el-button>
        <el-button
          :type="modalAction === 'APPROVE' ? 'primary' : 'danger'"
          @click="submitDecision"
          :loading="submitting"
        >
          {{ modalActionLabel }}
        </el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { getApprovalDetail, postApprove, postReject } from '@/api/approvals'
import { getRoles, getUserName } from '@/utils/auth'

export default {
  name: 'ApprovalDetail',
  data() {
    return {
      requestId: this.$route.params.request_id || this.$route.query.request_id || null,
      loaded: false,
      data: {},
      steps: [],
      displaySteps: [],
      submitting: false,
      modalVisible: false,
      modalAction: 'APPROVE',
      form: {
        approver_role: '',
        approver_name: '',
        decision: '',
        comment: ''
      },
      formLabelWidth: '90px',
      currentUserRoles: getRoles()
    }
  },
  computed: {
    activeStep() {
      const order = ['PENDING', 'OPS_APPROVED', 'SRE_APPROVED', 'K8S_APPROVED', 'COMPLETED', 'REJECTED']
      const st = this.data.status || 'PENDING'
      const idx = order.indexOf(st)
      return idx >= 0 ? Math.min(idx, this.displaySteps.length) : 0
    },
    isCurrentApprover() {
      if (!this.data.status || !this.displaySteps.length) return false
      const nextRole = this.nextRequiredRole()
      if (!nextRole) return false
      const rolesLower = (this.currentUserRoles || []).map(r => (r || '').toLowerCase())
      return rolesLower.includes((nextRole || '').toLowerCase())
    },
    allowedRolesForAction() {
      const r = this.nextRequiredRole()
      return r ? [r] : []
    },
    modalTitle() {
      return this.modalAction === 'APPROVE' ? '确认通过' : '确认驳回'
    },
    modalActionLabel() {
      return this.modalAction === 'APPROVE' ? '确认通过' : '确认驳回'
    }
  },
  created() {
    if (this.$route.query.rowData) {
      try {
        this.data = JSON.parse(this.$route.query.rowData)
        this.loaded = true
      } catch (e) {
        console.warn('rowData parse error', e)
      }
    }

    if (this.requestId) {
      this.fetchDetail()
    } else {
      this.$message.error('未收到请求 ID，请从父页面带入 requestId')
    }
  },
  methods: {
    async fetchDetail() {
      this.loaded = false
      try {
        const res = await getApprovalDetail(this.requestId)
        if (res && res.code === 20000) {
          this.data = res.data || {}
          this.steps = res.steps || res.data?.steps || []
          this.displaySteps = (this.steps || []).map(s => ({
            description: s.description || s.role,
            role: (s.role || '').toUpperCase()
          }))
          if (!this.displaySteps.length) {
            this.displaySteps = [
              { description: '运维审批', role: 'OPS' },
              { description: 'SRE 审批', role: 'SRE' },
              { description: 'K8S 审批', role: 'K8S' }
            ]
          }
        } else {
          this.$message.error((res && res.message) || '获取审批详情失败，已使用本地数据')
        }
      } catch (err) {
        console.error('fetchDetail error', err)
        this.$message.error('网络错误，加载审批详情失败')
      } finally {
        this.loaded = true
      }
    },
    nextRequiredRole() {
      const s = (this.data.status || 'PENDING').toUpperCase()
      const mapping = {
        'PENDING': 'OPS',
        'OPS_APPROVED': 'SRE',
        'SRE_APPROVED': 'K8S',
        'K8S_APPROVED': null,
        'COMPLETED': null,
        'REJECTED': null
      }
      return mapping[s] || null
    },

    statusTagType(status) {
      const s = (status || '').toUpperCase()
      if (s === 'PENDING') return 'warning'
      if (s.endsWith('_APPROVED') || s === 'COMPLETED') return 'success'
      if (s.endsWith('_REJECTED') || s === 'REJECTED') return 'danger'
      return ''
    },

    stepStatus(idx) {
      const st = (this.data.status || '').toUpperCase()
      if (st.endsWith('_REJECTED') || st === 'REJECTED') {
        return idx === this.activeStep ? 'error' : (idx < this.activeStep ? 'finish' : 'wait')
      }
      const active = this.activeStep
      if (idx < active) return 'finish'
      if (idx === active) return 'process'
      return 'wait'
    },

    openApproveModal(action) {
      this.modalAction = action
      this.form.decision = action
      const nr = this.nextRequiredRole()
      this.form.approver_role = nr || ''
      this.form.approver_name = getUserName() || '未知用户'
      this.form.comment = ''
      this.modalVisible = true
    },

    async submitDecision() {
      if (this.submitting) return
      if (!this.form.approver_role) {
        this.$message.error('请选择审批角色')
        return
      }
      if (!this.form.approver_name) {
        this.$message.error('审批人名称缺失，请重新登录')
        return
      }

      this.submitting = true
      try {
        const payload = {
          approver_role: this.form.approver_role,
          approver_name: this.form.approver_name,
          decision: this.form.decision,
          comment: this.form.comment
        }

        let res
        if (this.modalAction === 'APPROVE') {
          res = await postApprove(this.requestId, payload)
        } else {
          res = await postReject(this.requestId, payload)
        }

        if (res && res.code === 20000) {
          this.$message.success(this.modalAction === 'APPROVE' ? '审批已通过' : '审批已驳回')
          this.modalVisible = false
          if (res.data && res.data.request) {
            this.data = res.data.request
            this.steps = res.data.steps || this.steps
            this.displaySteps = (this.steps || []).map(s => ({
              description: s.description || s.role,
              role: (s.role || '').toUpperCase()
            }))
          } else {
            await this.fetchDetail()
          }
        } else {
          this.$message.error((res && res.message) || '审批提交失败')
        }
      } catch (err) {
        console.error('submitDecision error', err)
        this.$message.error('网络错误，审批提交失败')
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style scoped>
.approval-page { padding: 16px; }
</style>
