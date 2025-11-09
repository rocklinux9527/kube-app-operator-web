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
        style="width:180px;margin-right:10px;"
      >
        <el-option
          v-for="ns in namespaceList"
          :key="ns"
          :label="ns"
          :value="ns"
        />
      </el-select>

      <el-button type="primary" icon="el-icon-search" @click="handleQuery">查询</el-button>
    </div>

    <!-- 数据表 -->
    <el-table :data="tableData" border highlight-current-row style="width:100%;">
      <el-table-column
        v-for="col in columns"
        :key="col.prop"
        :prop="col.prop"
        :label="col.label"
        align="center"
        show-overflow-tooltip
      />

      <!-- 操作列 -->
      <el-table-column label="操作" align="center" width="160">
        <template slot-scope="{ row }">
          <el-button
            v-if="queryType === 'deployment'"
            type="primary"
            size="mini"
            :loading="loadingMap[row.name]"
            @click="confirmRestart('deployment', row)"
          >
            {{ loadingMap[row.name] ? '重启中...' : '重启' }}
          </el-button>

          <el-button
            v-if="queryType === 'pod'"
            type="danger"
            size="mini"
            :loading="loadingMap[row.name]"
            @click="confirmRestart('pod', row)"
          >
            {{ loadingMap[row.name] ? '重启中...' : '重启' }}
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
  </div>
</template>

<script>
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
      loadingMap: {} // 每行的按钮 loading 状态
    }
  },
  methods: {
    /** 获取命名空间列表 */
    async fetchNamespaces() {
      try {
        const res = await get_namespaces_list()
        if (res.code === 20000 && Array.isArray(res.data)) {
          this.namespaceList = res.data.map(item => item.name).filter(Boolean)
          if (!this.namespace && this.namespaceList.length > 0) {
            this.namespace = this.namespaceList[0]
          }
        } else {
          this.namespaceList = ['default']
          this.namespace = 'default'
          this.$message.warning('未获取到命名空间列表，使用默认命名空间')
        }
      } catch (err) {
        console.error('fetchNamespaces error:', err)
        this.namespaceList = ['default']
        this.namespace = 'default'
        this.$message.error('命名空间列表获取失败，使用默认命名空间')
      }
    },

    /** 查询资源 */
    async handleQuery() {
      if (!this.queryType) return this.$message.warning('请选择资源类型')
      try {
        let res
        const query = { namespace: this.namespace }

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
            res = await get_namespaces_list(query)
            break
          case 'pod':
            res = await get_pods_list(query)
            break
          default:
            return
        }

        if (res.code === 20000) {
          this.columns = res.columns || []
          this.tableData = res.data || []
          this.total = res.total || this.tableData.length
        } else {
          this.$message.error(res.message || '查询失败')
        }
      } catch (err) {
        console.error(err)
        this.$message.error('请求失败，请检查服务端接口')
      }
    },

    /** 二次确认 + 防重复点击 */
    confirmRestart(type, row) {
      this.$confirm(
        '⚠️ 重启服务可能会导致业务中断，请慎重操作。是否继续？',
        '操作确认',
        {
          confirmButtonText: '确定重启',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
        .then(() => {
          this.$set(this.loadingMap, row.name, true)
          if (type === 'deployment') {
            this.restartDeployment(row)
          } else if (type === 'pod') {
            this.restartPod(row)
          }
        })
        .catch(() => {
          this.$message.info('已取消操作')
        })
    },

    /** Deployment 重启 */
    async restartDeployment(row) {
      const payload = {
        kind: 'deploy',
        namespace: row.namespace,
        name: row.app_name || row.name
      }
      try {
        const res = await reload_deployment(payload)
        if (res.code === 20000) {
          this.$message.success(res.message || '已触发 Deployment 重启')
        } else {
          this.$message.error(res.message || '重启失败')
        }
      } catch (err) {
        console.error(err)
        this.$message.error('请求失败')
      } finally {
        this.$set(this.loadingMap, row.name, false)
      }
    },

    /** Pod 重启 */
    async restartPod(row) {
      try {
        console.log('ns+++pod_name++:', row.namespace,row.pod_name)
        const res = await restart_pod_list({
          namespace: row.namespace,
          pod_name: row.pod_name || row.name
        })
        if (res.code === 20000) {
          this.$message.success('Pod 重启成功')
        } else {
          this.$message.error(res.message || 'Pod 重启失败')
        }
      } catch (err) {
        console.error(err)
        this.$message.error('请求失败')
      } finally {
        this.$set(this.loadingMap, row.name, false)
      }
    },

    /** 分页 */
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
    console.log('get_deployment_list:', get_deployment_list)
    await this.fetchNamespaces()
    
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
