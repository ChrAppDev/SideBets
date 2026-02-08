import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNostr } from '@nostrify/react';
import { finalizeEvent } from 'nostr-tools';
import { PROP_BET_KINDS, GAME_ID, type PropBetAnswers } from '@/lib/propBets';
import type { NostrEvent } from '@nostrify/nostrify';

interface SubmitBetParams {
  name: string;
  answers: PropBetAnswers;
  secretKey: Uint8Array;
  publicKey: string;
}

export function useSubmitBet() {
  const { nostr } = useNostr();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, answers, secretKey, publicKey }: SubmitBetParams) => {
      // Create the event
      const eventTemplate = {
        kind: PROP_BET_KINDS.BET,
        content: JSON.stringify(answers),
        tags: [
          ['d', publicKey], // Use pubkey as unique identifier
          ['name', name],
          ['t', GAME_ID], // Use single-letter tag for relay indexing
          ['alt', `Prop bet submission for ${GAME_ID} by ${name}`],
        ],
        created_at: Math.floor(Date.now() / 1000),
      };

      // Sign the event with the user's secret key
      const signedEvent = finalizeEvent(eventTemplate, secretKey) as NostrEvent;

      // Publish to relays
      await nostr.event(signedEvent, { signal: AbortSignal.timeout(5000) });

      return signedEvent;
    },
    onSuccess: () => {
      // Invalidate queries to refetch data
      queryClient.invalidateQueries({ queryKey: ['prop-bets', GAME_ID] });
      queryClient.invalidateQueries({ queryKey: ['user-bet'] });
    },
    onError: (error) => {
      console.error('Failed to submit bet:', error);
    },
  });
}

interface UpdateConfigParams {
  locked: boolean;
  admin: string;
  secretKey: Uint8Array;
}

export function useUpdateGameConfig() {
  const { nostr } = useNostr();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ locked, admin, secretKey }: UpdateConfigParams) => {
      const eventTemplate = {
        kind: PROP_BET_KINDS.CONFIG,
        content: '',
        tags: [
          ['d', GAME_ID],
          ['locked', locked ? 'true' : 'false'],
          ['admin', admin],
          ['alt', `Game configuration for ${GAME_ID}`],
        ],
        created_at: Math.floor(Date.now() / 1000),
      };

      const signedEvent = finalizeEvent(eventTemplate, secretKey) as NostrEvent;
      await nostr.event(signedEvent, { signal: AbortSignal.timeout(5000) });

      return signedEvent;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['game-config', GAME_ID] });
    },
    onError: (error) => {
      console.error('Failed to update game config:', error);
    },
  });
}

interface SubmitAnswersParams {
  answers: PropBetAnswers;
  secretKey: Uint8Array;
}

export function useSubmitAnswers() {
  const { nostr } = useNostr();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ answers, secretKey }: SubmitAnswersParams) => {
      const eventTemplate = {
        kind: PROP_BET_KINDS.ANSWERS,
        content: JSON.stringify(answers),
        tags: [
          ['d', GAME_ID],
          ['t', GAME_ID],
          ['alt', `Official answers for ${GAME_ID}`],
        ],
        created_at: Math.floor(Date.now() / 1000),
      };

      const signedEvent = finalizeEvent(eventTemplate, secretKey) as NostrEvent;
      await nostr.event(signedEvent, { signal: AbortSignal.timeout(5000) });

      return signedEvent;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['game-answers', GAME_ID] });
    },
    onError: (error) => {
      console.error('Failed to submit answers:', error);
    },
  });
}
