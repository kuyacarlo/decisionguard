import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  Inline,
  Link,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  xcss,
  Text,
} from '@forge/react';
import { invoke, view, rovo } from '@forge/bridge';
import { issueKeyFromContext, buildReviewTaskDraft } from '../panel-helpers.js';

// Decision Ledger panel. Data comes from the getDecisionLedger resolver which
// is REST-first with optional TWG enrichment. Every row shows its SourceRefs.

const RELATION_STYLE = {
  contradicts: { appearance: 'danger', text: 'Contradicts' },
  supports: { appearance: 'success', text: 'Supports' },
  touches: { appearance: 'neutral', text: 'Touches' },
};

const RELATION_SENTENCE = {
  contradicts: 'This issue contradicts this decision.',
  supports: 'This issue follows this decision.',
  touches: 'This issue relates to this decision.',
};

function LedgerEntry({ entry }) {
  const rel = RELATION_STYLE[entry.relation] ?? RELATION_STYLE.touches;
  const d = entry.decision;
  const owner = d.ownerName ?? d.twgOwners?.[0]?.name ?? d.ownerAccountId;
  const date = d.updatedAt
    ? new Date(d.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null;
  const adrShort = (d.title || '').split(':')[0].trim();
  const evidenceLabel = (src) =>
    src.type === 'confluence-page'
      ? `${adrShort || 'Decision'} in Confluence`
      : `${(src.title || '').split(':')[0].trim() || 'This issue'} (this issue)`;
  return (
    <Box padding="small" border="default" borderRadius="medium">
      <Stack space="small">
        {/* Primary: which decision */}
        <Inline spread="space-between" alignBlock="center">
          <Link href={d.url}>
            <Strong>{d.title}</Strong>
          </Link>
          <Badge appearance={rel.appearance}>{rel.text}</Badge>
        </Inline>
        {/* Secondary: the verdict in one sentence */}
        <Text>{RELATION_SENTENCE[entry.relation] ?? RELATION_SENTENCE.touches}</Text>
        {/* Tertiary: provenance */}
        {owner || date || (entry.evidence ?? []).length ? (
          <Box backgroundColor="color.background.neutral.subtle" padding="small" borderRadius="small">
            <Stack space="xsmall">
              {owner || date ? (
                <Text size="small" color="color.text.subtle">
                  {owner ? `Decision by ${owner}` : ''}
                  {owner && date ? ' · ' : ''}
                  {date || ''}
                </Text>
              ) : null}
              {(entry.evidence ?? []).map((src, i) => (
                <Inline key={i} space="xsmall" alignBlock="center">
                  <Link href={src.url}>
                    <Text size="small">{evidenceLabel(src)} ↗</Text>
                  </Link>
                </Inline>
              ))}
            </Stack>
          </Box>
        ) : null}
      </Stack>
    </Box>
  );
}

// Human-approved write path: builds a review-task draft from a flagged
// contradiction and sends it through the approveReviewTask resolver. The click
// IS the approval — the agent never writes on its own.
function ReviewTaskButton({ issueKey, entry }) {
  const [state, setState] = useState({ status: 'idle' });

  const approve = async () => {
    setState({ status: 'busy' });
    try {
      const res = await invoke('approveReviewTask', buildReviewTaskDraft(issueKey, entry));
      if (res?.error) setState({ status: 'error', message: res.error });
      else setState({ status: 'done', issueKey: res.issueKey, browseUrl: res.browseUrl });
    } catch (e) {
      setState({ status: 'error', message: e?.message ?? 'Create failed' });
    }
  };

  if (state.status === 'done') {
    return (
      <Text size="small" color="color.text.success">
        Review task created:{' '}
        <Link href={state.browseUrl}>{state.issueKey}</Link>
      </Text>
    );
  }
  return (
    <Inline space="xsmall" alignBlock="center">
      <Button
        appearance="primary"
        isDisabled={state.status === 'busy'}
        onClick={approve}
      >
        {state.status === 'busy' ? 'Creating…' : 'Approve & create review task'}
      </Button>
      {state.status === 'error' ? (
        <Text size="small" color="color.text.danger">{state.message}</Text>
      ) : null}
    </Inline>
  );
}

function AskAgentButton({ issueKey, summary }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const openAgent = async () => {
    setBusy(true);
    setError(null);
    try {
      const enabled = await rovo.isEnabled().catch(() => false);
      if (!enabled) {
        setError('Rovo is not enabled on this site.');
        return;
      }
      await rovo.open({
        type: 'forge',
        agentKey: 'decision-archaeologist',
        agentName: 'Decision Archaeologist',
        prompt: `For issue ${issueKey} (${summary}): which standing decisions does it touch or contradict, and why? Cite sources.`,
      });
    } catch (e) {
      setError(e?.message ?? 'Could not open Rovo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button appearance="primary" isDisabled={busy} onClick={openAgent}>
        {busy ? 'Opening…' : 'Ask the agent'}
      </Button>
      {error ? <Text size="small" color="color.text.danger">{error}</Text> : null}
    </>
  );
}

function App() {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ctx = await view.getContext();
        const issueKey = issueKeyFromContext(ctx);
        if (!issueKey) {
          setState({ status: 'error', message: 'No issue key in context.' });
          return;
        }
        const ledger = await invoke('getDecisionLedger', {
          issueKey,
          cloudId: ctx.cloudId,
          localId: ctx.localId,
          siteUrl: ctx.siteUrl,
          accountId: ctx.accountId,
        });
        if (cancelled) return;
        if (ledger?.error) {
          setState({ status: 'error', message: ledger.error });
        } else {
          setState({ status: 'ready', ledger, issueKey });
        }
      } catch (e) {
        if (!cancelled) setState({ status: 'error', message: e?.message ?? 'Load failed' });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === 'loading') {
    // Skeleton mirrors the ready layout (heading row + banner/entry area) so
    // the page below doesn't jump when results land.
    return (
      <Box padding="small">
        <Stack space="small">
          <Inline space="small" alignBlock="center">
            <Spinner size="medium" />
            <Text>Checking this issue against standing decisions…</Text>
          </Inline>
          <Text size="small" color="color.text.subtlest">{' '}</Text>
          <Text size="small" color="color.text.subtlest">{' '}</Text>
          <Text size="small" color="color.text.subtlest">{' '}</Text>
          <Text size="small" color="color.text.subtlest">{' '}</Text>
          <Text size="small" color="color.text.subtlest">{' '}</Text>
        </Stack>
      </Box>
    );
  }
  if (state.status === 'error') {
    return (
      <Box padding="small">
        <SectionMessage appearance="error" title="Decision Ledger unavailable">
          <Text>{state.message}</Text>
        </SectionMessage>
      </Box>
    );
  }

  const { ledger, issueKey } = state;
  const entries = ledger.entries ?? [];
  const twgStatus = ledger.twg?.status ?? 'unknown';
  const contradictions = entries.filter((e) => e.relation === 'contradicts');

  return (
    <Box padding="small">
      <Stack space="small">
        {contradictions.length > 0 ? (
          <SectionMessage appearance="error" title={`${contradictions.length} possible contradiction(s)`}>
            <Stack space="xsmall">
              {contradictions.slice(0, 2).map((e, i) => (
                <ReviewTaskButton key={i} issueKey={issueKey} entry={e} />
              ))}
            </Stack>
          </SectionMessage>
        ) : null}

        <Box xcss={xcss({ paddingInlineStart: 'space.300' })}>
        <Stack space="small">
        <Inline spread="space-between" alignBlock="center">
          <Text size="small" color="color.text.subtlest">
            {entries.length} standing decision{entries.length === 1 ? '' : 's'} checked
          </Text>
          {twgStatus === 'ok' ? (
            <Text size="xsmall" color="color.text.subtlest">via Teamwork Graph</Text>
          ) : twgStatus === 'error' ? (
            <Text size="xsmall" color="color.text.subtlest">graph check unavailable — used Jira/Confluence only</Text>
          ) : null}
        </Inline>

        {entries.length === 0 ? (
          <Text size="small" color="color.text.subtle">
            No standing decisions linked to this issue. Decisions live in Confluence pages marked as
            ADRs/decisions, or pages that mention this issue key.
          </Text>
        ) : (
          entries.map((e, i) => <LedgerEntry key={i} entry={e} />)
        )}
        </Stack>
        </Box>

        <Inline>
          <AskAgentButton issueKey={issueKey} summary={ledger.issue?.summary ?? ''} />
        </Inline>
      </Stack>
    </Box>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
