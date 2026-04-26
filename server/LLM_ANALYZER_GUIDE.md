# 🤖 GitHub仓库AI分析器使用指南

## 功能介绍

集成了大语言模型的GitHub仓库分析器，可以：
- 📝 自动抓取项目README
- 🎯 生成一句话核心功能描述
- 🛠️ 提取技术栈列表
- ✨ 列出核心特性
- 📂 识别项目类型
- 💾 分析结果缓存24小时

## 🚀 快速开始

### 1. 安装依赖

```bash
cd server
pip install -r requirements.txt
```

### 2. 配置环境变量

编辑 `.env` 文件：

```env
# 基础配置（已有）
REDIS_HOST=localhost
REDIS_PORT=6379

# LLM 配置（新增）
OPENAI_API_KEY=你的_openai_api_key_here
OPENAI_MODEL=gpt-3.5-turbo
USE_MOCK_LLM=true
```

### 3. 启动服务

```bash
python main.py
```

## 🎮 使用说明

### Mock模式（默认开启）

- 无需API key也能使用
- 基于关键词分析
- 适合演示和测试

### OpenAI真实模式

1. 获取OpenAI API Key
   - 访问 https://platform.openai.com
   - 创建API Key

2. 修改配置
   ```env
   USE_MOCK_LLM=false
   OPENAI_API_KEY=sk-xxxxxxxxxxxxx
   ```

3. 重启服务

## 📋 API 接口

### 分析仓库

**请求：**
```
POST /api/analyze-repo
Content-Type: application/json

{
    "url": "https://github.com/user/repo"
}
```

**响应：**
```json
{
    "success": true,
    "cached": false,
    "repo": {
        "owner": "user",
        "repo": "repo"
    },
    "analysis": {
        "core_function": "一句话核心功能描述",
        "tech_stack": ["技术1", "技术2"],
        "key_features": ["特性1", "特性2"],
        "project_type": "项目类型描述"
    },
    "readme_preview": "README预览..."
}
```

## 💡 使用示例

### 前端使用

1. 打开页面
2. 在输入框中输入GitHub URL：
   - `https://github.com/openai/openai-python`
   - `https://github.com/facebook/react`
3. 点击"🔍 分析仓库"
4. 等待AI分析完成
5. 查看分析结果

### 支持的URL格式

- `https://github.com/owner/repo`
- `https://github.com/owner/repo/`
- `https://github.com/owner/repo/tree/main`

## 🎨 结果展示

分析结果包含：

1. **一句话核心功能** - 简洁明了的项目描述
2. **技术栈** - 使用的主要技术和框架
3. **核心特性** - 3-5个关键功能点
4. **项目类型** - 项目分类描述
5. **缓存标识** - 显示是否来自缓存

## 🔧 高级配置

### 修改缓存时间

编辑 `server/llm_analyzer.py`：
```python
# 修改默认缓存时间（秒）
await cache.set(cache_key, result, ttl=86400)  # 24小时
```

### 修改LLM模型

在 `.env` 中：
```env
OPENAI_MODEL=gpt-4  # 使用GPT-4
```

### 限流配置

编辑 `.env`：
```env
RATE_LIMIT_PER_MINUTE=20  # 每分钟最多20次
```

## 🐛 常见问题

### Q: 分析失败怎么办？
A: 检查以下几点：
- GitHub仓库是否公开
- README是否存在
- 网络连接是否正常
- 尝试刷新页面重试

### Q: 可以分析私有仓库吗？
A: 当前版本只支持公开仓库，如需支持私有仓库需要添加GitHub认证。

### Q: 分析很慢怎么办？
A: 
- 第一次分析需要网络请求，较慢
- 同一仓库24小时内再次分析会直接从缓存读取，很快

### Q: 如何清空缓存？
A: 可以通过Redis命令清空，或重启Redis服务。

## 📊 Mock模式分析逻辑

Mock模式会通过关键词自动识别：

- **Python相关** - python/django/flask等关键词
- **前端相关** - javascript/react/vue/angular等
- **机器学习** - ml/machine learning/tensorflow等
- **其他技术栈** - 根据README中的关键词自动提取

## 🎯 真实LLM优势

使用真实OpenAI API时：

- 更准确的理解项目
- 更自然的语言描述
- 更好的上下文理解
- 支持更复杂的项目分析

## 🔒 安全提示

1. 不要将 `.env` 文件提交到代码仓库
2. 妥善保管OpenAI API Key
3. 生产环境建议使用环境变量或密钥管理服务
4. 设置合理的API使用限制

## 📝 后续扩展计划

- 支持更多LLM提供商（Claude、文心一言等）
- 添加项目健康度分析
- 支持对比多个仓库
- 导出分析报告
- 添加更多分析维度
