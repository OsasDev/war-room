#!/usr/bin/env node

/**
 * News Scraper - Fetches articles from RSS feeds and filters for relevant banking/fintech news
 * Saves to data/raw/news-YYYY-MM-DD.json
 */

const Parser = require('rss-parser');
const fs = require('fs').promises;
const path = require('path');
const { format } = require('date-fns');

const parser = new Parser({
  timeout: 10000,
  customFields: {
    item: ['content:encoded', 'media:content']
  }
});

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

function extractPlayerMentions(text, players) {
  const textLower = text.toLowerCase();
  const mentioned = new Set();
  
  for (const player of players) {
    const playerNameLower = player.name.toLowerCase();
    const playerIdLower = player.id.toLowerCase();
    
    // Check full name
    if (textLower.includes(playerNameLower)) {
      mentioned.add(player.id);
    }
    // Check ID
    if (textLower.includes(playerIdLower)) {
      mentioned.add(player.id);
    }
    // Check common variations
    if (player.id === 'gtb' && (textLower.includes('gt bank') || textLower.includes('guaranty trust'))) {
      mentioned.add(player.id);
    }
    if (player.id === 'firstbank' && textLower.includes('first bank')) {
      mentioned.add(player.id);
    }
  }
  
  return Array.from(mentioned);
}

async function fetchRSSFeed(feedConfig) {
  try {
    console.log(`Fetching from ${feedConfig.name}...`);
    const feed = await parser.parseURL(feedConfig.url);
    
    const articles = feed.items.slice(0, 20).map(item => ({
      title: item.title || '',
      link: item.link || '',
      published: item.pubDate || item.isoDate || new Date().toISOString(),
      summary: item.contentSnippet || item.summary || '',
      content: item['content:encoded'] || item.content || item.summary || '',
      source: feedConfig.name,
      source_type: feedConfig.type || 'news'
    }));
    
    console.log(`  Found ${articles.length} articles from ${feedConfig.name}`);
    return articles;
  } catch (error) {
    console.error(`Error fetching ${feedConfig.name}:`, error.message);
    return [];
  }
}

async function main() {
  console.log('=== NIGERIAN BANKING WAR ROOM - NEWS SCRAPER ===');
  console.log(`Start Time: ${new Date().toISOString()}`);
  
  try {
    const config = await loadConfig();
    const players = await loadPlayers();
    
    // Fetch all RSS feeds
    const allArticles = [];
    for (const feed of config.rss_feeds) {
      const articles = await fetchRSSFeed(feed);
      allArticles.push(...articles);
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log(`\nTotal articles collected: ${allArticles.length}`);
    
    // Filter for relevant articles (mention at least one player)
    const relevantArticles = [];
    for (const article of allArticles) {
      const textToCheck = `${article.title} ${article.summary} ${article.content}`;
      const mentionedPlayers = extractPlayerMentions(textToCheck, players);
      
      if (mentionedPlayers.length > 0) {
        article.mentioned_players = mentionedPlayers;
        relevantArticles.push(article);
      }
    }
    
    console.log(`Relevant articles with player mentions: ${relevantArticles.length}`);
    
    // Save to raw data directory
    const today = format(new Date(), 'yyyy-MM-dd');
    const rawDir = path.join(__dirname, '..', 'data', 'raw');
    
    // Ensure raw directory exists
    try {
      await fs.mkdir(rawDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }
    
    const outputPath = path.join(rawDir, `news-${today}.json`);
    const outputData = {
      timestamp: new Date().toISOString(),
      date: today,
      total_articles: allArticles.length,
      relevant_articles: relevantArticles.length,
      articles: relevantArticles
    };
    
    await fs.writeFile(outputPath, JSON.stringify(outputData, null, 2));
    console.log(`\nSaved to: ${outputPath}`);
    console.log('News scraping complete!');
    
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
