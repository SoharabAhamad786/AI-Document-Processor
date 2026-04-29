# AI Document Processor — Hackathon Demo

An AI-powered document/email processor built with React + Claude API.
Automatically extracts, categorizes, and routes any unstructured input.

## Features
- Category detection (Invoice, Support, Legal, HR, Sales, etc.)
- Priority scoring (High / Medium / Low)
- Entity extraction (people, orgs, amounts, dates, emails)
- Smart routing recommendations
- File upload (.txt) support
- Processing history

## Setup (5 minutes)

### 1. Install dependencies
```bash
npm install
```

### 2. Add your Anthropic API key
Open `src/App.js` and replace line 12:
```js
const ANTHROPIC_API_KEY = 'YOUR_ANTHROPIC_API_KEY';
```
with your actual key from https://console.anthropic.com

### 3. Start the app
```bash
npm start
```
The app opens at http://localhost:3000

## Project Structure
```
src/
  App.js      — Main application logic + UI
  App.css     — All styles
  index.js    — React entry point
public/
  index.html  — HTML shell
```

## Tech Stack
- React 18
- Claude claude-sonnet-4-20250514 (via Anthropic API)
- Lucide React (icons)
- Google Fonts (Syne + DM Sans + DM Mono)

## Demo Tips (for judges)
1. Use the sample buttons to load pre-filled examples
2. Show the live analysis panel updating in real-time
3. Demonstrate all 3 sample types (Invoice, Support, Sales)
4. Show the History tab to demonstrate batch processing
5. Copy JSON output to show API integration potential
