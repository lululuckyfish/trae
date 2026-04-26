# GitHub API 代理与缓存层

基于 **FastAPI + Redis** 的高性能 GitHub API 代理服务，提供缓存和请求限流功能。

## ✨ 功能特性

- 🚀 **API 代理**: 完整代理 GitHub API
- 💾 **Redis 缓存**: 智能缓存 API 响应
- ⚡ **请求限流**: 防止 API 滥用
- 🔄 **自动降级**: 代理失败时自动回退到直接请求
- 📊 **缓存监控**: 查看缓存状态和统计

## 📁 项目结构

```
server/
├── main.py              # FastAPI 主程序
├── cache.py            # Redis 缓存层
├── requirements.txt    # Python 依赖
├── Dockerfile          # Docker 配置
├── docker-compose.yml  # Docker Compose 配置
├── .env.example        # 环境变量示例
└── README.md           # 文档
```

## 🛠️ 快速开始

### 方式一：使用 Docker Compose（推荐）

1. **启动服务**
   ```bash
   cd server
   docker-compose up -d
   ```

2. **查看日志**
   ```bash
   docker-compose logs -f
   ```

3. **停止服务**
   ```bash
   docker-compose down
   ```

### 方式二：本地运行

1. **安装 Redis**
   - Windows: 下载并安装 [Redis for Windows](https://github.com/microsoftarchive/redis/releases)
   - Mac: `brew install redis`
   - Linux: `sudo apt install redis-server`

2. **安装 Python 依赖**
   ```bash
   cd server
   pip install -r requirements.txt
   ```

3. **配置环境变量**
   ```bash
   cp .env.example .env
   # 编辑 .env 文件
   ```

4. **启动服务**
   ```bash
   python main.py
   ```

## 🌐 API 端点

### 健康检查
```
GET /health
```

### 缓存统计
```
GET /cache/stats
```

### 清空缓存
```
DELETE /cache/clear
```

### GitHub API 代理
```
GET /api/{github_api_path}
```

### 仓库搜索（优化端点）
```
GET /api/search/repositories?q=stars:>1000&sort=stars
```

## 🔧 配置说明

编辑 `.env` 文件进行配置：

```env
# Redis 配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0
REDIS_PASSWORD=

# 缓存配置（秒）
CACHE_TTL=3600

# 限流配置
RATE_LIMIT_PER_MINUTE=30

# 服务器配置
SERVER_HOST=0.0.0.0
SERVER_PORT=8000
```

## 📦 使用缓存

### 缓存策略
- 搜索请求：缓存 30 分钟
- 其他请求：缓存 1 小时
- 缓存 Key：基于 URL 和参数生成 MD5

### 响应头
```
X-Cache: HIT|MISS
X-Cache-Key: github:api:xxx...
```

## 🚦 限流规则

默认：每分钟最多 30 次请求

超出限制时返回：
```json
{
  "detail": "Too Many Requests"
}
```

## 🎯 前端集成

前端已自动配置使用代理，地址为：
```
http://localhost:8000/api
```

如果代理不可用，前端会自动降级到直接请求 GitHub API。

## 📊 监控

查看实时日志：
```bash
docker-compose logs -f proxy
```

查看缓存统计：
```bash
curl http://localhost:8000/cache/stats
```

## 🔒 安全建议

1. **生产环境**：
   - 设置 Redis 密码
   - 配置 CORS 白名单
   - 使用 HTTPS
   - 调整限流阈值

2. **开发环境**：
   - 使用默认配置即可
   - 可以临时禁用限流进行测试

## 🐛 故障排查

### Redis 连接失败
- 确认 Redis 服务正在运行
- 检查 `.env` 中的 Redis 配置

### 代理请求失败
- 查看控制台日志
- 前端会自动降级到直接请求 GitHub API

### 缓存未生效
- 检查 Redis 连接
- 查看响应头的 `X-Cache` 状态
