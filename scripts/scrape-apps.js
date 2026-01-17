#!/usr/bin/env node

/**
 * App Store Scraper - Monitors Google Play Store for app updates and reviews
 * Tracks version changes and customer feedback
 * Saves to data/raw/apps-YYYY-MM-DD.json
 */

const gplay = require('google-play-scraper');
const fs = require('fs').promises;
const path = require('path');
const { format } = require('date-fns');

async function loadPlayers() {
  const playersPath = path.join(__dirname, '..', 'data', 'players.json');
  const players = JSON.parse(await fs.readFile(playersPath, 'utf8'));
  return players.players;
}

async function getAppInfo(appId, playerName) {
  try {
    console.log(`  Fetching ${playerName} (${appId})...`);
    
    // Get app details
    const app = await gplay.app({ appId });
    
    // Get recent reviews
    const reviews = await gplay.reviews({
      appId: appId,
      sort: gplay.sort.NEWEST,
      num: 20
    });
    
    return {
      player_name: playerName,
      app_id: appId,
      app_name: app.title,
      current_version: app.version,
      updated: app.updated,
      installs: app.installs,
      score: app.score,
      reviews_count: app.reviews,
      recent_reviews: reviews.data.map(review => ({
        text: review.text,
        rating: review.score,
        date: review.date,
        helpful: review.helpful
      })),
      last_checked: new Date().toISOString()
    };
  } catch (error) {
    console.error(`  Error fetching ${appId}:`, error.message);
    return {
      player_name: playerName,
      app_id: appId,
      error: error.message,
      last_checked: new Date().toISOString()
    };
  }
}

async function main() {
  console.log('=== NIGERIAN BANKING WAR ROOM - APP STORE SCRAPER ===');
  console.log(`Start Time: ${new Date().toISOString()}`);
  
  try {
    const players = await loadPlayers();
    
    // Filter players with app IDs
    const playersWithApps = players.filter(p => p.app_id);
    
    console.log(`\nFound ${playersWithApps.length} players with apps to monitor`);
    
    const appData = [];
    
    for (const player of playersWithApps) {
      try {
        const info = await getAppInfo(player.app_id, player.name);
        appData.push(info);
        
        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        console.error(`Failed to process ${player.name}:`, error.message);
      }
    }
    
    console.log(`\nTotal apps checked: ${appData.length}`);
    
    // Detect version changes (compare with previous day's data)
    const today = format(new Date(), 'yyyy-MM-dd');
    const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');
    const rawDir = path.join(__dirname, '..', 'data', 'raw');
    
    let previousData = null;
    try {
      const prevPath = path.join(rawDir, `apps-${yesterday}.json`);
      const prevContent = await fs.readFile(prevPath, 'utf8');
      previousData = JSON.parse(prevContent);
    } catch (error) {
      // No previous data
    }
    
    const versionChanges = [];
    if (previousData) {
      for (const currentApp of appData) {
        if (currentApp.error) continue;
        
        const prevApp = previousData.apps?.find(a => a.app_id === currentApp.app_id);
        if (prevApp && prevApp.current_version !== currentApp.current_version) {
          versionChanges.push({
            player_name: currentApp.player_name,
            app_id: currentApp.app_id,
            old_version: prevApp.current_version,
            new_version: currentApp.current_version,
            updated: currentApp.updated
          });
        }
      }
    }
    
    if (versionChanges.length > 0) {
      console.log(`\nVersion changes detected: ${versionChanges.length}`);
      versionChanges.forEach(change => {
        console.log(`  ${change.player_name}: ${change.old_version} → ${change.new_version}`);
      });
    }
    
    // Save to raw data directory
    try {
      await fs.mkdir(rawDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }
    
    const outputPath = path.join(rawDir, `apps-${today}.json`);
    const outputData = {
      timestamp: new Date().toISOString(),
      date: today,
      total_apps: appData.length,
      apps: appData,
      version_changes: versionChanges
    };
    
    await fs.writeFile(outputPath, JSON.stringify(outputData, null, 2));
    console.log(`\nSaved to: ${outputPath}`);
    console.log('App store scraping complete!');
    
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
