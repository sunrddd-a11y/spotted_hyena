# Spotted Hyena

[中文](#中文) | [English](#english)

---

## 中文

**Spotted Hyena** 是一款 Chrome 浏览器扩展，帮助开发者快速理解任意网页的前后端数据交互逻辑。

它能自动捕获页面的所有 API 请求和用户操作，然后借助 AI 大模型进行深度分析，揭示：

- 页面渲染依赖哪些后端接口，每个接口返回的数据被用在了页面的哪些位置
- 用户的每一步操作（点击、输入、提交等）触发了哪些 API 调用，响应数据如何驱动页面变化
- 后端原始数据经历了哪些格式转换才变成了前端展示的样子（时间戳→日期、分→元、状态码→文案等）
- 接口之间的依赖关系（如接口 B 的参数来自接口 A 的返回值），并以 Mermaid 流程图可视化展示

适用于接手陌生项目、逆向分析页面逻辑、前后端联调排查、编写接口文档等场景。

### 功能

- **API 请求捕获** — 基于 Chrome Debugger 协议，拦截并记录页面所有网络请求（请求头/体、响应头/体、耗时等）
- **用户操作追踪** — 记录点击、输入、提交、按键、导航等操作，同时截取操作前后的页面快照和截图
- **AI 深度分析** — 支持 OpenAI 兼容接口和 Anthropic，自动生成包含接口总览、数据结构解析、格式转换分析、依赖关系图、操作-数据-渲染关联链路的完整报告
- **可视化报告** — 在独立页面中展示 Markdown 报告和 Mermaid 图表；侧栏可查看请求列表和操作时间线
- **数据导出** — 复制/下载 Markdown 报告，导出截图到本地
- **历史记录** — 自动保存每次分析结果，可随时回顾
- **中英文切换** — UI 和 AI 生成的报告均支持中英文

### 安装

1. 克隆仓库并安装依赖：
   ```bash
   npm install
   npm run build
   ```
2. 打开 Chrome，进入 `chrome://extensions/`，开启「开发者模式」
3. 点击「加载已解压的扩展程序」，选择 `dist` 目录

### 使用

1. 点击扩展图标，在弹窗中配置 AI 模型参数（Base URL、API Key、模型名称）
2. 点击「开始监控」，然后正常操作目标页面
3. 操作完成后点击「停止监控」
4. 点击「AI 分析」，等待生成报告
5. 点击「查看报告」在新标签页中查看完整分析结果

### 技术栈

Vue 3 + TypeScript + Vite + Chrome Extension Manifest V3

---

## English

**Spotted Hyena** is a Chrome extension that helps developers quickly understand the frontend-backend data interaction logic of any web page.

It automatically captures all API requests and user actions on a page, then leverages AI to perform deep analysis, revealing:

- Which backend APIs the page depends on for rendering, and where each API's response data appears on the page
- Which API calls each user action (click, input, submit, etc.) triggers, and how the response data drives page changes
- What data format transformations happen between raw backend data and frontend display (timestamps→dates, cents→dollars, status codes→labels, etc.)
- Inter-API dependencies (e.g., API B's parameters come from API A's response), visualized as Mermaid flowcharts

Ideal for onboarding onto unfamiliar projects, reverse-engineering page logic, frontend-backend debugging, and writing API documentation.

### Features

- **API Request Capture** — Intercepts and records all network requests via Chrome Debugger Protocol (headers, body, timing, etc.)
- **User Action Tracking** — Records clicks, inputs, form submissions, keystrokes, and navigation, with page snapshots and screenshots
- **AI Deep Analysis** — Supports OpenAI-compatible APIs and Anthropic; generates comprehensive reports covering API overview, data structure parsing, format transformation analysis, dependency graphs, and action-data-rendering correlation chains
- **Visual Report** — Displays Markdown reports and Mermaid diagrams in a dedicated page; sidebar shows request list and operation timeline
- **Data Export** — Copy/download Markdown reports, export screenshots to local storage
- **History** — Automatically saves each analysis result for later review
- **Bilingual Support** — Both UI and AI-generated reports support Chinese and English

### Installation

1. Clone the repo and build:
   ```bash
   npm install
   npm run build
   ```
2. Open Chrome, go to `chrome://extensions/`, enable "Developer mode"
3. Click "Load unpacked" and select the `dist` directory

### Usage

1. Click the extension icon and configure AI model settings (Base URL, API Key, Model)
2. Click "Start Monitor" and interact with the target page
3. Click "Stop Monitor" when done
4. Click "AI Analyze" and wait for the report
5. Click "View Report" to open the full analysis in a new tab

### Tech Stack

Vue 3 + TypeScript + Vite + Chrome Extension Manifest V3
