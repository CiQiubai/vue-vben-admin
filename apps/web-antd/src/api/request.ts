/**
 * 该文件可自行根据业务逻辑进行调整
 */
import type { RequestClientOptions } from '@vben/request';

import { useAppConfig } from '@vben/hooks';
import { i18n } from '@vben/locales';
import { preferences } from '@vben/preferences';
import {
  authenticateResponseInterceptor,
  defaultResponseInterceptor,
  errorMessageResponseInterceptor,
  RequestClient,
} from '@vben/request';
import { useAccessStore } from '@vben/stores';

import { message } from 'ant-design-vue';

import { useAuthStore } from '#/store';

import { refreshTokenApi } from './core';

const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);

function createRequestClient(baseURL: string, options?: RequestClientOptions) {
  const client = new RequestClient({
    ...options,
    baseURL,
  });

  /**
   * 重新认证逻辑
   */
  async function doReAuthenticate() {
    console.warn('Access token or refresh token is invalid or expired. ');
    const accessStore = useAccessStore();
    const authStore = useAuthStore();
    accessStore.setAccessToken(null);
    if (
      preferences.app.loginExpiredMode === 'modal' &&
      accessStore.isAccessChecked
    ) {
      accessStore.setLoginExpired(true);
    } else {
      await authStore.logout();
    }
  }

  /**
   * 刷新token逻辑
   */
  async function doRefreshToken() {
    const accessStore = useAccessStore();
    const refreshToken = accessStore.refreshToken;
    if (!refreshToken) {
      throw new Error('Refresh token is missing.');
    }

    const resp = await refreshTokenApi(refreshToken);
    const { accessToken, refreshToken: nextRefreshToken } = resp.data;
    accessStore.setAccessToken(accessToken);
    accessStore.setRefreshToken(nextRefreshToken || refreshToken);
    return accessToken;
  }

  function formatToken(token: null | string) {
    return token ? `Bearer ${token}` : null;
  }

  // 请求头处理
  client.addRequestInterceptor({
    fulfilled: async (config) => {
      const accessStore = useAccessStore();

      config.headers.Authorization = formatToken(accessStore.accessToken);
      config.headers['Accept-Language'] =
        i18n.global.locale.value || preferences.app.locale;
      return config;
    },
  });

  // 处理返回的响应数据格式
  // .NET（Vben.WebApi）遵循 HTTP 语义：成功直接返回数据体，失败返回 ProblemDetails，
  // 因此不再有 { code, data } 信封，响应体原样交给业务层。
  client.addResponseInterceptor(
    defaultResponseInterceptor({
      dataField: (body) => body,
      successCode: () => true,
    }),
  );

  // token过期的处理
  client.addResponseInterceptor(
    authenticateResponseInterceptor({
      client,
      doReAuthenticate,
      doRefreshToken,
      enableRefreshToken: preferences.app.enableRefreshToken,
      formatToken,
    }),
  );

  // 通用的错误处理,如果没有进入上面的错误处理逻辑，就会进入这里
  client.addResponseInterceptor(
    errorMessageResponseInterceptor((msg: string, error) => {
      // 这里可以根据业务进行定制,你可以拿到 error 内的信息进行定制化处理，根据不同的 code 做不同的提示，而不是直接使用 message.error 提示 msg
      // 兼容返回体中的 error 或 message 字段
      const responseData = error?.response?.data ?? {};
      const errorMessage = responseData?.error ?? responseData?.message ?? '';
      // .NET（Vben.WebApi）用 ProblemDetails 承载错误，可读原因在 detail 中。
      // 4xx 属于客户端/业务错误，直接展示后端给出的原因（如「用户名已存在。」）；
      // 5xx 保留状态码通用文案，避免透出服务端异常细节。
      const status = error?.response?.status;
      const detail =
        typeof status === 'number' && status >= 400 && status < 500
          ? (responseData?.detail ?? '')
          : '';
      // Identity 的 /auth/register 等端点返回 ValidationProblemDetails，原因只在 errors 里。
      const errors = responseData?.errors as
        | Record<string, string[]>
        | undefined;
      const firstError = errors ? (Object.values(errors).flat()[0] ?? '') : '';
      // 如果没有错误信息，则会根据状态码进行提示
      message.error(errorMessage || detail || firstError || msg);
    }),
  );

  return client;
}

export const requestClient = createRequestClient(apiURL, {
  responseReturn: 'data',
});

export const baseRequestClient = new RequestClient({ baseURL: apiURL });
