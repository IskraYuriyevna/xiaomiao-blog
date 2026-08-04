# 小喵博客 (XiaoMiao Blog)

个人博客，记录计算机科学、数学、AI、金融与独立游戏开发的思考与实践。

## 技术栈

- **框架**: Nuxt 4 + Vue 3
- **内容**: @nuxt/content（Markdown 驱动，无需数据库）
- **样式**: Tailwind CSS + @tailwindcss/typography
- **数学公式**: KaTeX（remark-math + rehype-katex）
- **AI 工具**: 自建 `/api/llm` 流式代理，兼容 OpenAI / Anthropic 协议

## 快速开始

```bash
npm install
npm run dev      # http://localhost:3000
```

构建与预览：

```bash
npm run build
npm run preview
```

## 目录结构

```
xiaomiaoblog/
├── content/                # Markdown 文章（按分类组织）
│   ├── cs-and-math/        # 计算机和数学
│   ├── ai-dev/             # AI 开发
│   ├── games/              # 游戏
│   ├── finance/            # 金融和商业
│   └── notes/              # 笔记和随笔
├── app/
│   ├── pages/
│   │   ├── index.vue       # 首页（最新文章列表）
│   │   ├── [...slug].vue   # 文章详情页（渲染 Markdown）
│   │   ├── [category].vue   # 分类列表页
│   │   ├── about.vue       # 关于我
│   │   ├── friends.vue     # 友链
│   │   └── tools/          # 在线小工具（10 个）
│   ├── layouts/default.vue # 全局布局（导航栏 + 搜索 + 页脚）
│   └── components/
├── server/api/llm.post.ts  # LLM 流式代理 API
├── nuxt.config.ts
└── tailwind.config.js
```

## 写文章

在 `content/` 对应分类目录下新建 `.md` 文件即可，文章会自动出现在首页和分类页中。

文章顶部使用 YAML frontmatter 定义元数据：

```markdown
---
title: 文章标题
description: 一句话摘要，会显示在文章列表和搜索结果中
date: 2026-08-01
tags: ['Nuxt', 'Vue', '前端']
---

正文从这里开始，支持标准 Markdown 语法。
```

### 数学公式

支持 LaTeX 语法，行内公式用 `$...$`，块级公式用 `$$...$$`：

```markdown
欧拉公式：$e^{i\pi} + 1 = 0$

$$
\bar{v} = \frac{\sum d_i}{\sum t_i}
$$
```

### 分类与路由

文件所在目录即分类，目录名与导航栏对应关系：

| 目录             | 导航名称     | 路由              |
| ---------------- | ------------ | ----------------- |
| `cs-and-math/`   | 计算机和数学 | `/cs-and-math`    |
| `ai-dev/`        | AI 开发      | `/ai-dev`         |
| `games/`         | 游戏         | `/games`          |
| `finance/`       | 金融和商业   | `/finance`        |
| `notes/`         | 笔记和随笔   | `/notes`          |

例如 `content/ai-dev/my-post.md` 的访问地址为 `/ai-dev/my-post`。

## 在线小工具

访问 `/tools` 查看全部工具。部分工具需要配置 API Key 才能使用：

| 工具               | 路径                      | 需要 API Key | 说明                               |
| ------------------ | ------------------------- | ------------ | ---------------------------------- |
| 词根语法标注       | `/tools/morphology`       | 是           | LLM 自动标注词根、词性、语法成分   |
| 命令解析器         | `/tools/command-parser`   | 是           | 将自然语言指令解析为结构化 JSON    |
| ADHD 阅读器        | `/tools/adhd-reader`      | 是           | LLM 自动加粗关键词，辅助快速阅读   |
| 时间规划器         | `/tools/planner`          | 是           | LLM 辅助生成和调整每日时间表       |
| 时间表计算         | `/tools/schedule`         | 否           | 根据起床时间整体偏移作息表         |
| LaTeX 实时预览     | `/tools/latex-viewer`     | 否           | 输入 LaTeX 代码实时渲染           |
| 健身计算器         | `/tools/fitness`          | 否           | 速度换算、热量、杠铃配重           |
| 营养计算器         | `/tools/nutrition`        | 否           | 按人群计算每日营养与食物重量       |
| 封面生成器         | `/tools/cover-maker`      | 否           | 生成卡牌式封面，支持横屏/竖屏      |
| 深色图片转换器     | `/tools/dark-image`       | 否           | 将浅色示意图反转为深色主题         |

### 配置 API Key

需要 LLM 的工具在页面内点击「设置」按钮，填入以下信息：

- **Provider**: `openai`（兼容千帆、DeepSeek 等）或 `anthropic`
- **Base URL**: API 地址，如 `https://qianfan.baidubce.com/v2`
- **API Key**: 你的密钥（仅保存在浏览器 localStorage，不经过第三方）
- **Model**: 模型名称，如 `ernie-speed-128k`、`gpt-4o-mini`、`claude-3-7-sonnet-20250219`

密钥存储在浏览器本地，请求通过自建的 `/api/llm` 服务端代理转发，不会暴露在前端代码中。

## 搜索

顶部导航栏内置搜索，支持按标题、描述、标签匹配文章，输入后自动显示结果（250ms 防抖），点击跳转。

## 部署

```bash
npm run build      # 输出到 .output/
node .output/server/index.mjs   # 启动 Node 服务
```

也可使用 `npm run generate` 生成纯静态站点。
