#!/usr/bin/env node

/**
 * LLM Classification Engine - Uses open-source LLM to classify scraped data
 * Supports Ollama (local) and HuggingFace Inference API
 * Auto-approves high confidence + high significance moves
 */

require('dotenv').config();
const fs = require('fs').promises;
const path = require('path');
const { format, parseISO } = require('date-fns');
const axios = require('axios');
const { HfInference } = require('@huggingface/inference');

const LLM_PROVIDER = process.env.LLM_PROVIDER || 'huggingface';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3';
const HUGGINGFACE_API_KEY = process.env.HUGGINGFACE_API_KEY;
const HUGGINGFACE_MODEL = process.env.HUGGINGFACE_MODEL || 'mistralai/Mistral-7B-Instruct-v0.2';

const AUTO_APPROVE_CONFIDENCE = 0.85;
const AUTO_APPROVE_SIGNIFICANCE = 7;

async function loadConfig() {
  const promptsPath = path.join(__dirname, '..', 'config', 'llm-prompts.json');
  const prompts = JSON.parse(await fs.readFile(promptsPath, 'utf8'));
  return prompts;
}

async function loadPlayers() {
  const playersPath = path.join(__dirname, '..', 'data', 'players.json');
  const players = JSON.parse(await fs.readFile(playersPath, 'utf8'));
  return players.players;
}

async function loadMoves() {
  const movesPath = path.join(__dirname, '..', 'data', 'moves.json');
  try {
    const moves = JSON.parse(await fs.readFile(movesPath, 'utf8'));
    return moves;
  } catch (error) {
    return { moves: [], pending_review: [] };
  }
}

async function callOllama(prompt, systemPrompt) {
  try {
    const response = await axios.post(`${OLLAMA_URL}/api/generate`, {
      model: OLLAMA_MODEL,
      prompt: prompt,
      system: systemPrompt,
      format: 'json',
      stream: false
    }, {
      timeout: 60000
    });
    
    // Extract JSON from response
    let jsonText = response.data.response;
    
    // Remove markdown code fences if present
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    return JSON.parse(jsonText);
  } catch (error) {
    console.error('Ollama error:', error.message);
    throw error;
  }
}

async function callHuggingFace(prompt, systemPrompt) {
  if (!HUGGINGFACE_API_KEY) {
    throw new Error('HUGGINGFACE_API_KEY not set in environment variables');
  }
  
  try {
    const hf = new HfInference(HUGGINGFACE_API_KEY);
    
    const fullPrompt = `${systemPrompt}\n\n${prompt}`;
    
    const response = await hf.textGeneration({
      model: HUGGINGFACE_MODEL,
      inputs: fullPrompt,
      parameters: {
        max_new_tokens: 500,
        temperature: 0.3,
        return_full_text: false
      }
    });
    
    // Extract JSON from response
    let jsonText = response.generated_text;
    
    // Remove markdown code fences if present
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    // Try to extract JSON object if response contains other text
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonText = jsonMatch[0];
    }
    
    return JSON.parse(jsonText);
  } catch (error) {
    console.error('HuggingFace error:', error.message);
    throw error;
  }
}

async function classifyArticle(article, prompts, players) {
  const playerList = players.map(p => `${p.id} (${p.name})`).join(', ');
  
  const promptTemplate = prompts.launch_detection.user_prompt_template;
  const prompt = promptTemplate
    .replace('{title}', article.title)
    .replace('{content}', article.content || article.summary || '')
    .replace('{player_list}', playerList);
  
  const systemPrompt = prompts.launch_detection.system_prompt;
  
  try {
    let result;
    if (LLM_PROVIDER === 'ollama') {
      result = await callOllama(prompt, systemPrompt);
    } else {
      result = await callHuggingFace(prompt, systemPrompt);
    }
    
    return result;
  } catch (error) {
    console.error(`Error classifying article "${article.title}":`, error.message);
    return null;
  }
}

function generateMoveId() {
  return `move_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

async function processRawData() {
  const today = format(new Date(), 'yyyy-MM-dd');
  const rawDir = path.join(__dirname, '..', 'data', 'raw');
  
  // Load today's scraped data
  const newsPath = path.join(rawDir, `news-${today}.json`);
  const socialPath = path.join(rawDir, `social-${today}.json`);
  
  const articles = [];
  const socialPosts = [];
  
  try {
    const newsData = JSON.parse(await fs.readFile(newsPath, 'utf8'));
    articles.push(...newsData.articles || []);
  } catch (error) {
    console.log('No news data found for today');
  }
  
  try {
    const socialData = JSON.parse(await fs.readFile(socialPath, 'utf8'));
    socialPosts.push(...socialData.announcements || []);
  } catch (error) {
    console.log('No social data found for today');
  }
  
  return { articles, socialPosts };
}

async function main() {
  console.log('=== NIGERIAN BANKING WAR ROOM - LLM CLASSIFICATION ===');
  console.log(`Start Time: ${new Date().toISOString()}`);
  console.log(`LLM Provider: ${LLM_PROVIDER}`);
  
  try {
    const prompts = await loadConfig();
    const players = await loadPlayers();
    const existingMoves = await loadMoves();
    
    // Get existing move IDs to avoid duplicates
    const existingMoveIds = new Set(existingMoves.moves.map(m => m.id));
    const existingTitles = new Set(existingMoves.moves.map(m => m.title.toLowerCase()));
    
    // Process raw data
    const { articles, socialPosts } = await processRawData();
    
    console.log(`\nProcessing ${articles.length} articles and ${socialPosts.length} social posts...`);
    
    const newMoves = [];
    const pendingReview = [];
    const errors = [];
    
    // Classify articles
    for (const article of articles) {
      // Skip if already processed
      if (existingTitles.has(article.title.toLowerCase())) {
        continue;
      }
      
      console.log(`\nClassifying: ${article.title.substring(0, 60)}...`);
      
      try {
        const classification = await classifyArticle(article, prompts, players);
        
        if (!classification || !classification.is_launch) {
          console.log('  → Not a launch, skipping');
          continue;
        }
        
        // Create move object
        const move = {
          id: generateMoveId(),
          date: format(parseISO(article.published), 'yyyy-MM-dd'),
          title: article.title,
          player: classification.player,
          move_type: classification.move_type,
          significance: classification.significance,
          summary: classification.summary,
          competitive_impact: classification.competitive_impact || [],
          evidence: classification.evidence,
          confidence: classification.confidence,
          status: 'pending',
          source: article.link,
          source_type: article.source_type || 'news',
          auto_approved: false,
          reviewed_by: null,
          reviewed_at: null
        };
        
        // Auto-approve if high confidence and significance
        if (classification.confidence >= AUTO_APPROVE_CONFIDENCE && 
            classification.significance >= AUTO_APPROVE_SIGNIFICANCE) {
          move.status = 'approved';
          move.auto_approved = true;
          move.reviewed_by = 'system';
          move.reviewed_at = new Date().toISOString();
          newMoves.push(move);
          console.log(`  → ✅ Auto-approved (confidence: ${classification.confidence}, significance: ${classification.significance})`);
        } else {
          pendingReview.push(move);
          console.log(`  → ⚠️  Needs review (confidence: ${classification.confidence}, significance: ${classification.significance})`);
        }
        
        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
        
      } catch (error) {
        console.error(`  → ❌ Error: ${error.message}`);
        errors.push({ article: article.title, error: error.message });
      }
    }
    
    // Process social posts (similar logic, simplified)
    for (const post of socialPosts) {
      // Simplified classification for social posts
      // In production, could use LLM here too
      if (post.text && post.text.length > 50) {
        // Basic keyword detection
        const hasLaunchKeywords = /launch|announce|introduce|release|available|new feature/i.test(post.text);
        if (hasLaunchKeywords) {
          pendingReview.push({
            id: generateMoveId(),
            date: format(new Date(), 'yyyy-MM-dd'),
            title: post.text.substring(0, 100),
            player: post.player_id,
            move_type: 'conversation',
            significance: 5,
            summary: post.text,
            confidence: 0.6,
            status: 'pending',
            source: 'twitter',
            source_type: 'social',
            auto_approved: false
          });
        }
      }
    }
    
    // Update moves.json
    const updatedMoves = {
      moves: [...existingMoves.moves, ...newMoves],
      pending_review: [...(existingMoves.pending_review || []), ...pendingReview],
      last_updated: new Date().toISOString()
    };
    
    const movesPath = path.join(__dirname, '..', 'data', 'moves.json');
    await fs.writeFile(movesPath, JSON.stringify(updatedMoves, null, 2));
    
    console.log(`\n=== CLASSIFICATION COMPLETE ===`);
    console.log(`New moves auto-approved: ${newMoves.length}`);
    console.log(`Moves pending review: ${pendingReview.length}`);
    console.log(`Errors: ${errors.length}`);
    
    if (errors.length > 0) {
      console.log('\nErrors:');
      errors.forEach(e => console.log(`  - ${e.article}: ${e.error}`));
    }
    
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
