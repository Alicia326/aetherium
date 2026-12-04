/**
 * 启动时只清除旧版浏览器里的模型凭据（localStorage），
 * 保留 IndexedDB（chem-qisi）中的题图、诊断报告与学习对话。
 */
try {
  localStorage.removeItem('chemqi_config_v1')
  localStorage.removeItem('chemqi_config_v2')
} catch {
  /* 清除失败不影响启动 */
}
