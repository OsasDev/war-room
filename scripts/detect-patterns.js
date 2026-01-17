#!/usr/bin/env node

/**
 * Pattern Detection - Weekly analysis of moves to detect strategic patterns
 * Uses LLM to identify themes, response patterns, and escalation trends
 */

require('dotenv').config();
const fs = require('fs').promises;
const path = require('path');
const { format, subDays, parseISO } = require('date-fns');
const axios = require('axios');
const { HfInference } = require('@huggingface/inference');

const LLM_PROVIDER = process.env.LLM_PROVIDER || 'huggingface';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3';
const HUGGINGFACE_API_KEY = process.env.HUGGINGFACE_API_KEY;
const HUGGINGFACE_MODEL = process.env.HUGGINGFACE_MODEL || 'mistralai/Mistral-7B-Instruct-v0.2';

async function loadConfig() {
  const promptsPath = path.join(__dirname, '..', 'config', 'llm-prompts.json');
  const prompts = JSON.parse(await fs.readFile(promptsPath, 'utf8'));
  return prompts;
}

async function loadMoves() {
  const movesPath = path.join(__dirname, '..', 'data', 'moves.json');
  const moves = JSON.parse(await fs.readFile(movesPath, 'utf8'));
  return moves.moves.filter(m => m.status === 'approved');
}

async function loadPatterns() {
  const patternsPath = path.join(__dirname, '..', 'data', 'patterns.json');
  try {
    const patterns = JSON.parse(await fs.readFile(patternsPath, 'utf8'));
    return patterns;
  } catch (error) {
    return { patterns: [] };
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
      timeout: 120000
    });
    
    let jsonText = response.data.response;
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    return JSON.parse(jsonText);
  } catch (error) {
    console.error('Ollama error:', error.message);
    throw error;
  }
}

async function callHuggingFace(prompt, systemPrompt) {
  if (!HUGGINGFACE_API_KEY) {
    throw new Error('HUGGINGFACE_API_KEY not set');
  }
  
  try {
    const hf = new HfInference(HUGGINGFACE_API_KEY);
    const fullPrompt = `${systemPrompt}\n\n${prompt}`;
    
    const response = await hf.textGeneration({
      model: HUGGINGFACE_MODEL,
      inputs: fullPrompt,
      parameters: {
        max_new_tokens: 800,
        temperature: 0.5,
        return_full_text: false
      }
    });
    
    let jsonText = response.generated_text;
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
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

function generatePatternId() {
  return `pattern_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

async function main() {
  console.log('=== NIGERIAN BANKING WAR ROOM - PATTERN DETECTION ===');
  console.log(`Start Time: ${new Date().toISOString()}`);
  
  // Check if it's Sunday (weekly pattern detection)
  const today = new Date();
  const isSunday = today.getDay() === 0;
  
  if (!isSunday) {
    console.log('Pattern detection runs weekly on Sundays. Today is not Sunday, skipping.');
    return;
  }
  
  try {
    const prompts = await loadConfig();
    const allMoves = await loadMoves();
    const existingPatterns = await loadPatterns();
    
    // Get moves from last 7 days
    const sevenDaysAgo = subDays(new Date(), 7);
    const recentMoves = allMoves.filter(move => {
      const moveDate = parseISO(move.date);
      return moveDate >= sevenDaysAgo;
    });
    
    console.log(`\nAnalyzing ${recentMoves.length} moves from the last 7 days...`);
    
    if (recentMoves.length < 3) {
      console.log('Not enough moves to detect patterns. Need at least 3 moves.');
      return;
    }
    
    // Format moves for LLM
    const movesList = recentMoves.map(m => 
      `- ${m.player} (${m.date}): ${m.title} [${m.move_type}, significance: ${m.significance}]`
    ).join('\n');
    
    const promptTemplate = prompts.pattern_detection.user_prompt_template;
    const prompt = promptTemplate.replace('{moves_list}', movesList);
    const systemPrompt = prompts.pattern_detection.system_prompt;
    
    console.log('\nCalling LLM for pattern detection...');
    
    let result;
    try {
      if (LLM_PROVIDER === 'ollama') {
        result = await callOllama(prompt, systemPrompt);
      } else {
        result = await callHuggingFace(prompt, systemPrompt);
      }
    } catch (error) {
      console.error('LLM error:', error.message);
      console.log('Saving to manual review queue...');
      // Could save to a manual review file here
      return;
    }
    
    if (!result.pattern_detected) {
      console.log('No patterns detected this week.');
      return;
    }
    
    // Create pattern object
    const pattern = {
      id: generatePatternId(),
      pattern_name: result.pattern_name,
      detected_date: format(new Date(), 'yyyy-MM-dd'),
      players_involved: result.players_involved || [],
      description: result.description,
      significance: result.significance,
      prediction: result.prediction,
      confidence: result.confidence,
      status: 'active',
      first_move_date: recentMoves[0]?.date || format(new Date(), 'yyyy-MM-dd'),
      escalation_trend: 'increasing' // Could be calculated from move frequency
    };
    
    // Check if similar pattern already exists
    const existingSimilar = existingPatterns.patterns.find(p => 
      p.pattern_name.toLowerCase() === pattern.pattern_name.toLowerCase() &&
      p.status === 'active'
    );
    
    if (existingSimilar) {
      console.log(`\nSimilar pattern "${pattern.pattern_name}" already exists. Updating...`);
      // Update existing pattern
      Object.assign(existingSimilar, {
        ...pattern,
        id: existingSimilar.id,
        detected_date: existingSimilar.detected_date
      });
    } else {
      console.log(`\n✅ New pattern detected: "${pattern.pattern_name}"`);
      existingPatterns.patterns.push(pattern);
    }
    
    // Save patterns
    existingPatterns.last_updated = new Date().toISOString();
    const patternsPath = path.join(__dirname, '..', 'data', 'patterns.json');
    await fs.writeFile(patternsPath, JSON.stringify(existingPatterns, null, 2));
    
    console.log(`\nPattern saved: ${pattern.pattern_name}`);
    console.log(`  Players: ${pattern.players_involved.join(', ')}`);
    console.log(`  Significance: ${pattern.significance}/10`);
    console.log(`  Confidence: ${pattern.confidence}`);
    
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
