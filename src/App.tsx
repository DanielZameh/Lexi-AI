import { useState, type FormEvent, type ReactNode } from 'react';
import { FileText, Landmark, ShieldCheck } from 'lucide-react';
import { post, type AgreementResult, type AuditResult, type RwaResult } from './api';

const SAMPLE = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract YieldToken {
    address public owner = msg.sender;
    mapping(address => uint256) public balanceOf;

    function mint(address to, uint256 amount) external {
        require(msg.sender == owner);
        balanceOf[to] += amount;
    }

    function withdraw(uint256 amount) external {
        require(balanceOf[msg.sender] >= amount);
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok);
        balanceOf[msg.sender] -= amount;
    }
}`;

const TABS = [
  { id: 'audit', label: 'Contract audit', icon: ShieldCheck },
  { id: 'rwa', label: 'Asset tokenization', icon: Landmark },
  { id: 'agreement', label: 'Agreement draft', icon: FileText },
] as const;

const SEVERITY: Record<string, string> = {
  Critical: 'bg-red-100 text-red-800',
  High: 'bg-orange-100 text-orange-800',
  Medium: 'bg-amber-100 text-amber-800',
  Low: 'bg-emerald-100 text-emerald-800',
};

const FRAMEWORKS: Record<string, string> = {
  howeyTest: 'Howey test (US)',
  miCA: 'MiCA (EU)',
  ofacSanctions: 'OFAC sanctions',
  gdpr: 'GDPR',
};

function useRequest<T>(path: string) {
  const [result, setResult] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function run(body: unknown) {
    setLoading(true);
    setError('');
    try {
      setResult(await post<T>(path, body));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }
  return { result, error, loading, run };
}

function formValues(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

function Field({ name, label, value }: { name: string; label: string; value: string }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input name={name} defaultValue={value} required className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900" />
    </label>
  );
}

function Submit({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <button disabled={loading} className="w-full rounded-md bg-[#1f3a5f] px-4 py-2.5 font-medium text-white hover:bg-[#16304f] disabled:opacity-60">
      {loading ? 'Working...' : children}
    </button>
  );
}

function Output({ request, empty, children }: { request: { error: string; result: { demo?: boolean } | null }; empty: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6" aria-live="polite">
      {request.error && <p className="mb-4 rounded-md bg-red-50 p-3 text-red-800">{request.error}</p>}
      {request.result?.demo && (
        <p className="mb-5 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          Sample output. No GEMINI_API_KEY is set, so this is not an analysis of your input.
        </p>
      )}
      {request.result ? children : <p className="text-slate-500">{empty}</p>}
    </section>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-slate-700">{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );
}

function Audit() {
  const [code, setCode] = useState(SAMPLE);
  const request = useRequest<AuditResult>('/api/audit-contract');
  const result = request.result;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); request.run({ code }); }}>
        <label className="block text-sm font-medium text-slate-700">
          Solidity source
          <textarea value={code} onChange={(event) => setCode(event.target.value)} rows={19} spellCheck={false} className="mt-1 w-full rounded-md bg-[#17202e] p-4 font-mono text-sm leading-6 text-slate-100" />
        </label>
        <Submit loading={request.loading}>Run audit</Submit>
      </form>
      <Output request={request} empty="Paste a contract and run the audit to see its risk score and findings.">
        {result && (
          <div className="space-y-6">
            <div className="flex items-baseline gap-3">
              <span className="text-5xl font-semibold">{result.riskScore}</span>
              <span className="text-slate-600">/ 100 risk, {result.legalRiskCategory.toLowerCase()}</span>
            </div>
            <p className="text-slate-700">{result.executiveSummary}</p>
            <dl className="divide-y divide-slate-100 border-y border-slate-100">
              {Object.entries(result.regulatoryAnalysis).map(([key, value]) => (
                <div key={key} className="py-3">
                  <dt className="font-semibold">{FRAMEWORKS[key] ?? key}</dt>
                  <dd className="text-sm text-slate-700">{value}</dd>
                </div>
              ))}
            </dl>
            {result.vulnerabilities.map((item) => (
              <article key={item.id}>
                <h3 className="font-semibold">
                  <span className={`mr-2 rounded px-2 py-0.5 text-xs ${SEVERITY[item.severity]}`}>{item.severity}</span>
                  {item.title}
                </h3>
                <p className="mt-1 text-sm text-slate-700">{item.description}</p>
                <pre className="mt-2 overflow-x-auto rounded bg-slate-100 p-3 text-xs">{item.remediationCode}</pre>
              </article>
            ))}
          </div>
        )}
      </Output>
    </div>
  );
}

function Rwa() {
  const request = useRequest<RwaResult>('/api/analyze-rwa');
  const result = request.result;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
      <form className="space-y-4" onSubmit={(event) => request.run(formValues(event))}>
        <Field name="assetType" label="Asset" value="Commercial real estate" />
        <Field name="assetValuation" label="Valuation (USD)" value="5,000,000" />
        <Field name="jurisdiction" label="Jurisdiction" value="Delaware, USA" />
        <Field name="targetInvestors" label="Investors" value="Accredited" />
        <Field name="tokenStandard" label="Token standard" value="ERC-3643" />
        <Submit loading={request.loading}>Build roadmap</Submit>
      </form>
      <Output request={request} empty="Describe an asset to get a structure, filings and contract features to research.">
        {result && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold">{result.recommendedStructure}</h2>
            <p className="text-slate-700">{result.aiGuidance}</p>
            <List title="Regulatory filings" items={result.regulatoryFilings} />
            <List title="Contract features" items={result.smartContractFeatures} />
            <List title="Documents" items={result.requiredDocs} />
          </div>
        )}
      </Output>
    </div>
  );
}

function Agreement() {
  const request = useRequest<AgreementResult>('/api/generate-agreement');
  const result = request.result;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
      <form className="space-y-4" onSubmit={(event) => request.run(formValues(event))}>
        <Field name="documentType" label="Document type" value="SAFT Agreement" />
        <Field name="tokenName" label="Token name" value="Example Token" />
        <Field name="tokenSymbol" label="Symbol" value="EXT" />
        <Field name="entityName" label="Issuing entity" value="Example Labs LLC" />
        <Field name="governingLaw" label="Governing law" value="Delaware, USA" />
        <Field name="arbitrationVenue" label="Arbitration venue" value="ICC, Geneva" />
        <Submit loading={request.loading}>Draft agreement</Submit>
      </form>
      <Output request={request} empty="Fill in the parties to generate a first draft.">
        {result && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold">{result.title}</h2>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-6 text-slate-700">{result.markdownContent}</pre>
            <List title="Clauses to review" items={result.keyRiskClauses} />
          </div>
        )}
      </Output>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('audit');
  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">LexiChain AI</h1>
          <p className="mt-1 text-slate-600">Legal and security review for smart contracts</p>
        </div>
        <nav className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id} className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${tab === id ? 'bg-white shadow-sm' : 'text-slate-600'}`}>
              <Icon size={16} aria-hidden /> {label}
            </button>
          ))}
        </nav>
      </header>
      <main>
        <div hidden={tab !== 'audit'}><Audit /></div>
        <div hidden={tab !== 'rwa'}><Rwa /></div>
        <div hidden={tab !== 'agreement'}><Agreement /></div>
      </main>
      <footer className="mt-10 text-sm text-slate-500">Educational prototype. Not legal advice or a security audit.</footer>
    </div>
  );
}
