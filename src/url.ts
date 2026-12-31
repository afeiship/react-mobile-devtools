/**
 * URL 参数里是否带有开启调试入口的标记。
 * `?devtools`、`?devtools=1`、`?devtools=true` 都视为开启；
 * 显式写 `?devtools=0` 或 `?devtools=false` 视为关闭，方便在分享链接里临时收掉入口。
 */
export const isTriggeredBySearch = (search: string, param: string): boolean => {
  const params = new URLSearchParams(search);
  if (!params.has(param)) return false;
  const value = params.get(param);
  return value !== '0' && value !== 'false';
};

/**
 * 生成对外分享用的干净链接：去掉指定的参数，其余查询参数与 hash 原样保留。
 * 参数不合法时返回原链接，不抛错。
 */
export const buildCleanUrl = (href: string, param: string): string => {
  try {
    const url = new URL(href);
    url.searchParams.delete(param);
    return url.toString();
  } catch {
    return href;
  }
};
