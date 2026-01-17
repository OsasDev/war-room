// Nigerian Banking War Room - Charts JavaScript

let marketShareChart = null;
let migrationChart = null;
let velocityChart = null;

// Initialize charts after data loads
document.addEventListener('DOMContentLoaded', () => {
    // Wait for data to load
    setTimeout(() => {
        initCharts();
    }, 1000);
});

// Initialize all charts
async function initCharts() {
    try {
        await loadChartData();
        createMarketShareChart();
        createVelocityChart();
        createMigrationChart();
    } catch (error) {
        console.error('Error initializing charts:', error);
    }
}

// Load chart data
async function loadChartData() {
    try {
        const scoreboardResponse = await fetch('api/scoreboard.json');
        if (scoreboardResponse.ok) {
            window.chartData = await scoreboardResponse.json();
        }
        
        const metricsResponse = await fetch('data/metrics.json');
        if (metricsResponse.ok) {
            window.metricsData = await metricsResponse.json();
        }
    } catch (error) {
        console.error('Error loading chart data:', error);
    }
}

// Market Share Pie Chart
function createMarketShareChart() {
    const ctx = document.getElementById('market-share-chart');
    if (!ctx || !window.chartData) return;
    
    if (marketShareChart) {
        marketShareChart.destroy();
    }
    
    marketShareChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: ['Banks', 'Fintechs'],
            datasets: [{
                data: [
                    window.chartData.banks.total_market_share,
                    window.chartData.fintechs.total_market_share
                ],
                backgroundColor: [
                    '#9333ea', // Bank purple
                    '#06b6d4'  // Fintech cyan
                ],
                borderWidth: 2,
                borderColor: '#1e293b'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#f1f5f9',
                        font: {
                            size: 14
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + context.parsed.toFixed(1) + '%';
                        }
                    }
                }
            }
        }
    });
}

// Innovation Velocity Bar Chart
function createVelocityChart() {
    const ctx = document.getElementById('velocity-chart');
    if (!ctx || !window.chartData) return;
    
    if (velocityChart) {
        velocityChart.destroy();
    }
    
    // Get top 10 players by innovation velocity
    const players = window.chartData.players
        .filter(p => p.innovation_velocity < 999)
        .sort((a, b) => a.innovation_velocity - b.innovation_velocity)
        .slice(0, 10);
    
    velocityChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: players.map(p => {
                // Try to get player name from global or fetch
                try {
                    const playerData = window.playersData?.find(pl => pl.id === p.id);
                    return playerData ? playerData.name : p.id;
                } catch {
                    return p.id;
                }
            }),
            datasets: [{
                label: 'Days Between Moves (Lower = Faster)',
                data: players.map(p => p.innovation_velocity),
                backgroundColor: players.map(p => {
                    try {
                        const playerData = window.playersData?.find(pl => pl.id === p.id);
                        return playerData && playerData.type === 'traditional_bank' 
                            ? '#9333ea' 
                            : '#06b6d4';
                    } catch {
                        return '#06b6d4';
                    }
                }),
                borderColor: '#1e293b',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            indexAxis: 'y',
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.parsed.x.toFixed(1) + ' days between moves';
                        }
                    }
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: {
                        color: '#94a3b8'
                    },
                    grid: {
                        color: '#334155'
                    }
                },
                y: {
                    ticks: {
                        color: '#94a3b8'
                    },
                    grid: {
                        color: '#334155'
                    }
                }
            }
        }
    });
}

// Migration Flow Chart (Sankey-style using bar chart)
function createMigrationChart() {
    const ctx = document.getElementById('migration-chart');
    if (!ctx || !window.metricsData) return;
    
    if (migrationChart) {
        migrationChart.destroy();
    }
    
    // Simplified migration visualization
    // In production, would use a proper Sankey diagram library
    const migrations = window.metricsData.migration_flows;
    
    if (!migrations || !migrations.net_gainers || migrations.net_gainers.length === 0) {
        ctx.parentElement.innerHTML = '<div class="loading">No migration data available yet.</div>';
        return;
    }
    
    // Create a simple visualization showing net gainers and losers
    const gainers = migrations.net_gainers.slice(0, 5);
    const losers = migrations.net_losers.slice(0, 5);
    
    migrationChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [...gainers.map(g => g + ' (gain)'), ...losers.map(l => l + ' (loss)')],
            datasets: [{
                label: 'Net Customer Migration',
                data: [
                    ...gainers.map(() => 1),
                    ...losers.map(() => -1)
                ],
                backgroundColor: [
                    ...gainers.map(() => '#10b981'),
                    ...losers.map(() => '#ef4444')
                ],
                borderColor: '#1e293b',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            indexAxis: 'y',
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.parsed.x > 0 ? 'Net gainer' : 'Net loser';
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#94a3b8',
                        stepSize: 1
                    },
                    grid: {
                        color: '#334155'
                    }
                },
                y: {
                    ticks: {
                        color: '#94a3b8'
                    },
                    grid: {
                        color: '#334155'
                    }
                }
            }
        }
    });
}

// Update charts when data changes
function updateCharts() {
    if (marketShareChart) {
        createMarketShareChart();
    }
    if (velocityChart) {
        createVelocityChart();
    }
    if (migrationChart) {
        createMigrationChart();
    }
}

// Export for use in main.js
window.updateCharts = updateCharts;
