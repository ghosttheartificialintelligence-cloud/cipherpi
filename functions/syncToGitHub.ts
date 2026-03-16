import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const token = Deno.env.get('GITHUB_TOKEN');
    const repo = Deno.env.get('GITHUB_REPO');
    if (!token || !repo) return Response.json({ error: 'Missing GITHUB_TOKEN or GITHUB_REPO' }, { status: 500 });

    // Fetch all wallets and transactions
    const wallets = await base44.asServiceRole.entities.Wallet.list();
    const transactions = await base44.asServiceRole.entities.Transaction.list('-timestamp', 500);

    const logData = {
      synced_at: new Date().toISOString(),
      wallets: wallets.map(w => ({
        id: w.id,
        label: w.label,
        network: w.network,
        signing_mode: w.signing_mode,
        sync_status: w.sync_status,
        balance_xmr: w.balance_xmr,
        unlocked_balance_xmr: w.unlocked_balance_xmr,
        last_synced: w.last_synced,
      })),
      transactions: transactions.map(t => ({
        id: t.id,
        wallet_id: t.wallet_id,
        tx_hash: t.tx_hash,
        direction: t.direction,
        amount_xmr: t.amount_xmr,
        fee_xmr: t.fee_xmr,
        status: t.status,
        confirmations: t.confirmations,
        block_height: t.block_height,
        timestamp: t.timestamp,
        note: t.note,
      })),
    };

    const content = btoa(unescape(encodeURIComponent(JSON.stringify(logData, null, 2))));
    const filePath = `logs/vault-log-${new Date().toISOString().slice(0, 10)}.json`;
    const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;

    // Check if file already exists (to get its SHA for update)
    let sha = null;
    const checkRes = await fetch(apiUrl, {
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'XMR-Vault-App' },
    });
    if (checkRes.ok) {
      const existing = await checkRes.json();
      sha = existing.sha;
    }

    const body = {
      message: `vault log sync ${new Date().toISOString()}`,
      content,
      ...(sha ? { sha } : {}),
    };

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'XMR-Vault-App',
      },
      body: JSON.stringify(body),
    });

    if (!putRes.ok) {
      const err = await putRes.text();
      return Response.json({ error: `GitHub API error: ${err}` }, { status: 500 });
    }

    const result = await putRes.json();
    return Response.json({ success: true, file: filePath, url: result.content?.html_url });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});