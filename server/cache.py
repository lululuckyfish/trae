import redis
import json
from typing import Optional, Any
from datetime import timedelta
from dotenv import load_dotenv
import os

load_dotenv()


class RedisCache:
    def __init__(self):
        self.host = os.getenv("REDIS_HOST", "localhost")
        self.port = int(os.getenv("REDIS_PORT", 6379))
        self.db = int(os.getenv("REDIS_DB", 0))
        self.password = os.getenv("REDIS_PASSWORD", None)
        self.default_ttl = int(os.getenv("CACHE_TTL", 3600))
        self._client: Optional[redis.Redis] = None

    @property
    def client(self) -> redis.Redis:
        if self._client is None:
            self._client = redis.Redis(
                host=self.host,
                port=self.port,
                db=self.db,
                password=self.password,
                decode_responses=True
            )
        return self._client

    async def get(self, key: str) -> Optional[Any]:
        """从缓存获取数据"""
        try:
            data = self.client.get(key)
            if data:
                return json.loads(data)
            return None
        except Exception as e:
            print(f"Cache get error: {e}")
            return None

    async def set(self, key: str, value: Any, ttl: Optional[int] = None) -> bool:
        """设置缓存数据"""
        try:
            ttl = ttl or self.default_ttl
            self.client.setex(
                key,
                timedelta(seconds=ttl),
                json.dumps(value)
            )
            return True
        except Exception as e:
            print(f"Cache set error: {e}")
            return False

    async def delete(self, key: str) -> bool:
        """删除缓存数据"""
        try:
            self.client.delete(key)
            return True
        except Exception as e:
            print(f"Cache delete error: {e}")
            return False

    async def delete_pattern(self, pattern: str) -> int:
        """按模式批量删除缓存"""
        try:
            keys = self.client.keys(pattern)
            if keys:
                return self.client.delete(*keys)
            return 0
        except Exception as e:
            print(f"Cache delete pattern error: {e}")
            return 0

    async def clear_all(self) -> bool:
        """清空所有缓存"""
        try:
            self.client.flushdb()
            return True
        except Exception as e:
            print(f"Cache clear error: {e}")
            return False

    async def exists(self, key: str) -> bool:
        """检查key是否存在"""
        try:
            return self.client.exists(key) > 0
        except Exception as e:
            print(f"Cache exists error: {e}")
            return False

    async def get_ttl(self, key: str) -> int:
        """获取key的剩余TTL"""
        try:
            return self.client.ttl(key)
        except Exception as e:
            print(f"Cache get ttl error: {e}")
            return -1

    def generate_key(self, *parts: str) -> str:
        """生成缓存key"""
        return ":".join(["github", *parts])


cache = RedisCache()
