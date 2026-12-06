import { baseRequestClient, requestClient } from '#/api/request';

export namespace AuthApi {
  /** 登录接口参数 */
  export interface LoginParams {
    password?: string;
    username?: string;
  }

  /** ASP.NET Core Identity 的访问令牌响应 */
  export interface AccessTokenResponse {
    accessToken: string;
    expiresIn: number;
    refreshToken: string;
    tokenType: string;
  }

  /** 登录接口返回值 */
  export type LoginResult = AccessTokenResponse;

  /** baseRequestClient 以 raw 方式返回，刷新接口拿到的是 AxiosResponse 结构 */
  export interface RefreshTokenResult {
    data: AccessTokenResponse;
    status: number;
  }
}

/**
 * 登录
 */
export async function loginApi(data: AuthApi.LoginParams) {
  // 登录是匿名接口：401 表示账号或密码错误（或账号被锁定），而不是会话过期，
  // 因此跳过「重新认证」，改由通用错误提示展示后端返回的原因。
  return requestClient.post<AuthApi.LoginResult>('/auth/login', data, {
    skipReAuthenticate: true,
  });
}

/**
 * 刷新accessToken
 *
 * ASP.NET Core Identity 的 /auth/refresh 要求请求体携带 refreshToken，
 * 并返回新的 accessToken + refreshToken（刷新令牌会轮换）。
 */
export async function refreshTokenApi(refreshToken: string) {
  return baseRequestClient.post<AuthApi.RefreshTokenResult>('/auth/refresh', {
    refreshToken,
  });
}

/**
 * 退出登录
 */
export async function logoutApi() {
  return baseRequestClient.post('/auth/logout', undefined, {
    withCredentials: true,
  });
}

/**
 * 获取用户权限码
 */
export async function getAccessCodesApi() {
  return requestClient.get<string[]>('/auth/codes');
}
