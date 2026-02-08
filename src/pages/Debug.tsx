import { useState, useEffect } from 'react';
import { useNostr } from '@nostrify/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PROP_BET_KINDS, GAME_ID } from '@/lib/propBets';

export default function Debug() {
  const { nostr } = useNostr();
  const [results, setResults] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const queryBets = async () => {
    setLoading(true);
    setResults('Querying relays for bets...\n\n');

    try {
      // Try multiple query strategies
      const queries = [
        { name: 'Kind 39553 with #t tag', filter: { kinds: [PROP_BET_KINDS.BET], '#t': [GAME_ID], limit: 100 } },
        { name: 'Kind 39553 with #game tag', filter: { kinds: [PROP_BET_KINDS.BET], '#game': [GAME_ID], limit: 100 } },
        { name: 'All Kind 39553 events', filter: { kinds: [PROP_BET_KINDS.BET], limit: 100 } },
        { name: 'Kind 31359 (config)', filter: { kinds: [PROP_BET_KINDS.CONFIG], limit: 10 } },
        { name: 'Kind 32501 (answers)', filter: { kinds: [PROP_BET_KINDS.ANSWERS], limit: 10 } },
      ];

      for (const query of queries) {
        const events = await nostr.query([query.filter]);
        setResults(prev => prev + `\n--- ${query.name} ---\n`);
        setResults(prev => prev + `Found: ${events.length} events\n`);

        if (events.length > 0) {
          events.forEach((event, i) => {
            const nameTag = event.tags.find((t: string[]) => t[0] === 'name');
            const gameTag = event.tags.find((t: string[]) => t[0] === 'game');
            const tTag = event.tags.find((t: string[]) => t[0] === 't');
            const dTag = event.tags.find((t: string[]) => t[0] === 'd');
            const lockedTag = event.tags.find((t: string[]) => t[0] === 'locked');
            const adminTag = event.tags.find((t: string[]) => t[0] === 'admin');

            setResults(prev => prev + `\nEvent ${i + 1}:\n`);
            setResults(prev => prev + `  Kind: ${event.kind}\n`);
            setResults(prev => prev + `  Name: ${nameTag ? nameTag[1] : 'N/A'}\n`);
            setResults(prev => prev + `  Game tag: ${gameTag ? gameTag[1] : 'N/A'}\n`);
            setResults(prev => prev + `  T tag: ${tTag ? tTag[1] : 'N/A'}\n`);
            setResults(prev => prev + `  D tag: ${dTag ? dTag[1] : 'N/A'}\n`);
            setResults(prev => prev + `  Locked: ${lockedTag ? lockedTag[1] : 'N/A'}\n`);
            setResults(prev => prev + `  Admin: ${adminTag ? adminTag[1]?.substring(0, 16) + '...' : 'N/A'}\n`);
            setResults(prev => prev + `  Author: ${event.pubkey.substring(0, 16)}...\n`);
            setResults(prev => prev + `  Content: ${event.content.substring(0, 100)}${event.content.length > 100 ? '...' : ''}\n`);
            setResults(prev => prev + `  Created: ${new Date(event.created_at * 1000).toLocaleString()}\n`);
          });
        }
      }

      setResults(prev => prev + '\n\n=== QUERY COMPLETE ===\n');
    } catch (error) {
      setResults(prev => prev + `\nError: ${error}\n`);
    }

    setLoading(false);
  };

  useEffect(() => {
    queryBets();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Debug: Query Nostr Relays</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={queryBets} disabled={loading}>
              {loading ? 'Querying...' : 'Re-run Query'}
            </Button>
            <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-[600px] text-xs">
              {results || 'Click "Re-run Query" to start...'}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
