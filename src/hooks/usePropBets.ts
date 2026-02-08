import { useNostr } from '@nostrify/react';
import { useQuery } from '@tanstack/react-query';
import { PROP_BET_KINDS, GAME_ID, type PropBetAnswers } from '@/lib/propBets';
import type { NostrEvent } from '@nostrify/nostrify';

interface PropBetSubmission extends NostrEvent {
  name: string;
  answers: PropBetAnswers;
}

/**
 * Fetch all prop bet submissions for the game
 */
export function usePropBets() {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['prop-bets', GAME_ID],
    queryFn: async () => {
      // Query ALL kind 39553 events (relays don't index multi-letter tags like 'game')
      // We filter by game ID in JavaScript instead
      const events = await nostr.query([
        {
          kinds: [PROP_BET_KINDS.BET],
          limit: 100,
        },
      ]);

      // Filter for our game ID - check both 'game' and 't' tags
      const gameEvents = events.filter((event) => {
        const gameTag = event.tags.find(([name]) => name === 'game');
        const tTag = event.tags.find(([name]) => name === 't');
        return gameTag?.[1] === GAME_ID || tTag?.[1] === GAME_ID;
      });

      // Filter out any test submissions
      const realBets = gameEvents.filter((event) => {
        const nameTag = event.tags.find(([name]) => name === 'name');
        const userName = nameTag?.[1] || '';
        return !userName.toLowerCase().includes('test');
      });

      return realBets.map((event) => {
        const nameTag = event.tags.find(([name]) => name === 'name');
        const answers = JSON.parse(event.content || '{}');
        
        return {
          ...event,
          name: nameTag?.[1] || 'Anonymous',
          answers,
        } as PropBetSubmission;
      });
    },
  });
}

/**
 * Fetch a specific user's bet by pubkey
 */
export function useUserBet(pubkey: string | undefined) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['user-bet', pubkey, GAME_ID],
    queryFn: async () => {
      if (!pubkey) return null;

      // Query for user's bet - get all their kind 39553 events and filter by game
      const events = await nostr.query([
        {
          kinds: [PROP_BET_KINDS.BET],
          authors: [pubkey],
          limit: 10,
        },
      ]);

      // Filter for our game ID
      const gameEvents = events.filter((event) => {
        const gameTag = event.tags.find(([name]) => name === 'game');
        const tTag = event.tags.find(([name]) => name === 't');
        return gameTag?.[1] === GAME_ID || tTag?.[1] === GAME_ID;
      });

      if (gameEvents.length === 0) return null;

      const event = gameEvents[0];
      const nameTag = event.tags.find(([name]) => name === 'name');
      const answers = JSON.parse(event.content || '{}');

      return {
        ...event,
        name: nameTag?.[1] || 'Anonymous',
        answers,
      } as PropBetSubmission;
    },
    enabled: !!pubkey,
  });
}

/**
 * Fetch game configuration (lock status)
 */
export function useGameConfig() {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['game-config', GAME_ID],
    queryFn: async () => {
      const events = await nostr.query([
        {
          kinds: [PROP_BET_KINDS.CONFIG],
          '#d': [GAME_ID],
          limit: 1,
        },
      ]);

      if (events.length === 0) {
        return { locked: false, admin: null };
      }

      const event = events[0];
      const lockedTag = event.tags.find(([name]) => name === 'locked');
      const adminTag = event.tags.find(([name]) => name === 'admin');

      return {
        locked: lockedTag?.[1] === 'true',
        admin: adminTag?.[1] || null,
      };
    },
  });
}

/**
 * Fetch official answers
 */
export function useGameAnswers() {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['game-answers', GAME_ID],
    queryFn: async () => {
      const events = await nostr.query([
        {
          kinds: [PROP_BET_KINDS.ANSWERS],
          '#d': [GAME_ID],
          limit: 1,
        },
      ]);

      if (events.length === 0) return null;

      const event = events[0];
      return JSON.parse(event.content || '{}') as PropBetAnswers;
    },
  });
}
