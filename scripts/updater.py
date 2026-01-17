#!/usr/bin/env python3
import json
from datetime import datetime

def update_dashboard_data():
    """Update all dashboard data files"""
    print("=== UPDATING DASHBOARD DATA ===")
    
    # Load all data
    with open('data/players.json', 'r') as f:
        players = json.load(f)
    
    with open('data/moves.json', 'r') as f:
        moves = json.load(f)
    
    with open('data/patterns.json', 'r') as f:
        patterns = json.load(f)
    
    with open('data/metrics.json', 'r') as f:
        metrics = json.load(f)
    
    # Generate summary data for dashboard
    summary = generate_summary(players, moves, metrics)
    
    # Update summary file
    with open('data/summary.json', 'w') as f:
        json.dump(summary, f, indent=2)
    
    print(f"Dashboard data updated at: {datetime.now().isoformat()}")
    print(f"- Players: {len(players.get('players', []))}")
    print(f"- Moves: {len(moves.get('moves', []))}")
    print(f"- Patterns: {len(patterns.get('patterns', []))}")

def generate_summary(players, moves, metrics):
    """Generate summary data for quick dashboard loading"""
    
    # Calculate market share
    banks = [p for p in players['players'] if p['type'] == 'traditional_bank']
    fintechs = [p for p in players['players'] if p['type'] != 'traditional_bank']
    
    bank_share = sum(p.get('market_share', 0) for p in banks)
    fintech_share = sum(p.get('market_share', 0) for p in fintechs)
    
    # Get recent high-significance moves
    recent_moves = []
    if 'moves' in moves:
        all_moves = moves['moves']
        # Sort by date (newest first)
        all_moves.sort(key=lambda x: x.get('date', ''), reverse=True)
        recent_moves = all_moves[:10]
    
    # Get active patterns
    active_patterns = []
    if 'patterns' in patterns:
        active_patterns = patterns['patterns'][:3]
    
    summary = {
        'last_updated': datetime.now().isoformat(),
        'market_share': {
            'banks': round(bank_share, 1),
            'fintechs': round(fintech_share, 1),
            'trend': 'fintechs_gaining' if fintech_share > 30 else 'stable'
        },
        'player_counts': {
            'total': len(players['players']),
            'banks': len(banks),
            'fintechs': len(fintechs)
        },
        'recent_moves': recent_moves,
        'active_patterns': active_patterns,
        'system_metrics': metrics
    }
    
    return summary

if __name__ == "__main__":
    update_dashboard_data()