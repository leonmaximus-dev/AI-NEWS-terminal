let bootStage = 0;
let newsData = [];
let currentCategory = 'all';
let currentPage = 1;
let itemsPerPage = 5;

const API_BASE = 'http://localhost:8000';

async function fetchNewsData() {
    try {
        const response = await fetch(`${API_BASE}/api/public/items?mode=all&_t=${Date.now()}`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        if (response.ok) {
            const data = await response.json();
            return processApiData(data);
        } else {
            const mockData = { items: getMockData() };
            return processApiData(mockData);
        }
    } catch (error) {
        const mockData = { items: getMockData() };
        return processApiData(mockData);
    }
}

function safeGetTime(item) {
    const timeFields = ['publishedAt', 'createdAt', 'time', 'date'];
    const now = Date.now();
    
    for (const field of timeFields) {
        if (item[field]) {
            const time = new Date(item[field]).getTime();
            if (!isNaN(time) && time <= now) {
                return time;
            } else if (!isNaN(time) && time > now) {
                console.log('发现未来日期:', item[field], '-> 使用当前时间');
            }
        }
    }
    return Date.now();
}

function processApiData(apiData) {
    if (!apiData || !apiData.items || !Array.isArray(apiData.items)) {
        return getMockData();
    }

    const now = Date.now();

    // 过滤掉未来日期的新闻
    const validItems = apiData.items.filter(item => {
        const time = safeGetTime(item);
        return time <= now;
    });
    
    // 如果没有有效数据，使用模拟数据
    if (validItems.length === 0) {
        return getMockData();
    }

    // 按时间排序
    const sortedItems = [...validItems].sort((a, b) => {
        const timeA = safeGetTime(a);
        const timeB = safeGetTime(b);
        return timeB - timeA;
    });

    return sortedItems.map((item, index) => {
        const heat = calculateHeat(item);
        const timeSource = item.publishedAt || item.createdAt || item.time;
        const finalTime = safeGetTime(item);
        return {
            id: `0x${(0x2600 + index).toString(16).toUpperCase()}`,
            title: item.title || '未知标题',
            summary: item.summary || '',
            heat: heat,
            source: item.source || '未知来源',
            timestamp: formatTime(timeSource),
            category: getCategoryName(item.category),
            url: item.url,
            tags: getTags(item.category, item.title),
            rawTime: finalTime
        };
    });
}

function calculateHeat(item) {
    const now = new Date();
    const published = new Date(safeGetTime(item));
    const hoursDiff = (now - published) / (1000 * 60 * 60);

    let baseHeat = 50;
    if (hoursDiff < 1) baseHeat = 95;
    else if (hoursDiff < 3) baseHeat = 85;
    else if (hoursDiff < 6) baseHeat = 75;
    else if (hoursDiff < 12) baseHeat = 65;
    else if (hoursDiff < 24) baseHeat = 55;

    return Math.min(100, Math.max(30, baseHeat + Math.floor(Math.random() * 10)));
}

function formatTime(dateString) {
    function formatTimeFromHoursMinutes(hours, minutes) {
        const period = hours >= 12 ? 'PM' : 'AM';
        const displayHours = hours % 12 || 12;
        return `${period} ${String(displayHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    }

    if (!dateString) {
        const now = new Date();
        return formatTimeFromHoursMinutes(now.getHours(), now.getMinutes());
    }

    const match = dateString.match(/(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})?/);
    if (match) {
        const utcHours = parseInt(match[4]);
        const utcMinutes = parseInt(match[5]);
        let beijingHours = (utcHours + 8) % 24;
        return formatTimeFromHoursMinutes(beijingHours, utcMinutes);
    }

    try {
        const date = new Date(dateString);
        return formatTimeFromHoursMinutes(date.getHours(), date.getMinutes());
    } catch {
        const now = new Date();
        return formatTimeFromHoursMinutes(now.getHours(), now.getMinutes());
    }
}

function getCategoryName(category) {
    const mapping = {
        'ai-models': '大模型',
        'ai-products': 'AI产品',
        'industry': '行业动态',
        'paper': '论文研究',
        'tip': '技术技巧',
        'default': 'AI资讯'
    };
    return mapping[category] || mapping['default'];
}

function getTags(category, title) {
    const tags = [];
    const keywords = {
        'GPT': ['GPT', 'OpenAI'],
        'Claude': ['Claude', 'Anthropic'],
        'Gemini': ['Gemini', 'Google'],
        'Qwen': ['Qwen', '阿里'],
        'Kimi': ['Kimi', 'Moonshot'],
        '模型': ['模型', '大模型'],
        '论文': ['论文', '研究'],
        '产品': ['产品', '发布'],
        '开源': ['开源', 'GitHub'],
        '技巧': ['技巧', '教程'],
        '行业': ['行业', '动态']
    };

    for (const [keyword, tagList] of Object.entries(keywords)) {
        if (title.includes(keyword)) {
            tags.push(...tagList.slice(0, 2));
        }
    }

    if (tags.length === 0) {
        tags.push('AI', getCategoryName(category));
    }

    return [...new Set(tags)].slice(0, 3);
}

function getMockData() {
    const now = new Date();
    const getTime = (hoursOffset, minutesOffset) => {
        let hours = now.getHours() + hoursOffset;
        let minutes = now.getMinutes() + minutesOffset;
        if (minutes >= 60) {
            hours += Math.floor(minutes / 60);
            minutes = minutes % 60;
        }
        if (hours >= 24) hours = hours % 24;
        if (hours < 0) hours = 24 + hours;
        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    };

    const getPublishedAt = (hoursOffset, minutesOffset) => {
        const date = new Date(now);
        date.setHours(date.getHours() + hoursOffset);
        date.setMinutes(date.getMinutes() + minutesOffset);
        return date.toISOString();
    };

    console.log('使用模拟数据（API请求失败）');
    return [
        {
            id: '0x2605',
            title: 'API请求失败 - 请检查网络连接',
            summary: '无法连接到 aihot.virxact.com，数据来源于本地模拟数据。请检查浏览器控制台了解详情。',
            heat: 99,
            source: '本地测试',
            timestamp: getTime(0, 0),
            publishedAt: getPublishedAt(0, 0),
            category: '系统',
            tags: ['调试', '网络']
        },
        {
            id: '0x260A',
            title: '请打开浏览器开发者工具查看API响应',
            summary: '按F12打开控制台，查看网络请求状态和数据响应情况。',
            heat: 85,
            source: '调试提示',
            timestamp: getTime(0, -5),
            publishedAt: getPublishedAt(0, -5),
            category: '系统',
            tags: ['调试']
        },
        {
            id: '0x260F',
            title: '检查CORS跨域请求是否被阻止',
            summary: '如果API返回CORS错误，请确认API服务器允许跨域访问。',
            heat: 80,
            source: '跨域检查',
            timestamp: getTime(0, -10),
            publishedAt: getPublishedAt(0, -10),
            category: '系统',
            tags: ['CORS', '跨域']
        },
        {
            id: '0x2614',
            title: '模拟新闻数据 - 人工智能最新进展',
            summary: '人工智能技术正在飞速发展，各大科技公司纷纷发布新的AI产品和服务。',
            heat: 75,
            source: '模拟数据',
            timestamp: getTime(0, -15),
            publishedAt: getPublishedAt(0, -15),
            category: 'AI产品',
            tags: ['AI', '技术']
        },
        {
            id: '0x2619',
            title: '机器学习算法优化研究',
            summary: '最新的机器学习算法优化技术能够显著提升模型训练效率和预测精度。',
            heat: 70,
            source: '学术研究',
            timestamp: getTime(0, -20),
            publishedAt: getPublishedAt(0, -20),
            category: '论文研究',
            tags: ['机器学习', '算法']
        },
        {
            id: '0x261E',
            title: 'AI行业发展趋势分析',
            summary: '2024年AI行业持续快速发展，投资热度不减，创新应用层出不穷。',
            heat: 85,
            source: '行业报告',
            timestamp: getTime(0, -25),
            publishedAt: getPublishedAt(0, -25),
            category: '行业动态',
            tags: ['行业', '趋势']
        },
        {
            id: '0x2623',
            title: '大模型应用实践指南',
            summary: '介绍如何在实际项目中有效应用大语言模型，包括性能优化和成本控制。',
            heat: 80,
            source: '技术教程',
            timestamp: getTime(0, -30),
            publishedAt: getPublishedAt(0, -30),
            category: '技术技巧',
            tags: ['大模型', '实践']
        },
        {
            id: '0x2628',
            title: '自然语言处理最新突破',
            summary: 'NLP领域取得新突破，模型理解能力大幅提升，多模态处理能力增强。',
            heat: 90,
            source: '技术新闻',
            timestamp: getTime(0, -35),
            publishedAt: getPublishedAt(0, -35),
            category: '大模型',
            tags: ['NLP', '自然语言']
        },
        {
            id: '0x262D',
            title: 'AI安全与伦理问题探讨',
            summary: '随着AI应用普及，安全和伦理问题日益重要，需要建立完善的监管框架。',
            heat: 65,
            source: '行业评论',
            timestamp: getTime(0, -40),
            publishedAt: getPublishedAt(0, -40),
            category: '行业动态',
            tags: ['安全', '伦理']
        },
        {
            id: '0x2632',
            title: '深度学习框架对比分析',
            summary: '主流深度学习框架性能对比，帮助开发者选择最适合自己项目的工具。',
            heat: 60,
            source: '技术分析',
            timestamp: getTime(0, -45),
            publishedAt: getPublishedAt(0, -45),
            category: '技术技巧',
            tags: ['深度学习', '框架']
        }
    ];
}

function updateTime() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    const timeStr = `${year}/${month}/${day} ${hours}:${minutes}:${seconds}`;
    document.getElementById('time-display').textContent = timeStr;
}

function getPriorityText(heat) {
    return heat > 90 ? '紧急' : heat > 75 ? '高' : '常规';
}

function renderNewsItem(news, index) {
    return `
        <div class="news-item" data-id="${news.id}" style="animation-delay: ${index * 0.1}s;">
            <div class="news-item-inner">
                <div class="time-indicator">
                    <div class="time-label">时间</div>
                    <div class="time-value">${news.timestamp}</div>
                </div>
                <div class="news-content">
                    <div class="news-meta">
                        <span>识别码: ${news.id}</span>
                        <span>|</span>
                        <span>来源: ${news.source}</span>
                    </div>
                    <h2 class="news-title">${news.title}</h2>
                    <p class="news-summary"><span class="log-prefix">LOG_DATA:</span> ${news.summary}</p>
                </div>
                <button class="view-detail-btn" onclick="openDetail('${news.id}')">查看详细日志</button>
            </div>
        </div>
    `;
}

function getFilteredData() {
    const filtered = currentCategory === 'all'
        ? newsData
        : newsData.filter(item => item.category === getCategoryName(currentCategory));
    
    return filtered;
}

function getTotalPages() {
    const filteredData = getFilteredData();
    return Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
}

function updatePagination() {
    const totalPages = getTotalPages();
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    const pageCurrent = document.getElementById('page-current');
    const pageTotal = document.getElementById('page-total');

    if (pageCurrent) pageCurrent.textContent = currentPage;
    if (pageTotal) pageTotal.textContent = totalPages;

    if (prevBtn) {
        prevBtn.disabled = currentPage <= 1;
    }
    if (nextBtn) {
        nextBtn.disabled = currentPage >= totalPages;
    }
}

function renderNews(pageNumber = currentPage) {
    const container = document.getElementById('news-container');
    const filteredData = getFilteredData();
    
    const start = (pageNumber - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const pageData = filteredData.slice(start, end);

    const scanLine = document.createElement('div');
    scanLine.className = 'page-scan-line';
    container.appendChild(scanLine);

    container.classList.add('page-transition');

    setTimeout(() => {
        container.innerHTML = pageData.map((news, index) => renderNewsItem(news, index)).join('');
        scanLine.remove();
        container.classList.remove('page-transition');
    }, 300);

    updatePagination();
}

function filterByCategory(category) {
    currentCategory = category;
    currentPage = 1;

    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-category="${category}"]`).classList.add('active');

    renderNews();
}

function openDetail(newsId) {
    const news = newsData.find(n => n.id === newsId);
    if (!news) return;

    document.getElementById('modal-title').textContent = `详细日志 - ${news.id}`;
    document.getElementById('modal-body').innerHTML = `
        <div class="detail-content">
            <div class="detail-meta">
                <span>来源: ${news.source}</span> |
                <span>时间: ${news.timestamp}</span> |
                <span>分类: ${news.category}</span>
            </div>
            <h3>${news.title}</h3>
            <p>${news.summary}</p>
            <h3>详细内容</h3>
            <p>${news.summary}</p>
            ${news.url ? `<p><a href="${news.url}" target="_blank" style="color: #ffb000; text-decoration: underline;">查看原文</a></p>` : ''}
            <h3>标签</h3>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                ${news.tags.map(tag => `<span style="padding: 4px 10px; background: rgba(255, 176, 0, 0.2); border-radius: 3px; font-size: 12px;">${tag}</span>`).join('')}
            </div>
        </div>
    `;
    document.getElementById('modal-overlay').classList.add('active');
}

function closeModal() {
    document.getElementById('modal-overlay').classList.remove('active');
}

function triggerGlitch() {
    const contentArea = document.querySelector('.content-area');
    contentArea.classList.add('glitch');
    setTimeout(() => {
        contentArea.classList.remove('glitch');
    }, 150);
}

function prevPage() {
    if (currentPage <= 1) return;
    currentPage--;
    triggerGlitch();
    renderNews(currentPage);
}

function nextPage() {
    const totalPages = getTotalPages();
    if (currentPage >= totalPages) return;
    currentPage++;
    triggerGlitch();
    renderNews(currentPage);
}

async function startBootSequence() {
    newsData = await fetchNewsData();

    setTimeout(() => {
        document.getElementById('boot-screen').style.display = 'none';
        document.getElementById('main-content').classList.remove('hidden');
        renderNews();
        startGlitchInterval();
        startAutoRefresh();
    }, 2800);
}

function startGlitchInterval() {
    setInterval(() => {
        if (Math.random() > 0.95) {
            triggerGlitch();
        }
    }, 2000);
}

async function refreshNewsData() {
    console.log('正在刷新新闻数据...');
    const loadingText = document.getElementById('loading-text');
    if (loadingText) {
        loadingText.textContent = '正在同步数据...';
    }
    
    const newData = await fetchNewsData();
    if (newData.length > 0) {
        newsData = newData;
        currentPage = 1;
        renderNews();
        triggerGlitch();
        console.log('新闻数据已更新');
        
        if (loadingText) {
            setTimeout(() => {
                loadingText.textContent = '数据监控中';
            }, 2000);
        }
    }
}

function manualRefresh() {
    refreshNewsData();
}

function startAutoRefresh() {
    setInterval(refreshNewsData, 10000);
}

function handleKeyPress(e) {
    if (e.key === 'Escape') {
        triggerGlitch();
    } else if (e.key === 'Tab') {
        e.preventDefault();
        const categories = ['all', 'ai-models', 'ai-products', 'industry', 'paper', 'tip'];
        const currentIndex = categories.indexOf(currentCategory);
        const nextIndex = (currentIndex + 1) % categories.length;
        filterByCategory(categories[nextIndex]);
    } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        e.stopPropagation();
        manualRefresh();
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        prevPage();
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        nextPage();
    }
}

function init() {
    updateTime();
    setInterval(updateTime, 1000);
    startBootSequence();

    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-overlay').addEventListener('click', (e) => {
        if (e.target === document.getElementById('modal-overlay')) {
            closeModal();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal();
        }
    });

    document.addEventListener('keydown', handleKeyPress, true);

    document.getElementById('bash-terminal').addEventListener('click', function() {
        document.getElementById('hidden-input').focus();
    });

    document.getElementById('hidden-input').focus();
}

function handleTyping(event) {
    const hiddenInput = event.target;
    const typedText = document.getElementById('typed-text');
    const searchResults = document.getElementById('search-results');
    const query = hiddenInput.value.trim().toLowerCase();

    typedText.textContent = hiddenInput.value;

    if (query.length >= 2) {
        const results = newsData.filter(item =>
            item.title.toLowerCase().includes(query) ||
            item.summary.toLowerCase().includes(query) ||
            item.tags.some(tag => tag.toLowerCase().includes(query))
        );

        if (results.length > 0) {
            searchResults.innerHTML = results.slice(0, 6).map((item, index) => `
                <div class="search-item" onclick="openDetail('${item.id}')">
                    <div class="search-item-title">[${String(index + 1).padStart(2, '0')}] ${item.title}</div>
                    <div class="search-item-meta">来源: ${item.source} | 时间: ${item.timestamp} | 分类: ${item.category}</div>
                </div>
            `).join('');
            searchResults.classList.remove('hidden');
        } else {
            searchResults.innerHTML = '<div class="search-no-results">未找到匹配结果</div>';
            searchResults.classList.remove('hidden');
        }
    } else {
        searchResults.classList.add('hidden');
    }
}

function handleKeydown(event) {
    const hiddenInput = event.target;
    const typedText = document.getElementById('typed-text');
    const searchResults = document.getElementById('search-results');
    const query = hiddenInput.value.trim().toLowerCase();

    if (event.key === 'Enter') {
        event.preventDefault();
        if (query) {
            performSearch(query);
        }
        return;
    }

    if (event.key === 'Escape') {
        event.preventDefault();
        hiddenInput.value = '';
        typedText.textContent = '';
        searchResults.classList.add('hidden');
        return;
    }
}

function performSearch(query) {
    const results = newsData.filter(item =>
        item.title.toLowerCase().includes(query) ||
        item.summary.toLowerCase().includes(query) ||
        item.tags.some(tag => tag.toLowerCase().includes(query))
    );

    const hiddenInput = document.getElementById('hidden-input');
    const typedText = document.getElementById('typed-text');
    const searchResults = document.getElementById('search-results');

    if (results.length > 0) {
        newsData = results;
        currentPage = 1;
        renderNews();
        hiddenInput.value = '';
        typedText.textContent = '';
        searchResults.classList.add('hidden');
    }
}

document.addEventListener('DOMContentLoaded', init);
