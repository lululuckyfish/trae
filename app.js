class GitHubApp {
    constructor() {
        this.projects = [];
        this.filteredProjects = [];
        this.currentProject = null;
        this.notes = {};
        this.apiBase = 'http://localhost:8000/api';
        this.authBase = 'http://localhost:8000/auth';
        this.useProxy = true;
        this.user = null;
        this.token = null;
        this.init();
    }

    init() {
        this.checkUrlParams();
        this.loadNotes();
        this.loadUserFromStorage();
        this.bindEvents();
        this.bindAuthEvents();
        this.fetchTrendingProjects();
        this.initSurprises();
        this.bindEasterEggs();
        this.bindRepoAnalyzer();
    }

    bindEasterEggs() {
        let clickCount = 0;
        const titleElement = document.getElementById('easterEggTitle');
        
        titleElement.addEventListener('click', () => {
            clickCount++;
            
            if (clickCount === 3) {
                this.showCat();
                clickCount = 0;
            } else if (clickCount === 2) {
                this.showWordCloud();
            }
        });
        
        titleElement.addEventListener('dblclick', () => {
            this.showConfetti();
            clickCount = 0;
        });
    }

    bindRepoAnalyzer() {
        const analyzeBtn = document.getElementById('analyzeBtn');
        const urlInput = document.getElementById('repoUrlInput');
        
        analyzeBtn.addEventListener('click', () => this.analyzeRepo());
        urlInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.analyzeRepo();
        });
    }

    async analyzeRepo() {
        const urlInput = document.getElementById('repoUrlInput');
        const resultDiv = document.getElementById('analyzerResult');
        const url = urlInput.value.trim();
        
        if (!url) {
            this.showAnalysisError('请输入GitHub仓库URL');
            return;
        }
        
        resultDiv.innerHTML = '<div class="analyzer-loading">🤖 AI正在分析中，请稍候...</div>';
        
        try {
            let data;
            let useBackend = true;
            
            try {
                const response = await fetch(`${this.apiBase}/analyze-repo`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ url: url })
                });
                
                if (response.ok) {
                    data = await response.json();
                    if (data.success) {
                        this.renderAnalysisResult(data);
                        return;
                    }
                }
                useBackend = false;
            } catch (backendErr) {
                console.warn('❌ Backend unavailable, using frontend fallback...');
                useBackend = false;
            }
            
            if (!useBackend) {
                data = this.frontendRepoAnalysis(url);
                this.renderAnalysisResult(data);
            }
        } catch (error) {
            console.error('❌ Analysis error:', error);
            this.showAnalysisError(`分析失败: ${error.message}`);
        }
    }

    frontendRepoAnalysis(url) {
        const repoMatch = url.match(/github\.com\/([^\/]+)\/([^\/]+)/);
        if (!repoMatch) {
            return {
                success: false,
                error: '无效的GitHub URL格式'
            };
        }
        
        const owner = repoMatch[1];
        const repo = repoMatch[2].replace(/\.git$/, '');
        
        let coreFunction = '一个开源项目';
        let techStack = ['开源项目'];
        let keyFeatures = ['提供丰富功能', '开源免费', '社区活跃'];
        let projectType = '通用项目';
        
        const repoLower = repo.toLowerCase();
        const ownerLower = owner.toLowerCase();
        
        if (repoLower.includes('react') || repoLower.includes('vue') || repoLower.includes('frontend')) {
            coreFunction = '一个前端项目或组件库';
            techStack = ['JavaScript', 'Frontend'];
            projectType = '前端项目';
        } else if (repoLower.includes('python') || repoLower.includes('django') || repoLower.includes('flask')) {
            coreFunction = '一个Python项目或工具库';
            techStack = ['Python'];
            projectType = '后端/工具项目';
        } else if (repoLower.includes('machine') || repoLower.includes('learning') || repoLower.includes('ml') || repoLower.includes('ai')) {
            coreFunction = '一个机器学习或AI相关项目';
            techStack = ['Machine Learning', 'AI'];
            projectType = 'AI/ML项目';
        }
        
        return {
            success: true,
            cached: false,
            repo: {
                owner: owner,
                repo: repo
            },
            analysis: {
                core_function: coreFunction,
                tech_stack: techStack,
                key_features: keyFeatures,
                project_type: projectType
            }
        };
    }

    renderAnalysisResult(data) {
        const resultDiv = document.getElementById('analyzerResult');
        const analysis = data.analysis;
        const repo = data.repo;
        
        const badges = [];
        if (data.cached) badges.push('<div class="cached-badge">📦 来自缓存</div>');
        if (data.frontendOnly) badges.push('<div class="frontend-badge">⚡ 前端分析</div>');
        
        resultDiv.innerHTML = `
            <div class="analysis-card">
                ${badges.join('')}
                <div class="analysis-repo">
                    <span class="repo-icon">📁</span>
                    <div class="repo-info">
                        <a href="https://github.com/${repo.owner}/${repo.repo}" target="_blank">
                            ${repo.owner}/${repo.repo}
                        </a>
                    </div>
                </div>
                
                <div class="analysis-section">
                    <div class="section-title">🎯 一句话核心功能</div>
                    <div class="core-function">${analysis.core_function}</div>
                </div>
                
                <div class="analysis-section">
                    <div class="section-title">🛠️ 技术栈</div>
                    <div class="tech-stack">
                        ${analysis.tech_stack.map(tech => `<span class="tech-tag">${tech}</span>`).join('')}
                    </div>
                </div>
                
                <div class="analysis-section">
                    <div class="section-title">✨ 核心特性</div>
                    <ul class="features-list">
                        ${analysis.key_features.map(feature => `<li>${feature}</li>`).join('')}
                    </ul>
                </div>
                
                <div class="analysis-section">
                    <div class="section-title">📂 项目类型</div>
                    <div class="project-type">${analysis.project_type}</div>
                </div>
            </div>
        `;
    }

    frontendRepoAnalysis(url) {
        const repoMatch = url.match(/github\.com\/([^\/]+)\/([^\/]+)/);
        if (!repoMatch) {
            return {
                success: false,
                error: '无效的GitHub URL格式'
            };
        }
        
        const owner = repoMatch[1];
        const repo = repoMatch[2].replace(/\.git$/, '');
        
        let coreFunction = '一个开源项目';
        let techStack = ['开源项目'];
        let keyFeatures = ['提供丰富功能', '开源免费', '社区活跃'];
        let projectType = '通用项目';
        
        const repoLower = repo.toLowerCase();
        const ownerLower = owner.toLowerCase();
        
        if (repoLower.includes('react') || repoLower.includes('vue') || repoLower.includes('frontend')) {
            coreFunction = '一个前端项目或组件库';
            techStack = ['JavaScript', 'Frontend'];
            projectType = '前端项目';
        } else if (repoLower.includes('python') || repoLower.includes('django') || repoLower.includes('flask')) {
            coreFunction = '一个Python项目或工具库';
            techStack = ['Python'];
            projectType = '后端/工具项目';
        } else if (repoLower.includes('machine') || repoLower.includes('learning') || repoLower.includes('ml') || repoLower.includes('ai')) {
            coreFunction = '一个机器学习或AI相关项目';
            techStack = ['Machine Learning', 'AI'];
            projectType = 'AI/ML项目';
        }
        
        return {
            success: true,
            cached: false,
            frontendOnly: true,
            repo: {
                owner: owner,
                repo: repo
            },
            analysis: {
                core_function: coreFunction,
                tech_stack: techStack,
                key_features: keyFeatures,
                project_type: projectType
            }
        };
    }

    showAnalysisError(message) {
        const resultDiv = document.getElementById('analyzerResult');
        resultDiv.innerHTML = `
            <div class="error-message">
                ❌ ${message}
            </div>
        `;
    }

    showConfetti() {
        const colors = ['#667eea', '#764ba2', '#f1c40f', '#e74c3c', '#2ecc71', '#3498db'];
        const emojis = ['🎉', '🎊', '✨', '🌟', '💫', '🎈'];
        
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.style.cssText = `
                    position: fixed;
                    font-size: ${Math.random() * 20 + 20}px;
                    left: ${Math.random() * 100}vw;
                    top: -50px;
                    z-index: 10000;
                    pointer-events: none;
                    animation: confettiFall ${Math.random() * 2 + 2}s ease-out forwards;
                `;
                confetti.textContent = emojis[Math.floor(Math.random() * emojis.length)];
                document.body.appendChild(confetti);
                
                setTimeout(() => confetti.remove(), 4000);
            }, i * 50);
        }
    }

    // Surprise Animations
    initSurprises() {
        this.surpriseEvents = [
            { type: 'cat', minInterval: 30000, maxInterval: 60000 },
            { type: 'wordCloud', minInterval: 45000, maxInterval: 90000 }
        ];
        
        this.scheduleNextSurprise();
    }

    scheduleNextSurprise() {
        const event = this.surpriseEvents[Math.floor(Math.random() * this.surpriseEvents.length)];
        const delay = Math.random() * (event.maxInterval - event.minInterval) + event.minInterval;
        
        setTimeout(() => {
            this.triggerSurprise(event.type);
            this.scheduleNextSurprise();
        }, delay);
    }

    triggerSurprise(type) {
        switch(type) {
            case 'cat':
                this.showCat();
                break;
            case 'wordCloud':
                this.showWordCloud();
                break;
        }
    }

    async showCat() {
        const catEmojis = ['🐱', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾'];
        const catEmoji = catEmojis[Math.floor(Math.random() * catEmojis.length)];
        
        const catElement = document.createElement('div');
        catElement.className = 'cat';
        catElement.textContent = catEmoji;
        catElement.style.top = `${Math.random() * 40 + 20}%`;
        
        document.getElementById('catContainer').appendChild(catElement);
        
        setTimeout(() => {
            catElement.remove();
        }, 10000);
    }

    async showWordCloud() {
        const historicalEvent = await this.getHistoricalEvent();
        
        const cloudElement = document.createElement('div');
        cloudElement.className = 'word-cloud';
        cloudElement.innerHTML = `
            <div class="cloud-date">📅 ${historicalEvent.date}</div>
            <div class="cloud-event">
                <span class="cloud-emoji">${historicalEvent.emoji}</span>
                ${historicalEvent.event}
            </div>
        `;
        
        document.getElementById('cloudContainer').appendChild(cloudElement);
        
        setTimeout(() => {
            cloudElement.remove();
        }, 15000);
    }

    async getHistoricalEvent() {
        const today = new Date();
        const month = today.getMonth() + 1;
        const day = today.getDate();
        
        const events = [
            { date: `${month}月${day}日`, emoji: '🚀', event: '人类首次登上月球，尼尔·阿姆斯特朗迈出历史性一步！' },
            { date: `${month}月${day}日`, emoji: '💡', event: '托马斯·爱迪生发明了实用的电灯，照亮了整个世界！' },
            { date: `${month}月${day}日`, emoji: '📱', event: '苹果公司发布第一代iPhone，开启了智能手机时代！' },
            { date: `${month}月${day}日`, emoji: '🎮', event: '任天堂发布经典游戏机红白机，改变了游戏产业！' },
            { date: `${month}月${day}日`, emoji: '🌍', event: '万维网正式向公众开放，互联网开始改变世界！' },
            { date: `${month}月${day}日`, emoji: '🎬', event: '经典电影《星球大战》首映，开创了科幻电影新纪元！' },
            { date: `${month}月${day}日`, emoji: '🎵', event: '披头士乐队发行经典专辑，影响了整整一代人！' },
            { date: `${month}月${day}日`, emoji: '⚽', event: '世界杯决赛精彩上演，创造了历史传奇！' },
            { date: `${month}月${day}日`, emoji: '🎨', event: '著名画家完成了不朽的杰作，艺术史上的里程碑！' },
            { date: `${month}月${day}日`, emoji: '🔬', event: '重大科学发现发布，改变了人类对世界的认知！' },
            { date: `${month}月${day}日`, emoji: '🚢', event: '泰坦尼克号沉没，成为历史上最著名的海难之一。' },
            { date: `${month}月${day}日`, emoji: '🏛️', event: '重要历史建筑落成，成为人类文明的见证！' },
            { date: `${month}月${day}日`, emoji: '🎭', event: '莎士比亚的经典戏剧首次上演，文学史上的大事！' },
            { date: `${month}月${day}日`, emoji: '✈️', event: '莱特兄弟成功试飞人类第一架飞机，开启航空时代！' },
            { date: `${month}月${day}日`, emoji: '🎪', event: '迪士尼乐园开园，为无数人带来欢乐与梦想！' },
            { date: `${month}月${day}日`, emoji: '📚', event: '经典著作正式出版，影响了无数读者！' },
            { date: `${month}月${day}日`, emoji: '🏆', event: '传奇运动员创造世界纪录，永远载入史册！' },
            { date: `${month}月${day}日`, emoji: '🎯', event: '重要历史事件发生，改变了世界格局！' },
            { date: `${month}月${day}日`, emoji: '🌌', event: '重大天文发现公布，人类对宇宙的认知更进一步！' },
            { date: `${month}月${day}日`, emoji: '🎖️', event: '诺贝尔奖获得者公布，表彰人类的智慧与贡献！' }
        ];
        
        return events[Math.floor(Math.random() * events.length)];
    }

    checkUrlParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');
        const login = urlParams.get('login');
        const avatar = urlParams.get('avatar');

        if (token) {
            this.token = token;
            this.user = { login, avatar };
            this.saveUserToStorage();
            this.updateUserUI();
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }

    loadUserFromStorage() {
        const savedToken = localStorage.getItem('github_token');
        const savedUser = localStorage.getItem('github_user');

        if (savedToken && savedUser) {
            this.token = savedToken;
            this.user = JSON.parse(savedUser);
            this.updateUserUI();
        }
    }

    saveUserToStorage() {
        if (this.token) {
            localStorage.setItem('github_token', this.token);
        }
        if (this.user) {
            localStorage.setItem('github_user', JSON.stringify(this.user));
        }
    }

    clearUserStorage() {
        localStorage.removeItem('github_token');
        localStorage.removeItem('github_user');
    }

    updateUserUI() {
        const loginBtn = document.getElementById('loginBtn');
        const userInfo = document.getElementById('userInfo');
        const userName = document.getElementById('userName');
        const userAvatar = document.getElementById('userAvatar');

        if (this.user) {
            loginBtn.style.display = 'none';
            userInfo.style.display = 'flex';
            userName.textContent = this.user.login;
            userAvatar.src = this.user.avatar;
        } else {
            loginBtn.style.display = 'flex';
            userInfo.style.display = 'none';
        }
    }

    bindAuthEvents() {
        document.getElementById('loginBtn').addEventListener('click', () => this.loginWithGitHub());
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
    }

    async loginWithGitHub() {
        try {
            window.location.href = `${this.authBase}/authorize`;
        } catch (error) {
            console.error('Login failed:', error);
        }
    }

    async logout() {
        this.token = null;
        this.user = null;
        this.clearUserStorage();
        this.updateUserUI();
    }

    loadNotes() {
        const saved = localStorage.getItem('projectNotes');
        if (saved) {
            this.notes = JSON.parse(saved);
        }
    }

    saveNotes() {
        localStorage.setItem('projectNotes', JSON.stringify(this.notes));
    }

    getNoteForProject(projectId) {
        return this.notes[projectId] || null;
    }

    saveNoteForProject(projectId, content) {
        this.notes[projectId] = {
            content: content,
            updatedAt: new Date().toISOString()
        };
        this.saveNotes();
        this.renderProjectsList();
        this.showNotification('笔记保存成功！');
    }

    bindEvents() {
        document.getElementById('searchBtn').addEventListener('click', () => this.searchProjects());
        document.getElementById('searchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchProjects();
        });
        document.getElementById('languageSelect').addEventListener('change', () => this.filterProjects());
        document.getElementById('sortSelect').addEventListener('change', () => this.sortProjects());
        document.getElementById('refreshBtn').addEventListener('click', () => this.fetchTrendingProjects());
    }

    async fetchTrendingProjects() {
        const loading = document.getElementById('loading');
        const error = document.getElementById('error');
        const projectsList = document.getElementById('projectsList');
        
        loading.style.display = 'block';
        error.style.display = 'none';
        projectsList.innerHTML = '';
        
        try {
            let response;
            
            if (this.useProxy) {
                try {
                    console.log('🚀 Trying proxy API...');
                    response = await fetch(
                        `${this.apiBase}/search/repositories?q=stars:>1000&sort=stars&order=desc&per_page=50`
                    );
                    
                    if (response.ok) {
                        console.log('✅ Proxy API works!');
                        const cacheStatus = response.headers.get('X-Cache');
                        if (cacheStatus) {
                            console.log(`📦 Cache: ${cacheStatus}`);
                        }
                    } else {
                        throw new Error('Proxy error');
                    }
                } catch (proxyErr) {
                    console.warn('❌ Proxy failed, falling back to direct GitHub API...');
                    this.useProxy = false;
                    response = await fetch(
                        'https://api.github.com/search/repositories?q=stars:>1000&sort=stars&order=desc&per_page=50'
                    );
                }
            } else {
                response = await fetch(
                    'https://api.github.com/search/repositories?q=stars:>1000&sort=stars&order=desc&per_page=50'
                );
            }
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            this.projects = data.items;
            this.filteredProjects = [...this.projects];
            this.renderProjectsList();
        } catch (err) {
            console.error('❌ Fetch error:', err);
            error.textContent = `获取数据失败: ${err.message}`;
            error.style.display = 'block';
        } finally {
            loading.style.display = 'none';
        }
    }

    async searchProjects() {
        const query = document.getElementById('searchInput').value.trim();
        
        if (!query) {
            await this.fetchTrendingProjects();
            return;
        }

        const loading = document.getElementById('loading');
        const error = document.getElementById('error');

        loading.style.display = 'block';
        error.style.display = 'none';

        try {
            const language = document.getElementById('languageSelect').value;
            const sortBy = document.getElementById('sortSelect').value;
            
            let searchQuery = encodeURIComponent(query);
            if (language) {
                searchQuery += `+language:${encodeURIComponent(language)}`;
            }

            const sortMap = {
                'stars': 'stars',
                'forks': 'forks',
                'updated': 'updated'
            };

            let response;
            let triedProxy = false;

            if (this.useProxy) {
                try {
                    console.log('🔍 Searching via proxy...');
                    response = await fetch(
                        `${this.apiBase}/search/repositories?q=${searchQuery}&sort=${sortMap[sortBy]}&order=desc&per_page=50`
                    );
                    
                    if (response.ok) {
                        triedProxy = true;
                    } else {
                        throw new Error('Proxy error');
                    }
                } catch (proxyErr) {
                    console.warn('❌ Proxy search failed, falling back to direct API...');
                    this.useProxy = false;
                }
            }

            if (!triedProxy || !this.useProxy) {
                console.log('🔍 Searching via direct GitHub API...');
                response = await fetch(
                    `https://api.github.com/search/repositories?q=${searchQuery}&sort=${sortMap[sortBy]}&order=desc&per_page=50`
                );
            }
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            
            if (triedProxy) {
                const cacheStatus = response.headers.get('X-Cache');
                if (cacheStatus) {
                    console.log(`📦 Cache: ${cacheStatus}`);
                }
            }

            this.projects = data.items;
            this.filteredProjects = [...this.projects];
            this.renderProjectsList();
        } catch (err) {
            console.warn('🔍 Search API failed, filtering local data...', err);
            this.filteredProjects = this.projects.filter(p => 
                p.name.toLowerCase().includes(query.toLowerCase()) ||
                (p.description && p.description.toLowerCase().includes(query.toLowerCase()))
            );
            this.renderProjectsList();
        } finally {
            loading.style.display = 'none';
        }
    }

    async filterProjects() {
        const query = document.getElementById('searchInput').value.trim();
        
        if (query) {
            await this.searchProjects();
        } else {
            const language = document.getElementById('languageSelect').value;
            
            let filtered = [...this.projects];
            
            if (language) {
                filtered = filtered.filter(project => project.language === language);
            }
            
            this.filteredProjects = filtered;
            this.sortProjects();
        }
    }

    async sortProjects() {
        const query = document.getElementById('searchInput').value.trim();
        
        if (query) {
            await this.searchProjects();
        } else {
            const sortBy = document.getElementById('sortSelect').value;
            
            this.filteredProjects.sort((a, b) => {
                switch (sortBy) {
                    case 'stars':
                        return b.stargazers_count - a.stargazers_count;
                    case 'forks':
                        return b.forks_count - a.forks_count;
                    case 'updated':
                        return new Date(b.updated_at) - new Date(a.updated_at);
                    default:
                        return 0;
                }
            });
            
            this.renderProjectsList();
        }
    }

    renderProjectsList() {
        const container = document.getElementById('projectsList');
        
        container.innerHTML = this.filteredProjects.map(project => {
            const hasNote = this.getNoteForProject(project.id.toString());
            return `
                <div class="project-list-item ${hasNote ? 'has-note' : ''} ${this.currentProject?.id === project.id ? 'active' : ''}" 
                     onclick="app.selectProject(${project.id})">
                    <div class="project-list-item-title">${this.escapeHtml(project.name)}</div>
                    <div class="project-list-item-meta">
                        <span>⭐ ${this.formatNumber(project.stargazers_count)}</span>
                        <span>🍴 ${this.formatNumber(project.forks_count)}</span>
                        ${project.language ? `<span>${project.language}</span>` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    selectProject(projectId) {
        const project = this.projects.find(p => p.id === projectId);
        if (!project) return;

        this.currentProject = project;
        this.renderProjectsList();
        this.renderProjectDetail();
    }

    analyzeCurrentProject() {
        if (!this.currentProject) return;
        
        const repoUrl = this.currentProject.html_url;
        document.getElementById('repoUrlInput').value = repoUrl;
        this.analyzeRepo();
        
        document.getElementById('repo-analyzer').scrollIntoView({ behavior: 'smooth' });
    }

    renderProjectDetail() {
        const container = document.getElementById('projectDetail');
        const project = this.currentProject;

        if (!project) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">👈</div>
                    <div class="empty-text">点击左侧项目查看详情并编写笔记</div>
                </div>
            `;
            return;
        }

        const note = this.getNoteForProject(project.id.toString());
        const languageColors = {
            'JavaScript': '#f1e05a',
            'TypeScript': '#3178c6',
            'Python': '#3572A5',
            'Java': '#b07219',
            'Go': '#00ADD8',
            'Rust': '#dea584',
            'C++': '#f34b7d',
            'C': '#555555',
            'Ruby': '#701516',
            'PHP': '#4F5D95'
        };
        const langColor = languageColors[project.language] || '#ccc';

        container.innerHTML = `
            <div class="project-info">
                <div class="project-info-header">
                    <img src="${project.owner.avatar_url}" alt="${project.owner.login}" class="project-info-avatar">
                    <div class="project-info-title">
                        <h2><a href="${project.html_url}" target="_blank">${this.escapeHtml(project.name)}</a></h2>
                        <div class="project-info-author">by ${this.escapeHtml(project.owner.login)}</div>
                    </div>
                    <button class="analyze-btn" onclick="app.analyzeCurrentProject()">🤖 AI分析</button>
                </div>
                <div class="project-info-description">
                    ${this.escapeHtml(project.description || '暂无描述')}
                </div>
                <div class="project-info-stats">
                    <div class="stat-item">
                        <span class="stat-icon">⭐</span>
                        <span>${this.formatNumber(project.stargazers_count)} Stars</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-icon">🍴</span>
                        <span>${this.formatNumber(project.forks_count)} Forks</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-icon">👁️</span>
                        <span>${this.formatNumber(project.watchers_count)} Watchers</span>
                    </div>
                    ${project.language ? `
                        <div class="language-badge">
                            <span class="language-dot" style="background: ${langColor}"></span>
                            <span>${project.language}</span>
                        </div>
                    ` : ''}
                </div>
            </div>
            <div class="notes-section">
                <div class="notes-header">
                    <h3>📝 项目笔记</h3>
                    <div class="editor-actions">
                        <button class="btn-success" onclick="app.saveCurrentNote()">💾 保存笔记</button>
                    </div>
                </div>
                <div class="editor-panels">
                    <div class="editor-panel">
                        <div class="panel-header">✏️ 编辑</div>
                        <textarea id="noteEditor" placeholder="在这里编写项目笔记...">${this.escapeHtml(note?.content || '')}</textarea>
                    </div>
                    <div class="editor-panel">
                        <div class="panel-header">👁️ 预览</div>
                        <div id="notePreview" class="markdown-preview"></div>
                    </div>
                </div>
            </div>
        `;

        const editor = document.getElementById('noteEditor');
        editor.addEventListener('input', () => this.updatePreview());
        this.updatePreview();
    }

    updatePreview() {
        const editor = document.getElementById('noteEditor');
        const preview = document.getElementById('notePreview');
        
        if (editor && preview) {
            preview.innerHTML = marked.parse(editor.value);
        }
    }

    saveCurrentNote() {
        if (!this.currentProject) return;
        
        const editor = document.getElementById('noteEditor');
        if (editor) {
            this.saveNoteForProject(this.currentProject.id.toString(), editor.value);
        }
    }

    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #28a745;
            color: white;
            padding: 12px 24px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 2000);
    }
}

let app;

document.addEventListener('DOMContentLoaded', () => {
    app = new GitHubApp();
});
