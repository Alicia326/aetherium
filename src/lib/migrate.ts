// 把旧版（原 chem-qisi 纯静态站）的配置迁移到新的存储键
try {
  const V1 = 'chemqi_config_v1'
  const V2 = 'chemqi_config_v2'
  if (!localStorage.getItem(V2) && localStorage.getItem(V1)) {
    const old = JSON.parse(localStorage.getItem(V1) as string) as Record<string, string>
    if (old && typeof old === 'object') {
      localStorage.setItem(V2, JSON.stringify(old))
    }
  }
} catch {
  /* 迁移失败不影响启动 */
}
