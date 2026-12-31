/** 分页列表统一返回结构 */
export interface PagedResult<T> {
  items: T[];
  total: number;
}
