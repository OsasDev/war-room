#!/usr/bin/env node

/**
 * Social Media Scraper - Monitors Twitter/X for banking/fintech announcements
 * Uses Nitter (free Twitter frontend) or similar method
 * Saves to data/raw/social-YYYY-MM-DD.json
 */

const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');
const { format } = require('date-fns');

// Using Nitter instances (free, no API key needed)
const NITTER_INSTANCES = [
  'https://nitter.net',
  'https://nitter.it',
  'https://nitter.pussthecat.org'
];

async function loadConfig() {
  const configPath = path.join(__dirname, '..', 'config', 'sources.json');
  const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
  return config;
}

async function loadPlayers() {
  const playersPath = path.join(__dirname, '..', 'data', 'players.json');
  const players = JSON.parse(await fs.readFile(playersPath, 'utf8'));
  return players.players;
}

async function searchNitter(query, instance) {
  try {
    // Nitter search endpoint
    const searchUrl = `${instance}/search?f=tweets&q=${encodeURIComponent(query)}`;
    const response = await axios.get(searchUrl, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    // Parse HTML response (simplified - in production, use cheerio)
    const html = response.data;
    const tweets = [];
    
    // Extract tweet data from HTML (simplified extraction)
    // In production, use cheerio to properly parse
    const tweetMatches = html.match(/<div class="tweet-content[^"]*">([^<]+)<\/div>/g) || [];
    
    for (const match of tweetMatches.slice(0, 10)) {
      const textMatch = match.match(/>([^<]+)</);
      if (textMatch) {
        tweets.push({
          text: textMatch[1].trim(),
          source: 'twitter',
          timestamp: new Date().toISOString()
        });
      }
    }
    
    return tweets;
  } catch (error) {
    console.error(`Error searching Nitter (${instance}):`, error.message);
    return [];
  }
}

async function searchTwitterAlternative(query) {
  // Alternative: Use Twitter's public search (no auth, limited)
  // Or use RSS feeds from Twitter search (if available)
  // For now, return empty array - can be enhanced later
  return [];
}

async function main() {
  console.log('=== NIGERIAN BANKING WAR ROOM - SOCIAL MEDIA SCRAPER ===');
  console.log(`Start Time: ${new Date().toISOString()}`);
  
  try {
    const config = await loadConfig();
    const players = await loadPlayers();
    
    const allPosts = [];
    
    // Search for each player's Twitter queries
    for (const searchConfig of config.twitter_searches) {
      const player = players.find(p => p.id === searchConfig.player_id);
      if (!player) continue;
      
      console.log(`\nSearching for ${player.name}...`);
      
      for (const query of searchConfig.queries) {
        console.log(`  Query: ${query}`);
        
        // Try Nitter instances
        let tweets = [];
        for (const instance of NITTER_INSTANCES) {
          try {
            tweets = await searchNitter(query, instance);
            if (tweets.length > 0) break;
          } catch (error) {
            continue;
          }
        }
        
        // If Nitter fails, try alternative
        if (tweets.length === 0) {
          tweets = await searchTwitterAlternative(query);
        }
        
        // Tag tweets with player
        for (const tweet of tweets) {
          tweet.player_id = searchConfig.player_id;
          tweet.player_name = player.name;
          tweet.search_query = query;
        }
        
        allPosts.push(...tweets);
        
        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    console.log(`\nTotal social posts collected: ${allPosts.length}`);
    
    // Filter for announcements (keywords that suggest launches)
    const announcementKeywords = [
      'launch', 'announce', 'introduce', 'release', 'available', 'new feature',
      'partnership', 'acquire', 'license', 'granted', 'now live', 'goes live'
    ];
    
    const relevantPosts = allPosts.filter(post => {
      const textLower = post.text.toLowerCase();
      return announcementKeywords.some(keyword => textLower.includes(keyword));
    });
    
    console.log(`Relevant announcement posts: ${relevantPosts.length}`);
    
    // Save to raw data directory
    const today = format(new Date(), 'yyyy-MM-dd');
    const rawDir = path.join(__dirname, '..', 'data', 'raw');
    
    try {
      await fs.mkdir(rawDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }
    
    const outputPath = path.join(rawDir, `social-${today}.json`);
    const outputData = {
      timestamp: new Date().toISOString(),
      date: today,
      total_posts: allPosts.length,
      relevant_posts: relevantPosts.length,
      posts: allPosts,
      announcements: relevantPosts
    };
    
    await fs.writeFile(outputPath, JSON.stringify(outputData, null, 2));
    console.log(`\nSaved to: ${outputPath}`);
    console.log('Social media scraping complete!');
    
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
