#!/usr/bin/env node

/**
 * Daily Digest Generator - Creates daily review email for admin
 * Summarizes auto-approved moves, items needing review, and pattern updates
 */

const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');
const { format, subDays, parseISO } = require('date-fns');

require('dotenv').config();

const FORMSPREE_ENDPOINT = process.env.FORMSPREE_ENDPOINT;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;

async function loadMoves() {
  const movesPath = path.join(__dirname, '..', 'data', 'moves.json');
  const moves = JSON.parse(await fs.readFile(movesPath, 'utf8'));
  return moves;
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

function generateDigestHTML(moves, patterns) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
  
  // Get moves from last 24 hours
  const recentMoves = moves.moves.filter(m => m.date === today || m.date === yesterday);
  const autoApproved = recentMoves.filter(m => m.auto_approved);
  const pendingReview = moves.pending_review || [];
  
  // Get new patterns
  const newPatterns = patterns.filter(p => {
    const patternDate = parseISO(p.detected_date);
    return patternDate >= subDays(new Date(), 7);
  });
  
  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .header { background: #1a1a2e; color: white; padding: 20px; }
        .content { padding: 20px; }
        .section { margin: 20px 0; padding: 15px; background: #f5f5f5; border-radius: 5px; }
        .move { margin: 10px 0; padding: 10px; background: white; border-left: 4px solid #4CAF50; }
        .pending { border-left-color: #ff9800; }
        .pattern { margin: 10px 0; padding: 15px; background: white; border-left: 4px solid #2196F3; }
        .stats { display: flex; gap: 20px; margin: 20px 0; }
        .stat-box { flex: 1; padding: 15px; background: white; border-radius: 5px; text-align: center; }
        .stat-number { font-size: 2em; font-weight: bold; color: #1a1a2e; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>🇳🇬 Nigerian Banking War Room - Daily Digest</h1>
        <p>${format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
      </div>
      
      <div class="content">
        <div class="stats">
          <div class="stat-box">
            <div class="stat-number">${autoApproved.length}</div>
            <div>Auto-Approved Moves</div>
          </div>
          <div class="stat-box">
            <div class="stat-number">${pendingReview.length}</div>
            <div>Needs Review</div>
          </div>
          <div class="stat-box">
            <div class="stat-number">${newPatterns.length}</div>
            <div>New Patterns</div>
          </div>
        </div>
        
        <div class="section">
          <h2>✅ Auto-Approved Moves (${autoApproved.length})</h2>
          ${autoApproved.length > 0 ? autoApproved.map(move => `
            <div class="move">
              <strong>${move.title}</strong><br>
              <small>${move.player} • ${move.date} • Significance: ${move.significance}/10 • Confidence: ${(move.confidence * 100).toFixed(0)}%</small><br>
              ${move.summary}
            </div>
          `).join('') : '<p>No auto-approved moves today.</p>'}
        </div>
        
        <div class="section">
          <h2>⚠️ Items Needing Review (${pendingReview.length})</h2>
          ${pendingReview.length > 0 ? pendingReview.map(move => `
            <div class="move pending">
              <strong>${move.title}</strong><br>
              <small>${move.player} • ${move.date} • Significance: ${move.significance}/10 • Confidence: ${(move.confidence * 100).toFixed(0)}%</small><br>
              ${move.summary || move.title}
            </div>
          `).join('') : '<p>No items pending review.</p>'}
        </div>
        
        ${newPatterns.length > 0 ? `
        <div class="section">
          <h2>🔍 New Strategic Patterns (${newPatterns.length})</h2>
          ${newPatterns.map(pattern => `
            <div class="pattern">
              <strong>${pattern.pattern_name}</strong><br>
              <small>Detected: ${pattern.detected_date} • Significance: ${pattern.significance}/10 • Confidence: ${(pattern.confidence * 100).toFixed(0)}%</small><br>
              <p>${pattern.description}</p>
              <p><strong>Prediction:</strong> ${pattern.prediction}</p>
              <p><strong>Players:</strong> ${pattern.players_involved.join(', ')}</p>
            </div>
          `).join('')}
        </div>
        ` : ''}
        
        <div class="section">
          <p><small>This is an automated digest from the Nigerian Banking War Room. Review items at: https://github.com/YOUR_USERNAME/nigerian-banking-war-room</small></p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  return html;
}

async function sendEmail(subject, html) {
  if (!FORMSPREE_ENDPOINT) {
    console.log('FORMSPREE_ENDPOINT not set. Email would be sent to:', ADMIN_EMAIL);
    console.log('Subject:', subject);
    console.log('HTML length:', html.length);
    return;
  }
  
  try {
    await axios.post(FORMSPREE_ENDPOINT, {
      _to: ADMIN_EMAIL,
      _subject: subject,
      _html: html,
      _format: 'html'
    });
    console.log('✅ Digest email sent successfully');
  } catch (error) {
    console.error('Error sending email:', error.message);
  }
}

async function main() {
  console.log('=== NIGERIAN BANKING WAR ROOM - DAILY DIGEST ===');
  console.log(`Start Time: ${new Date().toISOString()}`);
  
  try {
    const moves = await loadMoves();
    const patterns = await loadPatterns();
    
    const html = generateDigestHTML(moves, patterns);
    const subject = `War Room Digest - ${format(new Date(), 'MMM d, yyyy')}`;
    
    await sendEmail(subject, html);
    
    // Also save to file for manual review
    const digestPath = path.join(__dirname, '..', 'data', 'raw', `digest-${format(new Date(), 'yyyy-MM-dd')}.html`);
    const digestDir = path.dirname(digestPath);
    await fs.mkdir(digestDir, { recursive: true });
    await fs.writeFile(digestPath, html);
    
    console.log(`\n✅ Digest generated and saved to: ${digestPath}`);
    
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
