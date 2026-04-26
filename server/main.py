from fastapi import FastAPI, Request, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import httpx
import hashlib
import json
from dotenv import load_dotenv
import os
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from cache import cache
from auth import create_access_token, decode_token, verify_token, User
from datetime import timedelta
from llm_analyzer import analyzer
from pydantic import BaseModel


class RepoAnalysisRequest(BaseModel):
    url: str

load_dotenv()

app = FastAPI(
    title="GitHub API Proxy & Cache with OAuth",
    description="代理GitHub API并提供缓存、限流和OAuth功能",
    version="2.0.0"
)

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer(auto_error=False)

GITHUB_API_BASE = os.getenv("GITHUB_API_BASE", "https://api.github.com")
GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID")
GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET")
GITHUB_REDIRECT_URI = os.getenv("GITHUB_REDIRECT_URI")
GITHUB_OAUTH_BASE = os.getenv("GITHUB_OAUTH_BASE", "https://github.com/login/oauth")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:8080")
RATE_LIMIT = os.getenv("RATE_LIMIT_PER_MINUTE", "30")


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """获取当前用户（可选）"""
    if not credentials:
        return None
    token = credentials.credentials
    payload = verify_token(token)
    if payload:
        return payload
    return None


def generate_cache_key(url: str, params: dict = None) -> str:
    """生成缓存key"""
    key_parts = [url]
    if params:
        sorted_params = sorted(params.items())
        key_parts.extend([f"{k}={v}" for k, v in sorted_params if v])
    key_string = "|".join(key_parts)
    hash_key = hashlib.md5(key_string.encode()).hexdigest()
    return cache.generate_key("api", hash_key)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    """记录请求日志"""
    print(f"📥 {request.method} {request.url.path}")
    response = await call_next(request)
    print(f"📤 {response.status_code}")
    return response


@app.get("/health")
async def health_check():
    """健康检查端点"""
    return {
        "status": "healthy",
        "service": "github-proxy",
        "cache": "redis"
    }


@app.get("/cache/stats")
@limiter.limit(f"{RATE_LIMIT}/minute")
async def get_cache_stats(request: Request):
    """获取缓存统计信息"""
    return {
        "cache_enabled": True,
        "cache_provider": "redis",
        "ttl_seconds": cache.default_ttl
    }


@app.delete("/cache/clear")
@limiter.limit(f"{RATE_LIMIT}/minute")
async def clear_cache(request: Request):
    """清空所有缓存"""
    success = await cache.clear_all()
    return {
        "success": success,
        "message": "Cache cleared" if success else "Failed to clear cache"
    }


@app.get("/api/{path:path}")
@limiter.limit(f"{RATE_LIMIT}/minute")
async def proxy_github_api(
    request: Request,
    path: str,
    q: str = None,
    sort: str = None,
    order: str = None,
    per_page: int = 30
):
    """代理GitHub API端点"""
    
    params = {}
    if q:
        params["q"] = q
    if sort:
        params["sort"] = sort
    if order:
        params["order"] = order
    if per_page:
        params["per_page"] = per_page
    
    for key, value in request.query_params.items():
        if key not in params:
            params[key] = value
    
    cache_key = generate_cache_key(path, params)
    
    cached_data = await cache.get(cache_key)
    if cached_data:
        print(f"✅ Cache hit: {cache_key}")
        return JSONResponse(
            content=cached_data,
            headers={
                "X-Cache": "HIT",
                "X-Cache-Key": cache_key
            }
        )
    
    print(f"❌ Cache miss: {cache_key}")
    
    github_url = f"{GITHUB_API_BASE}/{path}"
    
    headers = {
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "GitHub-Proxy-Cache-Service"
    }
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                github_url,
                params=params,
                headers=headers
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail={
                        "error": "GitHub API Error",
                        "status": response.status_code,
                        "message": response.text
                    }
                )
            
            data = response.json()
            
            await cache.set(cache_key, data)
            
            return JSONResponse(
                content=data,
                headers={
                    "X-Cache": "MISS",
                    "X-Cache-Key": cache_key,
                    "X-RateLimit-Limit": response.headers.get("X-RateLimit-Limit", ""),
                    "X-RateLimit-Remaining": response.headers.get("X-RateLimit-Remaining", ""),
                    "X-RateLimit-Reset": response.headers.get("X-RateLimit-Reset", "")
                }
            )
            
    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="GitHub API request timeout"
        )
    except httpx.HTTPStatusError as e:
        raise HTTPException(
            status_code=e.response.status_code,
            detail=f"GitHub API error: {str(e)}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Proxy error: {str(e)}"
        )


@app.get("/api/search/repositories")
@limiter.limit(f"{RATE_LIMIT}/minute")
async def search_repositories(
    request: Request,
    q: str = "stars:>1000",
    sort: str = "stars",
    order: str = "desc",
    per_page: int = 50
):
    """专门优化的仓库搜索端点"""
    
    params = {
        "q": q,
        "sort": sort,
        "order": order,
        "per_page": per_page
    }
    
    cache_key = generate_cache_key("search:repositories", params)
    
    cached_data = await cache.get(cache_key)
    if cached_data:
        print(f"✅ Cache hit for search: {q}")
        return JSONResponse(
            content=cached_data,
            headers={
                "X-Cache": "HIT",
                "X-Cache-Key": cache_key
            }
        )
    
    github_url = f"{GITHUB_API_BASE}/search/repositories"
    
    headers = {
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "GitHub-Proxy-Cache-Service"
    }
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                github_url,
                params=params,
                headers=headers
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail="GitHub API Error"
                )
            
            data = response.json()
            
            await cache.set(cache_key, data, ttl=1800)
            
            return JSONResponse(
                content=data,
                headers={
                    "X-Cache": "MISS",
                    "X-Cache-Key": cache_key
                }
            )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/auth/login")
async def login_with_github():
    """GitHub OAuth 登录入口"""
    if not GITHUB_CLIENT_ID:
        raise HTTPException(
            status_code=500,
            detail="GitHub OAuth not configured"
        )
    
    scope = "read:user user:email"
    auth_url = (
        f"{GITHUB_OAUTH_BASE}/authorize?"
        f"client_id={GITHUB_CLIENT_ID}&"
        f"redirect_uri={GITHUB_REDIRECT_URI}&"
        f"scope={scope}"
    )
    
    return {"auth_url": auth_url, "redirect": True}


@app.get("/auth/authorize")
async def authorize():
    """重定向到 GitHub 授权页面"""
    if not GITHUB_CLIENT_ID:
        raise HTTPException(
            status_code=500,
            detail="GitHub OAuth not configured"
        )
    
    scope = "read:user user:email"
    auth_url = (
        f"{GITHUB_OAUTH_BASE}/authorize?"
        f"client_id={GITHUB_CLIENT_ID}&"
        f"redirect_uri={GITHUB_REDIRECT_URI}&"
        f"scope={scope}"
    )
    
    return RedirectResponse(auth_url)


@app.get("/auth/callback")
async def auth_callback(code: str):
    """GitHub OAuth 回调处理"""
    if not GITHUB_CLIENT_ID or not GITHUB_CLIENT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="GitHub OAuth not configured"
        )
    
    try:
        token_url = f"{GITHUB_OAUTH_BASE}/access_token"
        token_data = {
            "client_id": GITHUB_CLIENT_ID,
            "client_secret": GITHUB_CLIENT_SECRET,
            "code": code,
            "redirect_uri": GITHUB_REDIRECT_URI
        }
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            token_response = await client.post(
                token_url,
                data=token_data,
                headers={"Accept": "application/json"}
            )
            
            token_json = token_response.json()
            
            if "error" in token_json:
                raise HTTPException(
                    status_code=400,
                    detail=f"GitHub OAuth error: {token_json.get('error')}"
                )
            
            access_token = token_json.get("access_token")
            
            user_url = f"{GITHUB_API_BASE}/user"
            user_response = await client.get(
                user_url,
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Accept": "application/vnd.github.v3+json"
                }
            )
            
            user_data = user_response.json()
            
            access_token_jwt = create_access_token(
                data={
                    "user_id": user_data["id"],
                    "login": user_data["login"],
                    "avatar_url": user_data["avatar_url"],
                    "html_url": user_data["html_url"],
                    "name": user_data.get("name"),
                    "email": user_data.get("email")
                }
            )
            
            redirect_url = (
                f"{FRONTEND_URL}?token={access_token_jwt}&"
                f"login={user_data['login']}&"
                f"avatar={user_data['avatar_url']}"
            )
            
            return RedirectResponse(redirect_url)
            
    except httpx.HTTPStatusError as e:
        raise HTTPException(
            status_code=500,
            detail=f"GitHub API error: {str(e)}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"OAuth error: {str(e)}"
        )


@app.get("/auth/me")
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """获取当前登录用户信息"""
    if not current_user:
        raise HTTPException(
            status_code=401,
            detail="Not authenticated"
        )
    
    return {
        "authenticated": True,
        "user": current_user
    }


@app.get("/auth/check")
async def check_auth(current_user: dict = Depends(get_current_user)):
    """检查用户是否已登录"""
    if current_user:
        return {
            "authenticated": True,
            "user": current_user
        }
    return {
        "authenticated": False,
        "user": None
    }


@app.post("/auth/logout")
async def logout():
    """登出（客户端负责清除 token）"""
    return {
        "success": True,
        "message": "Logged out successfully"
    }


@app.post("/api/analyze-repo")
@limiter.limit(f"10/minute")
async def analyze_repository(request: Request, repo_request: RepoAnalysisRequest):
    """分析GitHub仓库，提取核心功能和技术栈"""
    try:
        cache_key = cache.generate_key('repo-analysis', repo_request.url)
        cached_result = await cache.get(cache_key)
        
        if cached_result:
            return {
                **cached_result,
                "cached": True
            }
        
        result = await analyzer.analyze_repo(repo_request.url)
        
        if result["success"]:
            await cache.set(cache_key, result, ttl=86400)
        
        return {
            **result,
            "cached": False
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"分析仓库时出错: {str(e)}"
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=os.getenv("SERVER_HOST", "0.0.0.0"),
        port=int(os.getenv("SERVER_PORT", 8000)),
        reload=True
    )
