<template>
  <div class="app-container">
    <div class="filter-container" style="margin-bottom:12px;">
      <el-input v-model="listQuery.name" placeholder="请输入应用名称" style="width: 200px;" class="filter-item"/>
      <el-button class="filter-item" type="primary" icon="el-icon-search" @click="getAppList">搜索</el-button>
      <el-button class="filter-item" style="margin-left: 10px;" type="primary" icon="el-icon-plus" @click="handleCreate">新建</el-button>
    </div>

    <el-table :data="appList" border highlight-current-row style="width:100%">
      <el-table-column v-for="col in columns" :key="col.prop || col.label" :prop="col.prop" :label="col.label" align="center" show-overflow-tooltip/>
      <el-table-column label="操作" align="center" width="230">
        <template slot-scope="{row}">
          <el-button type="primary" size="mini" @click="handleUpdate(row)">修改</el-button>
          <el-button size="mini" type="danger" @click="deleteApp(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div style="margin-top:12px;">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[5,10,20,50]"
        :page-size="listQuery.page_size"
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <el-dialog :title="dialogTitle" :visible.sync="dialogFormVisible">
      <el-form ref="dataForm" :model="formData" :rules="rules" label-position="left" label-width="100px">
        <el-form-item label="应用名称" prop="name">
          <el-input v-model="formData.name" />
        </el-form-item>

        <!-- 命名空间 select + 输入 -->
        <el-form-item label="命名空间" prop="namespace">
          <el-select
            v-model="formData.namespace"
            filterable
            allow-create
            default-first-option
            placeholder="请选择或输入命名空间"
            style="width: 100%;"
          >
            <el-option v-for="ns in namespaceOptions" :key="ns" :label="ns" :value="ns" />
          </el-select>
        </el-form-item>

        <!-- 模板 select + 输入 -->
        <el-form-item label="模板" prop="template_id">
          <el-select
            v-model="formData.template_id"
            filterable
            allow-create
            default-first-option
            placeholder="请选择或输入模板ID"
            style="width: 100%;"
          >
            <el-option
              v-for="tpl in templateOptions"
              :key="tpl.id"
              :label="tpl.name"
              :value="tpl.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="镜像" prop="image">
          <el-input v-model="formData.image" />
        </el-form-item>

        <el-form-item label="副本数" prop="replicas">
          <el-input-number v-model="formData.replicas" :min="1"/>
        </el-form-item>
      </el-form>

      <div slot="footer" class="dialog-footer">
        <el-button @click="dialogFormVisible = false">取消</el-button>
        <el-button type="primary" @click="dialogStatus==='create' ? createApp() : updateApp()">提交</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { create_app, get_app_list, update_app, delete_app } from '@/api/application'
import { get_namespaces_list } from '@/api/kube'
import { get_templates_list } from '@/api/template'

export default {
  data() {
    return {
      listQuery: { page: 1, page_size: 10, name: '' },
      appList: [],
      columns: [],
      total: 0,
      dialogFormVisible: false,
      dialogStatus: '',
      dialogTitle: '新建应用',
      formData: { id: 0, name: '', namespace: '', template_id: '', image: '', replicas: 1 },
      namespaceOptions: [],
      templateOptions: [],
      rules: {
        name: [{ required: true, message: '应用名称不能为空', trigger: 'blur' }],
        namespace: [{ required: true, message: '命名空间不能为空', trigger: 'blur' }],
        template_id: [{ required: true, message: '模板不能为空', trigger: 'blur' }],
        image: [{ required: true, message: '镜像不能为空', trigger: 'blur' }],
        replicas: [{ required: true, type: 'number', min: 1, message: '副本数必须大于0', trigger: 'blur' }]
      }
    }
  },
  created() {
    this.getAppList()
    this.fetchNamespaces()
    this.fetchTemplates()
  },
  methods: {
    handleSizeChange(val) { this.listQuery.page_size = val; this.getAppList() },
    handleCurrentChange(val) { this.listQuery.page = val; this.getAppList() },

    async getAppList() {
      try {
        const res = await get_app_list(this.listQuery)
        if (res.code === 20000) {
          this.columns = res.columns || [
            { label: 'ID', prop: 'id' },
            { label: '应用名称', prop: 'name' },
            { label: 'Namespace', prop: 'namespace' },
            { label: '模板ID', prop: 'template_id' },
            { label: '创建时间', prop: 'created_at' },
            { label: '更新时间', prop: 'updated_at' }
          ]
          this.appList = res.data || []
          this.total = res.total || 0
        } else {
          this.$message.warning(res.message || '获取应用列表失败')
          this.appList = []
          this.columns = []
          this.total = 0
        }
      } catch (err) {
        console.error(err)
        this.$message.error('获取应用列表请求失败')
        this.appList = []
        this.columns = []
        this.total = 0
      }
    },

    async fetchNamespaces() {
      try {
        const res = await get_namespaces_list()
        this.namespaceOptions = (res.data || []).map(ns => ns.name) || []
      } catch (err) {
        console.error(err)
        this.namespaceOptions = []
      }
    },

    async fetchTemplates() {
      try {
        const res = await get_templates_list()
        this.templateOptions = (res.data || [])
      } catch (err) {
        console.error(err)
        this.templateOptions = []
      }
    },

    handleCreate() {
      this.formData = { id: 0, name: '', namespace: '', template_id: '', image: '', replicas: 1 }
      this.dialogStatus = 'create'
      this.dialogTitle = '新建应用'
      this.dialogFormVisible = true
      this.$nextTick(() => this.$refs.dataForm && this.$refs.dataForm.clearValidate())
    },

    createApp() {
      this.$refs.dataForm.validate(async valid => {
        if (!valid) return this.$message.error('请检查表单')
        try {
          const res = await create_app(this.formData)
          if (res.code === 20000) {
            this.$message.success('创建成功')
            this.dialogFormVisible = false
            this.getAppList()
          } else {
            this.$message.error(res.message || '创建失败')
          }
        } catch (err) {
          console.error(err)
          this.$message.error('创建请求失败')
        }
      })
    },

    handleUpdate(row) {
      this.formData = Object.assign({}, row)
      this.dialogStatus = 'update'
      this.dialogTitle = '编辑应用'
      this.dialogFormVisible = true
      this.$nextTick(() => this.$refs.dataForm && this.$refs.dataForm.clearValidate())
    },

    updateApp() {
      if (!this.formData.id) return this.$message.error('缺少应用ID')
      this.$refs.dataForm.validate(async valid => {
        if (!valid) return this.$message.error('请检查表单')
        try {
          const res = await update_app(this.formData.id, this.formData)
          if (res.code === 20000) {
            this.$message.success('修改成功')
            this.dialogFormVisible = false
            this.getAppList()
          } else {
            this.$message.error(res.message || '修改失败')
          }
        } catch (err) {
          console.error(err)
          this.$message.error('修改请求失败')
        }
      })
    },

    deleteApp(row) {
      if (!row || !row.id) return this.$message.error('缺少应用ID')
      this.$confirm('此操作将永久删除该应用, 是否继续?', '提示', { type: 'warning' })
        .then(async () => {
          try {
            const res = await delete_app(row.id)
            if (res.code === 20000) {
              this.$message.success('删除成功')
              this.getAppList()
            } else {
              this.$message.error(res.message || '删除失败')
            }
          } catch (err) {
            console.error(err)
            this.$message.error('删除请求失败')
          }
        })
        .catch(() => { this.$message.info('已取消删除') })
    }
  }
}
</script>

<style scoped>
.app-container { background:#fff;padding:12px;border-radius:6px; }
</style>
