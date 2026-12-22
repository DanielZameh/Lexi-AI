import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "10mb" }));

// Helper to get Gemini client lazily
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "lexichain-ai",
      },
    },
  });
}

// 1. Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// 2. Audit Smart Contract & Legal Risk Endpoint
app.post("/api/audit-contract", async (req, res) => {
  try {
    const { code, language = "solidity", protocolType = "DeFi / RWA", frameworks = ["SEC Howey Test", "EU MiCA", "OFAC Sanctions"] } = req.body;

    if (!code || typeof code !== "string" || code.trim().length === 0) {
      return res.status(400).json({ error: "Code content is required" });
    }

    const ai = getGeminiClient();

    if (!ai) {
      // Fallback realistic response if API key is pending
      return res.json({
        demo: true,
        riskScore: 68,
        legalRiskCategory: "High",
        executiveSummary: "Analysis identified critical centralization vectors in admin key privilege management, uncapped token minting, and potential SEC Howey Test classification risks due to expectation of profits derived from managerial efforts. Immediate remediation recommended prior to mainnet launch.",
        regulatoryAnalysis: {
          howeyTest: "HIGH RISK. The contract contains administrative fee routing to a centralized multisig and staking rewards that create an expectation of profit derived from managerial team efforts.",
          miCA: "MEDIUM RISK. Requires whitepaper publication under Article 4 and strict AML/KYC transfer restrictions for CASP (Crypto-Asset Service Provider) compliance.",
          ofacSanctions: "HIGH RISK. Missing sanction list blacklist verification hook in transfer/transferFrom routines (Tornado Cash / OFAC compliance risk).",
          gdpr: "LOW RISK. Minimal on-chain personally identifiable information (PII) detected."
        },
        vulnerabilities: [
          {
            id: "VULN-001",
            title: "Unrestricted Owner Minting Vector (Howey Test Security Risk)",
            severity: "Critical",
            category: "Legal & Regulatory",
            lineRange: "Lines 14-22",
            description: "The owner can mint arbitrary tokens without supply caps or timelocks. This grants unilateral control, causing token distribution to fail the decentralized prong of regulatory tests.",
            legalImplication: "Creates strong presumption of managerial reliance under US SEC vs. Wahi precedent.",
            remediationCode: "require(totalSupply() + amount <= MAX_SUPPLY, 'Cap exceeded');\nrequire(hasRole(MINTER_ROLE, msg.sender), 'Unauthorized');"
          },
          {
            id: "VULN-002",
            title: "Missing OFAC Sanction Address Blacklist Check",
            severity: "High",
            category: "Compliance",
            lineRange: "Lines 45-58",
            description: "Transfer function permits un-screened transactions to sanctioned wallet addresses.",
            legalImplication: "Exposes protocol operators to strict liability under US Treasury OFAC rules.",
            remediationCode: "require(!isSanctioned[sender] && !isSanctioned[recipient], 'Address is blacklisted by OFAC');"
          },
          {
            id: "VULN-003",
            title: "Unprotected Reentrancy in Yield Distribution",
            severity: "High",
            category: "Smart Contract Security",
            lineRange: "Lines 88-102",
            description: "State changes occur after external call to msg.sender in reward distribution routine.",
            legalImplication: "Potential protocol insolvency leading to breach of fiduciary duty and user loss claims.",
            remediationCode: "nonReentrant modifier added; state update moved prior to low-level transfer."
          }
        ]
      });
    }

    const prompt = `You are a world-class Web3 Legal & Smart Contract Audit Expert for the Blockchain Legal Institute (BLI).
Analyze the following code snippet written in ${language} for a ${protocolType} protocol.
Evaluate compliance with: ${frameworks.join(", ")}.

Code:
\`\`\`${language}
${code}
\`\`\`

Return a strictly valid JSON object adhering to this JSON schema:
{
  "riskScore": number (0-100, where 100 is severe risk),
  "legalRiskCategory": "Low" | "Medium" | "High" | "Critical",
  "executiveSummary": string,
  "regulatoryAnalysis": {
    "howeyTest": string,
    "miCA": string,
    "ofacSanctions": string,
    "gdpr": string
  },
  "vulnerabilities": [
    {
      "id": string,
      "title": string,
      "severity": "Low" | "Medium" | "High" | "Critical",
      "category": "Legal & Regulatory" | "Smart Contract Security" | "Compliance",
      "lineRange": string,
      "description": string,
      "legalImplication": string,
      "remediationCode": string
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const parsedText = response.text || "{}";
    const result = JSON.parse(parsedText);
    return res.json(result);
  } catch (err: any) {
    console.error("Audit error:", err);
    return res.status(500).json({ error: err?.message || "Internal audit error" });
  }
});

// 3. RWA (Real World Asset) Tokenization Structuring API
app.post("/api/analyze-rwa", async (req, res) => {
  try {
    const { assetType, jurisdiction, targetInvestors, tokenStandard, assetValuation } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.json({
        demo: true,
        recommendedStructure: "Delaware SPV LLC + Cayman Exempted Co (Offshore Token Issuer)",
        regulatoryFilings: [
          "US SEC Form D (Rule 506c Accredited Offering)",
          "EU MiCA Title IV Asset-Referenced Token (ART) Notification",
          "FinCEN MSB Registration & Travel Rule AML Integration"
        ],
        smartContractFeatures: [
          "ERC-3643 Identity Registry (ONCHAINID integration)",
          "Automated Transfer Restrictions based on Investor Jurisdiction & Accreditation status",
          "Forced Transfer / Clawback admin function for legal court order execution",
          "Dynamic Lockup & Dividend distribution module"
        ],
        requiredDocs: [
          "Private Placement Memorandum (PPM)",
          "Subscription Agreement & Investor Questionnaire",
          "Custody & Real-World Title Escrow Agreement",
          "Smart Contract Audit & Regulatory Legal Opinion Letter"
        ],
        complianceScore: 92,
        aiGuidance: `For tokenizing ${assetType} valued at $${assetValuation || '1,000,000'} in ${jurisdiction}, a dual-entity structure isolates asset liability while enabling token liquidity for ${targetInvestors} investors via ${tokenStandard}. Ensure ONCHAINID whitelist integration.`
      });
    }

    const prompt = `As a senior RWA (Real World Asset) Tokenization Lawyer and Blockchain Engineer:
Provide a tokenization legal and technical roadmap for:
- Asset Class: ${assetType}
- Jurisdiction: ${jurisdiction}
- Target Investor Base: ${targetInvestors}
- Preferred Token Standard: ${tokenStandard}
- Valuation: $${assetValuation || "5,000,000"}

Return JSON format with structure:
{
  "recommendedStructure": string,
  "regulatoryFilings": [string],
  "smartContractFeatures": [string],
  "requiredDocs": [string],
  "complianceScore": number (0-100),
  "aiGuidance": string
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    });

    const result = JSON.parse(response.text || "{}");
    return res.json(result);
  } catch (err: any) {
    console.error("RWA analysis error:", err);
    return res.status(500).json({ error: err?.message || "Failed RWA analysis" });
  }
});

// 4. Crypto Legal Document Generator API
app.post("/api/generate-agreement", async (req, res) => {
  try {
    const { documentType, tokenName, tokenSymbol, entityName, governingLaw, arbitrationVenue, customTerms } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.json({
        demo: true,
        title: `${documentType || 'SAFT Agreement'} - ${tokenName || 'Project'} (${tokenSymbol || 'TKN'})`,
        markdownContent: `# SIMPLE AGREEMENT FOR FUTURE TOKENS (SAFT)

**THIS SIMPLE AGREEMENT FOR FUTURE TOKENS** (this "Agreement") is entered into by and between **${entityName || "LexiChain DAO LLC"}**, a company organized under the laws of **${governingLaw || "Delaware, USA"}** (the "Company"), and the undersigned purchaser (the "Purchaser").

---

### 1. EVENTS & TOKEN DELIVERY
Subject to the terms and conditions set forth herein, if there is a **Network Launch** prior to the expiration or termination of this instrument, the Company will automatically issue and deliver to the Purchaser a number of units of **${tokenName || "Protocol Token"}** (${tokenSymbol || "TKN"}) equal to the Purchase Amount divided by the Token Purchase Price.

### 2. DISPUTE RESOLUTION & ARBITRATION
Any dispute, controversy, or claim arising out of or relating to this contract, including the formation or breach thereof, shall be settled by binding arbitration administered in **${arbitrationVenue || "International Chamber of Commerce (ICC), Geneva"}** or via **Kleros Decentralized Arbitration Protocol** at the option of the claimant.

### 3. REPRESENTATIONS OF PURCHASER
- Purchaser acknowledges that Tokens are high-risk cryptographic assets.
- Purchaser is an **Accredited Investor** under applicable regulatory frameworks.
- Tokens sold hereunder have not been registered under the Securities Act of 1933.

---
*Executed as of ${new Date().toLocaleDateString()}*`,
        keyRiskClauses: [
          "Lockup & Vesting Schedule Enforcement",
          "Tax Indemnification & Regulatory Force Majeure",
          "Decentralized Arbitration Election Clause"
        ]
      });
    }

    const prompt = `Draft a comprehensive, legal-grade Web3 contract agreement in Markdown for:
Document Type: ${documentType}
Project/Token Name: ${tokenName} (${tokenSymbol})
Issuing Entity: ${entityName}
Governing Law: ${governingLaw}
Arbitration Venue: ${arbitrationVenue}
Custom Terms: ${customTerms || "Standard Web3 protective covenants"}

Return JSON object:
{
  "title": string,
  "markdownContent": string (detailed legal text in markdown),
  "keyRiskClauses": [string]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    });

    const result = JSON.parse(response.text || "{}");
    return res.json(result);
  } catch (err: any) {
    console.error("Document generation error:", err);
    return res.status(500).json({ error: err?.message || "Failed doc generation" });
  }
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
