import { defineConfig } from '@vben/vite-config';

export default defineConfig(async () => {
  return {
    application: {},
    vite: {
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
