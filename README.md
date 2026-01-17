# 🇳🇬 Nigerian Banking War Room

> Real-time competitive intelligence platform tracking the strategic battle between traditional banks and fintechs in Nigeria.

[![War Room Status](https://github.com/YOUR_USERNAME/nigerian-banking-war-room/actions/workflows/daily-update.yml/badge.svg)](https://github.com/YOUR_USERNAME/nigerian-banking-war-room/actions)
[![Live Dashboard](https://img.shields.io/badge/LIVE-DASHBOARD-green)](https://YOUR_USERNAME.github.io/nigerian-banking-war-room/)

## 🎯 Mission

The Nigerian Banking War Room is a complete, production-ready competitive intelligence dashboard that:

- **Tracks 20 Nigerian financial institutions** (10 banks, 10 fintechs) in real-time
- **Scrapes news, social media, and app stores** daily via GitHub Actions automation
- **Uses open-source LLM** (Llama 3, Mistral, etc. via Ollama or HuggingFace) to classify strategic moves
- **Auto-updates an interactive dashboard** showing competitive battlefield
- **Detects strategic patterns** across players
- **Tracks customer migration** between competitors
- **Sends email alerts** for major moves
- **Generates downloadable PDF reports**
- **Costs $0-10/month to run**

## 🚀 Live Dashboard

Access the war room:  
👉 **https://YOUR_USERNAME.github.io/nigerian-banking-war-room/**

## 🛠️ Tech Stack

- **Frontend**: Static HTML/CSS/JavaScript with Chart.js (GitHub Pages hosting)
- **Backend**: None (serverless via GitHub Actions)
- **Data**: JSON files in repository
- **Automation**: GitHub Actions (cron jobs)
- **AI**: Open-source LLM via Ollama (local) or HuggingFace API
- **Scraping**: RSS feeds, web scraping (no expensive APIs)
- **Alerts**: Formspree free tier
- **Cost**: Free (GitHub) + $0-10/month (HuggingFace if used)

## 📊 The 20 Players

### Traditional Banks (10)
1. **GTBank** - Digital banking leader
2. **Access Bank** - Aggressive acquirer
3. **Zenith Bank** - Conservative, slow digital adoption
4. **First Bank of Nigeria** - Legacy institution
5. **UBA** - Pan-African focus
6. **Wema Bank** - Digital experiments (ALAT, voice banking)
7. **Sterling Bank** - Alternative banking
8. **Stanbic IBTC** - Premium segment
9. **Union Bank** - Turnaround mode
10. **Polaris Bank** - Government-owned

### Fintechs (10)
1. **Paystack** - Payment gateway (just got MFB license Jan 2025)
2. **Flutterwave** - Payment gateway, international
3. **OPay** - Super app, 500K+ agent network
4. **Moniepoint** - POS/agent banking leader
5. **Kuda** - Digital-only bank, zero fees
6. **PalmPay** - Digital wallet
7. **Paga** - OG fintech, mobile money
8. **Carbon** - Digital lending
9. **FairMoney** - Micro-lending
10. **Chipper Cash** - Cross-border payments

## 🏗️ Project Structure

```
nigerian-banking-war-room/
├── .github/workflows/
│   └── daily-update.yml          # GitHub Actions automation
├── config/
│   ├── sources.json              # RSS feeds, Twitter searches
│   └── llm-prompts.json         # LLM classification prompts
├── data/
│   ├── players.json              # 20 player profiles
│   ├── moves.json                # All strategic moves
│   ├── migrations.json           # Customer switching data
│   ├── patterns.json             # Strategic patterns
│   ├── metrics.json              # Daily scoreboard metrics
│   └── raw/                      # Scraped data by date
├── scripts/
│   ├── scrape-news.js            # RSS scraper
│   ├── scrape-social.js          # Twitter monitor
│   ├── scrape-apps.js            # Play Store monitor
│   ├── classify-launches.js      # LLM classification
│   ├── detect-patterns.js        # Pattern detection
│   ├── update-dashboard.js       # Generate API data
│   ├── generate-digest.js        # Daily review email
│   └── send-alerts.js            # Email alerts
├── public/                       # GitHub Pages site
│   ├── index.html                # Main dashboard
│   ├── css/
│   │   └── styles.css            # Dashboard styling
│   ├── js/
│   │   ├── main.js               # Dashboard logic
│   │   └── charts.js             # Chart.js implementations
│   └── api/                      # Static JSON endpoints
│       ├── scoreboard.json
│       └── recent-moves.json
├── package.json                   # Dependencies
├── .env.example                   # Environment variables template
├── .gitignore
└── README.md
```

## 🚀 Setup Instructions

### 1. Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/nigerian-banking-war-room.git
cd nigerian-banking-war-room
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:
- `LLM_PROVIDER`: `ollama` or `huggingface`
- `HUGGINGFACE_API_KEY`: Your HuggingFace API key (if using HuggingFace)
- `OLLAMA_URL`: `http://localhost:11434` (if using local Ollama)
- `FORMSPREE_ENDPOINT`: Your Formspree form endpoint for emails
- `ADMIN_EMAIL`: Your email for daily digests

### 4. Set Up GitHub Actions Secrets

In your GitHub repository settings, add these secrets:

- `HUGGINGFACE_API_KEY` (if using HuggingFace)
- `FORMSPREE_ENDPOINT`
- `ADMIN_EMAIL`
- `LLM_PROVIDER` (optional, defaults to `huggingface`)

### 5. Enable GitHub Pages

1. Go to repository Settings → Pages
2. Source: Deploy from `main` branch, `/public` folder
3. Save

### 6. Test Locally

```bash
# Run scraping (requires internet)
npm run scrape

# Classify with LLM (requires LLM setup)
npm run classify

# Update dashboard
npm run update-dashboard

# View dashboard locally
# Serve public/ folder with any static server
# Example: npx serve public
```

## 🔄 Daily Automation

The GitHub Actions workflow runs daily at 6 AM UTC (7 AM WAT) and:

1. **Scrapes** news, social media, and app stores
2. **Classifies** articles using LLM to detect real launches
3. **Detects patterns** (runs weekly on Sundays)
4. **Updates dashboard** with new data
5. **Generates digest** email for admin review
6. **Sends alerts** for major moves
7. **Commits changes** to repository

### Manual Trigger

You can manually trigger the workflow from GitHub Actions tab → "Daily Intelligence Update" → "Run workflow"

## 📊 Dashboard Features

### Scoreboard
- Real-time market share comparison (Banks vs Fintechs)
- Move counts and innovation velocity
- Interactive pie chart

### Recent Moves Timeline
- All strategic moves from last 30 days
- Filterable by player type, offensive/defensive
- Significance and confidence scores

### 20-Player Grid
- Click any player for detailed view
- Status indicators (offensive/defensive/aggressive)
- Recent move counts
- Search functionality

### Customer Migration Flow
- Visual representation of customer switching
- Net gainers and losers
- Migration volume estimates

### Strategic Patterns
- AI-detected competitive patterns
- Predictions for next 30-90 days
- Confidence scores

### Response Timers
- Tracks competitor response times
- Flags players with no response after 30 days
- Average response time metrics

### Innovation Velocity
- Days between moves per player
- Top innovators ranking
- Trend analysis

## 🤖 LLM Classification

The system uses open-source LLMs to classify articles:

### Auto-Approval Logic
- **High confidence (>0.85) + High significance (>7)**: Auto-approve, update dashboard, send alerts
- **Medium confidence (0.6-0.85) OR Medium significance (4-7)**: Flag for human review
- **Low confidence (<0.6) OR Low significance (<4)**: Log but ignore

### Supported LLM Providers

#### Ollama (Local, Free)
```bash
# Install Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# Pull model
ollama pull llama3

# Set in .env
LLM_PROVIDER=ollama
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3
```

#### HuggingFace Inference API (Cloud, ~$0.10/1000 requests)
1. Get API key from https://huggingface.co/settings/tokens
2. Set in `.env`:
   ```
   LLM_PROVIDER=huggingface
   HUGGINGFACE_API_KEY=your_key_here
   HUGGINGFACE_MODEL=mistralai/Mistral-7B-Instruct-v0.2
   ```

## 📧 Email Alerts

### Daily Digest (Admin)
- Auto-approved moves summary
- Items needing review
- New patterns detected
- Sent via Formspree

### Major Move Alerts (Subscribers)
- Triggered for moves with significance ≥7 and confidence ≥0.85
- Includes move details, competitive impact, evidence
- Sent to subscriber list via Formspree

### Setting Up Formspree

1. Create account at https://formspree.io
2. Create a form
3. Copy form endpoint to `.env`:
   ```
   FORMSPREE_ENDPOINT=https://formspree.io/f/YOUR_FORM_ID
   ```

## 📥 Export Features

### PDF Report
- Executive summary (1-pager)
- Full report with methodology
- Uses jsPDF library

### CSV Export
- Raw switching data
- All moves data
- Downloadable from dashboard

### JSON Export
- Complete moves dataset
- Player profiles
- Patterns data

## 🔧 Maintenance

### Daily (Automated)
- Scraping runs automatically
- Classification happens automatically
- Dashboard updates automatically

### Weekly (Automated)
- Pattern detection runs on Sundays
- Weekly summary email sent

### Manual Review (15 minutes/day)
- Review pending items in `data/moves.json` → `pending_review`
- Approve/reject medium-confidence moves
- Update player profiles if needed

### Monthly
- Review and refine LLM prompts in `config/llm-prompts.json`
- Update RSS feeds in `config/sources.json`
- Check for new players to add

## 💰 Cost Breakdown

- **GitHub**: Free (unlimited Actions minutes for public repos)
- **GitHub Pages**: Free
- **HuggingFace API**: ~$0.10 per 1000 requests (~$3-5/month)
- **Formspree**: Free tier (50 submissions/month)
- **Total**: **$0-10/month**

## 📈 Methodology

### Data Sources
- **News**: RSS feeds from TechPoint, TechNext, Nairametrics, BusinessDay, Guardian, Punch
- **Social Media**: Twitter/X via Nitter (free alternative)
- **App Stores**: Google Play Store API
- **Regulatory**: CBN circulars and announcements

### Classification Logic
1. Scrape articles mentioning any of the 20 players
2. LLM analyzes article for real launches vs PR talk
3. Extracts: player, move type, significance, competitive impact
4. Auto-approves high-confidence moves
5. Flags medium-confidence for review

### Pattern Detection
- Weekly analysis of all moves
- LLM identifies themes, response patterns, escalation
- Generates predictions for next 30-90 days
- Confidence scores for each pattern

### Limitations
- Market share estimates are approximations based on signals
- Migration data is inferred from social media and reviews
- Response times are calculated from move dates
- All analysis based on publicly available information

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test locally
5. Submit a pull request

## 📝 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

Built for competitive intelligence in Nigerian financial services. Data-driven insights for executives, VCs, and strategists.

---

**Last Updated**: January 2025  
**Status**: Production Ready  
**Maintenance**: Automated daily, 15 min/week manual review
