<template>
  <div class="app-container">
    <div class="filter-container" style="margin-bottom:12px;">
      <!-- 选择资源类型 -->
      <el-select v-model="queryType" placeholder="选择资源类型" style="width:160px;margin-right:10px;">
        <el-option label="Deployment" value="deployment" />
        <el-option label="Pod" value="pod" />
        <el-option label="Service" value="service" />
        <el-option label="Ingress" value="ingress" />
        <el-option label="PVC" value="pvc" />
        <el-option label="Namespace" value="namespace" />
      </el-select>

      <!-- 命名空间下拉框 -->
      <el-select
        v-model="namespace"
        placeholder="选择命名空间"
        filterable
        style="width:220px;margin-right:10px;"
      >
        <el-option
          v-for="ns in namespaceList"
          :key="ns"
          :label="ns"
          :value="ns"
        />
      </el-select>

      <el-button type="primary" icon="el-icon-search" :loading="loading" @click="handleQuery">查询</el-button>
    </div>

    <!-- 数据表 -->
    <el-table
      :data="tableData"
      border
      highlight-current-row
      style="width:100%;"
      v-loading="loading"
    >
      <!-- 动态渲染每一列：对 Ingress 的 routes / annotations 做特殊渲染 -->
      <el-table-column
        v-for="col in columns"
        :key="col.prop || col.label"
        :prop="col.prop"
        :label="col.label"
        align="center"
        show-overflow-tooltip
      >
        <template slot-scope="scope">
          <!-- Ingress 专属：annotations 显示（可 tooltip 查看完整） -->
          <div v-if="isIngress && (col.prop === 'annotations' || col.prop === 'annotation')">
            <el-tooltip
              placement="top"
              effect="dark"
              :content="fullAnnotation(scope.row)"
            >
              <span>{{ shortAnnotation(scope.row) }}</span>
            </el-tooltip>
          </div>

          <!-- Ingress 专属：routes 显示为多行简要 -->
          <div v-else-if="isIngress && (col.prop === 'routes' || col.prop === 'route' )">
            <div v-for="(r, idx) in formatRoutes(scope.row[col.prop])" :key="idx" style="line-height:1.35;">
              {{ r }}
            </div>
          </div>

          <!-- 其他列：通用渲染 -->
          <div v-else>
            {{ renderCell(scope.row, col.prop) }}
          </div>
        </template>
      </el-table-column>

      <!-- 操作列 -->
      <el-table-column label="操作" align="center" width="220">
        <template slot-scope="scope">
          <!-- Deployment 重启 -->
          <el-button
            v-if="queryType === 'deployment'"
            type="primary"
            size="mini"
            :loading="loadingMap[getRowKey(scope.row, scope.$index)]"
            @click="confirmRestart('deployment', scope.row, getRowKey(scope.row, scope.$index))"
          >
            {{ loadingMap[getRowKey(scope.row, scope.$index)] ? '重启中...' : '重启' }}
          </el-button>

          <!-- Pod 重启 -->
          <el-button
            v-if="queryType === 'pod'"
            type="danger"
            size="mini"
            :loading="loadingMap[getRowKey(scope.row, scope.$index)]"
            @click="confirmRestart('pod', scope.row, getRowKey(scope.row, scope.$index))"
          >
            {{ loadingMap[getRowKey(scope.row, scope.$index)] ? '重启中...' : '重启' }}
          </el-button>

          <!-- Ingress 查看详情 -->
          <el-button
            v-if="queryType === 'ingress'"
            type="success"
            size="mini"
            @click="openIngressDetail(scope.row)"
          >
            查看转发详情
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div style="margin-top:12px;">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[5, 10, 20, 50]"
        :page-size="listQuery.page_size"
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- Ingress 详情弹窗 -->
    <el-dialog
      title="Ingress 详情"
      :visible.sync="ingressDetailVisible"
      width="70%"
    >
      <div v-if="selectedIngress">
        <el-row :gutter="12">
          <el-col :span="12">
            <p><b>名称：</b>{{ selectedIngress.name || selectedIngress.metadata?.name }}</p>
            <p><b>命名空间：</b>{{ selectedIngress.namespace || selectedIngress.metadata?.namespace }}</p>
            <p><b>IngressClass：</b>{{ selectedIngress.ingress_class_name || selectedIngress.ingressClass }}</p>
          </el-col>
          <el-col :span="12">
            <p><b>创建时间：</b>{{ selectedIngress.created_at || selectedIngress.metadata?.creationTimestamp }}</p>
            <p><b>AGE：</b>{{ selectedIngress.age }}</p>
          </el-col>
        </el-row>

        <p style="margin-top:12px;"><b>Annotations（原始）</b></p>
        <el-input type="textarea" :value="annotationsText(selectedIngress)" rows="6" readonly />

        <p style="margin-top:12px;"><b>路由规则（Host → Path → Service:Port (Protocol)）</b></p>
        <el-table :data="selectedIngress.routes || []" size="mini" border style="width:100%;margin-top:8px;">
          <el-table-column prop="host" label="Host" />
          <el-table-column prop="path" label="Path" />
          <el-table-column prop="service" label="Service" />
          <el-table-column prop="port" label="Port" />
          <el-table-column prop="protocol" label="Protocol" />
        </el-table>
      </div>

      <span slot="footer" class="dialog-footer">
        <el-button @click="ingressDetailVisible = false">关闭</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
/*
  前端对 Ingress 做深度优化，同时保证对其他资源类型向后兼容：
  - 兼容后端两种返回包装： res 或 res.data
  - 如果后端未提供 columns，会根据第一条 data 自动生成列
  - renderCell 针对数组 / 对象做友好格式化
  - routes / annotations 专门格式化显示 & 查看详情弹窗
*/

import {
  get_deployment_list,
  get_service_list,
  get_ingress_list,
  get_pvc_list,
  get_namespaces_list,
  reload_deployment,
  restart_pod_list,
  get_pods_list
} from '@/api/kube'

export default {
  name: 'KubeResourceQuery',
  data() {
    return {
      queryType: 'deployment',
      namespace: 'default',
      namespaceList: [],
      tableData: [],
      columns: [],
      total: 0,
      listQuery: { page: 1, page_size: 10 },
      loading: false,
      loadingMap: {}, // 每行 loading： key -> boolean

      // Ingress detail
      ingressDetailVisible: false,
      selectedIngress: null
    }
  },
  computed: {
    isIngress() {
      return this.queryType === 'ingress'
    }
  },
  methods: {
    // --------------- helper ----------------
    // 生成稳定行 key（避免重复点击冲突）
    getRowKey(row, idx) {
      const name = row.name || row.app_name || row.pod_name || row.service_name || row.metadata?.name || ''
      const ns = row.namespace || row.metadata?.namespace || this.namespace || ''
      return `${ns}:${name || idx}`
    },

    // 渲染单元格：兼容数组 / 对象 / 常规值，并对 deploy_env 等特殊处理
    renderCell(row, prop) {
      if (!prop) return ''
      const val = row[prop]

      // 如果没有直接字段，尝试一些常见备选字段（提高兼容性）
      if (val === undefined) {
        const fallbacks = ['name', 'app_name', 'service_name', 'pod_name', 'request_id', 'namespace', 'status']
        for (const f of fallbacks) {
          if (row[f] !== undefined) return this.renderCellValue(row[f], f)
        }
        return ''
      }
      return this.renderCellValue(val, prop)
    },

    renderCellValue(val, prop) {
      if (val === null || val === undefined) return ''
      if (Array.isArray(val)) {
        // 数组直接 join（若为对象数组则 JSON stringify）
        if (val.length === 0) return ''
        if (val.every(v => ['string', 'number', 'boolean'].includes(typeof v))) {
          return val.join(', ')
        }
        return JSON.stringify(val)
      }
      if (typeof val === 'object') {
        // deploy_env 处理成 key=value, key2=value2
        if (prop === 'deploy_env' || prop === 'env' || prop === 'envs') {
          try {
            const arr = Object.entries(val).map(([k, v]) => `${k}=${v}`)
            return arr.join(', ')
          } catch (e) {
            return JSON.stringify(val)
          }
        }
        // routes 如果是对象/数组，会在 ingress 专用渲染处理（这里 fallback）
        return JSON.stringify(val)
      }
      // string / number / boolean
      return val
    },

    // annotations -> short preview (表格), fullAnnotation() 返回完整字符串 for tooltip
    shortAnnotation(row) {
      const ann = row.annotations || row.annotation || ''
      if (!ann) return ''
      if (typeof ann === 'string') {
        return ann.length > 80 ? ann.slice(0, 80) + ' ...' : ann
      }
      // object -> format key=value, first N chars
      const text = Object.entries(ann).map(([k, v]) => `${k}=${v}`).join(', ')
      return text.length > 80 ? text.slice(0, 80) + ' ...' : text
    },
    fullAnnotation(row) {
      const ann = row.annotations || row.annotation || ''
      if (!ann) return ''
      if (typeof ann === 'string') return ann
      // object -> multiline string
      return Object.entries(ann).map(([k, v]) => `${k}: ${v}`).join('\n')
    },
    annotationsText(rowOrObj) {
      const ann = (rowOrObj && (rowOrObj.annotations || rowOrObj.annotation)) || rowOrObj || ''
      if (!ann) return ''
      if (typeof ann === 'string') return ann
      return Object.entries(ann).map(([k, v]) => `${k}: ${v}`).join('\n')
    },

    // 格式化 routes：输入可能是 array 或 string 或 undefined
    formatRoutes(routes) {
      if (!routes) return []
      if (typeof routes === 'string') {
        return [routes]
      }
      if (!Array.isArray(routes)) {
        // object -> 转成一行
        try {
          return [JSON.stringify(routes)]
        } catch (e) {
          return []
        }
      }
      // routes array
      return routes.map(r => {
        const host = r.host || r.hostname || r.hosts?.[0] || '*'
        const path = r.path || r.paths?.[0] || '/'
        const svc = r.service || r.service_name || r.backend?.service || r.serviceName || '?'
        const port = r.port || r.service_port || (r.backend && r.backend.servicePort) || ''
        const proto = r.protocol || (r.port === 443 || String(port).includes('443') ? 'https' : (r.protocol || 'http'))
        return `${host} → ${path} → ${svc}${port ? ':' + port : ''} (${proto})`
      })
    },

    // ---------------- API & UI ----------------
    async fetchNamespaces() {
      try {
        const res = await get_namespaces_list({}) // 一般不需要传 namespace
        const payload = res && res.code === undefined && res.data ? res.data : res
        if (payload && payload.code === 20000 && Array.isArray(payload.data)) {
          this.namespaceList = payload.data.map(i => i.name).filter(Boolean)
          if (!this.namespace && this.namespaceList.length > 0) {
            this.namespace = this.namespaceList[0]
          }
        } else {
          this.namespaceList = this.namespaceList.length ? this.namespaceList : ['default']
          if (!this.namespace) this.namespace = 'default'
        }
      } catch (err) {
        console.error('fetchNamespaces error', err)
        if (!this.namespaceList.length) this.namespaceList = ['default']
        if (!this.namespace) this.namespace = 'default'
      }
    },

    // 查询入口：将分页参数与 namespace 一并传给后端（如果后端接受）
    async handleQuery() {
      if (!this.queryType) {
        this.$message.warning('请选择资源类型')
        return
      }
      this.loading = true
      try {
        const query = {
          namespace: this.namespace,
          page: this.listQuery.page,
          page_size: this.listQuery.page_size
        }
        let res = null
        switch (this.queryType) {
          case 'deployment':
            res = await get_deployment_list(query)
            break
          case 'service':
            res = await get_service_list(query)
            break
          case 'ingress':
            res = await get_ingress_list(query)
            break
          case 'pvc':
            res = await get_pvc_list(query)
            break
          case 'namespace':
            // namespace 查询通常不使用 namespace 参数
            res = await get_namespaces_list({})
            break
          case 'pod':
            res = await get_pods_list(query)
            break
          default:
            res = null
        }

        // 兼容两种返回包装：res 或 res.data
        let payload = res
        if (res && res.data && typeof res.code === 'undefined') payload = res.data
        // 有些 api 已经直接返回 {code, data, columns}
        if (!payload) {
          this.columns = []
          this.tableData = []
          this.total = 0
          this.$message.error('无返回数据')
          return
        }

        if (payload.code === 20000) {
          // 如果后端返回 columns & data
          this.columns = payload.columns && payload.columns.length ? payload.columns : this.buildColumnsFromData(payload.data)
          this.tableData = Array.isArray(payload.data) ? payload.data : (payload.data && payload.data.items) || []
          // total 优先取 payload.total，否则取 data 长度
          this.total = (typeof payload.total === 'number') ? payload.total : this.tableData.length
        } else {
          // 非 20000
          this.columns = this.buildColumnsFromData(payload.data)
          this.tableData = Array.isArray(payload.data) ? payload.data : []
          this.total = this.tableData.length
          this.$message.error(payload.message || '查询失败')
        }
      } catch (err) {
        console.error('handleQuery error', err)
        this.columns = this.buildColumnsFromData([])
        this.tableData = []
        this.total = 0
        this.$message.error('请求失败，请检查服务端接口')
      } finally {
        this.loading = false
      }
    },

    // 自动从 data 第1项推断 columns（当后端没提供 columns 时）
    buildColumnsFromData(data) {
      const cols = []
      if (!Array.isArray(data) || data.length === 0) {
        // 默认通用列
        return [{ prop: 'name', label: '名称' }, { prop: 'namespace', label: '命名空间' }, { prop: 'age', label: 'AGE' }]
      }
      const first = data[0]
      const keys = Object.keys(first)
      for (const k of keys) {
        // label 使用驼峰转空格或直接 prop
        const label = this.humanLabel(k)
        cols.push({ prop: k, label })
      }
      return cols
    },

    humanLabel(key) {
      // 简单将 snake_case 转为首字母大写的标签
      if (!key) return ''
      const s = String(key).replace(/_/g, ' ')
      return s.charAt(0).toUpperCase() + s.slice(1)
    },

    // 二次确认 + 防重复点击（使用行 key）
    confirmRestart(type, row, key) {
      this.$confirm('⚠️ 重启服务可能会导致业务中断，请慎重操作。是否继续？', '操作确认', {
        confirmButtonText: '确定重启',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.$set(this.loadingMap, key, true)
        if (type === 'deployment') this.restartDeployment(row, key)
        else if (type === 'pod') this.restartPod(row, key)
      }).catch(() => {
        this.$message.info('已取消操作')
      })
    },

    async restartDeployment(row, key) {
      const payload = {
        kind: 'deploy',
        namespace: row.namespace,
        name: row.app_name || row.name
      }
      try {
        const res = await reload_deployment(payload)
        const payloadRes = (res && res.code === undefined && res.data) ? res.data : res
        if (payloadRes && payloadRes.code === 20000) {
          this.$message.success(payloadRes.message || '已触发 Deployment 重启')
        } else {
          this.$message.error((payloadRes && payloadRes.message) || '重启失败')
        }
      } catch (err) {
        console.error('restartDeployment error', err)
        this.$message.error('请求失败')
      } finally {
        this.$set(this.loadingMap, key, false)
      }
    },

    async restartPod(row, key) {
      try {
        const payload = { namespace: row.namespace, pod_name: row.pod_name || row.name }
        const res = await restart_pod_list(payload)
        const payloadRes = (res && res.code === undefined && res.data) ? res.data : res
        if (payloadRes && payloadRes.code === 20000) {
          this.$message.success('Pod 重启成功')
        } else {
          this.$message.error((payloadRes && payloadRes.message) || 'Pod 重启失败')
        }
      } catch (err) {
        console.error('restartPod error', err)
        this.$message.error('请求失败')
      } finally {
        this.$set(this.loadingMap, key, false)
      }
    },

    // 打开 Ingress 详情弹窗（会把 routes、annotations 原样展示）
    openIngressDetail(row) {
      // normalize routes / annotations if necessary
      const normalized = Object.assign({}, row)
      if (!Array.isArray(normalized.routes) && normalized.rules) {
        normalized.routes = normalized.rules
      }
      // try to parse annotation string if looks like "k=v, k2=v2"
      if (typeof normalized.annotations === 'string') {
        const s = normalized.annotations
        // simple parser: k=v, k2=v2,...
        const obj = {}
        s.split(',').forEach(part => {
          const idx = part.indexOf('=')
          if (idx > 0) {
            const k = part.slice(0, idx).trim()
            const v = part.slice(idx + 1).trim()
            if (k) obj[k] = v
          }
        })
        normalized.annotations = Object.keys(obj).length ? obj : normalized.annotations
      }
      this.selectedIngress = normalized
      this.ingressDetailVisible = true
    },

    handleSizeChange(val) {
      this.listQuery.page_size = val
      this.handleQuery()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.handleQuery()
    }
  },

  async created() {
    await this.fetchNamespaces()
    // 默认自动查询一次（如果你不希望自动查询，注释下一行）
    this.handleQuery()
  }
}
</script>

<style scoped>
.app-container {
  background: #fff;
  padding: 16px;
  border-radius: 6px;
}
</style>
