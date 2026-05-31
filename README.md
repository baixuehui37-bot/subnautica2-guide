# 深海迷航2 攻略站 · Subnautica 2 Guide Site

DeepSeek AI 驱动的深海迷航2攻略网站，纯静态前端，无需后端服务器。

## 功能特性

- 🤖 **DeepSeek AI 驱动**：所有攻略内容由 AI 生成
- 💾 **24小时本地缓存**：减少 API 调用，加速访问
- 🔄 **一键刷新**：点击"今日更新"按钮可手动刷新全站内容
- 📱 **响应式设计**：支持手机、平板、PC
- 🌊 **深海风格 UI**：沉浸式游戏主题设计
- 🔍 **AI 搜索**：输入任何问题，AI 实时回答

## 包含模块

1. **生存入门** - 新手必看的生存技巧
2. **生物图鉴** - 威胁等级与遭遇建议
3. **建造科技** - 科技树与建造路线
4. **资源速查** - 关键材料位置表
5. **高频问答** - 玩家常见问题解答
6. **AI搜索** - 任意问题实时解答

## 部署方式

### 方式一：Vercel（推荐，最简单）

1. 将这三个文件上传到一个 GitHub 仓库
2. 访问 [vercel.com](https://vercel.com) → New Project → 导入仓库
3. 不需要任何配置，直接 Deploy
4. 完成！获得 `xxx.vercel.app` 域名

### 方式二：GitHub Pages

1. 新建一个 GitHub 仓库（如 `subnautica2-guide`）
2. 上传三个文件：`index.html`、`style.css`、`app.js`
3. 仓库 Settings → Pages → Source 选 `main` 分支
4. 访问 `https://你的用户名.github.io/subnautica2-guide`

### 方式三：Cloudflare Pages

1. 登录 [pages.cloudflare.com](https://pages.cloudflare.com)
2. Connect to Git → 选择仓库
3. 构建命令留空，输出目录填 `/`
4. 部署完成，全球 CDN 加速

## 使用配置

部署后首次打开网站：

1. 弹窗要求输入 DeepSeek API Key
2. 访问 [platform.deepseek.com/api_keys](https://platform.deepseek.com/api_keys) 获取 Key
3. 输入并保存，网站自动开始加载 AI 生成内容

> API Key 只存储在用户自己的浏览器 localStorage 中，不会上传到任何服务器。

## 自动更新说明

- 内容缓存 **24小时**，每天打开自动触发新内容生成
- 也可以点击右上角 **今日更新** 按钮手动刷新
- 每个板块右侧的 **AI生成** 按钮可单独刷新该板块

## 文件结构

```
subnautica2-guide/
├── index.html   # 主页面
├── style.css    # 样式文件
├── app.js       # 逻辑 + DeepSeek API 集成
└── README.md    # 本文档
```

## API 费用估算

DeepSeek API 极为便宜：

| 操作 | Token 消耗 | 费用（约） |
|------|-----------|------------|
| 全站刷新一次 | ~3000 tokens | ￥0.01 |
| 搜索一次 | ~500 tokens | ￥0.001 |
| 每天使用 | ~4000 tokens | ￥0.015 |

每月使用成本不到 **￥1**。

---

Made with DeepSeek AI · 非官方粉丝站
