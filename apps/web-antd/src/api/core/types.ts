/** 分页列表统一返回结构 */
export interface PagedResult<T> {
  items: T[];
  total: number;
}

/** 分页查询公共参数 */
export interface PageParams {
  keyword?: string;
  page?: number;
  pageSize?: number;
}
