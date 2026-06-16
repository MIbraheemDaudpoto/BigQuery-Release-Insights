// Application State
let state = {
    releases: [],
    filteredReleases: [],
    searchQuery: '',
    activeTypeFilter: 'all',
    lastUpdated: null
};

// Configuration for colors & icons per release type
const TYPE_CONFIG = {
    'Feature': { color: 'var(--color-feature)', bg: 'var(--color-feature-bg)' },
    'Change': { color: 'var(--color-change)', bg: 'var(--color-change-bg)' },
    'Deprecated': { color: 'var(--color-deprecated)', bg: 'var(--color-deprecated-bg)' },
    'Issue': { color: 'var(--color-issue)', bg: 'var(--color-issue-bg)' },
    'Fixed': { color: 'var(--color-fixed)', bg: 'var(--color-fixed-bg)' },
    'Announcement': { color: 'var(--color-announcement)', bg: 'var(--color-announcement-bg)' }
};

function getTypeConfig(type) {
    const normType = type.toLowerCase();
    if (normType.includes('feature')) return TYPE_CONFIG['Feature'];
    if (normType.includes('change')) return TYPE_CONFIG['Change'];
    if (normType.includes('deprecat')) return TYPE_CONFIG['Deprecated'];
    if (normType.includes('issue')) return TYPE_CONFIG['Issue'];
    if (normType.includes('fix')) return TYPE_CONFIG['Fixed'];
    if (normType.includes('announc') || normType.includes('note') || normType.includes('notice')) return TYPE_CONFIG['Announcement'];
    // Default fallback
    return { color: 'var(--accent-primary)', bg: 'var(--pill-bg)' };
}

// DOM Elements
const elements = {
    loadingSkeletons: document.getElementById('loadingSkeletons'),
    timelineContent: document.getElementById('timelineContent'),
    emptyState: document.getElementById('emptyState'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    refreshBtn: document.getElementById('refreshBtn'),
    refreshBtnText: document.getElementById('refreshBtnText'),
    refreshSpinner: document.getElementById('refreshSpinner'),
    cacheStatusBadge: document.getElementById('cacheStatusBadge'),
    lastUpdatedLabel: document.getElementById('lastUpdatedLabel'),
    backToTopBtn: document.getElementById('backToTopBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    sunIcon: document.getElementById('sunIcon'),
    moonIcon: document.getElementById('moonIcon'),
    toastNotification: document.getElementById('toastNotification'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    typeFiltersContainer: document.getElementById('typeFiltersContainer'),
    statsDashboard: document.getElementById('statsDashboard'),
    statCountAll: document.getElementById('statCountAll'),
    statCountFeature: document.getElementById('statCountFeature'),
    statCountChange: document.getElementById('statCountChange'),
    statCountIssue: document.getElementById('statCountIssue')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    setupEventListeners();
    fetchReleases();
});

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcons(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcons(newTheme);
}

function updateThemeIcons(theme) {
    if (theme === 'dark') {
        elements.sunIcon.classList.remove('hidden');
        elements.moonIcon.classList.add('hidden');
    } else {
        elements.sunIcon.classList.add('hidden');
        elements.moonIcon.classList.remove('hidden');
    }
}

// Event Listeners Setup
function setupEventListeners() {
    // Theme Toggle
    elements.themeToggleBtn.addEventListener('click', toggleTheme);

    // Refresh Button
    elements.refreshBtn.addEventListener('click', () => fetchReleases(true));

    // Real-time Search
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        toggleClearSearchButton();
        filterAndRender();
    });

    // Clear Search
    elements.clearSearchBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        state.searchQuery = '';
        toggleClearSearchButton();
        elements.searchInput.focus();
        filterAndRender();
    });

    // Reset Search & Filters
    elements.resetFiltersBtn.addEventListener('click', resetSearchAndFilters);

    // Back to Top Button
    window.addEventListener('scroll', handleScroll);
    elements.backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Category Filter Pills
    elements.typeFiltersContainer.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;
        
        // Remove active class from other pills
        document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        pill.classList.add('active');

        state.activeTypeFilter = pill.dataset.type;
        filterAndRender();
    });

    // Stats Cards Filtering interaction
    elements.statsDashboard.addEventListener('click', (e) => {
        const card = e.target.closest('.stat-card');
        if (!card) return;

        const statType = card.dataset.stat;
        let targetFilter = 'all';

        if (statType === 'feature') targetFilter = 'Feature';
        else if (statType === 'change') targetFilter = 'Change';
        else if (statType === 'issue') targetFilter = 'Issue';

        // Select the appropriate pill in the UI
        document.querySelectorAll('.filter-pill').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.type === targetFilter) {
                btn.classList.add('active');
            }
        });

        state.activeTypeFilter = targetFilter;
        filterAndRender();

        // Smooth scroll to the timeline
        elements.typeFiltersContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    // Copy Anchor Link delegation
    elements.timelineContent.addEventListener('click', (e) => {
        const copyBtn = e.target.closest('.copy-anchor-btn');
        if (!copyBtn) return;
        
        const anchorLink = copyBtn.dataset.link;
        if (anchorLink) {
            navigator.clipboard.writeText(anchorLink)
                .then(() => showToast('Link copied to clipboard!'))
                .catch(err => console.error('Failed to copy: ', err));
        }
    });
}

// Show/Hide Clear Search Button
function toggleClearSearchButton() {
    if (state.searchQuery.length > 0) {
        elements.clearSearchBtn.classList.remove('hidden');
    } else {
        elements.clearSearchBtn.classList.add('hidden');
    }
}

// Back to Top visibility
function handleScroll() {
    if (window.scrollY > 400) {
        elements.backToTopBtn.classList.add('visible');
    } else {
        elements.backToTopBtn.classList.remove('visible');
    }
}

// Fetch Data from Backend API
async function fetchReleases(force = false) {
    // Show Loading state
    setLoadingState(true);

    try {
        const url = `/api/releases${force ? '?force=true' : ''}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            state.releases = data.releases;
            state.lastUpdated = data.last_updated;
            
            updateStatusIndicators(data.source);
            updateStats();
            filterAndRender();
        } else {
            throw new Error(data.error || 'Failed to fetch release notes');
        }
    } catch (error) {
        console.error('Error fetching releases: ', error);
        showToast(`Error: ${error.message || 'Server error'}`);
        
        // Show empty state if we have no existing releases loaded
        if (state.releases.length === 0) {
            elements.emptyState.classList.remove('hidden');
            elements.timelineContent.classList.add('hidden');
        }
    } finally {
        setLoadingState(false);
    }
}

// Toggle loading interface
function setLoadingState(isLoading) {
    if (isLoading) {
        elements.loadingSkeletons.classList.remove('hidden');
        elements.timelineContent.classList.add('hidden');
        elements.emptyState.classList.add('hidden');
        elements.refreshSpinner.classList.add('spinning');
        elements.refreshBtn.disabled = true;
        elements.refreshBtnText.innerText = 'Refreshing...';
    } else {
        elements.loadingSkeletons.classList.add('hidden');
        elements.refreshSpinner.classList.remove('spinning');
        elements.refreshBtn.disabled = false;
        elements.refreshBtnText.innerText = 'Refresh';
    }
}

// Update Cache & Feed Status labels
function updateStatusIndicators(source) {
    elements.cacheStatusBadge.className = 'status-badge';
    
    if (source === 'live') {
        elements.cacheStatusBadge.innerText = 'Live Feed';
        elements.cacheStatusBadge.classList.add('live');
    } else if (source === 'cache') {
        elements.cacheStatusBadge.innerText = 'Cached';
        elements.cacheStatusBadge.classList.add('cache');
    } else {
        elements.cacheStatusBadge.innerText = 'Fallback';
        elements.cacheStatusBadge.classList.add('fallback');
    }

    if (state.lastUpdated) {
        const date = new Date(state.lastUpdated);
        elements.lastUpdatedLabel.innerText = `Last checked: ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} (${date.toLocaleDateString()})`;
    } else {
        elements.lastUpdatedLabel.innerText = 'Last checked: Never';
    }
}

// Recalculate stats dashboard counters
function updateStats() {
    let features = 0;
    let changes = 0;
    let issues = 0;

    state.releases.forEach(item => {
        const type = item.type.toLowerCase();
        if (type.includes('feature')) features++;
        else if (type.includes('change')) changes++;
        else if (type.includes('issue') || type.includes('fix') || type.includes('deprecat')) issues++;
    });

    elements.statCountAll.innerText = state.releases.length;
    elements.statCountFeature.innerText = features;
    elements.statCountChange.innerText = changes;
    elements.statCountIssue.innerText = issues;
}

// Filter and Render updates
function filterAndRender() {
    const searchLower = state.searchQuery.toLowerCase().trim();
    
    state.filteredReleases = state.releases.filter(item => {
        // 1. Filter by category
        if (state.activeTypeFilter !== 'all') {
            const isMatch = checkTypeMatch(item.type, state.activeTypeFilter);
            if (!isMatch) return false;
        }

        // 2. Filter by search query
        if (searchLower) {
            const matchesSearch = item.date.toLowerCase().includes(searchLower) ||
                                  item.type.toLowerCase().includes(searchLower) ||
                                  item.content.toLowerCase().includes(searchLower);
            if (!matchesSearch) return false;
        }

        return true;
    });

    renderReleases();
}

// Helper to match release types
function checkTypeMatch(itemType, filterType) {
    const itemTypeLower = itemType.toLowerCase();
    const filterTypeLower = filterType.toLowerCase();
    
    if (filterTypeLower === 'issue') {
        // Combine "Issue" and "Deprecated" for the Issue stat/pills if needed,
        // or keep them exact. Here we match exact type category.
        return itemTypeLower.includes('issue');
    }
    
    return itemTypeLower.includes(filterTypeLower);
}

// Build timeline HTML structure
function renderReleases() {
    if (state.filteredReleases.length === 0) {
        elements.emptyState.classList.remove('hidden');
        elements.timelineContent.classList.add('hidden');
        return;
    }

    elements.emptyState.classList.add('hidden');
    elements.timelineContent.classList.remove('hidden');
    elements.timelineContent.innerHTML = '';

    // Group items by Date
    const groups = {};
    state.filteredReleases.forEach(item => {
        if (!groups[item.date]) {
            groups[item.date] = [];
        }
        groups[item.date].push(item);
    });

    // Render grouped timeline
    let delay = 0;
    for (const [date, itemsList] of Object.entries(groups)) {
        const dateGroup = document.createElement('div');
        dateGroup.className = 'timeline-date-group';

        const dateHeader = document.createElement('div');
        dateHeader.className = 'timeline-date-header';
        dateHeader.innerText = highlightSearchText(date, state.searchQuery);
        dateGroup.appendChild(dateHeader);

        const cardsList = document.createElement('div');
        cardsList.className = 'timeline-cards-list';

        itemsList.forEach(item => {
            const card = document.createElement('div');
            card.className = 'release-card';
            
            const config = getTypeConfig(item.type);
            card.style.setProperty('--type-color', config.color);
            card.style.setProperty('--type-bg-color', config.bg);
            
            // Stagger animations slightly for aesthetic loading
            card.style.animationDelay = `${delay}ms`;
            delay += 40; // increment delay

            const headerHtml = `
                <div class="card-header">
                    <span class="card-badge">${highlightSearchText(item.type, state.searchQuery)}</span>
                    <div class="card-actions">
                        <button class="action-icon-btn copy-anchor-btn" data-link="${item.link}" title="Copy link to this release">
                            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                            </svg>
                        </button>
                    </div>
                </div>
            `;

            const parsedContent = highlightSearchText(item.content, state.searchQuery);
            const contentHtml = `
                <div class="card-content">
                    ${parsedContent}
                </div>
            `;

            card.innerHTML = headerHtml + contentHtml;
            cardsList.appendChild(card);
        });

        dateGroup.appendChild(cardsList);
        elements.timelineContent.appendChild(dateGroup);
    }
}

// Text highlighting function for search query matches
function highlightSearchText(sourceText, query) {
    if (!query) return sourceText;
    
    // Escape regex characters
    const escapedQuery = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    
    // We want to highlight text inside HTML tags, but NOT the tags themselves!
    // To do this safely, we will replace matches within text nodes.
    // A simple regex approach that avoids rewriting HTML attributes is parsing 
    // text and avoiding matches inside tags.
    // Regex matches the search query case-insensitively, except if it is inside tag <...>
    // A classic trick is to use a negative lookahead, or to parse elements, but since it's a display element,
    // we can split by HTML tags, highlight the text pieces, and join them back.
    const parts = sourceText.split(/(<[^>]*>)/g);
    
    const highlightedParts = parts.map(part => {
        // If part starts with < and ends with >, it is an HTML tag, don't modify it.
        if (part.startsWith('<') && part.endsWith('>')) {
            return part;
        }
        // Otherwise, it is text, replace all occurrences of search query
        const regex = new RegExp(`(${escapedQuery})`, 'gi');
        return part.replace(regex, '<mark class="search-highlight">$1</mark>');
    });
    
    return highlightedParts.join('');
}

// Reset search box and all filters to default
function resetSearchAndFilters() {
    elements.searchInput.value = '';
    state.searchQuery = '';
    toggleClearSearchButton();

    document.querySelectorAll('.filter-pill').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.type === 'all') {
            btn.classList.add('active');
        }
    });

    state.activeTypeFilter = 'all';
    filterAndRender();
}

// Display customized Toast notifications
function showToast(message) {
    elements.toastNotification.innerText = message;
    elements.toastNotification.classList.remove('hidden');
    elements.toastNotification.classList.add('show');
    
    setTimeout(() => {
        elements.toastNotification.classList.remove('show');
        setTimeout(() => {
            elements.toastNotification.classList.add('hidden');
        }, 300);
    }, 2500);
}
