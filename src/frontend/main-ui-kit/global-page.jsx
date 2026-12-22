import React, { useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  Link,
  SectionMessage,
  Stack,
  Strong,
  Text,
} from '@forge/react';
import { invoke, view } from '@forge/bridge';

// DecisionGuard home: the one-click "Seed Demo Context" entry point.
// On a fresh site this creates the ADR + aligned/contradicting issues so the
// whole workflow is visible in under 90 seconds.

function App() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const seed = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const ctx = await view.getContext();
      const res = await invoke('seedDemoContext', {
        cloudId: ctx.cloudId,
        localId: ctx.localId,
        siteUrl: ctx.siteUrl,
        accountId: ctx.accountId,
      });
      if (res?.error) setError(res.error);
      else setResult({ ...res, siteUrl: ctx.siteUrl });
    } catch (e) {
      setError(e?.message ?? 'Seed failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box padding="large">
      <Stack space="medium">
        <Heading size="medium">DecisionGuard</Heading>
        <Text>
          DecisionGuard keeps a Decision Ledger on every Jira issue: which standing
          decisions (ADRs in Confluence) it touches or contradicts, who owns them,
          and why they were made — every claim cited to a source.
        </Text>

        <SectionMessage appearance="information" title="Try it on a fresh site">
          <Text>
            Click <Strong>Seed Demo Context</Strong> to create a demo ADR and two
            linked issues — one aligned, one contradicting. Then open the
            contradicting issue and check the Decision Ledger panel.
          </Text>
        </SectionMessage>

        <Inline>
          <Button appearance="primary" isDisabled={busy} onClick={seed}>
            {busy ? 'Seeding…' : 'Seed Demo Context'}
          </Button>
        </Inline>

        {error ? (
          <SectionMessage appearance="error" title="Seed failed">
            <Text>{error}</Text>
          </SectionMessage>
        ) : null}

        {result ? (
          <SectionMessage
            appearance={result.reused ? 'information' : 'success'}
            title={result.reused ? 'Demo context already exists' : 'Demo context created'}
          >
            <Stack space="xsmall">
              <Text>{result.message}</Text>
              {result.pageUrl ? (
                <Text>
                  Decision page:{' '}
                  <Link href={`${result.siteUrl}${result.pageUrl}`}>{result.pageTitle}</Link>
                </Text>
              ) : null}
              {result.contradictingIssue ? (
                <Text>
                  Open the contradicting issue:{' '}
                  <Link href={`${result.siteUrl}/browse/${result.contradictingIssue}`}>
                    {result.contradictingIssue}
                  </Link>
                </Text>
              ) : null}
              {result.issueKeys?.length ? (
                <Text size="small" color="color.text.subtlest">
                  Issues: {result.issueKeys.join(', ')}
                </Text>
              ) : null}
            </Stack>
          </SectionMessage>
        ) : null}
      </Stack>
    </Box>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
