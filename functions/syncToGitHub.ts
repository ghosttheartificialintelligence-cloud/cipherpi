import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

const FILES = [
  { path: 'src/App.jsx', content: `import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import Dashboard from "./pages/Dashboard";
import Send from "./pages/Send";
import Receive from "./pages/Receive";
import Setup from "./pages/Setup";
import History from "./pages/History";
import MoneroPay from "./pages/MoneroPay";

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }
  if (authError) {
    if (authError.type === 'user_not_registered') return <UserNotRegisteredError />;
    else if (authError.type === 'auth_required') { navigateToLogin(); return null; }
  }
  return (
    <Routes>
      <Route path="/" element={<MoneroPay />} />
      <Route path="/Dashboard" element={<Dashboard />} />
      <Route path="/Send" element={<Send />} />
      <Route path="/Receive" element={<Receive />} />
      <Route path="/Setup" element={<Setup />} />
      <Route path="/History" element={<History />} />
      <Route path="/MoneroPay" element={<MoneroPay />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}
export default App` },

  { path: 'README.md', content: `# MoneroPay

A privacy-first Monero mobile wallet application built with React + Base44.

## Features
- Send & receive XMR
- Air-gapped, Bluetooth P2P, and local-network Pi vault signing modes
- Tor broadcast support
- QR code scanning for addresses
- Exchange rate converter (CoinGecko)
- Address book
- Transaction history

## Tech Stack
- React 18 + Vite
- Tailwind CSS + shadcn/ui
- TanStack Query
- qrcode.react
- html5-qrcode
- Base44 (backend-as-a-service)

## Setup
\`\`\`bash
git clone https://github.com/ghosttheartificialintelligence-cloud/MoneroPay.git
cd MoneroPay
npm install
\`\`\`

Create \`.env.local\`:
\`\`\`
VITE_BASE44_APP_ID=your_app_id
VITE_BASE44_APP_BASE_URL=your_backend_url
\`\`\`

\`\`\`bash
npm run dev
\`\`\`

## Architecture
The wallet uses a "watch-only" model on the phone — private spend keys never leave your Raspberry Pi vault. This app only handles viewing balances and broadcasting signed transactions.

### Signing Modes
- **Local Network**: Pi signs over WiFi automatically
- **Air-Gapped**: Manually transfer unsigned TX to Pi via USB/QR, paste signed TX back
- **Bluetooth P2P**: Direct device-to-device signing — no internet needed
` },

  { path: 'package.json', content: JSON.stringify({
    name: "moneropay",
    version: "1.0.0",
    type: "module",
    scripts: {
      dev: "vite",
      build: "vite build",
      preview: "vite preview"
    },
    dependencies: {
      "react": "^18.2.0",
      "react-dom": "^18.2.0",
      "react-router-dom": "^6.26.0",
      "@tanstack/react-query": "^5.84.1",
      "@base44/sdk": "^0.8.0",
      "lucide-react": "^0.475.0",
      "tailwind-merge": "^3.0.2",
      "clsx": "^2.1.1",
      "class-variance-authority": "^0.7.1",
      "qrcode.react": "^3.1.0",
      "html5-qrcode": "^2.3.8",
      "framer-motion": "^11.16.4",
      "date-fns": "^3.6.0",
      "recharts": "^2.15.4",
      "moment": "^2.30.1"
    },
    devDependencies: {
      "vite": "^5.0.0",
      "tailwindcss": "^3.4.0",
      "autoprefixer": "^10.4.0",
      "postcss": "^8.4.0"
    }
  }, null, 2) },

  { path: '.gitignore', content: `node_modules/
dist/
.env.local
.env
.DS_Store
*.log
` },
];

async function pushFile(token, repo, filePath, content) {
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;
  const encoded = btoa(unescape(encodeURIComponent(content)));

  // Check for existing SHA
  let sha = null;
  const checkRes = await fetch(apiUrl, {
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'MoneroPay-Sync' },
  });
  if (checkRes.ok) {
    const existing = await checkRes.json();
    sha = existing.sha;
  }

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'MoneroPay-Sync',
    },
    body: JSON.stringify({
      message: `sync: ${filePath}`,
      content: encoded,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!putRes.ok) {
    const err = await putRes.text();
    throw new Error(`Failed to push ${filePath}: ${err}`);
  }
  return filePath;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const token = Deno.env.get('GITHUB_TOKEN');
    const repo = Deno.env.get('GITHUB_REPO');
    if (!token || !repo) return Response.json({ error: 'Missing GITHUB_TOKEN or GITHUB_REPO' }, { status: 500 });

    const results = [];
    const errors = [];

    for (const file of FILES) {
      try {
        await pushFile(token, repo, file.path, file.content);
        results.push(file.path);
      } catch (e) {
        errors.push({ file: file.path, error: e.message });
      }
    }

    return Response.json({
      success: true,
      pushed: results,
      errors,
      repo: `https://github.com/${repo}`,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});