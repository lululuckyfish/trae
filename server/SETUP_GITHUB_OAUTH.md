# GitHub OAuth 配置指南

## 步骤 1: 创建 GitHub OAuth App

1. 访问 https://github.com/settings/developers
2. 点击 "New OAuth App" 或 "Register a new application"
3. 填写以下信息：
   - **Application name**: GitHub Project Aggregator
   - **Homepage URL**: http://localhost:8080
   - **Application description**: 发现GitHub热门项目，边看边写笔记
   - **Authorization callback URL**: http://localhost:8000/auth/callback
4. 点击 "Register application"
5. 你会看到：
   - **Client ID** (复制这个)
   - 点击 "Generate a new client secret" 或 "Generate a new secret" (复制这个)

## 步骤 2: 配置环境变量

编辑 `server/.env` 文件，填入你的 GitHub OAuth 信息：

```env
# GitHub OAuth Configuration
GITHUB_CLIENT_ID=你的_client_id
GITHUB_CLIENT_SECRET=你的_client_secret
GITHUB_REDIRECT_URI=http://localhost:8000/auth/callback
GITHUB_OAUTH_BASE=https://github.com/login/oauth
GITHUB_API_URL=https://github.com

# JWT Configuration
JWT_SECRET_KEY=设置一个强密钥，比如长随机字符串
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440

# Frontend URL
FRONTEND_URL=http://localhost:8080
```

## 步骤 3: 安装依赖

```bash
cd server
pip install -r requirements.txt
```

## 步骤 4: 启动 Redis

如果你没有 Redis，可以用 Docker：

```bash
docker run -d -p 6379:6379 --name redis-github-proxy redis:7-alpine
```

或者本地安装 Redis 后启动。

## 步骤 5: 启动后端服务

```bash
cd server
python main.py
```

或者使用提供的启动脚本：
```bash
cd server
start.bat
```

## 步骤 6: 启动前端服务

在另一个终端窗口中：

```bash
# 在项目根目录
python -m http.server 8080
```

## 步骤 7: 测试 OAuth

1. 访问 http://localhost:8080
2. 点击 "Login with GitHub" 按钮
3. 授权 GitHub App
4. 成功后会跳转回前端，并显示你的用户信息

## OAuth 流程说明

```
前端 -> GitHub 授权页面 -> GitHub 回调 -> 后端 -> JWT Token -> 前端存储
```

1. **/auth/authorize**: 重定向到 GitHub 授权页面
2. **/auth/callback**: GitHub 回调，交换 code 为 access token，获取用户信息，生成 JWT
3. **/auth/me**: 获取当前用户信息
4. **/auth/check**: 检查登录状态
5. **/auth/logout**: 登出

## 安全建议 (生产环境)

1. 更改 `JWT_SECRET_KEY` 为强密码
2. 使用 HTTPS
3. 配置 CORS 白名单
4. 设置合适的 token 过期时间
5. 不要将 .env 文件提交到版本控制
6. 考虑添加 rate limiting 保护登录接口

## 故障排查

### 问题: GitHub 显示 "Invalid redirect_uri"
- 确认 GitHub App 配置中的 callback URL 与 .env 中的一致
- 应该是: http://localhost:8000/auth/callback

### 问题: 登录后没有跳转回前端
- 确认 .env 中的 FRONTEND_URL 正确
- 应该是: http://localhost:8080

### 问题: Token 验证失败
- 检查 JWT_SECRET_KEY 配置
- 确认 token 没有过期

### 问题: GitHub API 限制
- 未登录用户: 60 requests/hour
- 登录用户: 5000 requests/hour
