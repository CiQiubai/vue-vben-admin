import { defineConfig } from '@vben/vite-config';

export default defineConfig(async () => {
  return {
    // ant-design-vue 的组件样式是运行时 CSS-in-JS 注入（非静态 css 文件），
    // 共享的 loadApplicationPlugins 已为所有应用注册 viteCssLayerPlugin
    // （包 vxe / tippy 等静态第三方样式），但包不住这些运行时样式；
    // 详见 theme.css 层序注释与 adapter/component 中 InputNumber 的说明。
    application: {},
    vite: {
      resolve: {
        dedupe: ['vue-router'],
      },
      server: {
        proxy: {
          // 真实后端：Vben.WebApi（ASP.NET Core），需以 http 配置启动，默认 http://localhost:5041
          // 注意：后端路由本身带 /api 前缀，因此这里不能 rewrite。
          // Vite 按下面的书写顺序做前缀匹配，首个命中的规则生效，故具体路径必须排在 '/api' 之前。
          '/api/auth': {
            changeOrigin: true,
            target: 'http://localhost:5041',
            ws: true,
          },
          '/api/user': {
            changeOrigin: true,
            target: 'http://localhost:5041',
            ws: true,
          },
          '/api/menu': {
            changeOrigin: true,
            target: 'http://localhost:5041',
            ws: true,
          },
          '/api/role': {
            changeOrigin: true,
            target: 'http://localhost:5041',
            ws: true,
          },
          '/api/permission': {
            changeOrigin: true,
            target: 'http://localhost:5041',
            ws: true,
          },
          // 其余接口（/api/system、/api/table、/api/upload 等）仍由 Nitro Mock 提供，供演示页面使用
          '/api': {
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api/, ''),
            // mock代理目标地址
            target: 'http://localhost:5320/api',
            ws: true,
          },
        },
      },
    },
  };
});
