// WAR ROOM COMMAND SCRIPT

// Initialize on load
document.addEventListener('DOMContentLoaded', function() {
    // Show boot sequence
    setTimeout(() => {
        document.getElementById('boot-sequence').style.display = 'none';
        document.getElementById('main-content').style.display = 'block';
        initializeWarRoom();
    }, 2000);
});

// Global state
let warRoomState = {
    players: [],
    intel: [],
    patterns: [],
    lastUpdate: null,
    alerts: []
};

// Initialize War Room
async function initializeWarRoom() {
    try {
        // Update system time
        updateSystemTime();
        
        // Load initial data
        await loadPlayers();
        await loadIntel();
        await loadPatterns();
        
        // Initialize filters
        initFilters();
        
        // Start live updates
        startLiveUpdates();
        
        // Check for alerts
        checkAlerts();
        
    } catch (error) {
        console.error('War Room initialization failed:', error);
        showError('SYSTEM ERROR: Intelligence feed compromised');
    }
}

// Load players from GitHub
async function loadPlayers() {
    const response = await fetch('https://raw.githubusercontent.com/YOUR_USERNAME/nigerian-banking-war-room/main/data/players.json');
    warRoomState.players = await response.json();
    renderPlayerGrid();
    updatePlayerCounts();
}

// Load intel briefs
async function loadIntel() {
    const response = await fetch('https://raw.githubusercontent.com/YOUR_USERNAME/nigerian-banking-war-room/main/data/moves.json');
    warRoomState.intel = await response.json();
    renderIntelBriefs();
}

// Load patterns
async function loadPatterns() {
    const response = await fetch('https://raw.githubusercontent.com/YOUR_USERNAME/nigerian-banking-war-room/main/data/patterns.json');
    warRoomState.patterns = await response.json();
    // Patterns already rendered in HTML, could update dynamically
}

// Render player grid
function renderPlayerGrid() {
    const grid = document.getElementById('player-grid');
    if (!grid) return;
    
    grid.innerHTML = warRoomState.players.players.map(player => `
        <div class="player-card ${player.type.replace('_', '-')}" data-type="${player.type}" data-id="${player.id}">
            <div class="player-header">
                <h3>${player.name}</h3>
                <span class="player-tag">${player.tag}</span>
            </div>
            
            <div class="player-stats">
                <div class="stat-badge">
                    <i class="fas fa-${getPlayerIcon(player.type)}"></i>
                    ${player.type.replace('_', ' ').toUpperCase()}
                </div>
                ${player.market_share ? `
                <div class="stat-badge">
                    <i class="fas fa-chart-pie"></i>
                    ${player.market_share}% SHARE
                </div>
                ` : ''}
                ${player.users ? `
                <div class="stat-badge">
                    <i class="fas fa-users"></i>
                    ${formatNumber(player.users)} USERS
                </div>
                ` : ''}
            </div>
            
            <div class="player-status">
                <span class="status-led status-${player.status.replace('_', '-')}"></span>
                <span class="status-text">${player.status.toUpperCase()}</span>
            </div>
            
            <div class="player-actions">
                <button class="player-btn" onclick="viewPlayer('${player.id}')">
                    <i class="fas fa-binoculars"></i> SCOUT
                </button>
                <button class="player-btn" onclick="comparePlayer('${player.id}')">
                    <i class="fas fa-balance-scale"></i> COMPARE
                </button>
            </div>
        </div>
    `).join('');
}

// Render intel briefs
function renderIntelBriefs(filter = 'all') {
    const container = document.getElementById('intel-briefs');
    if (!container) return;
    
    let moves = warRoomState.intel.moves || [];
    
    // Apply filter
    if (filter !== 'all') {
        moves = moves.filter(move => {
            if (filter === 'high') return move.significance >= 8;
            if (filter === 'medium') return move.significance >= 5 && move.significance < 8;
            if (filter === 'low') return move.significance < 5;
            return true;
        });
    }
    
    // Limit to 5 most recent
    moves = moves.slice(0, 5);
    
    container.innerHTML = moves.map(move => `
        <div class="intel-brief significance-${getSignificanceClass(move.significance)}">
            <div class="intel-header">
                <span class="intel-id">INTEL-${move.id || move.date.replace(/-/g, '')}</span>
                <span class="intel-class">${move.type.toUpperCase()}</span>
                <span class="intel-date"><i class="far fa-clock"></i> ${formatDate(move.date)}</span>
            </div>
            
            <h4 class="intel-title">${move.title}</h4>
            
            <div class="intel-players">
                ${(move.players || [move.player]).map(playerId => `
                    <span class="player-badge">${getPlayerName(playerId)}</span>
                `).join('')}
            </div>
            
            <div class="intel-significance">
                <div class="significance-bar">
                    <div class="significance-fill" style="width: ${move.significance * 10}%"></div>
                </div>
                <span class="significance-score">IMPACT: ${move.significance}/10</span>
                <span class="confidence-score">CONFIDENCE: ${Math.round((move.confidence || 0.8) * 100)}%</span>
            </div>
            
            <div class="intel-actions">
                <button class="intel-btn" onclick="viewIntelDetail('${move.id || move.date}')">
                    <i class="fas fa-search"></i> FULL ANALYSIS
                </button>
                <a class="intel-btn" href="${move.link}" target="_blank">
                    <i class="fas fa-external-link-alt"></i> SOURCE
                </a>
            </div>
        </div>
    `).join('');
}

// Helper functions
function getPlayerIcon(type) {
    const icons = {
        'traditional_bank': 'university',
        'neobank': 'mobile-alt',
        'fintech': 'bolt',
        'payments': 'credit-card',
        'lending': 'hand-holding-usd',
        'merchant_payments': 'store',
        'infrastructure': 'server'
    };
    return icons[type] || 'building';
}

function getSignificanceClass(score) {
    if (score >= 8) return 'high';
    if (score >= 5) return 'medium';
    return 'low';
}

function getPlayerName(id) {
    const player = warRoomState.players.players?.find(p => p.id === id);
    return player ? player.name : id;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatNumber(num) {
    if (typeof num === 'string' && num.includes('M')) return num;
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num;
}

// Update system time
function updateSystemTime() {
    const now = new Date();
    document.getElementById('last-updated').textContent = 
        now.toLocaleTimeString('en-US', { hour12: false });
    document.getElementById('system-check').textContent = 
        now.toLocaleTimeString('en-US', { hour12: false });
    
    // Update every minute
    setTimeout(updateSystemTime, 60000);
}

// Initialize filters
function initFilters() {
    // Player filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            const filter = this.dataset.filter;
            filterPlayerGrid(filter);
        });
    });
    
    // Intel filters
    document.querySelectorAll('.intel-filter').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.intel-filter').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            renderIntelBriefs(this.dataset.significance);
        });
    });
}

// Filter player grid
function filterPlayerGrid(filter) {
    const cards = document.querySelectorAll('.player-card');
    cards.forEach(card => {
        if (filter === 'all' || card.dataset.type.includes(filter)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Update player counts
function updatePlayerCounts() {
    const banks = warRoomState.players.players?.filter(p => p.type === 'traditional_bank').length || 10;
    const fintechs = warRoomState.players.players?.filter(p => p.type !== 'traditional_bank').length || 15;
    
    document.getElementById('bank-count').textContent = `${banks} UNITS`;
    document.getElementById('fintech-count').textContent = `${fintechs} UNITS`;
    document.getElementById('players-tracked').textContent = banks + fintechs;
}

// Check for alerts
function checkAlerts() {
    const highSignificanceMoves = (warRoomState.intel.moves || [])
        .filter(move => move.significance >= 8)
        .slice(0, 3);
    
    if (highSignificanceMoves.length > 0) {
        showAlert(`HIGH-IMPACT MOVES DETECTED: ${highSignificanceMoves.length} URGENT INTEL BRIEFS`);
    }
}

// Show alert banner
function showAlert(message) {
    const banner = document.getElementById('alert-banner');
    const text = document.getElementById('alert-text');
    
    text.textContent = message;
    banner.style.display = 'flex';
    
    // Flash effect
    banner.style.animation = 'alert-pulse 1s infinite';
    setTimeout(() => {
        banner.style.animation = '';
    }, 5000);
}

// Refresh intel
async function refreshIntel() {
    const refreshBtn = event?.target || document.querySelector('.action-btn');
    const originalText = refreshBtn.innerHTML;
    
    refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> REFRESHING...';
    refreshBtn.disabled = true;
    
    try {
        await loadPlayers();
        await loadIntel();
        updateSystemTime();
        
        // Show success
        refreshBtn.innerHTML = '<i class="fas fa-check"></i> INTEL REFRESHED';
        refreshBtn.classList.add('success');
        
        setTimeout(() => {
            refreshBtn.innerHTML = originalText;
            refreshBtn.classList.remove('success');
            refreshBtn.disabled = false;
        }, 2000);
        
    } catch (error) {
        refreshBtn.innerHTML = '<i class="fas fa-times"></i> FAILED';
        refreshBtn.classList.add('error');
        
        setTimeout(() => {
            refreshBtn.innerHTML = originalText;
            refreshBtn.classList.remove('error');
            refreshBtn.disabled = false;
        }, 2000);
    }
}

// Start live updates
function startLiveUpdates() {
    // Check for updates every 5 minutes
    setInterval(async () => {
        try {
            await loadIntel();
            checkAlerts();
        } catch (error) {
            console.warn('Live update failed:', error);
        }
    }, 300000); // 5 minutes
}

// Modal functions
function viewIntelDetail(id) {
    const move = (warRoomState.intel.moves || []).find(m => m.id === id || m.date === id);
    if (!move) return;
    
    document.getElementById('modal-title').textContent = move.title;
    document.getElementById('modal-body').innerHTML = `
        <div class="modal-intel">
            <div class="modal-meta">
                <div><strong>DATE:</strong> ${formatDate(move.date)}</div>
                <div><strong>TYPE:</strong> ${move.type.toUpperCase()}</div>
                <div><strong>SIGNIFICANCE:</strong> ${move.significance}/10</div>
                <div><strong>CONFIDENCE:</strong> ${Math.round((move.confidence || 0.8) * 100)}%</div>
            </div>
            
            <div class="modal-players">
                <h4>AFFECTED UNITS:</h4>
                ${(move.players || [move.player]).map(playerId => {
                    const player = warRoomState.players.players?.find(p => p.id === playerId);
                    return player ? `
                        <div class="modal-player">
                            <strong>${player.name}</strong>
                            <span class="player-tag">${player.tag}</span>
                        </div>
                    ` : `<div>${playerId}</div>`;
                }).join('')}
            </div>
            
            <div class="modal-analysis">
                <h4>STRATEGIC ANALYSIS:</h4>
                <p>${move.reason || 'Detailed analysis will be generated by AI in future updates.'}</p>
            </div>
            
            <div class="modal-actions">
                <a href="${move.link}" target="_blank" class="modal-btn">
                    <i class="fas fa-external-link-alt"></i> VIEW SOURCE
                </a>
                <button class="modal-btn" onclick="downloadIntel('${move.id}')">
                    <i class="fas fa-download"></i> DOWNLOAD BRIEF
                </button>
            </div>
        </div>
    `;
    
    document.getElementById('intel-modal').style.display = 'block';
}

function closeModal() {
    document.getElementById('intel-modal').style.display = 'none';
}

// Placeholder functions for future features
function downloadBrief() {
    alert('BRIEF DOWNLOAD: This feature will generate a PDF strategic brief in Phase 2.');
}

function subscribe() {
    const email = prompt('Enter your command email for priority intelligence alerts:');
    if (email) {
        alert(`COMMAND CONFIRMED: ${email} added to priority alert list.`);
    }
}

function requestAPI() {
    alert('API ACCESS REQUESTED. Command will review your credentials within 24 hours.');
}

function contactCommand() {
    alert('COMMAND SUPPORT: Contact via secure channel: command@bankingwarroom.ng');
}

function reportIntel() {
    alert('INTEL SUBMISSION: Use classified channels or email intel@bankingwarroom.ng');
}

function viewAllIntel() {
    alert('FULL INTEL ARCHIVE: Available in Phase 2 with search and filtering.');
}

function viewPlayer(id) {
    const player = warRoomState.players.players?.find(p => p.id === id);
    if (player) {
        alert(`UNIT SCOUTING: ${player.name}\n\nTag: ${player.tag}\nStatus: ${player.status}\nStrengths: ${player.strengths?.join(', ')}\nWeaknesses: ${player.weaknesses?.join(', ')}`);
    }
}

function comparePlayer(id) {
    alert(`COMPARE UNIT: Feature available in Phase 2 with side-by-side analysis.`);
}

function viewAlert() {
    renderIntelBriefs('high');
    document.getElementById('alert-banner').style.display = 'none';
}

function showError(message) {
    console.error(message);
    // Could implement error toast system
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('intel-modal');
    if (event.target === modal) {
        closeModal();
    }
};