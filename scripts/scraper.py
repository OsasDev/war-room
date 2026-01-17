#!/usr/bin/env python3
import feedparser
import json
import requests
from datetime import datetime
from bs4 import BeautifulSoup
import re

def fetch_rss_feeds():
    """Fetch latest articles from all RSS feeds"""
    sources = [
        {"name": "TechPoint", "url": "https://techpoint.africa/feed/"},
        {"name": "Nairametrics", "url": "https://nairametrics.com/feed/"},
        {"name": "TechNext", "url": "https://technext.ng/feed/"},
        {"name": "TechCabal", "url": "https://techcabal.com/feed/"}
    ]
    
    articles = []
    
    for source in sources:
        try:
            print(f"Fetching from {source['name']}...")
            feed = feedparser.parse(source['url'])
            
            for entry in feed.entries[:15]:  # Last 15 articles per source
                article = {
                    "title": entry.title,
                    "link": entry.link,
                    "published": entry.get("published", datetime.now().isoformat()),
                    "summary": entry.get("summary", ""),
                    "source": source['name'],
                    "content": ""
                }
                
                # Try to get full content
                try:
                    response = requests.get(entry.link, timeout=10)
                    soup = BeautifulSoup(response.content, 'html.parser')
                    
                    # Remove scripts and styles
                    for script in soup(["script", "style", "header", "footer", "nav"]):
                        script.decompose()
                    
                    # Get main content
                    main_content = soup.find("article") or soup.find("main") or soup.body
                    if main_content:
                        article["content"] = main_content.get_text()[:1000]
                        
                except Exception as e:
                    print(f"  Could not fetch full content: {e}")
                
                articles.append(article)
                print(f"  Found: {entry.title[:50]}...")
                
        except Exception as e:
            print(f"Error fetching {source['name']}: {e}")
            continue
    
    print(f"\nTotal articles collected: {len(articles)}")
    return articles

def extract_players_from_text(text, players_data):
    """Extract player mentions from text"""
    text_lower = text.lower()
    mentioned = set()
    
    for player in players_data['players']:
        player_name_lower = player['name'].lower()
        
        # Check full name
        if player_name_lower in text_lower:
            mentioned.add(player['id'])
        # Check common abbreviations
        elif f" {player['id']} " in f" {text_lower} ":
            mentioned.add(player['id'])
        # Check for bank-specific patterns
        elif 'bank' in player['type'] and player['id'] in text_lower:
            mentioned.add(player['id'])
    
    return list(mentioned)

def main():
    print("=== NIGERIAN BANKING WAR ROOM - INTELLIGENCE GATHERING ===")
    print(f"Start Time: {datetime.now().isoformat()}")
    
    # Load existing data
    with open('data/players.json', 'r') as f:
        players = json.load(f)
    
    with open('data/moves.json', 'r') as f:
        existing_moves = json.load(f)
    
    # Fetch new articles
    articles = fetch_rss_feeds()
    
    # Process articles for player mentions
    relevant_articles = []
    for article in articles:
        text_to_check = article['title'] + ' ' + article['summary'] + ' ' + article['content']
        mentioned_players = extract_players_from_text(text_to_check, players)
        
        if mentioned_players:
            article['mentioned_players'] = mentioned_players
            relevant_articles.append(article)
    
    print(f"\nRelevant articles with player mentions: {len(relevant_articles)}")
    
    # Save raw data for classification
    raw_data = {
        "timestamp": datetime.now().isoformat(),
        "articles": relevant_articles,
        "total_processed": len(articles)
    }
    
    with open('data/raw_articles.json', 'w') as f:
        json.dump(raw_data, f, indent=2)
    
    print(f"Raw data saved to data/raw_articles.json")
    print("Intelligence gathering complete!")

if __name__ == "__main__":
    main()