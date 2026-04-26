import os
import re
import json
import httpx
from bs4 import BeautifulSoup
from openai import AsyncOpenAI
from dotenv import load_dotenv
from typing import Optional, Dict, Any

load_dotenv()


class GitHubRepoAnalyzer:
    def __init__(self):
        self.use_mock = os.getenv('USE_MOCK_LLM', 'true').lower() == 'true'
        self.openai_api_key = os.getenv('OPENAI_API_KEY')
        self.openai_model = os.getenv('OPENAI_MODEL', 'gpt-3.5-turbo')
        
        if not self.use_mock and self.openai_api_key:
            self.client = AsyncOpenAI(api_key=self.openai_api_key)
        else:
            self.client = None

    def parse_github_url(self, url: str) -> Optional[Dict[str, str]]:
        pattern = r'github\.com/([^/]+)/([^/]+)(/?|/.*)$'
        match = re.search(pattern, url)
        if match:
            return {
                'owner': match.group(1),
                'repo': match.group(2).rstrip('/')
            }
        return None

    async def fetch_readme(self, owner: str, repo: str) -> Optional[str]:
        readme_files = ['README.md', 'README', 'readme.md', 'readme', 'README.MD']
        
        for filename in readme_files:
            try:
                url = f'https://raw.githubusercontent.com/{owner}/{repo}/main/{filename}'
                async with httpx.AsyncClient(timeout=15.0) as client:
                    response = await client.get(url)
                    if response.status_code == 200:
                        return response.text
            except:
                continue
        
        try:
            url = f'https://raw.githubusercontent.com/{owner}/{repo}/master/README.md'
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(url)
                if response.status_code == 200:
                    return response.text
        except:
            pass
        
        return None

    async def analyze_with_llm(self, readme_content: str) -> Dict[str, Any]:
        if self.use_mock or not self.client:
            return self._mock_analysis(readme_content)
        
        try:
            system_prompt = """你是一个专业的GitHub项目分析师。你的任务是分析项目README，并提取关键信息。

请以JSON格式返回结果，格式如下：
{
    "core_function": "一句话描述这个项目的核心功能",
    "tech_stack": ["技术1", "技术2", "技术3"],
    "key_features": ["核心特性1", "核心特性2", "核心特性3"],
    "project_type": "项目类型描述"
}

要求：
1. core_function: 简洁明了，不超过50字
2. tech_stack: 提取主要技术栈和框架
3. key_features: 提取3-5个核心功能
4. project_type: 描述项目类型（如：Web框架、工具库等）
"""

            user_prompt = f"请分析以下GitHub项目的README内容：\n\n{readme_content[:8000]}"

            response = await self.client.chat.completions.create(
                model=self.openai_model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.7,
                max_tokens=1000
            )

            result_text = response.choices[0].message.content
            json_match = re.search(r'\{[\s\S]*\}', result_text)
            if json_match:
                return json.loads(json_match.group())
            else:
                return self._mock_analysis(readme_content)

        except Exception as e:
            print(f"LLM Error: {e}")
            return self._mock_analysis(readme_content)

    def _mock_analysis(self, readme_content: str) -> Dict[str, Any]:
        readme_lower = readme_content.lower()
        
        tech_stack = []
        keywords = {
            'python': ['python', 'django', 'flask', 'fastapi', 'pandas', 'numpy'],
            'javascript': ['javascript', 'typescript', 'node', 'react', 'vue', 'angular'],
            'java': ['java', 'spring', 'maven'],
            'go': ['golang', 'go'],
            'rust': ['rust'],
            'c++': ['c++', 'cpp'],
            'database': ['mysql', 'postgresql', 'mongodb', 'redis', 'sqlite'],
            'web': ['html', 'css', 'rest', 'api', 'graphql'],
            'cloud': ['aws', 'docker', 'kubernetes', 'cloud'],
            'machine learning': ['ml', 'machine learning', 'deep learning', 'tensorflow', 'pytorch']
        }
        
        for category, words in keywords.items():
            for word in words:
                if word in readme_lower:
                    tech_stack.append(category.title())
                    break
        
        core_function = "这是一个功能强大的开源项目，提供了实用的工具和库。"
        
        if 'react' in readme_lower:
            core_function = "一个基于React的现代Web应用框架或组件库。"
        elif 'python' in readme_lower:
            core_function = "一个Python实现的工具库或Web应用框架。"
        elif 'machine' in readme_lower or 'ml' in readme_lower:
            core_function = "一个机器学习/深度学习相关的项目。"
        
        return {
            "core_function": core_function,
            "tech_stack": tech_stack[:8] if tech_stack else ["开源项目"],
            "key_features": [
                "提供丰富的功能",
                "开源免费",
                "文档完善",
                "社区活跃"
            ],
            "project_type": "通用开源项目"
        }

    async def analyze_repo(self, url: str) -> Dict[str, Any]:
        repo_info = self.parse_github_url(url)
        if not repo_info:
            return {
                "success": False,
                "error": "无效的GitHub仓库URL"
            }
        
        readme = await self.fetch_readme(repo_info['owner'], repo_info['repo'])
        if not readme:
            return {
                "success": False,
                "error": "无法获取该仓库的README文件"
            }
        
        analysis = await self.analyze_with_llm(readme)
        
        return {
            "success": True,
            "repo": repo_info,
            "analysis": analysis,
            "readme_preview": readme[:500] + "..." if len(readme) > 500 else readme
        }


analyzer = GitHubRepoAnalyzer()
