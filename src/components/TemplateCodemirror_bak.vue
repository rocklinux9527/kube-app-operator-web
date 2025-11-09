<template>
  <div class="app-container">
    <div class="filter-container" style="margin-bottom:12px;">
      <el-input v-model="listQuery.name" placeholder="请输入模板名称" style="width:200px;" class="filter-item"/>
      <el-button class="filter-item" type="primary" icon="el-icon-search" @click="getTemplateList">搜索</el-button>
      <el-button class="filter-item" style="margin-left:10px;" type="primary" icon="el-icon-plus" @click="handleCreate">新建</el-button>
    </div>

    <el-table
      :data="templateList"
      border
      highlight-current-row
      style="width:100%"
      v-loading="listLoading"
    >
      <el-table-column v-for="col in columns" :key="col.prop || col.label" :label="col.label" :prop="col.prop" align="center" show-overflow-tooltip/>
      <el-table-column label="操作" align="center" width="250">
        <template slot-scope="{row}">
          <el-button type="primary" size="mini" @click="handleUpdate(row)">修改</el-button>
          <el-button type="danger" size="mini" @click="deleteTemplate(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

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

    <!-- 模板创建/编辑弹窗 -->
    <el-dialog :title="dialogStatus==='create'?'新建模板':'编辑模板'" :visible.sync="dialogFormVisible" width="600px">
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
          <codemirror v-model="formData.content" :options="cmOptions"/>
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input type="textarea" v-model="formData.description"/>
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
import { codemirror } from 'vue-codemirror'
import 'codemirror/lib/codemirror.css'
import 'codemirror/mode/yaml/yaml'
import 'codemirror/mode/python/python'
import 'codemirror/mode/shell/shell'
import 'codemirror/mode/nginx/nginx'
import 'codemirror/mode/xml/xml'
import 'codemirror/mode/dockerfile/dockerfile'
import 'codemirror/mode/go/go'

export default {
  components: { codemirror },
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
        { label: '内容', prop: 'content' }
      ],
      total: 0,
      listLoading: false,
      dialogFormVisible: false,
      dialogStatus: 'create',
      formData: { id: '', name: '', type: '', description: '', content: '' },
      rules: {
        name: [{ required: true, message: '模板名称不能为空', trigger: 'blur' }],
        type: [{ required: true, message: '模板类型不能为空', trigger: 'change' }],
        content: [{ required: true, message: '内容不能为空', trigger: 'blur' }]
      },
      typeArray: [
        { value: 'yaml', key: 'k8s yaml' },
        // { value: 'service', key: 'K8S Service' },
        // { value: 'nginx', key: 'Nginx Conf' },
        // { value: 'dockerfile', key: 'Dockerfile' }
      ],
      
      cmOptions: {
        mode: 'yaml',
        lineNumbers: true,
        lineWrapping: true,
        smartIndent: true,
        matchBrackets: true,
        autofocus: true,
        extraKeys: { "Ctrl-Space": "autocomplete" }
      }
    };
  },
  created() {
    this.getTemplateList();
  },
  methods: {
    handleSizeChange(size) { this.listQuery.page_size = size; this.getTemplateList(); },
    handleCurrentChange(page) { this.listQuery.page = page; this.getTemplateList(); },

    async getTemplateList() {
      this.listLoading = true;
      try {
        const res = await get_templates_list(this.listQuery);
        this.templateList = res.data || [];
        this.total = res.total || 0;
      } catch (err) {
        console.error(err);
        this.$message.error('获取模板列表失败');
      } finally {
        this.listLoading = false;
      }
    },

    handleCreate() {
      this.formData = { id: '', name: '', type: '', description: '', content: '' };
      this.dialogStatus = 'create';
      this.dialogFormVisible = true;
      this.$nextTick(() => this.$refs.dataForm.clearValidate());
    },

    handleUpdate(row) {
      this.formData = Object.assign({}, row);
      this.dialogStatus = 'update';
      this.dialogFormVisible = true;
      this.$nextTick(() => this.$refs.dataForm.clearValidate());
    },

    async createTemplate() {
      this.$refs.dataForm.validate(async valid => {
        if (!valid) return;
        try {
          const res = await create_templates_list(this.formData);
          if (res.code === 20000) {
            this.$message.success('创建成功');
            this.dialogFormVisible = false;
            this.getTemplateList();
          } else {
            this.$message.error(res.message || '创建失败');
          }
        } catch (err) {
          console.error(err);
          this.$message.error('创建请求失败');
        }
      });
    },

    async updateTemplate() {
      if (!this.formData.id) return this.$message.error('缺少模板ID');
      this.$refs.dataForm.validate(async valid => {
        if (!valid) return;
        try {
          const res = await update_templates_list(this.formData.id, this.formData);
          if (res.code === 20000) {
            this.$message.success('更新成功');
            this.dialogFormVisible = false;
            this.getTemplateList();
          } else {
            this.$message.error(res.message || '更新失败');
          }
        } catch (err) {
          console.error(err);
          this.$message.error('更新请求失败');
        }
      });
    },

  async deleteTemplate(row) {
  this.$confirm('确定删除该模板吗？', '提示', { type: 'warning' })
    .then(async () => {
      try {
        const res = await delete_templates_list(row.id);
        // 不管 HTTP 状态码，直接判断返回的 code
        if (res.code === 20000) {
          this.$message.success('删除成功');
          this.getTemplateList();
        } else if (res.code === 50000 && res.message) {
          this.$message.warning(res.message); // 显示绑定提示
        } else {
          this.$message.error(res.message || '删除失败');
        }
      } catch (err) {
        console.error(err);
        // 如果 err.response.data 有 code/message，也可以处理
        if (err.response && err.response.data) {
          const data = err.response.data;
          if (data.code === 50000 && data.message) {
            this.$message.warning(data.message);
            return;
          }
        }
        this.$message.error('删除请求失败');
      }
    })
    .catch(() => {
      this.$message.info('已取消删除');
    });
}
  }
};
</script>

<style scoped>
.app-container { background:#fff;padding:12px;border-radius:6px; }
.filter-container { margin-bottom:12px; }
.dialog-footer { text-align:right; }
</style>
