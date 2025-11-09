<template>
  <div class="app-container">
    <!-- 过滤器 & 按钮保持不变 -->
    <div class="filter-container">
      <el-input v-model="listQuery.name" placeholder="请输入模板名称" style="width:200px;" class="filter-item"/>
      <el-button type="primary" icon="el-icon-search" @click="getTemplateList">搜索</el-button>
      <el-button type="primary" icon="el-icon-plus" @click="handleCreate" style="margin-left:10px;">新建</el-button>
    </div>

    <el-table
      :data="templateList"
      border
      highlight-current-row
      style="width:100%"
      v-loading="listLoading"
    >
      <el-table-column
        v-for="col in filteredColumns"
        :key="col.prop || col.label"
        :label="col.label"
        :prop="col.prop"
        align="center"
        show-overflow-tooltip
      />
      
      <!-- content 列折叠显示 -->
      <el-table-column label="内容" align="left">
        <template #default="{ row }">
          <el-collapse>
            <el-collapse-item :title="'内容 JSON'" name="1">
              <pre style="white-space: pre-wrap;">{{ JSON.stringify(row.content, null, 2) }}</pre>
            </el-collapse-item>
          </el-collapse>
        </template>
      </el-table-column>

      <!-- 操作列 -->
      <el-table-column label="操作" align="center" width="250">
        <template #default="{ row }">
          <el-button type="primary" size="mini" @click="handleUpdate(row)">修改</el-button>
          <el-button type="danger" size="mini" @click="deleteTemplate(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div style="margin-top:12px;">
      <el-pagination
        :current-page="listQuery.page"
        :page-size="listQuery.page_size"
        :page-sizes="[5,10,20,50]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 弹窗保持可编辑 JSON -->
    <el-dialog :title="dialogStatus==='create'?'新建模板':'编辑模板'" :visible.sync="dialogFormVisible" width="800px" :style="{ maxHeight: '80vh', overflow: 'auto' }">
      <el-form ref="dataForm" :model="formData" :rules="rules" label-width="100px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="formData.name"/>
        </el-form-item>

        <el-form-item label="类型" prop="type">
          <el-select v-model="formData.type" placeholder="请选择类型" clearable>
            <el-option v-for="item in typeArray" :key="item.value" :label="item.key" :value="item.value"/>
          </el-select>
        </el-form-item>

        <el-form-item label="内容" prop="content">
          <el-input
            type="textarea"
            v-model="jsonContent"
            :rows="15"
            style="resize: none; width: 100%;"
            placeholder="请输入 JSON 格式的模板内容"
          />
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input type="text" v-model="formData.description" style="width: 100%;" placeholder="请输入描述"/>
        </el-form-item>
      </el-form>

      <div slot="footer" class="dialog-footer">
        <el-button @click="dialogFormVisible=false">取消</el-button>
        <el-button type="primary" @click="dialogStatus==='create'?createTemplate():updateTemplate()">提交</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { create_templates_list, get_templates_list, update_templates_list, delete_templates_list } from '@/api/template'

export default {
  data() {
    return {
      listQuery: { page: 1, page_size: 10, name: '' },
      templateList: [],
      columns: [
        { label: 'ID', prop: 'id' },
        { label: '名称', prop: 'name' },
        { label: '类型', prop: 'type' },
        { label: '描述', prop: 'description' },
        { label: '创建时间', prop: 'created_at' },
        { label: '更新时间', prop: 'updated_at' }
      ],
      total: 0,
      listLoading: false,
      dialogFormVisible: false,
      dialogStatus: 'create',
      formData: { id: '', name: '', type: '', description: '', content: {} },
      jsonContent: '',
      rules: {
        name: [{ required: true, message: '模板名称不能为空', trigger: 'blur' }],
        type: [{ required: true, message: '模板类型不能为空', trigger: 'change' }],
        content: [{ required: true, message: '内容不能为空', trigger: 'blur' }]
      },
      typeArray: [
        { value: 'yaml', key: 'k8s yaml' }
      ]
    }
  },
  computed: {
    filteredColumns() {
      return this.columns
    }
  },
  created() {
    this.getTemplateList()
  },
  methods: {
    handleSizeChange(size) { this.listQuery.page_size = size; this.getTemplateList(); },
    handleCurrentChange(page) { this.listQuery.page = page; this.getTemplateList(); },

    handleCreate() {
      this.formData = { id: '', name: '', type: '', description: '', content: {} }
      this.jsonContent = ''
      this.dialogStatus = 'create'
      this.dialogFormVisible = true
      this.$nextTick(() => this.$refs.dataForm.clearValidate())
    },

    handleUpdate(row) {
      this.formData = { ...row }
      this.jsonContent = JSON.stringify(row.content, null, 2)
      this.dialogStatus = 'update'
      this.dialogFormVisible = true
      this.$nextTick(() => this.$refs.dataForm.clearValidate())
    },

    async getTemplateList() {
      this.listLoading = true
      try {
        const res = await get_templates_list(this.listQuery)
        this.templateList = res.data || []
        this.total = res.total || 0
      } catch (err) {
        console.error(err)
        this.$message.error('获取模板列表失败')
      } finally {
        this.listLoading = false
      }
    },

    async createTemplate() {
      try {
        this.formData.content = JSON.parse(this.jsonContent)
      } catch {
        return this.$message.error('内容必须是合法 JSON')
      }
      const res = await create_templates_list(this.formData)
      if (res.code === 20000) {
        this.$message.success('创建成功')
        this.dialogFormVisible = false
        this.getTemplateList()
      } else {
        this.$message.error(res.message || '创建失败')
      }
    },

    async updateTemplate() {
      try {
        this.formData.content = JSON.parse(this.jsonContent)
      } catch {
        return this.$message.error('内容必须是合法 JSON')
      }
      if (!this.formData.id) return this.$message.error('缺少模板ID')
      const res = await update_templates_list(this.formData.id, this.formData)
      if (res.code === 20000) {
        this.$message.success('更新成功')
        this.dialogFormVisible = false
        this.getTemplateList()
      } else {
        this.$message.error(res.message || '更新失败')
      }
    },

    async deleteTemplate(row) {
      this.$confirm('确定删除该模板吗？', '提示', { type: 'warning' })
        .then(async () => {
          try {
            const res = await delete_templates_list(row.id)
            console.log('删除返回结果:', res) // 打印完整返回对象，调试用
            // 这里强制显示后端返回的 message
            if (res.code === 20000) {
              this.$message.success('删除成功')
              this.getTemplateList()
            } else if (res.message) {
              this.$message.error(res.message) // 显示后端返回的 message
            } else {
              this.$message.error('删除失败')
            }
          } catch (err) {
            console.error('删除请求异常:', err)
            this.$message.error('删除请求失败')
          }
        })
        .catch(() => {
          this.$message.info('已取消删除')
        })
    }
  }
}
</script>

<style scoped>
.app-container { background:#fff;padding:12px;border-radius:6px; }
.filter-container { margin-bottom:12px; }
.dialog-footer { text-align:right; }
</style>
