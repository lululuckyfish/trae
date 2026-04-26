# 🚀 GitHub热门项目聚合器

集GitHub项目发现、AI仓库分析、Markdown笔记于一体的一站式开源项目学习平台

## ✨ 核心功能

- 📦 **项目发现 - 实时展示GitHub最热门的开源项目
- 🤖 **AI分析 - 一键分析项目，提取核心功能和技术栈
- 📝 **笔记功能 - 支持Markdown实时预览，本地持久化
- 🎉 **惊喜动画 - 随机出现可爱猫咪和历史事件词云
- 🎯 **本地持久化 - 笔记自动保存到浏览器
- 🔄 **优雅降级 - 前端独立运行，不依赖后端服务

## 🚀 快速开始

### 方式一：在线体验（无需后端）

```bash
# 启动简单HTTP服务器
python -m http.server 8080
```

浏览器打开 `http://localhost:8080` 即可使用！

### 方式二：完整功能（需要后端）

详见 [server/README.md](server/README.md)

## 🎯 使用场景

- 开发者学习和研究优秀开源项目
- 技术调研，快速了解项目技术栈
- 项目收藏和笔记记录

## 🛠️ 技术栈

- 前端：纯 HTML / CSS / JavaScript
- 后端：Python / FastAPI / Redis（可选）
- 渲染：Marked.js（Markdown 渲染
- 存储：浏览器 LocalStorage

## 📁 目录结构

```
.
├── index.html          # 主页面
├── styles.css        # 样式文件
├── app.js           # 前端逻辑
├── server/           # 后端服务（可选）
└── README.md         # 本文件

## 🎉 惊喜彩蛋

点击页面标题有惊喜哦！
