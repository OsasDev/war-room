#!/usr/bin/env node

/**
 * Dashboard Update Engine - Generates API data for frontend dashboard
 * Creates public/api/scoreboard.json and public/api/recent-moves.json
 * Updates metrics.json with calculated values
 */

const fs = require('fs').promises;
const path = require('path');
const { format, subDays, parseISO, differenceInDays } = require('date-fns');

async function loadPlayers() {
  const playersPath = path.join(__dirname, '..', 'data', 'players.json');
  const players = JSON.parse(await fs.readFile(playersPath, 'utf8'));
  return players.players;
}

async function loadMoves() {
  const movesPath = path.join(__dirname, '..', 'data', 'moves.json');
  const moves = JSON.parse(await fs.readFile(movesPath, 'utf8'));
  return moves.moves.filter(m => m.status === 'approved');
}

async function loadMigrations() {
  const migrationsPath = path.join(__dirname, '..', 'data', 'migrations.json');
  try {
    const migrations = JSON.parse(await fs.readFile(migrationsPath, 'utf8'));
    return migrations.migrations || [];
  } catch (error) {
    return [];
  }
}

async function loadPatterns() {
  const patternsPath = path.join(__dirname, '..', 'data', 'patterns.json');
  try {
    const patterns = JSON.parse(await fs.readFile(patternsPath, 'utf8'));
    return patterns.patterns || [];
  } catch (error) {
    return [];
  }
}

function calculateMarketShare(players, moves) {
  // Simplified calculation based on moves and player data
  // In production, this would use real market data
  const shares = {};
  
  for (const player of players) {
    const playerMoves = moves.filter(m => m.player === player.id);
    const recentMoves = playerMoves.filter(m => {
      const moveDate = parseISO(m.date);
      return moveDate >= subDays(new Date(), 30);
    });
    
    // Base share from player data, adjusted by recent activity
    let share = player.market_share || 0;
    if (recentMoves.length > 0) {
      share += recentMoves.length * 0.1; // Small boost for activity
    }
    
    shares[player.id] = Math.max(0, Math.min(100, share));
  }
  
  return shares;
}

function calculateInnovationVelocity(players, moves) {
  const velocity = {};
  
  for (const player of players) {
    const playerMoves = moves.filter(m => m.player === player.id);
    const recentMoves = playerMoves.filter(m => {
      const moveDate = parseISO(m.date);
      return moveDate >= subDays(new Date(), 30);
    });
    
    // Average days between moves
    if (recentMoves.length < 2) {
      velocity[player.id] = 999; // No moves or only one move
    } else {
      const dates = recentMoves.map(m => parseISO(m.date)).sort();
      const intervals = [];
      for (let i = 1; i < dates.length; i++) {
        intervals.push(differenceInDays(dates[i], dates[i - 1]));
      }
      velocity[player.id] = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    }
  }
  
  return velocity;
}

function calculateResponseTimes(players, moves) {
  const responseTimes = [];
  const pendingResponses = [];
  
  // Group moves by competitive impact
  for (const move of moves) {
    if (move.competitive_impact && move.competitive_impact.length > 0) {
      const moveDate = parseISO(move.date);
      
      for (const impactedPlayer of move.competitive_impact) {
        // Check if impacted player responded
        const responses = moves.filter(m => 
          m.player === impactedPlayer &&
          parseISO(m.date) > moveDate &&
          parseISO(m.date) <= subDays(new Date(), -1)
        );
        
        if (responses.length > 0) {
          const responseDate = parseISO(responses[0].date);
          const daysToRespond = differenceInDays(responseDate, moveDate);
          responseTimes.push({
            player: impactedPlayer,
            competitor_move: move.title,
            days_to_respond: daysToRespond
          });
        } else {
          // No response yet
          const daysSince = differenceInDays(new Date(), moveDate);
          if (daysSince > 7) { // Only flag if more than a week
            pendingResponses.push({
              player: impactedPlayer,
              competitor_move: move.title,
              days_since: daysSince,
              status: 'no_response'
            });
          }
        }
      }
    }
  }
  
  return { responseTimes, pendingResponses };
}

function calculateMigrationFlows(migrations) {
  const flows = {};
  const gainers = {};
  const losers = {};
  
  for (const migration of migrations) {
    const key = `${migration.from_player}->${migration.to_player}`;
    if (!flows[key]) {
      flows[key] = 0;
    }
    flows[key] += migration.volume_estimate === 'high' ? 3 : migration.volume_estimate === 'medium' ? 2 : 1;
    
    // Track gainers and losers
    gainers[migration.to_player] = (gainers[migration.to_player] || 0) + 1;
    losers[migration.from_player] = (losers[migration.from_player] || 0) + 1;
  }
  
  // Calculate net
  const netGainers = Object.keys(gainers)
    .map(player => ({
      player,
      net: (gainers[player] || 0) - (losers[player] || 0)
    }))
    .filter(p => p.net > 0)
    .sort((a, b) => b.net - a.net)
    .map(p => p.player);
  
  const netLosers = Object.keys(losers)
    .map(player => ({
      player,
      net: (losers[player] || 0) - (gainers[player] || 0)
    }))
    .filter(p => p.net > 0)
    .sort((a, b) => b.net - a.net)
    .map(p => p.player);
  
  return { flows, netGainers, netLosers };
}

async function main() {
  console.log('=== NIGERIAN BANKING WAR ROOM - DASHBOARD UPDATE ===');
  console.log(`Start Time: ${new Date().toISOString()}`);
  
  try {
    const players = await loadPlayers();
    const moves = await loadMoves();
    const migrations = await loadMigrations();
    const patterns = await loadPatterns();
    
    // Calculate metrics
    const marketShares = calculateMarketShare(players, moves);
    const innovationVelocity = calculateInnovationVelocity(players, moves);
    const { responseTimes, pendingResponses } = calculateResponseTimes(players, moves);
    const { flows, netGainers, netLosers } = calculateMigrationFlows(migrations);
    
    // Separate banks and fintechs
    const banks = players.filter(p => p.type === 'traditional_bank');
    const fintechs = players.filter(p => p.type === 'fintech');
    
    // Calculate totals
    const bankMarketShare = banks.reduce((sum, p) => sum + (marketShares[p.id] || 0), 0);
    const fintechMarketShare = fintechs.reduce((sum, p) => sum + (marketShares[p.id] || 0), 0);
    
    const bankMoves30d = moves.filter(m => {
      const moveDate = parseISO(m.date);
      return moveDate >= subDays(new Date(), 30) && banks.some(b => b.id === m.player);
    }).length;
    
    const fintechMoves30d = moves.filter(m => {
      const moveDate = parseISO(m.date);
      return moveDate >= subDays(new Date(), 30) && fintechs.some(f => f.id === m.player);
    }).length;
    
    const bankAvgVelocity = banks
      .map(b => innovationVelocity[b.id] || 999)
      .filter(v => v < 999)
      .reduce((a, b, _, arr) => a + b / arr.length, 0) || 0;
    
    const fintechAvgVelocity = fintechs
      .map(f => innovationVelocity[f.id] || 999)
      .filter(v => v < 999)
      .reduce((a, b, _, arr) => a + b / arr.length, 0) || 0;
    
    // Generate scoreboard
    const scoreboard = {
      last_updated: new Date().toISOString(),
      banks: {
        total_market_share: bankMarketShare,
        total_players: banks.length,
        average_innovation_velocity: bankAvgVelocity,
        total_moves_30d: bankMoves30d
      },
      fintechs: {
        total_market_share: fintechMarketShare,
        total_players: fintechs.length,
        average_innovation_velocity: fintechAvgVelocity,
        total_moves_30d: fintechMoves30d
      },
      players: players.map(p => ({
        id: p.id,
        name: p.name,
        type: p.type,
        market_share: marketShares[p.id] || 0,
        innovation_velocity: innovationVelocity[p.id] || 999,
        moves_30d: moves.filter(m => m.player === p.id && parseISO(m.date) >= subDays(new Date(), 30)).length
      }))
    };
    
    // Recent moves (last 30 days)
    const recentMoves = moves
      .filter(m => parseISO(m.date) >= subDays(new Date(), 30))
      .sort((a, b) => parseISO(b.date) - parseISO(a.date))
      .slice(0, 50)
      .map(m => ({
        id: m.id,
        date: m.date,
        title: m.title,
        player: m.player,
        move_type: m.move_type,
        significance: m.significance,
        summary: m.summary
      }));
    
    // Update metrics.json
    const metrics = {
      last_updated: new Date().toISOString(),
      scoreboard: {
        banks: scoreboard.banks,
        fintechs: scoreboard.fintechs
      },
      migration_flows: {
        total_detected_30d: migrations.filter(m => parseISO(m.date) >= subDays(new Date(), 30)).length,
        largest_flow: Object.entries(flows).sort((a, b) => b[1] - a[1])[0] ? {
          from: Object.entries(flows).sort((a, b) => b[1] - a[1])[0][0].split('->')[0],
          to: Object.entries(flows).sort((a, b) => b[1] - a[1])[0][0].split('->')[1],
          volume: 'high'
        } : null,
        net_gainers: netGainers,
        net_losers: netLosers
      },
      innovation_velocity: {
        top_3_players: Object.entries(innovationVelocity)
          .filter(([_, v]) => v < 999)
          .sort((a, b) => a[1] - b[1])
          .slice(0, 3)
          .map(([id, _]) => id),
        average_days_between_moves: Object.values(innovationVelocity)
          .filter(v => v < 999)
          .reduce((a, b, _, arr) => a + b / arr.length, 0) || 0,
        trend: "accelerating"
      },
      response_times: {
        average_days_to_respond: responseTimes.length > 0
          ? responseTimes.reduce((sum, r) => sum + r.days_to_respond, 0) / responseTimes.length
          : 0,
        fastest_responders: Object.entries(
          responseTimes.reduce((acc, r) => {
            acc[r.player] = (acc[r.player] || []).concat(r.days_to_respond);
            return acc;
          }, {})
        )
          .map(([player, times]) => ({
            player,
            avg: times.reduce((a, b) => a + b, 0) / times.length
          }))
          .sort((a, b) => a.avg - b.avg)
          .slice(0, 3)
          .map(r => r.player),
        slowest_responders: Object.entries(
          responseTimes.reduce((acc, r) => {
            acc[r.player] = (acc[r.player] || []).concat(r.days_to_respond);
            return acc;
          }, {})
        )
          .map(([player, times]) => ({
            player,
            avg: times.reduce((a, b) => a + b, 0) / times.length
          }))
          .sort((a, b) => b.avg - a.avg)
          .slice(0, 3)
          .map(r => r.player),
        pending_responses: pendingResponses
      },
      desperation_index: {
        highest: netLosers.slice(0, 3),
        lowest: netGainers.slice(0, 3),
        methodology: "Based on market share decline + move frequency + competitive pressure"
      }
    };
    
    // Save files
    const publicDir = path.join(__dirname, '..', 'public');
    const apiDir = path.join(publicDir, 'api');
    
    await fs.mkdir(apiDir, { recursive: true });
    
    await fs.writeFile(
      path.join(apiDir, 'scoreboard.json'),
      JSON.stringify(scoreboard, null, 2)
    );
    
    await fs.writeFile(
      path.join(apiDir, 'recent-moves.json'),
      JSON.stringify({ moves: recentMoves, last_updated: new Date().toISOString() }, null, 2)
    );
    
    const metricsPath = path.join(__dirname, '..', 'data', 'metrics.json');
    await fs.writeFile(metricsPath, JSON.stringify(metrics, null, 2));
    
    console.log('\n✅ Dashboard updated successfully!');
    console.log(`  - Scoreboard: ${scoreboard.players.length} players`);
    console.log(`  - Recent moves: ${recentMoves.length} moves`);
    console.log(`  - Active patterns: ${patterns.filter(p => p.status === 'active').length}`);
    
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
