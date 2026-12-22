export interface Vulnerability {
  id: string;
  title: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  category: string;
  lineRange: string;
  description: string;
  legalImplication: string;
  remediationCode: string;
}

export interface AuditResult {
  demo?: boolean;
  riskScore: number;
  legalRiskCategory: string;
  executiveSummary: string;
  regulatoryAnalysis: Record<string, string>;
  vulnerabilities: Vulnerability[];
}

export interface RwaResult {
  demo?: boolean;
  recommendedStructure: string;
  regulatoryFilings: string[];
  smartContractFeatures: string[];
  requiredDocs: string[];
  complianceScore: number;
  aiGuidance: string;
}

export interface AgreementResult {
  demo?: boolean;
  title: string;
  markdownContent: string;
  keyRiskClauses: string[];
}

export async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Request failed');
  return data as T;
}
