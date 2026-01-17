# Quick Setup Guide

## Prerequisites

- Node.js 18+ installed
- GitHub account
- (Optional) HuggingFace API key or Ollama installed locally

## Step-by-Step Setup

### 1. Clone and Install

```bash
git clone https://github.com/YOUR_USERNAME/nigerian-banking-war-room.git
cd nigerian-banking-war-room
npm install
```

### 2. Configure Environment

Create a `.env` file in the root directory:

```env
# LLM Configuration
LLM_PROVIDER=huggingface
HUGGINGFACE_API_KEY=your_key_here
HUGGINGFACE_MODEL=mistralai/Mistral-7B-Instruct-v0.2

# OR for Ollama (local)
# LLM_PROVIDER=ollama
# OLLAMA_URL=http://localhost:11434
# OLLAMA_MODEL=llama3

# Email Configuration
FORMSPREE_ENDPOINT=https://formspree.io/f/YOUR_FORM_ID
ADMIN_EMAIL=your-email@example.com

# Alert Thresholds
ALERT_THRESHOLD_SIGNIFICANCE=7
ALERT_THRESHOLD_CONFIDENCE=0.85
```

### 3. Set GitHub Secrets

Go to your repository → Settings → Secrets and variables → Actions

Add these secrets:
- `HUGGINGFACE_API_KEY` (if using HuggingFace)
- `FORMSPREE_ENDPOINT`
- `ADMIN_EMAIL`
- `LLM_PROVIDER` (optional)

### 4. Enable GitHub Pages

1. Go to Settings → Pages
2. Source: Deploy from `main` branch
3. Folder: `/public`
4. Save

### 5. Test Locally

```bash
# Test scraping (requires internet)
npm run scrape

# Test classification (requires LLM setup)
npm run classify

# Update dashboard
npm run update-dashboard

# View dashboard
npx serve public
# Then open http://localhost:3000
```

### 6. First Run

The GitHub Actions workflow will run automatically at 6 AM UTC daily. You can also trigger it manually:

1. Go to Actions tab
2. Select "Daily Intelligence Update"
3. Click "Run workflow"

## Troubleshooting

### LLM Not Working

**HuggingFace:**
- Check API key is correct
- Verify model name is valid
- Check API quota/limits

**Ollama:**
- Ensure Ollama is running: `ollama serve`
- Verify model is pulled: `ollama list`
- Check OLLAMA_URL in .env

### Scraping Fails

- Check internet connection
- Verify RSS feeds are accessible
- Some feeds may be rate-limited

### Dashboard Not Updating

- Check GitHub Actions logs
- Verify `public/api/` files are being generated
- Ensure GitHub Pages is enabled

### Email Not Sending

- Verify Formspree endpoint is correct
- Check Formspree account limits
- Review GitHub Actions logs for errors

## Next Steps

1. Review `data/moves.json` for pending items
2. Customize `config/llm-prompts.json` if needed
3. Add more RSS feeds in `config/sources.json`
4. Monitor GitHub Actions for daily runs

## Support

For issues, check:
- GitHub Actions logs
- Browser console for dashboard errors
- Node.js console for script errors
