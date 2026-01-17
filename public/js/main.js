// Nigerian Banking War Room - Main JavaScript

let playersData = [];
let movesData = [];
let scoreboardData = null;
let patternsData = [];

// Initialize dashboard
document.addEventListener('DOMContentLoaded', async () => {
    await loadAllData();
    renderDashboard();
    setupEventListeners();
});

// Load all data from API endpoints
async function loadAllData() {
    try {
        // Load players
        const playersResponse = await fetch('data/players.json');
        const playersJson = await playersResponse.json();
        playersData = playersJson.players;
        window.playersData = playersData; // Make available to charts.js

        // Load scoreboard
        const scoreboardResponse = await fetch('api/scoreboard.json');
        if (scoreboardResponse.ok) {
            scoreboardData = await scoreboardResponse.json();
            document.getElementById('last-updated').textContent = 
                new Date(scoreboardData.last_updated).toLocaleString();
        }

        // Load recent moves
        const movesResponse = await fetch('api/recent-moves.json');
        if (movesResponse.ok) {
            const movesJson = await movesResponse.json();
            movesData = movesJson.moves || [];
        }

        // Load patterns
        try {
            const patternsResponse = await fetch('data/patterns.json');
            if (patternsResponse.ok) {
                const patternsJson = await patternsResponse.json();
                patternsData = patternsJson.patterns || [];
            }
        } catch (error) {
            console.log('Patterns not available');
        }

        // Load metrics for response timers
        try {
            const metricsResponse = await fetch('data/metrics.json');
            if (metricsResponse.ok) {
                const metrics = await metricsResponse.json();
                renderResponseTimers(metrics.response_times);
            }
        } catch (error) {
            console.log('Metrics not available');
        }

    } catch (error) {
        console.error('Error loading data:', error);
        document.body.innerHTML = '<div class="loading">Error loading dashboard data. Please refresh.</div>';
    }
}

// Render main dashboard
function renderDashboard() {
    renderScoreboard();
    renderMoves();
    renderPlayers();
    renderPatterns();
}

// Render scoreboard
function renderScoreboard() {
    if (!scoreboardData) return;

    document.getElementById('banks-market-share').textContent = 
        scoreboardData.banks.total_market_share.toFixed(1) + '%';
    document.getElementById('banks-moves').textContent = 
        scoreboardData.banks.total_moves_30d;
    document.getElementById('fintechs-market-share').textContent = 
        scoreboardData.fintechs.total_market_share.toFixed(1) + '%';
    document.getElementById('fintechs-moves').textContent = 
        scoreboardData.fintechs.total_moves_30d;
}

// Render moves timeline
function renderMoves(filter = 'all') {
    const timeline = document.getElementById('moves-timeline');
    
    let filteredMoves = movesData;
    
    if (filter === 'offensive') {
        filteredMoves = movesData.filter(m => {
            const player = playersData.find(p => p.id === m.player);
            return player && player.strategic_posture === 'offensive';
        });
    } else if (filter === 'defensive') {
        filteredMoves = movesData.filter(m => {
            const player = playersData.find(p => p.id === m.player);
            return player && player.strategic_posture === 'defensive';
        });
    }
    
    if (filteredMoves.length === 0) {
        timeline.innerHTML = '<div class="loading">No moves found for this filter.</div>';
        return;
    }
    
    timeline.innerHTML = filteredMoves.map(move => {
        const player = playersData.find(p => p.id === move.player);
        const playerType = player ? player.type : 'unknown';
        const typeClass = playerType.includes('bank') ? 'bank' : 'fintech';
        
        return `
            <div class="move-item ${typeClass}">
                <div class="move-header">
                    <div class="move-title">${move.title}</div>
                    <div class="move-date">${formatDate(move.date)}</div>
                </div>
                <div class="move-meta">
                    <span class="move-badge badge-player">${player ? player.name : move.player}</span>
                    <span class="move-badge badge-type">${move.move_type}</span>
                    <span class="move-badge badge-significance">Significance: ${move.significance}/10</span>
                </div>
                ${move.summary ? `<p style="margin-top: 0.5rem; color: var(--color-text-secondary);">${move.summary}</p>` : ''}
            </div>
        `;
    }).join('');
}

// Render players grid
function renderPlayers(filter = 'all') {
    const grid = document.getElementById('players-grid');
    
    let filteredPlayers = playersData;
    
    if (filter === 'banks') {
        filteredPlayers = playersData.filter(p => p.type === 'traditional_bank');
    } else if (filter === 'fintechs') {
        filteredPlayers = playersData.filter(p => p.type === 'fintech');
    }
    
    if (filteredPlayers.length === 0) {
        grid.innerHTML = '<div class="loading">No players found.</div>';
        return;
    }
    
    grid.innerHTML = filteredPlayers.map(player => {
        const typeClass = player.type === 'traditional_bank' ? 'bank' : 'fintech';
        const statusClass = `status-${player.strategic_posture || 'stable'}`;
        
        // Get player stats from scoreboard if available
        let movesCount = 0;
        if (scoreboardData) {
            const playerStats = scoreboardData.players.find(p => p.id === player.id);
            movesCount = playerStats ? playerStats.moves_30d : 0;
        }
        
        return `
            <div class="player-card ${typeClass}" data-player-id="${player.id}">
                <div class="player-name">${player.name}</div>
                <div class="player-type">${player.category || player.type}</div>
                <div class="player-status ${statusClass}">${player.strategic_posture || 'stable'}</div>
                ${movesCount > 0 ? `<div style="margin-top: 0.5rem; font-size: 0.85rem; color: var(--color-text-secondary);">${movesCount} moves (30d)</div>` : ''}
            </div>
        `;
    }).join('');
    
    // Add click handlers
    document.querySelectorAll('.player-card').forEach(card => {
        card.addEventListener('click', () => {
            const playerId = card.dataset.playerId;
            showPlayerModal(playerId);
        });
    });
}

// Render patterns
function renderPatterns() {
    const grid = document.getElementById('patterns-grid');
    
    if (patternsData.length === 0) {
        grid.innerHTML = '<div class="loading">No patterns detected yet.</div>';
        return;
    }
    
    grid.innerHTML = patternsData.filter(p => p.status === 'active').map(pattern => {
        return `
            <div class="pattern-card">
                <div class="pattern-name">${pattern.pattern_name}</div>
                <div class="pattern-description">${pattern.description}</div>
                <div style="margin: 1rem 0;">
                    <strong>Players:</strong> ${pattern.players_involved.join(', ')}<br>
                    <strong>Significance:</strong> ${pattern.significance}/10<br>
                    <strong>Confidence:</strong> ${(pattern.confidence * 100).toFixed(0)}%
                </div>
                <div class="pattern-prediction">
                    <strong>Prediction:</strong> ${pattern.prediction}
                </div>
            </div>
        `;
    }).join('');
}

// Render response timers
function renderResponseTimers(responseData) {
    const list = document.getElementById('response-list');
    
    if (!responseData || !responseData.pending_responses || responseData.pending_responses.length === 0) {
        list.innerHTML = '<div class="loading">No pending responses.</div>';
        return;
    }
    
    list.innerHTML = responseData.pending_responses.map(response => {
        const urgentClass = response.days_since > 30 ? 'urgent' : '';
        return `
            <div class="response-item ${urgentClass}">
                <div>
                    <strong>${response.player}</strong>: ${response.competitor_move}
                </div>
                <div>
                    Day ${response.days_since} - No response
                </div>
            </div>
        `;
    }).join('');
}

// Show player modal
function showPlayerModal(playerId) {
    const player = playersData.find(p => p.id === playerId);
    if (!player) return;
    
    const modal = document.getElementById('player-modal');
    const modalBody = document.getElementById('modal-body');
    
    const playerMoves = movesData.filter(m => m.player === playerId);
    
    modalBody.innerHTML = `
        <h2>${player.name}</h2>
        <div style="margin: 1rem 0;">
            <p><strong>Type:</strong> ${player.type}</p>
            <p><strong>Category:</strong> ${player.category || 'N/A'}</p>
            <p><strong>Strategic Posture:</strong> ${player.strategic_posture || 'N/A'}</p>
            <p><strong>Market Position:</strong> ${player.market_position || 'N/A'}</p>
        </div>
        <div style="margin: 1rem 0;">
            <p>${player.description || 'No description available.'}</p>
        </div>
        ${player.competitive_threats && player.competitive_threats.length > 0 ? `
            <div style="margin: 1rem 0;">
                <strong>Competitive Threats:</strong> ${player.competitive_threats.join(', ')}
            </div>
        ` : ''}
        <h3 style="margin-top: 2rem;">Recent Moves (${playerMoves.length})</h3>
        ${playerMoves.length > 0 ? `
            <div style="margin-top: 1rem;">
                ${playerMoves.slice(0, 10).map(move => `
                    <div style="padding: 0.75rem; background: var(--color-bg-dark); border-radius: 5px; margin: 0.5rem 0;">
                        <strong>${move.title}</strong><br>
                        <small>${move.date} • ${move.move_type} • Significance: ${move.significance}/10</small>
                    </div>
                `).join('')}
            </div>
        ` : '<p>No moves recorded yet.</p>'}
    `;
    
    modal.style.display = 'block';
}

// Setup event listeners
function setupEventListeners() {
    // Navigation filters
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const filter = btn.dataset.filter;
            if (filter === 'all' || filter === 'banks' || filter === 'fintechs') {
                renderPlayers(filter);
                renderMoves(filter);
            } else if (filter === 'offensive' || filter === 'defensive') {
                renderMoves(filter);
            }
        });
    });
    
    // Player search
    const searchInput = document.getElementById('player-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            const cards = document.querySelectorAll('.player-card');
            cards.forEach(card => {
                const name = card.querySelector('.player-name').textContent.toLowerCase();
                card.style.display = name.includes(query) ? 'block' : 'none';
            });
        });
    }
    
    // Modal close
    const modal = document.getElementById('player-modal');
    const closeBtn = document.querySelector('.close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
    
    // Download buttons
    document.getElementById('download-pdf')?.addEventListener('click', downloadPDF);
    document.getElementById('download-csv')?.addEventListener('click', downloadCSV);
    document.getElementById('download-moves')?.addEventListener('click', downloadMoves);
}

// Download functions
function downloadPDF() {
    // Would use jsPDF library
    alert('PDF download feature - requires jsPDF library integration');
}

function downloadCSV() {
    if (movesData.length === 0) {
        alert('No data to export');
        return;
    }
    
    const headers = ['Date', 'Player', 'Title', 'Type', 'Significance', 'Summary'];
    const rows = movesData.map(m => [
        m.date,
        m.player,
        m.title,
        m.move_type,
        m.significance,
        m.summary || ''
    ]);
    
    const csv = [headers, ...rows].map(row => 
        row.map(cell => `"${cell}"`).join(',')
    ).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `war-room-moves-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
}

function downloadMoves() {
    const dataStr = JSON.stringify(movesData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `war-room-moves-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
}
