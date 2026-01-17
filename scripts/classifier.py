#!/usr/bin/env python3
import json
import re
from datetime import datetime
import os
from collections import Counter

class IntelligenceClassifier:
    def __init__(self):
        """Initialize classifier with rules and patterns"""
        self.load_data()
        self.setup_classification_rules()
        
    def load_data(self):
        """Load players and patterns"""
        with open('data/players.json', 'r') as f:
            self.players = json.load(f)['players']
        
        # Create quick lookup dictionaries
        self.player_names = {p['id']: p['name'] for p in self.players}
        self.name_to_id = {p['name'].lower(): p['id'] for p in self.players}
        
    def setup_classification_rules(self):
        """Setup classification rules and patterns"""
        
        # REAL LAUNCH indicators (something actually happened)
        self.launch_patterns = {
            'high_confidence': [
                r'launch(?:ed|es|ing)?\s+(?:a\s+)?(?:new\s+)?',
                r'introduc(?:ed|es|ing)\s+(?:a\s+)?(?:new\s+)?',
                r'releas(?:ed|es|ing)\s+(?:a\s+)?(?:new\s+)?',
                r'unveil(?:ed|es|ing)\s+(?:a\s+)?(?:new\s+)?',
                r'roll(?:ed|ing)?\s+out\s+(?:a\s+)?(?:new\s+)?',
                r'go(?:es)?\s+live\s+with',
                r'now\s+available',
                r'start(?:ed|s|ing)\s+(?:a\s+)?(?:new\s+)?',
                r'debut(?:ed|s)?\s+(?:a\s+)?(?:new\s+)?',
                r'began\s+(?:a\s+)?(?:new\s+)?'
            ],
            'medium_confidence': [
                r'announc(?:ed|es|ing)\s+(?:a\s+)?(?:new\s+)?',
                r'introduc(?:ed|es|ing)',
                r'unveil(?:ed|es|ing)',
                r'debut(?:ed|s)?',
                r'premier(?:ed|es|ing)'
            ]
        }
        
        # PLANNING indicators (future, not yet launched)
        self.planning_patterns = [
            r'plan(?:s|ning)?\s+to\s+launch',
            r'consider(?:s|ing)?\s+launching',
            r'explor(?:es|ing)?\s+launch',
            r'could\s+launch',
            r'might\s+launch',
            r'expected\s+to\s+launch',
            r'in\s+the\s+works',
            r'working\s+on',
            r'develop(?:s|ing)?\s+a',
            r'teas(?:ed|es|ing)',
            r'preview(?:ed|es|ing)'
        ]
        
        # Strategic move types
        self.move_types = {
            'regulatory': ['license', 'cbn', 'approval', 'regulator', 'certification', 'authorization'],
            'partnership': ['partner', 'collaborat', 'team up', 'joint', 'alliance', 'with'],
            'acquisition': ['acquire', 'acquisition', 'buy', 'purchase', 'takeover', 'merge'],
            'funding': ['raise', 'funding', 'investment', 'series', 'seed', 'round', 'backed'],
            'pricing': ['fee', 'price', 'cost', 'charges', 'free', 'zero', 'reduce'],
            'product': ['feature', 'product', 'service', 'tool', 'app', 'platform', 'wallet'],
            'expansion': ['expand', 'enter', 'launch in', 'new market', 'region'],
            'personnel': ['hire', 'appoint', 'named', 'join', 'leave', 'exit']
        }
        
    def extract_player_mentions(self, text):
        """Extract all player mentions from text"""
        text_lower = text.lower()
        mentions = []
        
        # Check for exact name matches
        for player in self.players:
            # Check full name
            if player['name'].lower() in text_lower:
                mentions.append(player['id'])
            # Check ID (like "kuda" in "kuda bank")
            elif player['id'] in text_lower:
                # Make sure it's not part of another word
                pattern = r'\b' + player['id'] + r'\b'
                if re.search(pattern, text_lower):
                    mentions.append(player['id'])
        
        return list(set(mentions))
    
    def classify_article(self, title, content, source):
        """
        Classify if article contains a real strategic move
        Returns: classification dict or None if not relevant
        """
        full_text = f"{title} {content}".lower()
        
        # Step 1: Extract player mentions
        mentions = self.extract_player_mentions(full_text)
        if not mentions:
            return None  # No relevant players mentioned
        
        # Step 2: Check for REAL launch patterns
        is_real_launch = False
        confidence = 0.5  # Start with neutral confidence
        
        # Check high confidence patterns
        for pattern in self.launch_patterns['high_confidence']:
            if re.search(pattern, full_text, re.IGNORECASE):
                is_real_launch = True
                confidence = 0.9
                break
        
        # Check medium confidence patterns (if not already high)
        if not is_real_launch:
            for pattern in self.launch_patterns['medium_confidence']:
                if re.search(pattern, full_text, re.IGNORECASE):
                    is_real_launch = True
                    confidence = 0.7
                    break
        
        # Step 3: Check for PLANNING patterns (negates launch)
        for pattern in self.planning_patterns:
            if re.search(pattern, full_text, re.IGNORECASE):
                # Planning overrides launch for same action
                if is_real_launch and confidence < 0.8:
                    is_real_launch = False
                    confidence = 0.3
                break
        
        # Step 4: Determine move type
        move_type = 'strategic'
        for type_name, keywords in self.move_types.items():
            for keyword in keywords:
                if keyword in full_text:
                    move_type = type_name
                    break
            if move_type != 'strategic':
                break
        
        # Step 5: Calculate significance score (1-10)
        significance = self.calculate_significance(full_text, mentions, move_type)
        
        # Step 6: Generate move ID
        move_id = self.generate_move_id(title, mentions)
        
        # Only return if it's a real launch with decent confidence
        if is_real_launch and confidence >= 0.6 and significance >= 4:
            return {
                'id': move_id,
                'date': datetime.now().isoformat(),
                'title': title,
                'players': mentions,
                'type': move_type,
                'significance': significance,
                'confidence': confidence,
                'source': source,
                'processed_at': datetime.now().isoformat(),
                'category': 'REAL_LAUNCH'
            }
        
        return None
    
    def calculate_significance(self, text, mentions, move_type):
        """Calculate significance score 1-10"""
        score = 5  # Base score
        
        # Factors that increase significance
        factors = {
            'first': 2,           # "first bank to..."
            'exclusive': 2,       # "exclusive partnership"
            'breakthrough': 3,    # "breakthrough feature"
            'game changer': 3,    # "game changer"
            'major': 2,           # "major announcement"
            'revolutionary': 2,   # "revolutionary"
            'license': 3,         # Banking license mentioned
            'cbn': 2,            # Central Bank mentioned
            'million': 1,         # Large numbers
            'billion': 2,
            'partnership': 1,     # Strategic partnerships
            'acquisition': 2,     # M&A activity
        }
        
        # Check for factors
        text_lower = text.lower()
        for factor, points in factors.items():
            if factor in text_lower:
                score += points
        
        # Multiple players affected
        if len(mentions) > 1:
            score += 1
        
        # Certain move types are more significant
        type_scores = {
            'regulatory': 3,
            'acquisition': 3,
            'funding': 2,
            'expansion': 2,
            'product': 1,
            'pricing': 1,
            'personnel': 1
        }
        score += type_scores.get(move_type, 0)
        
        # Cap between 1 and 10
        return max(1, min(score, 10))
    
    def generate_move_id(self, title, mentions):
        """Generate unique move ID"""
        timestamp = datetime.now().strftime('%Y%m%d%H%M')
        player_code = ''.join([p[:2] for p in mentions[:2]]) if mentions else 'xx'
        title_hash = abs(hash(title[:20])) % 10000
        return f"move_{timestamp}_{player_code}_{title_hash:04d}"
    
    def detect_patterns(self, moves):
        """Detect strategic patterns across moves"""
        patterns = []
        
        # Group moves by type and time
        recent_moves = [m for m in moves if self.is_recent(m['date'])]
        
        # Check for license rush pattern
        license_moves = [m for m in recent_moves if m['type'] == 'regulatory']
        if len(license_moves) >= 2:
            patterns.append({
                'id': 'pattern_license_rush',
                'name': 'The Banking License Rush',
                'description': 'Multiple fintechs acquiring banking licenses to bypass partner restrictions.',
                'confidence': 0.85,
                'evidence': [m['title'] for m in license_moves[:3]],
                'detected_at': datetime.now().isoformat()
            })
        
        # Check for fee war pattern
        pricing_moves = [m for m in recent_moves if m['type'] == 'pricing']
        if len(pricing_moves) >= 3:
            patterns.append({
                'id': 'pattern_fee_war',
                'name': 'Fee War Escalation',
                'description': 'Systematic reduction of transaction fees to retain customers.',
                'confidence': 0.75,
                'evidence': [m['title'] for m in pricing_moves[:3]],
                'detected_at': datetime.now().isoformat()
            })
        
        # Check for copycat behavior
        move_titles = [m['title'].lower() for m in recent_moves]
        for i, move1 in enumerate(recent_moves):
            for move2 in recent_moves[i+1:]:
                if self.are_moves_similar(move1, move2):
                    patterns.append({
                        'id': f'pattern_copycat_{move1["id"]}_{move2["id"]}',
                        'name': 'Copycat Strategic Move',
                        'description': f'{self.player_names.get(move2["players"][0], "Competitor")} copied {self.player_names.get(move1["players"][0], "Player")}\'s move within 30 days.',
                        'confidence': 0.7,
                        'evidence': [move1['title'], move2['title']],
                        'detected_at': datetime.now().isoformat()
                    })
        
        return patterns
    
    def are_moves_similar(self, move1, move2):
        """Check if two moves are similar (copycat behavior)"""
        # Same type
        if move1['type'] != move2['type']:
            return False
        
        # Different players
        if set(move1['players']) == set(move2['players']):
            return False
        
        # Within 30 days
        date1 = datetime.fromisoformat(move1['date'].replace('Z', '+00:00'))
        date2 = datetime.fromisoformat(move2['date'].replace('Z', '+00:00'))
        days_diff = abs((date2 - date1).days)
        
        return days_diff <= 30
    
    def is_recent(self, date_string, days=90):
        """Check if move is recent"""
        try:
            move_date = datetime.fromisoformat(date_string.replace('Z', '+00:00'))
            days_diff = (datetime.now() - move_date).days
            return days_diff <= days
        except:
            return True

def main():
    print("=== WAR ROOM INTELLIGENCE CLASSIFIER ===")
    print(f"Start Time: {datetime.now().isoformat()}")
    
    # Initialize classifier
    classifier = IntelligenceClassifier()
    
    # Load raw articles
    try:
        with open('data/raw_articles.json', 'r') as f:
            raw_data = json.load(f)
    except FileNotFoundError:
        print("ERROR: No raw articles found. Run scraper.py first.")
        return
    
    # Process each article
    strategic_moves = []
    print(f"\nProcessing {len(raw_data['articles'])} articles...")
    
    for article in raw_data['articles']:
        classification = classifier.classify_article(
            article['title'],
            article.get('content', article.get('summary', '')),
            article['source']
        )
        
        if classification:
            strategic_moves.append(classification)
            print(f"  ✓ Strategic move detected: {classification['title'][:60]}...")
    
    print(f"\nTotal strategic moves detected: {len(strategic_moves)}")
    
    # Load existing moves and combine
    try:
        with open('data/moves.json', 'r') as f:
            existing_data = json.load(f)
    except FileNotFoundError:
        existing_data = {'moves': []}
    
    # Add new moves (avoid duplicates)
    existing_ids = {m['id'] for m in existing_data.get('moves', []) if 'id' in m}
    new_moves = [m for m in strategic_moves if m['id'] not in existing_ids]
    
    if new_moves:
        # Add to beginning (newest first)
        all_moves = new_moves + existing_data.get('moves', [])
        
        # Keep only last 100 moves
        all_moves = all_moves[:100]
        
        # Update moves file
        existing_data['moves'] = all_moves
        existing_data['last_updated'] = datetime.now().isoformat()
        
        with open('data/moves.json', 'w') as f:
            json.dump(existing_data, f, indent=2)
        
        print(f"\nAdded {len(new_moves)} new strategic moves")
        
        # Detect patterns
        patterns = classifier.detect_patterns(all_moves)
        if patterns:
            patterns_data = {
                'patterns': patterns,
                'detected_at': datetime.now().isoformat()
            }
            with open('data/patterns.json', 'w') as f:
                json.dump(patterns_data, f, indent=2)
            print(f"Detected {len(patterns)} strategic patterns")
    
    else:
        print("\nNo new strategic moves detected")
    
    # Update metrics
    update_metrics(all_moves if new_moves else existing_data.get('moves', []))
    
    print(f"\nClassification complete at: {datetime.now().isoformat()}")

def update_metrics(moves):
    """Update dashboard metrics"""
    # Calculate basic metrics
    recent_moves = [m for m in moves if datetime.fromisoformat(m['date'].replace('Z', '+00:00')) > datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)]
    
    metrics = {
        'last_updated': datetime.now().isoformat(),
        'total_moves_tracked': len(moves),
        'moves_today': len(recent_moves),
        'average_significance': round(sum(m.get('significance', 5) for m in moves) / max(1, len(moves)), 1),
        'move_types': Counter(m.get('type', 'unknown') for m in moves),
        'top_players': Counter(player for m in moves for player in m.get('players', []))
    }
    
    with open('data/metrics.json', 'w') as f:
        json.dump(metrics, f, indent=2)
    
    print(f"Metrics updated: {len(recent_moves)} moves today")

if __name__ == "__main__":
    main()