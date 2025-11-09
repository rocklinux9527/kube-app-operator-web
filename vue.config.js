module.exports = {
  devServer: {
    port: 8080,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8088', // 如需本地后端代理，修改为你的后端地址
        changeOrigin: true,
        pathRewrite: { '^/api': '' }
      }
    }
  }
}
