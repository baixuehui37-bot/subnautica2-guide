/* ===========================
   深海迷航2 攻略站 · App Logic
   DeepSeek API powered guide system
=========================== */

// ─── Config ───────────────────────────────────────────────────────────────────
const CONFIG = {
  DEEPSEEK_API: 'https://api.deepseek.com/v1/chat/completions',
  MODEL: 'deepseek-chat',
  CACHE_DURATION: 24 * 60 * 60 * 1000, // 24小时缓存
  CACHE_KEY_PREFIX: 'sub2_',
};

// ─── State ────────────────────────────────────────────────────────────────────
let apiKey = localStorage.getItem('deepseek_api_key') || '';

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initCanvas();
  initDepthMeter();
  initNav();
  initModal();
  initSearch();
  initFAQ();
  initAIButtons();
  initRefreshBtn();

  if (!apiKey) {
    document.getElementById('api-modal').style.display = 'flex';
  } else {
    document.getElementById('api-modal').style.display = 'none';
    autoLoadAllSections();
  }

  updateStats();
  updateFooterTime();
});

// ─── Background Canvas (bubbles) ─────────────────────────────────────────────
function initCanvas() {
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  let bubbles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  for (let i = 0; i < 40; i++) {
    bubbles.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 3 + 0.5,
      vy: -(Math.random() * 0.4 + 0.1),
      vx: (Math.random() - 0.5) * 0.15,
      opacity: Math.random() * 0.4 + 0.1,
    });
  }

  function drawBubbles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    bubbles.forEach(b => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0, 212, 255, ${b.opacity})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      b.y += b.vy;
      b.x += b.vx;
      if (b.y < -10) { b.y = canvas.height + 10; b.x = Math.random() * canvas.width; }
    });
    requestAnimationFrame(drawBubbles);
  }
  drawBubbles();
}

// ─── Depth Counter Animation ──────────────────────────────────────────────────
function initDepthMeter() {
  const el = document.getElementById('depth-counter');
  const fill = document.getElementById('depth-fill');
  const target = 1600 + Math.floor(Math.random() * 400);
  let current = 0;
  const step = target / 60;

  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = Math.floor(current).toLocaleString();
    fill.style.width = (current / 3000 * 100) + '%';
    if (current >= target) clearInterval(timer);
  }, 30);
}

// ─── Nav scroll effect ────────────────────────────────────────────────────────
function initNav() {
  const nav = document.getElementById('nav');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 30);
  });
}

// ─── API Modal ────────────────────────────────────────────────────────────────
function initModal() {
  const modal = document.getElementById('api-modal');
  const saveBtn = document.getElementById('save-api-key');
  const skipBtn = document.getElementById('modal-skip');
  const input = document.getElementById('api-key-input');

  saveBtn.addEventListener('click', () => {
    const key = input.value.trim();
    if (!key.startsWith('sk-')) {
      showToast('API Key 格式不对，应以 sk- 开头');
      return;
    }
    apiKey = key;
    localStorage.setItem('deepseek_api_key', key);
    modal.style.display = 'none';
    showToast('✓ API Key 已保存，开始加载内容…');
    autoLoadAllSections();
  });

  skipBtn.addEventListener('click', () => {
    modal.style.display = 'none';
    loadFallbackContent();
  });

  input.addEventListener('keydown', e => { if (e.key === 'Enter') saveBtn.click(); });
}

// ─── DeepSeek API Call ────────────────────────────────────────────────────────
async function callDeepSeek(prompt, systemPrompt = '') {
  if (!apiKey) throw new Error('未配置 API Key');

  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: prompt });

  const res = await fetch(CONFIG.DEEPSEEK_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: CONFIG.MODEL,
      max_tokens: 2000,
      temperature: 0.7,
      messages,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `API错误 ${res.status}`);
  }

  const data = await res.json();
  return data.choices[0].message.content;
}

// ─── Cache helpers ────────────────────────────────────────────────────────────
function cacheGet(key) {
  try {
    const raw = localStorage.getItem(CONFIG.CACHE_KEY_PREFIX + key);
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw);
    if (Date.now() - ts > CONFIG.CACHE_DURATION) { localStorage.removeItem(CONFIG.CACHE_KEY_PREFIX + key); return null; }
    return data;
  } catch { return null; }
}

function cacheSet(key, data) {
  try {
    localStorage.setItem(CONFIG.CACHE_KEY_PREFIX + key, JSON.stringify({ data, ts: Date.now() }));
  } catch {}
}

// ─── System Prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `你是深海迷航2（Subnautica 2）的专业攻略作者。
规则：
1. 内容准确、实用，切中玩家需求，不废话
2. 输出严格的 JSON 格式，不加任何 markdown 代码块标记
3. 内容简洁，每个条目不超过100字
4. 使用中文，术语保留英文括号注释
5. 如果游戏尚未发布，基于已公开的预告片、开发者访谈等信息进行合理推测，并注明"预测"`;

// ─── Section: Survival ────────────────────────────────────────────────────────
async function loadSurvival(forceRefresh = false) {
  const cacheKey = 'survival';
  if (!forceRefresh) {
    const cached = cacheGet(cacheKey);
    if (cached) { renderSurvivalCards(cached); return; }
  }

  const grid = document.getElementById('survival-grid');
  grid.innerHTML = '<div class="skeleton-card"></div>'.repeat(3);

  try {
    const raw = await callDeepSeek(
      `生成深海迷航2（Subnautica 2）生存入门攻略，返回如下 JSON 数组，共3个条目：
[{"tag":"标签","title":"标题","content":"正文（60字以内）","tips":["提示1","提示2","提示3"],"readTime":"X min"}]
标签可选：SURVIVAL/OXYGEN/FOOD/RADIATION/DEPTH/BASE`,
      SYSTEM_PROMPT
    );
    const data = parseJSON(raw);
    cacheSet(cacheKey, data);
    renderSurvivalCards(data);
  } catch (e) {
    grid.innerHTML = errorCard(e.message);
  }
}

function renderSurvivalCards(data) {
  const grid = document.getElementById('survival-grid');
  grid.innerHTML = data.map((c, i) => `
    <div class="guide-card" style="animation-delay:${i * 0.08}s">
      <div class="card-tag tag-survival">${c.tag || 'SURVIVAL'}</div>
      <div class="card-title">${c.title}</div>
      <div class="card-content">${c.content}</div>
      <div class="card-tips">${(c.tips || []).map(t => `<div class="card-tip">${t}</div>`).join('')}</div>
      <div class="card-footer">
        <span class="card-meta">SURVIVAL GUIDE<span class="ai-badge">AI</span></span>
        <span class="card-read-time">${c.readTime || '3 min'}</span>
      </div>
    </div>`).join('');
}

// ─── Section: Creatures ───────────────────────────────────────────────────────
async function loadCreatures(forceRefresh = false) {
  const cacheKey = 'creatures';
  if (!forceRefresh) {
    const cached = cacheGet(cacheKey);
    if (cached) { renderCreatureCards(cached); return; }
  }

  const grid = document.getElementById('creatures-grid');
  grid.innerHTML = '<div class="skeleton-card"></div>'.repeat(4);

  try {
    const raw = await callDeepSeek(
      `生成深海迷航2生物图鉴，返回如下 JSON 数组，共4个生物条目：
[{"name":"名字","latin":"学名","threat":3,"desc":"描述（50字内）","tip":"遭遇建议（30字内）"}]
threat 为1-5整数（1=无害，5=利维坦级）`,
      SYSTEM_PROMPT
    );
    const data = parseJSON(raw);
    cacheSet(cacheKey, data);
    renderCreatureCards(data);
  } catch (e) {
    document.getElementById('creatures-grid').innerHTML = errorCard(e.message);
  }
}

function renderCreatureCards(data) {
  const grid = document.getElementById('creatures-grid');
  grid.innerHTML = data.map((c, i) => `
    <div class="creature-card" style="animation-delay:${i * 0.08}s">
      <div class="creature-name">${c.name}</div>
      <div class="creature-latin">${c.latin || ''}</div>
      <div class="threat-bar">
        <span class="threat-label">威胁 ${c.threat}/5</span>
        <div class="threat-track"><div class="threat-fill threat-${Math.min(5,Math.max(1,c.threat))}"></div></div>
      </div>
      <div class="creature-desc">${c.desc}</div>
      <div class="creature-tip">${c.tip}</div>
    </div>`).join('');
}

// ─── Section: Build / Tech ────────────────────────────────────────────────────
async function loadBuild(forceRefresh = false) {
  const cacheKey = 'build';
  if (!forceRefresh) {
    const cached = cacheGet(cacheKey);
    if (cached) { renderBuildCards(cached); return; }
  }

  const grid = document.getElementById('build-grid');
  grid.innerHTML = '<div class="skeleton-card"></div>'.repeat(3);

  try {
    const raw = await callDeepSeek(
      `生成深海迷航2建造与科技树攻略，返回如下 JSON 数组，共3个条目：
[{"tag":"标签","title":"标题","content":"正文（60字内）","tips":["提示1","提示2"],"readTime":"X min"}]
标签可选：BUILD/TECH/VEHICLE/BASE/SCANNER`,
      SYSTEM_PROMPT
    );
    const data = parseJSON(raw);
    cacheSet(cacheKey, data);
    renderBuildCards(data);
  } catch (e) {
    document.getElementById('build-grid').innerHTML = errorCard(e.message);
  }
}

function renderBuildCards(data) {
  const grid = document.getElementById('build-grid');
  grid.innerHTML = data.map((c, i) => `
    <div class="guide-card" style="animation-delay:${i * 0.08}s">
      <div class="card-tag tag-tech">${c.tag || 'BUILD'}</div>
      <div class="card-title">${c.title}</div>
      <div class="card-content">${c.content}</div>
      <div class="card-tips">${(c.tips || []).map(t => `<div class="card-tip">${t}</div>`).join('')}</div>
      <div class="card-footer">
        <span class="card-meta">TECHNOLOGY<span class="ai-badge">AI</span></span>
        <span class="card-read-time">${c.readTime || '4 min'}</span>
      </div>
    </div>`).join('');
}

// ─── Section: Resources ───────────────────────────────────────────────────────
async function loadResources(forceRefresh = false) {
  const cacheKey = 'resources';
  if (!forceRefresh) {
    const cached = cacheGet(cacheKey);
    if (cached) { renderResourceTable(cached); return; }
  }

  const wrap = document.getElementById('resources-grid');
  wrap.innerHTML = '<div class="skeleton-card" style="height:200px"></div>';

  try {
    const raw = await callDeepSeek(
      `生成深海迷航2资源速查表，返回如下 JSON 数组，共8种关键资源：
[{"name":"资源名","location":"主要位置","depth":"深度范围，如100-300m","rarity":"common/uncommon/rare/epic","use":"主要用途（20字内）"}]`,
      SYSTEM_PROMPT
    );
    const data = parseJSON(raw);
    cacheSet(cacheKey, data);
    renderResourceTable(data);
  } catch (e) {
    wrap.innerHTML = errorCard(e.message);
  }
}

function renderResourceTable(data) {
  const rarityMap = { common: ['COMMON', 'rare-common'], uncommon: ['UNCOMMON', 'rare-uncommon'], rare: ['RARE', 'rare-rare'], epic: ['EPIC', 'rare-epic'] };
  const wrap = document.getElementById('resources-grid');
  wrap.innerHTML = `
    <table class="resource-table">
      <thead>
        <tr><th>资源</th><th>主要位置</th><th>深度</th><th>稀有度</th><th>用途</th></tr>
      </thead>
      <tbody>
        ${data.map(r => {
          const [label, cls] = rarityMap[r.rarity] || ['COMMON', 'rare-common'];
          return `<tr>
            <td>${r.name}</td>
            <td>${r.location}</td>
            <td>${r.depth}</td>
            <td><span class="resource-rare ${cls}">${label}</span></td>
            <td>${r.use}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>`;
}

// ─── Section: FAQ ─────────────────────────────────────────────────────────────
async function loadFAQ(forceRefresh = false) {
  const cacheKey = 'faq';
  if (!forceRefresh) {
    const cached = cacheGet(cacheKey);
    if (cached) { renderFAQ(cached); return; }
  }

  const list = document.getElementById('faq-list');
  list.innerHTML = '<div class="skeleton-card" style="height:60px;margin-bottom:8px"></div>'.repeat(5);

  try {
    const raw = await callDeepSeek(
      `生成深海迷航2高频问答，返回如下 JSON 数组，共6条：
[{"q":"问题（玩家视角，具体）","a":"答案（50字内，直接给方案）"}]
覆盖话题：氧气、基地漏水、利维坦、资源不够、推进器坏了、多人联机等`,
      SYSTEM_PROMPT
    );
    const data = parseJSON(raw);
    cacheSet(cacheKey, data);
    renderFAQ(data);
  } catch (e) {
    list.innerHTML = errorCard(e.message);
  }
}

function renderFAQ(data) {
  const list = document.getElementById('faq-list');
  list.innerHTML = data.map((item, i) => `
    <div class="faq-item" style="animation-delay:${i * 0.06}s">
      <div class="faq-q">
        <span class="faq-q-text">${item.q}</span>
        <span class="faq-arrow">›</span>
      </div>
      <div class="faq-a">${item.a}</div>
    </div>`).join('');
  initFAQ();
}

function initFAQ() {
  document.querySelectorAll('.faq-q').forEach(q => {
    q.onclick = () => q.closest('.faq-item').classList.toggle('open');
  });
}

// ─── Search ───────────────────────────────────────────────────────────────────
function initSearch() {
  const btn = document.getElementById('search-btn');
  const input = document.getElementById('search-input');
  const closeBtn = document.getElementById('close-search');
  const resultsSection = document.getElementById('search-results');

  btn.addEventListener('click', doSearch);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
  closeBtn.addEventListener('click', () => {
    resultsSection.style.display = 'none';
    input.value = '';
  });
}

async function doSearch() {
  const q = document.getElementById('search-input').value.trim();
  if (!q) return;
  if (!apiKey) { showToast('请先配置 API Key'); return; }

  const section = document.getElementById('search-results');
  const content = document.getElementById('search-result-content');
  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  content.innerHTML = '<div class="ai-loading"><span class="loading-dot"></span>AI 正在检索深海数据库…</div>';

  try {
    const answer = await callDeepSeek(
      `玩家问题：${q}\n请用中文回答，给出具体可操作的攻略建议，格式清晰，150字以内。`,
      `你是深海迷航2（Subnautica 2）攻略专家。回答玩家的具体问题，给出直接可操作的方案。用纯文本回答，不用JSON，可以用换行分点。`
    );
    content.innerHTML = `<div style="white-space:pre-wrap;font-size:14px;line-height:1.9;color:var(--text)">${escapeHtml(answer)}</div>
      <div style="margin-top:16px;font-family:var(--font-mono);font-size:10px;color:var(--text-dim)">由 DeepSeek AI 生成 · ${new Date().toLocaleTimeString()}</div>`;
  } catch (e) {
    content.innerHTML = `<div style="color:var(--danger);font-family:var(--font-mono);font-size:13px">✕ ${e.message}</div>`;
  }
}

// ─── AI Gen buttons (per section) ─────────────────────────────────────────────
function initAIButtons() {
  document.querySelectorAll('.ai-gen-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!apiKey) { showToast('请先配置 API Key'); return; }
      btn.classList.add('loading');
      btn.textContent = '生成中…';
      const topic = btn.dataset.topic;
      await loadSection(topic, true);
      btn.classList.remove('loading');
      btn.textContent = 'AI生成';
      showToast(`✓ ${sectionLabel(topic)} 已更新`);
      updateStats();
    });
  });
}

// ─── Refresh all button ───────────────────────────────────────────────────────
function initRefreshBtn() {
  document.getElementById('refresh-btn').addEventListener('click', async () => {
    if (!apiKey) {
      document.getElementById('api-modal').style.display = 'flex';
      return;
    }
    const btn = document.getElementById('refresh-btn');
    btn.classList.add('loading');
    await refreshAllContent();
    btn.classList.remove('loading');
    showToast('✓ 全站内容已刷新');
    updateStats();
    updateFooterTime();
  });
}

async function refreshAllContent() {
  clearAllCache();
  await Promise.allSettled([
    loadSurvival(true),
    loadCreatures(true),
    loadBuild(true),
    loadResources(true),
    loadFAQ(true),
  ]);
}

function clearAllCache() {
  ['survival','creatures','build','resources','faq'].forEach(k => {
    localStorage.removeItem(CONFIG.CACHE_KEY_PREFIX + k);
  });
}

// ─── Auto load all sections ───────────────────────────────────────────────────
async function autoLoadAllSections() {
  await Promise.allSettled([
    loadSurvival(),
    loadCreatures(),
    loadBuild(),
    loadResources(),
    loadFAQ(),
  ]);
  updateStats();
  updateFooterTime();
}

async function loadSection(topic, force = false) {
  switch(topic) {
    case 'survival': return loadSurvival(force);
    case 'creatures': return loadCreatures(force);
    case 'build': return loadBuild(force);
    case 'resources': return loadResources(force);
    case 'faq': return loadFAQ(force);
  }
}

// ─── Fallback (no API key) ────────────────────────────────────────────────────
function loadFallbackContent() {
  renderSurvivalCards([
    { tag: 'SURVIVAL', title: '第一个小时怎么活下去', content: '优先收集铝矿和铜矿，快速建造扫描仪和氧气罐。不要冒险深潜，先探索坠机地点周边。', tips: ['氧气耗尽前30秒会开始闪烁', '海底植物可补充少量食物', '不要靠近奥罗拉号辐射区'], readTime: '3 min' },
    { tag: 'OXYGEN', title: '氧气管理核心技巧', content: '基础氧气罐仅45秒，务必早期合成强化版（75秒）。利用海藻补充氧气是早期救命手段。', tips: ['强化氧气罐：钛 x1 + 玻璃 x1', '碘化物 x1 + 铜 x1 = 呼吸管道升级', '保持与水面距离感知'], readTime: '2 min' },
    { tag: 'FOOD', title: '食物与净水获取', content: '沙虎鱼和膀胱鱼是早期最佳食物来源，用刀捕获。净水器是中期基地必备，可无限产出净水。', tips: ['生鱼 -5水分，熟鱼 +20水分+食物', '芦苇种子可种植繁殖', '净水器材料：钛 x2 + 铜 x1'], readTime: '4 min' },
  ]);

  renderCreatureCards([
    { name: '沙虎鱼', latin: 'Sandshark', threat: 2, desc: '栖息于沙地的掠食者，领地意识强。受到挑衅时会主动攻击。', tip: '保持距离或绕道，不要主动攻击' },
    { name: '爆炸鱼', latin: 'Crashfish', threat: 2, desc: '受到刺激会自爆，生活在海藻洞穴中。', tip: '发现它快速远离，自爆伤害很高' },
    { name: '噶尔', latin: "Garg", threat: 5, desc: '新型利维坦级生物，体型巨大，可破坏载具。', tip: '全力逃跑，使用声纳干扰器' },
    { name: '腔棘鱼', latin: 'Coelacanth', threat: 1, desc: '无攻击性的大型滤食鱼，可钓取食用。', tip: '安全，可以靠近观察' },
  ]);

  renderBuildCards([
    { tag: 'BASE', title: '海底基地选址指南', content: '选择深度200-500m的岩石平台，靠近资源节点，避开生物活跃区。基地完整性须≥0。', tips: ['每个加固件 +2 完整性', '玻璃隔间 -3 完整性', '太阳能板在200m以下无效'], readTime: '5 min' },
    { tag: 'VEHICLE', title: '载具获取顺序', content: '海底摩托车 → 独眼潜艇 → 棱镜号。先造摩托车探索，中期合成独眼深潜。', tips: ['摩托车材料：钛 x2 + 玻璃 x2', '独眼需要磁铁矿', '棱镜号可乘载建造基地'], readTime: '4 min' },
    { tag: 'TECH', title: '科技树优先解锁顺序', content: '呼吸设备 → 扫描仪 → 维修工具 → 基地组件。优先保命，然后扩展探索范围。', tips: ['扫描仪是解锁所有蓝图的关键', '维修工具用于修复载具', '早期不要急于建大基地'], readTime: '3 min' },
  ]);

  renderResourceTable([
    { name: '钛矿', location: '凯尔普森林、海底平原', depth: '0-300m', rarity: 'common', use: '所有基础建造' },
    { name: '铜矿', location: '沙质平原、海底洞穴', depth: '0-400m', rarity: 'common', use: '电子元件、电池' },
    { name: '石英', location: '蘑菇森林、海底平原', depth: '0-250m', rarity: 'common', use: '玻璃、光学元件' },
    { name: '磁铁矿', location: '玄武岩带', depth: '300-700m', rarity: 'uncommon', use: '载具制造' },
    { name: '钻石', location: '熔岩带', depth: '700m+', rarity: 'rare', use: '高级刀具、钻头' },
    { name: '铅', location: '辐射区周边', depth: '0-200m', rarity: 'common', use: '辐射防护服' },
    { name: '金矿', location: '地热裂缝', depth: '500m+', rarity: 'uncommon', use: '高级电子设备' },
    { name: '镍矿', location: '幽灵海草带', depth: '600m+', rarity: 'rare', use: '深海装备' },
  ]);

  renderFAQ([
    { q: '被奥罗拉号辐射照到怎么办？', a: '制造辐射防护服（铅 x2 + 纤维网 x1），穿上后可以安全进入奥罗拉号探索。辐射区域有标志性蓝色光圈。' },
    { q: '基地漏水了怎么修？', a: '用维修工具对着漏水点修复，然后添加更多舱壁加固（强化复合材料 x2，每个+2完整性）让完整性>0。' },
    { q: '遇到利维坦怎么跑？', a: '不要用推进器加速（噪音大），使用隐形状态，缓慢转向离开。声纳干扰器可短暂减缓追击。' },
    { q: '钛矿去哪里找？', a: '凯尔普森林岩石节点密度最高。也可以分解金属碎片——2块金属碎片=1钛矿。' },
    { q: '怎么解锁新蓝图？', a: '拿扫描仪扫描残骸碎片（橙色高亮），通常需要扫描同一物品2-3次才能完全解锁蓝图。' },
    { q: '多人模式如何加入好友？', a: '主菜单选择「多人游戏」→ 邀请好友或输入房间码。深海迷航2原生支持合作联机，最多4人。' },
  ]);

  updateStats();
  updateFooterTime();
}

// ─── Stats ────────────────────────────────────────────────────────────────────
function updateStats() {
  const cards = document.querySelectorAll('.guide-card, .creature-card, .faq-item').length;
  const tableRows = document.querySelectorAll('.resource-table tr').length - 1;
  const total = cards + Math.max(0, tableRows);
  document.getElementById('stat-guides').textContent = total || '—';
  document.getElementById('stat-updated').textContent = new Date().toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
}

function updateFooterTime() {
  document.getElementById('footer-last-update').textContent = '上次更新：' + new Date().toLocaleString('zh-CN');
}

// ─── Utils ────────────────────────────────────────────────────────────────────
function parseJSON(raw) {
  const cleaned = raw
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/gi, '')
    .trim();
  const match = cleaned.match(/\[[\s\S]*\]/);
  if (!match) throw new Error('返回格式错误，无法解析JSON');
  return JSON.parse(match[0]);
}

function errorCard(msg) {
  return `<div style="padding:20px;border:1px solid rgba(255,59,92,0.3);border-radius:6px;background:rgba(255,59,92,0.05)">
    <div style="font-family:var(--font-mono);font-size:12px;color:var(--danger)">✕ 加载失败：${escapeHtml(msg)}</div>
    <div style="font-size:12px;color:var(--text-muted);margin-top:8px">请检查 API Key 是否正确，或检查网络连接。</div>
  </div>`;
}

function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function sectionLabel(t) {
  const m = { survival:'生存入门', creatures:'生物图鉴', build:'建造科技', resources:'资源速查', faq:'高频问答' };
  return m[t] || t;
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}
