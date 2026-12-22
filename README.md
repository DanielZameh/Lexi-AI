# LexiChain AI

A prototype that reviews Solidity contracts for security and regulatory risk, outlines asset tokenization and drafts agreements.

![Contract audit with sample output](docs/screenshot.png)

## Features

- **Contract audit:** risk score, findings and suggested fixes
- **Asset tokenization:** structure, filings and contract features to research
- **Agreement draft:** first draft from a short form
- Clearly marked sample output when no API key is set

## Stack

React 19, TypeScript, Vite and Tailwind CSS in front of an Express API that calls Gemini.

## Limits

AI output can be wrong. This is not legal advice or a substitute for a professional audit.

## Run it

```bash
npm install
cp .env.example .env   # optional: add your GEMINI_API_KEY
npm run dev
```

Then open <http://localhost:3000>. For production, use `npm run build` and `npm start`.
