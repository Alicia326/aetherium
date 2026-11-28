/* ============================================================
   化学启思 — 核心逻辑
   API 兼容任意 OpenAI chat/completions 接口，密钥仅存本地
   ============================================================ */

const PRESETS = {
  openai:   { baseURL: 'https://api.openai.com/v1',                       textModel: 'gpt-4o-mini',  visionModel: 'gpt-4o' },
  deepseek: { baseURL: 'https://api.deepseek.com/v1',                     textModel: 'deepseek-chat', visionModel: 'deepseek-chat' },
  qwen:     { baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1', textModel: 'qwen-plus',    visionModel: 'qwen-vl-max' },
  kimi:     { baseURL: 'https://api.moonshot.cn/v1',                      textModel: 'moonshot-v1-8k', visionModel: 'moonshot-v1-8k' },
  glm:      { baseURL: 'https://open.bigmodel.cn/api/paas/v4',            textModel: 'glm-4-flash',   visionModel: 'glm-4v-flash' },
  custom:   { baseURL: '', textModel: '', visionModel: '' }
};

const CONFIG_KEY = 'chemqi_config_v1';

let config = loadConfig();
let currentImage = null;          // { dataUrl, name }
let guideTurns = [];              // [{role:'user'|'assistant', content:string}]
let guideStage = 0;               // 0 未开始 1 已出引导 2 已出解析

/* ---------------- DOM ---------------- */
const $ = (id) => document.getElementById(id);
const el = {
  toast: $('toast'),
  configStatus: $('config-status'),
  dropzone: $('dropzone'),
  imageInput: $('image-input'),
  imagePreview: $('preview-img'),
  previewWrap: $('image-preview'),
  btnRemoveImage: $('btn-remove-image'),
  diagnoseFocus: $('diagnose-focus'), diagnoseAnswer: $('diagnose-answer'),
  btnDiagnose: $('btn-diagnose'),
  diagnoseResult: $('diagnose-result'),
  btnCopyDiagnose: $('btn-copy-diagnose'),
  topic: $('topic'), grade: $('grade'), guideExtra: $('guide-extra'),
  learnedExtra: $('learned-extra'), bookTabs: $('book-tabs'), chapterList: $('chapter-list'),
  btnAutoChapters: $('btn-auto-chapters'),
  btnStartGuide: $('btn-start-guide'),
  conversation: $('conversation'),
  btnClearGuide: $('btn-clear-guide'),
  preset: $('preset'), baseURL: $('base-url'), apiKey: $('api-key'),
  textModel: $('text-model'), visionModel: $('vision-model'),
  btnSaveConfig: $('btn-save-config'), btnClearConfig: $('btn-clear-config'),
  configTestResult: $('config-test-result'),
  btnSettings: $('btn-settings'), btnCloseSettings: $('btn-close-settings'),
  backdrop: $('settings-backdrop'), drawer: $('settings-drawer')
};

/* ---------------- 工具 ---------------- */
function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function md(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

function toast(msg, isError = false) {
  el.toast.textContent = msg;
  el.toast.className = 'toast show' + (isError ? ' error' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.toast.className = 'toast'; }, 2600);
}

function extractJSON(raw) {
  if (!raw) return null;
  let s = String(raw).trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start >= 0 && end > start) s = s.slice(start, end + 1);
  try { return JSON.parse(s); } catch (_) { return null; }
}

function loadConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    return raw ? JSON.parse(raw) : { ...PRESETS.openai, preset: 'openai', apiKey: '' };
  } catch (_) {
    return { ...PRESETS.openai, preset: 'openai', apiKey: '' };
  }
}

function saveConfig() {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  updateConfigStatus();
}

function updateConfigStatus() {
  const ok = !!(config.apiKey && config.baseURL && config.textModel);
  el.configStatus.textContent = ok ? `已配置 · ${config.preset || '自定义'}` : '未配置 API';
  el.configStatus.className = 'config-status ' + (ok ? 'dot-on' : 'dot-off');
}

function requireConfig(needVision = false) {
  if (!config.apiKey) { toast('请先在「设置」里填写 API Key', true); openSettings(); return false; }
  if (!config.baseURL) { toast('请先填写接口地址 Base URL', true); openSettings(); return false; }
  if (!config.textModel) { toast('请先填写模型名称', true); openSettings(); return false; }
  if (needVision && !config.visionModel) { toast('请填写支持图片输入的视觉模型', true); openSettings(); return false; }
  return true;
}

/* ---------------- API 调用 ---------------- */
function normalizeContent(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map(p => (typeof p === 'string' ? p : (p.text || ''))).join('');
  }
  return '';
}

async function callAI(messages, model, temperature = 0.7) {
  const url = config.baseURL.replace(/\/+$/, '') + '/chat/completions';
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + config.apiKey
      },
      body: JSON.stringify({ model, messages, temperature, stream: false })
    });
  } catch (err) {
    throw new Error('网络请求失败：' + err.message + '。若浏览器直连被拦截（CORS），请换用支持跨域的接口或使用本地代理。');
  }

  const rawText = await res.text();
  let data;
  try { data = JSON.parse(rawText); }
  catch (_) { throw new Error('接口返回不是 JSON（HTTP ' + res.status + '）：' + rawText.slice(0, 200)); }

  if (!res.ok) {
    const msg = data.error?.message || data.message || JSON.stringify(data).slice(0, 200);
    throw new Error('接口报错（HTTP ' + res.status + '）：' + msg);
  }

  const content = normalizeContent(data.choices?.[0]?.message?.content);
  if (!content) throw new Error('接口返回内容为空，请检查模型名称与权限。');
  return content;
}

function setLoading(btn, loading, text) {
  if (loading) {
    btn.disabled = true;
    btn.dataset.orig = btn.innerHTML;
    btn.innerHTML = '<span class="spinner"></span> ' + (text || '思考中…');
  } else {
    btn.disabled = false;
    if (btn.dataset.orig) btn.innerHTML = btn.dataset.orig;
  }
}

/* ============================================================
   设置抽屉
   ============================================================ */
function openSettings() {
  el.preset.value = config.preset || 'custom';
  el.baseURL.value = config.baseURL || '';
  el.apiKey.value = config.apiKey || '';
  el.textModel.value = config.textModel || '';
  el.visionModel.value = config.visionModel || '';
  el.configTestResult.innerHTML = '';
  el.drawer.classList.remove('hidden');
  el.backdrop.classList.remove('hidden');
}
function closeSettings() {
  el.drawer.classList.add('hidden');
  el.backdrop.classList.add('hidden');
}

el.preset.addEventListener('change', () => {
  const p = PRESETS[el.preset.value];
  if (p && el.preset.value !== 'custom') {
    el.baseURL.value = p.baseURL;
    if (!el.textModel.value) el.textModel.value = p.textModel;
    if (!el.visionModel.value) el.visionModel.value = p.visionModel;
  }
});

el.btnSettings.addEventListener('click', openSettings);
el.btnCloseSettings.addEventListener('click', closeSettings);
el.backdrop.addEventListener('click', closeSettings);

el.btnSaveConfig.addEventListener('click', async () => {
  config = {
    preset: el.preset.value,
    baseURL: el.baseURL.value.trim(),
    apiKey: el.apiKey.value.trim(),
    textModel: el.textModel.value.trim(),
    visionModel: el.visionModel.value.trim()
  };
  if (!config.apiKey || !config.baseURL || !config.textModel) {
    el.configTestResult.innerHTML = '<span style="color:var(--danger)">请填写 API Key、接口地址和文本模型。</span>';
    return;
  }
  saveConfig();
  el.configTestResult.innerHTML = '<span class="loading"><span class="spinner"></span> 正在测试连接…</span>';
  try {
    const reply = await callAI([
      { role: 'user', content: '请只回复两个字：可用' }
    ], config.textModel, 0);
    el.configTestResult.innerHTML = '<span style="color:var(--primary)">✓ 连接成功：' + escapeHtml(reply.slice(0, 40)) + '</span>';
    toast('配置已保存');
  } catch (err) {
    el.configTestResult.innerHTML = '<span style="color:var(--danger)">✗ ' + escapeHtml(err.message) + '</span>';
  }
});

el.btnClearConfig.addEventListener('click', () => {
  config = { ...PRESETS.openai, preset: 'openai', apiKey: '' };
  saveConfig();
  openSettings();
  toast('配置已清空');
});

/* ============================================================
   标签切换
   ============================================================ */
function switchTab(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
}

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => switchTab(tab.dataset.tab));
});

/* ============================================================
   图片诊断
   ============================================================ */
function handleFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { toast('请选择图片文件', true); return; }
  if (file.size > 10 * 1024 * 1024) { toast('图片请小于 10MB', true); return; }
  const reader = new FileReader();
  reader.onload = () => {
    currentImage = { dataUrl: reader.result, name: file.name };
    el.imagePreview.src = reader.result;
    el.previewWrap.classList.remove('hidden');
    el.dropzone.classList.add('hidden');
  };
  reader.readAsDataURL(file);
}

el.dropzone.addEventListener('click', () => el.imageInput.click());
el.dropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.imageInput.click(); }
});
el.imageInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
el.dropzone.addEventListener('dragover', (e) => { e.preventDefault(); el.dropzone.classList.add('dragover'); });
el.dropzone.addEventListener('dragleave', () => el.dropzone.classList.remove('dragover'));
el.dropzone.addEventListener('drop', (e) => {
  e.preventDefault(); el.dropzone.classList.remove('dragover');
  handleFile(e.dataTransfer.files[0]);
});
el.btnRemoveImage.addEventListener('click', () => {
  currentImage = null;
  el.imageInput.value = '';
  el.previewWrap.classList.add('hidden');
  el.dropzone.classList.remove('hidden');
});

const DIAGNOSE_SYSTEM = `你是一位化学教研员，擅长根据学生的实际作答诊断「错因」。请分析用户提供的图片（题目、作业、试卷或笔记）与补充要求，严格输出 JSON，不要输出任何多余文字：

{
  "summary": "图片内容概述（1-2句）",
  "question_type": "题型判断，例如：性质判断类 / 方程式书写类 / 实验现象描述类 / 图像图表分析类 / 计算类 / 物质推断类 / 概念辨析类",
  "type_structure": "这类题的结构化考查路径：第一步考什么、第二步考什么、易错关卡在哪里（1-3句）",
  "knowledge_points": ["涉及的核心知识点"],
  "error_causes": [
    {
      "point": "具体错在哪一步或哪个结论",
      "learn_topic": "可点击跳转到引导学习的知识点主题，写成一个具体知识点，例如「钠与水的反应」「钠与水反应的化学方程式」",
      "cause_type": "错因类型，只能从以下选一个：概念混淆 / 审题偏差 / 类比不当 / 规律记错 / 计算失误 / 表达不规范 / 记忆遗漏",
      "stage": "在题型解题链条的哪一步出错，例如：审题 / 调用性质 / 类比迁移 / 书写表达",
      "why_wrong": "错因分析：为什么会这样错，指出具体的思维断点",
      "correct": "正确思路与方法",
      "analogy": "联系已学物质类别或性质的类比提示（如适用，否则留空字符串）"
    }
  ],
  "advice": "一句话学习建议"
}

要求：
1. 先判断题型（question_type），再用 type_structure 写出这类题的结构化考查路径；error_causes 要按这条解题链条的顺序排列，每条用 stage 标明错在哪一步。
2. 优先识别图片中学生写下或勾选的答案（以及题目文字中给出的「我的作答」），针对这些实际作答做错因归因；如果图片里看不出学生的作答，就分析这类题最典型的错因，并在 why_wrong 开头注明「图片中未见作答，以下为常见错因推测」。
3. error_causes 3~6 条，每条必须具体到「错在哪一步」，不要写成泛泛的知识点清单。
4. cause_type 必须严格从给定选项中选一个，不要自造类型。
5. 尽量使用类比帮助学生联系已学的物质类别与性质。
6. 只输出 JSON。`;

el.btnDiagnose.addEventListener('click', async () => {
  if (!currentImage) { toast('请先上传一张图片', true); return; }
  if (!requireConfig(true)) return;

  setLoading(el.btnDiagnose, true, '诊断中…');
  el.diagnoseResult.innerHTML = '<div class="loading"><span class="spinner"></span> AI 正在分析图片，请稍候…</div>';
  el.btnCopyDiagnose.classList.add('hidden');

  const focus = el.diagnoseFocus.value.trim();
  const myAnswer = el.diagnoseAnswer.value.trim();
  const userText = (focus ? '请重点关注：' + focus + '\n' : '') +
    (myAnswer ? '我的作答：' + myAnswer + '\n' : '') +
    '请诊断这张图片中的化学学习内容，重点分析错因。';
  const messages = [
    { role: 'system', content: DIAGNOSE_SYSTEM },
    { role: 'user', content: [
      { type: 'text', text: userText },
      { type: 'image_url', image_url: { url: currentImage.dataUrl, detail: 'high' } }
    ]}
  ];

  try {
    const raw = await callAI(messages, config.visionModel, 0.4);
    const data = extractJSON(raw);
    if (!data) {
      el.diagnoseResult.innerHTML = '<div class="block"><h3>⚠️ 输出解析失败</h3><p>模型没有返回标准 JSON，以下为原始内容：</p><p>' + md(raw) + '</p></div>';
      return;
    }
    renderDiagnosis(data);
    el.btnCopyDiagnose.classList.remove('hidden');
    el.diagnoseResult._raw = raw;
  } catch (err) {
    el.diagnoseResult.innerHTML = '<div class="block" style="border-left:3px solid var(--danger)"><h3>诊断失败</h3><p>' + escapeHtml(err.message) + '</p><p style="color:var(--text-muted);font-size:12.5px">请检查视觉模型是否支持图片输入、API 余额与跨域设置。</p></div>';
  } finally {
    setLoading(el.btnDiagnose, false);
  }
});

function renderDiagnosis(d) {
  let html = '';

  html += '<div class="block"><h3>📄 内容概述</h3><p>' + md(d.summary || '—') + '</p></div>';

  /* 题型识别 + 结构化考查路径 */
  if (d.question_type) {
    const qt = String(d.question_type).split(/[，,、/]/)[0].trim() || d.question_type;
    html += '<div class="block" style="background:#eef3ff;border-color:#dbe4fb">' +
      '<h3>🧩 题型识别</h3>' +
      '<div class="question-type">' + escapeHtml(d.question_type) + '</div>' +
      (d.type_structure ? '<p style="margin-top:8px">' + md(d.type_structure) + '</p>' : '') +
      '<button class="jump-btn" data-jump-topic="' + escapeHtml(qt) + '" type="button">🧭 针对这个题型去引导学习</button>' +
      '</div>';
  }

  const kps = Array.isArray(d.knowledge_points) ? d.knowledge_points : [];
  if (kps.length) {
    html += '<div class="block"><h3>🔑 涉及知识点</h3><ul>' + kps.map(k =>
      '<li>' + md(k) + ' <button class="jump-btn jump-btn-inline" data-jump-topic="' + escapeHtml(k) + '" type="button">去引导学习 →</button></li>'
    ).join('') + '</ul></div>';
  }

  const causes = Array.isArray(d.error_causes) ? d.error_causes
               : Array.isArray(d.easy_mistakes) ? d.easy_mistakes : [];
  if (causes.length) {
    html += '<div class="block"><h3>🔍 错因诊断 <span style="font-weight:400;font-size:12px;color:var(--text-muted)">（按解题链条顺序）</span></h3>';
    causes.forEach((m, idx) => {
      html += '<div class="mistake" style="padding:10px 12px;margin:10px 0;background:#fff;border-radius:8px">' +
        '<div class="cause-head"><span class="cause-step">' + (idx + 1) + '</span>' +
        '<span class="m-title">' + md(m.point) + '</span></div>' +
        '<div class="cause-tags">' +
        (m.stage ? '<span class="stage-tag-sm">环节：' + escapeHtml(m.stage) + '</span>' : '') +
        (m.cause_type ? '<span class="cause-tag">' + escapeHtml(m.cause_type) + '</span>' : '') +
        '</div>' +
        '<div class="m-row"><span class="m-label">错因：</span>' + md(m.why_wrong) + '</div>' +
        '<div class="m-row"><span class="m-label">正确思路：</span>' + md(m.correct) + '</div>' +
        (m.analogy ? '<div class="analogy">🔗 类比已学：' + md(m.analogy) + '</div>' : '') +
        '<button class="jump-btn" data-jump-topic="' + escapeHtml(m.learn_topic || m.point) + '"' +
        ' data-jump-note="' + escapeHtml(encodeURIComponent(m.point + '，错因：' + (m.why_wrong || ''))) + '" type="button">' +
        '🧭 就这一点去引导学习</button>' +
        '</div>';
    });
    html += '</div>';
  }

  if (d.advice) html += '<div class="block" style="background:var(--primary-soft)"><h3>✅ 学习建议</h3><p>' + md(d.advice) + '</p></div>';

  el.diagnoseResult.innerHTML = html;
}

el.btnCopyDiagnose.addEventListener('click', async () => {
  const text = el.diagnoseResult._raw || el.diagnoseResult.innerText;
  try { await navigator.clipboard.writeText(text); toast('报告已复制'); }
  catch (_) { toast('复制失败，请手动选择文本', true); }
});

/* ---------- 人教版教材章节（严格按课本顺序） ---------- */
const TEXTBOOKS = {
  junior: { label: '初中·人教版', chapters: [
    { title: '九上 第一单元 走进化学世界', hint: '物质的变化与性质、化学实验', keywords: ['走进化学世界','物质的变化','物理变化','化学性质','化学实验','实验室'] },
    { title: '九上 第二单元 我们周围的空气', hint: '空气、氧气、制取氧气', keywords: ['空气','氧气','氮氧化物','制取氧气'] },
    { title: '九上 第三单元 物质构成的奥秘', hint: '分子和原子、原子结构、元素', keywords: ['分子','原子','元素','离子','构成物质'] },
    { title: '九上 第四单元 自然界的水', hint: '水的净化、水的组成、化学式与化合价', keywords: ['水','化学式','化合价','硬水'] },
    { title: '九上 第五单元 化学方程式', hint: '质量守恒定律、方程式的书写与计算', keywords: ['化学方程式','质量守恒','配平'] },
    { title: '九上 第六单元 碳和碳的氧化物', hint: '金刚石石墨、二氧化碳与一氧化碳', keywords: ['碳','二氧化碳','一氧化碳','金刚石','石墨','碳酸'] },
    { title: '九上 第七单元 燃料及其利用', hint: '燃烧与灭火、燃料利用', keywords: ['燃烧','灭火','燃料','化石燃料'] },
    { title: '九下 第八单元 金属和金属材料', hint: '金属材料、金属的化学性质', keywords: ['金属','合金','金属材料','置换反应'] },
    { title: '九下 第九单元 溶液', hint: '溶液的形成、溶解度、溶质质量分数', keywords: ['溶液','溶解度','溶质','溶剂'] },
    { title: '九下 第十单元 酸和碱', hint: '常见的酸碱、中和反应、pH', keywords: ['酸','碱','中和','pH','指示剂'] },
    { title: '九下 第十一单元 盐 化肥', hint: '常见的盐、复分解反应、化肥', keywords: ['盐','化肥','复分解','碳酸盐'] },
    { title: '九下 第十二单元 化学与生活', hint: '营养物质、元素与健康、有机合成材料', keywords: ['营养物质','维生素','合成材料','塑料','蛋白质'] }
  ]},
  b1: { label: '高中·必修第一册', chapters: [
    { title: '第一章 物质及其变化', hint: '物质的分类及转化、离子反应、氧化还原反应', keywords: ['物质分类','分类','转化','离子反应','氧化还原','胶体','分散系'] },
    { title: '第二章 海水中的重要元素——钠和氯', hint: '钠及其化合物、氯及其化合物、物质的量', keywords: ['钠','氯','物质的量','摩尔','焰色','过氧化钠','氯气','NaCl'] },
    { title: '第三章 铁 金属材料', hint: '铁及其化合物、金属材料', keywords: ['铁','亚铁','合金','金属材料','铝'] },
    { title: '第四章 物质结构 元素周期律', hint: '原子结构、元素周期律、化学键', keywords: ['元素周期','周期律','原子结构','化学键','离子键','共价键'] }
  ]},
  b2: { label: '高中·必修第二册', chapters: [
    { title: '第五章 化工生产中的重要非金属元素', hint: '硫、氮的化合物、无机非金属材料', keywords: ['硫','氮','非金属','硫酸','硝酸','氨','硅','无机非金属材料'] },
    { title: '第六章 化学反应与能量', hint: '能量变化、反应速率与限度', keywords: ['化学反应与能量','能量变化','反应速率','反应限度','吸热','放热'] },
    { title: '第七章 有机化合物', hint: '乙烯、苯、乙醇、乙酸、基本营养物质', keywords: ['有机','乙烯','苯','乙醇','乙酸','甲烷','糖类','油脂','蛋白质'] },
    { title: '第八章 化学与可持续发展', hint: '自然资源利用、化学药品与健康', keywords: ['可持续发展','自然资源','化学药品','环境保护','药物'] }
  ]},
  x1: { label: '选择性必修1 化学反应原理', chapters: [
    { title: '第一章 化学反应的热效应', hint: '焓变、热化学方程式、盖斯定律', keywords: ['热效应','焓','反应热','盖斯','热化学方程式'] },
    { title: '第二章 化学反应速率与化学平衡', hint: '速率影响因素、平衡移动', keywords: ['速率','化学平衡','平衡移动','催化剂'] },
    { title: '第三章 水溶液中的离子反应与平衡', hint: '电离、水解、沉淀溶解平衡、pH', keywords: ['水溶液','电离','水解','沉淀溶解','pH','弱电解质','缓冲'] },
    { title: '第四章 化学反应与电能', hint: '原电池、电解池、腐蚀与防护', keywords: ['原电池','电解','电能','腐蚀','电化学'] }
  ]},
  x2: { label: '选择性必修2 物质结构与性质', chapters: [
    { title: '第一章 原子结构与性质', hint: '电子排布、周期表分区、电离能', keywords: ['原子结构','电子排布','电离能','电负性','能层'] },
    { title: '第二章 分子结构与性质', hint: '共价键、分子构型、杂化、极性', keywords: ['分子结构','共价键','杂化','价层电子','VSEPR','极性'] },
    { title: '第三章 晶体结构与性质', hint: '晶体类型、晶胞、金属键', keywords: ['晶体','晶胞','金属键','离子晶体','分子晶体'] }
  ]},
  x3: { label: '选择性必修3 有机化学基础', chapters: [
    { title: '第一章 有机化合物的结构特点与研究方法', hint: '官能团、同分异构、命名', keywords: ['官能团','同分异构','命名','有机化合物结构'] },
    { title: '第二章 烃', hint: '烷烃、烯烃、炔烃、芳香烃', keywords: ['烃','烷烃','烯烃','炔烃','芳香烃'] },
    { title: '第三章 烃的衍生物', hint: '卤代烃、醇酚、醛酮、羧酸及其衍生物', keywords: ['卤代烃','醇','酚','醛','酮','羧酸','酯'] },
    { title: '第四章 生物大分子', hint: '糖类、蛋白质、核酸', keywords: ['生物大分子','多糖','核酸','蛋白质','氨基酸'] },
    { title: '第五章 合成高分子', hint: '加聚、缩聚、功能高分子', keywords: ['高分子','加聚','缩聚','聚合物'] }
  ]}
};
const BOOK_ORDER = ['junior', 'b1', 'b2', 'x1', 'x2', 'x3'];
let activeBook = 'b1';
const selectedChapters = new Set();

function renderBookTabs() {
  el.bookTabs.innerHTML = BOOK_ORDER.map(id =>
    `<button type="button" class="book-tab ${id === activeBook ? 'active' : ''}" data-book="${id}">${TEXTBOOKS[id].label}</button>`
  ).join('');
}

function renderChapters() {
  el.chapterList.innerHTML = TEXTBOOKS[activeBook].chapters.map((c, i) => {
    const key = activeBook + '::' + i;
    const checked = selectedChapters.has(key);
    return `<label class="chapter-item ${checked ? 'checked' : ''}">
      <input type="checkbox" value="${key}" ${checked ? 'checked' : ''}>
      <span class="chapter-title">${escapeHtml(c.title)}</span>
      <span class="chapter-hint">${escapeHtml(c.hint)}</span>
    </label>`;
  }).join('');
}

function getLearnedText() {
  const parts = [];
  for (const bid of BOOK_ORDER) {
    const picked = TEXTBOOKS[bid].chapters
      .map((c, i) => selectedChapters.has(bid + '::' + i) ? c.title : null)
      .filter(Boolean);
    if (picked.length) parts.push(TEXTBOOKS[bid].label + '：' + picked.join('、'));
  }
  const extra = el.learnedExtra.value.trim();
  if (extra) parts.push('其他：' + extra);
  return parts.join('；');
}

/* 根据主题关键词，自动勾选教材中该章之前的全部章节 */
function autoRecommendChapters(silent = false) {
  const topic = el.topic.value.trim();
  if (!topic) { if (!silent) toast('请先填写学习主题', true); el.topic.focus(); return; }
  const grade = el.grade.value;
  const order = grade === '初中' ? ['junior', 'b1', 'b2', 'x1', 'x2', 'x3']
              : grade === '大学' ? ['x1', 'x2', 'x3', 'b1', 'b2', 'junior']
              : ['b1', 'b2', 'x1', 'x2', 'x3', 'junior'];
  let found = null;
  for (const bid of order) {
    const chapters = TEXTBOOKS[bid].chapters;
    for (let i = 0; i < chapters.length; i++) {
      const c = chapters[i];
      const bare = c.title.replace(/^.*?章\s*/, '');
      const kws = [bare, ...c.keywords];
      if (kws.some(k => k && topic.includes(k))) { found = { bid, i }; break; }
    }
    if (found) break;
  }
  if (!found) { if (!silent) toast('没识别到对应章节，请手动勾选或补充', true); return; }
  activeBook = found.bid;
  selectedChapters.clear();
  for (let i = 0; i < found.i; i++) selectedChapters.add(found.bid + '::' + i);
  renderBookTabs();
  renderChapters();
  const pre = TEXTBOOKS[found.bid].chapters.slice(0, found.i).map(c => c.title).join('、');
  if (!silent) {
    toast(pre ? `已带入 ${found.i} 个前置章节：${pre}` : '该章是教材起始内容，没有前置章节');
  }
}

el.bookTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-book]');
  if (!btn) return;
  activeBook = btn.dataset.book;
  renderBookTabs();
  renderChapters();
});
el.chapterList.addEventListener('change', (e) => {
  const key = e.target.value;
  if (e.target.checked) selectedChapters.add(key);
  else selectedChapters.delete(key);
  e.target.closest('.chapter-item').classList.toggle('checked', e.target.checked);
});
el.btnAutoChapters.addEventListener('click', autoRecommendChapters);

renderBookTabs();
renderChapters();

/* ============================================================
   引导学习（苏格拉底式）
   ============================================================ */
const GUIDE1_SYSTEM = `你是一位资深化学老师，擅长用苏格拉底式提问引导学生独立思考。

必须遵守：
1. 本阶段绝对不要给出最终答案、结论或完整解析，只提供情境、类比锚点和层层递进的问题。
2. 必须使用类比：把要学的新知识与学生"已经学过的教材章节/物质类别/物质性质/生活经验"联系起来。题目会给出学生按人教版教材勾选的已学章节，**类比锚点必须从中选取**，并明确指出"回想你学过的《某某章》里的什么规律"。例如学"钠元素的性质"且已学"第一章 物质及其变化"时，就类比物质分类及转化、氧化还原中金属作还原剂等。
3. 问题要有梯度：从回忆旧知 → 观察与猜想 → 推理验证，共 2~4 个问题。
4. 语言亲切简洁，符合指定学段的认知水平。
5. 严格输出 JSON，不要输出任何多余文字：
{"intro":"情境引入","anchor":"类比锚点（联系已学知识）","questions":["问题1","问题2","问题3"],"hint":"思考提示"}`;

const GUIDE2_SYSTEM = `你是一位资深化学老师。学生已经独立思考并写下答案，现在请给出反馈与完整解析。

必须遵守：
1. 先肯定学生思考中合理的部分，再温和指出偏差，不要打击学生。
2. 给出准确、分步骤的完整解析，符合学段认知。
3. 必须包含"错因分析"：针对学生写下的答案，列出 2~4 处具体的偏差或薄弱点，每处说明「错因（为什么这样想）」和「正确理解」。不要写成与作答无关的知识点清单。
4. 必须包含"类比总结"：明确把本次知识与学生已学的物质类别/性质打通，**优先引用题目中给出的人教版已学章节**（例如已学必修一第一章时，可类比金属通性、还原性、碱的生成与盐的分类等）。
5. 最后提出一个追问，促进迁移应用。
6. 严格输出 JSON，不要输出任何多余文字：
{"evaluation":"点评","analysis":"完整解析（可用\\n分段）","easy_mistakes":[{"point":"","why_wrong":"","correct":""}],"analogy_summary":"类比总结","follow_up":"追问"}`;

const FOLLOWUP_SYSTEM = `你是资深化学老师，继续回答学生的追问。回答要简洁准确，尽量用类比帮助理解（联系已学物质类别与性质），并在合适时自然指出易错点。直接输出自然语言（可用换行与简单列表），不要输出 JSON。`;

/* 从诊断报告跳转到引导学习：带主题、带错因背景、自动带前置章节 */
function jumpToGuide(topic, causeNote) {
  if (!topic) { toast('这个条目没有可跳转的主题', true); return; }
  switchTab('guide');

  el.topic.value = topic;
  el.guideExtra.value = causeNote
    ? '来自图片诊断的错因：' + causeNote + '。请针对这点引导我独立思考。'
    : '';

  // 自动带入人教版前置章节
  try { autoRecommendChapters(true); } catch (_) {}

  // 重置引导对话，避免串场
  guideTurns = [];
  guideStage = 0;
  el.conversation.innerHTML = '<div class="empty-state"><div class="empty-icon">💭</div><p>主题已带入：' + escapeHtml(topic) +
    '<br>点左侧「🧭 生成引导问题」开始，先自己想一想</p></div>';
  el.btnClearGuide.classList.add('hidden');

  el.topic.scrollIntoView({ behavior: 'smooth', block: 'center' });
  toast('已跳转到引导学习，主题已带入');
}

/* 诊断报告里的跳转按钮（事件委托） */
el.diagnoseResult.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-jump-topic]');
  if (!btn) return;
  const topic = btn.dataset.jumpTopic || btn.dataset.topic || '';
  let note = btn.dataset.jumpNote || '';
  if (note) {
    try { note = decodeURIComponent(note); } catch (_) {}
  }
  jumpToGuide(topic, note);
});

function scrollConvToBottom() {
  el.conversation.scrollTop = el.conversation.scrollHeight;
}

function appendMsg(role, name, html, avatar) {
  const wrap = document.createElement('div');
  wrap.className = 'msg msg-' + (role === 'user' ? 'user' : 'ai');
  wrap.innerHTML =
    '<div class="msg-avatar">' + avatar + '</div>' +
    '<div class="msg-content"><div class="msg-name">' + escapeHtml(name) + '</div>' +
    '<div class="bubble">' + html + '</div></div>';
  el.conversation.appendChild(wrap);
  scrollConvToBottom();
  return wrap;
}

function appendLoading() {
  return appendMsg('ai', '化学启思', '<div class="loading"><span class="spinner"></span> 正在思考…</div>', '🧪');
}

function bindAnswerButtons(scope, onSubmit) {
  const submit = scope.querySelector('[data-action="submit-answer"]');
  const reveal = scope.querySelector('[data-action="reveal"]');
  const ta = scope.querySelector('.answer-box textarea');
  if (submit) submit.addEventListener('click', () => onSubmit(ta.value, submit));
  if (reveal) reveal.addEventListener('click', () => onSubmit('（我暂时没有思路，想直接看解析。）', reveal));
}

el.btnStartGuide.addEventListener('click', async () => {
  const topic = el.topic.value.trim();
  if (!topic) { toast('请填写学习主题', true); el.topic.focus(); return; }
  if (!requireConfig(false)) return;

  const grade = el.grade.value;
  const learned = getLearnedText();
  const extra = el.guideExtra.value.trim();

  guideTurns = [];
  guideStage = 1;
  el.conversation.innerHTML = '';
  el.btnClearGuide.classList.remove('hidden');
  el.btnStartGuide.disabled = true;

  const setup = '学习主题：' + topic + '\n学段：' + grade +
    '\n已经学过的相关内容（按人教版教材顺序）：' + (learned || '未指定，请根据学段假设前置知识并在类比中注明' ) +
    '\n其他要求：' + (extra || '无');
  guideTurns.push({ role: 'user', content: setup });

  appendMsg('user', '我', '<p><strong>主题：</strong>' + md(topic) + '</p><p style="color:var(--text-muted);font-size:12.5px">学段：' + escapeHtml(grade) + (learned ? ' · 已学：' + md(learned) : '') + '</p>', '🧑‍🎓');
  const loadingMsg = appendLoading();

  try {
    const raw = await callAI([
      { role: 'system', content: GUIDE1_SYSTEM },
      ...guideTurns
    ], config.textModel, 0.7);

    guideTurns.push({ role: 'assistant', content: raw });
    const data = extractJSON(raw);
    loadingMsg.remove();

    let html = '<span class="stage-tag guide">第一步 · 先导思考</span>';
    if (data) {
      if (data.intro) html += '<p>' + md(data.intro) + '</p>';
      if (data.anchor) html += '<div class="block" style="background:var(--accent-soft)"><h3>🔗 类比锚点</h3><p>' + md(data.anchor) + '</p></div>';
      const qs = Array.isArray(data.questions) ? data.questions : [];
      if (qs.length) {
        html += '<div class="block"><h3>❓ 想一想</h3><ol>' + qs.map(q => '<li>' + md(q) + '</li>').join('') + '</ol></div>';
      }
      if (data.hint) html += '<p style="color:var(--text-muted);font-size:12.5px">💡 ' + md(data.hint) + '</p>';
    } else {
      html += '<p>' + md(raw) + '</p>';
    }

    html += '<div class="answer-box"><label class="field-label">写下你的思考（哪怕不完整也没关系）</label>' +
      '<textarea class="input" rows="3" placeholder="我的想法是……"></textarea>' +
      '<div class="btn-row"><button class="btn btn-primary" data-action="submit-answer" type="button">提交我的思考 → 看解析</button>' +
      '<button class="btn btn-ghost" data-action="reveal" type="button">直接看解析</button></div></div>';

    const msg = appendMsg('ai', '化学启思', html, '🧪');
    bindAnswerButtons(msg, submitAnswer);
  } catch (err) {
    loadingMsg.remove();
    appendMsg('ai', '化学启思', '<p style="color:var(--danger)">生成失败：' + escapeHtml(err.message) + '</p>', '🧪');
  } finally {
    el.btnStartGuide.disabled = false;
  }
});

async function submitAnswer(answer, btn) {
  if (guideStage !== 1) return;
  guideStage = 2;
  setLoading(btn, true, '分析中…');

  appendMsg('user', '我', '<p>' + md(answer || '（空）') + '</p>', '🧑‍🎓');
  guideTurns.push({ role: 'user', content: '我的思考：' + answer });
  const loadingMsg = appendLoading();

  try {
    const raw = await callAI([
      { role: 'system', content: GUIDE2_SYSTEM },
      ...guideTurns
    ], config.textModel, 0.6);

    guideTurns.push({ role: 'assistant', content: raw });
    const data = extractJSON(raw);
    loadingMsg.remove();

    let html = '<span class="stage-tag feedback">第二步 · 解析与易错点</span>';
    if (data) {
      if (data.evaluation) html += '<div class="block" style="background:var(--primary-soft)"><h3>👍 点评</h3><p>' + md(data.evaluation) + '</p></div>';
      if (data.analysis) html += '<div class="block"><h3>📖 完整解析</h3><p>' + md(data.analysis) + '</p></div>';
      const ms = Array.isArray(data.easy_mistakes) ? data.easy_mistakes : [];
      if (ms.length) {
        html += '<div class="block"><h3>🔍 错因分析</h3>';
        ms.forEach(m => {
          html += '<div class="mistake" style="padding:10px 12px;margin:10px 0;background:#fff;border-radius:8px">' +
            '<div class="m-title">' + md(m.point) + '</div>' +
            '<div class="m-row"><span class="m-label">错因：</span>' + md(m.why_wrong) + '</div>' +
            '<div class="m-row"><span class="m-label">正确理解：</span>' + md(m.correct) + '</div></div>';
        });
        html += '</div>';
      }
      if (data.analogy_summary) html += '<div class="block" style="background:var(--accent-soft)"><h3>🔗 类比总结</h3><p>' + md(data.analogy_summary) + '</p></div>';
      if (data.follow_up) html += '<div class="block" style="background:#eef3ff"><h3>➡️ 再进一步</h3><p>' + md(data.follow_up) + '</p></div>';
    } else {
      html += '<p>' + md(raw) + '</p>';
    }

    html += '<div class="answer-box"><label class="field-label">继续追问</label>' +
      '<textarea class="input" rows="2" placeholder="还有什么没想通？继续问……"></textarea>' +
      '<div class="btn-row"><button class="btn btn-primary" data-action="followup" type="button">发送追问</button></div></div>';

    const msg = appendMsg('ai', '化学启思', html, '🧪');
    msg.querySelector('[data-action="followup"]').addEventListener('click', (e) => {
      const ta = msg.querySelector('.answer-box textarea');
      sendFollowup(ta.value, e.currentTarget);
    });
  } catch (err) {
    loadingMsg.remove();
    appendMsg('ai', '化学启思', '<p style="color:var(--danger)">生成失败：' + escapeHtml(err.message) + '</p>', '🧪');
    guideStage = 1;
  } finally {
    if (btn && btn.dataset.orig) setLoading(btn, false);
  }
}

async function sendFollowup(text, btn) {
  if (!text.trim()) { toast('请输入你想追问的内容', true); return; }
  setLoading(btn, true, '回复中…');
  appendMsg('user', '我', '<p>' + md(text) + '</p>', '🧑‍🎓');
  guideTurns.push({ role: 'user', content: text });
  const loadingMsg = appendLoading();
  try {
    const raw = await callAI([
      { role: 'system', content: FOLLOWUP_SYSTEM },
      ...guideTurns
    ], config.textModel, 0.6);
    guideTurns.push({ role: 'assistant', content: raw });
    loadingMsg.remove();
    const msg = appendMsg('ai', '化学启思', '<p>' + md(raw) + '</p>' +
      '<div class="answer-box"><label class="field-label">继续追问</label>' +
      '<textarea class="input" rows="2" placeholder="还有什么没想通？继续问……"></textarea>' +
      '<div class="btn-row"><button class="btn btn-primary" data-action="followup" type="button">发送追问</button></div></div>', '🧪');
    msg.querySelector('[data-action="followup"]').addEventListener('click', (e) => {
      sendFollowup(msg.querySelector('.answer-box textarea').value, e.currentTarget);
    });
  } catch (err) {
    loadingMsg.remove();
    appendMsg('ai', '化学启思', '<p style="color:var(--danger)">回复失败：' + escapeHtml(err.message) + '</p>', '🧪');
  } finally {
    setLoading(btn, false);
  }
}

el.btnClearGuide.addEventListener('click', () => {
  guideTurns = [];
  guideStage = 0;
  el.conversation.innerHTML = '<div class="empty-state"><div class="empty-icon">💭</div><p>填写左侧主题，点击「生成引导问题」<br>开始一次独立思考之旅</p></div>';
  el.btnClearGuide.classList.add('hidden');
});

/* ============================================================
   初始化
   ============================================================ */
updateConfigStatus();
