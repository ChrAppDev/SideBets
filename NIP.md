# NIP-XX: Super Bowl Prop Bets

## Custom Event Kinds

This application defines custom Nostr event kinds for managing Super Bowl prop bet submissions, game configuration, and answers.

## Events

### Kind 39553: Prop Bet Submission

An addressable event representing an individual's prop bet submissions for a game.

**Required Tags:**
- `d`: Unique identifier for the bet (uses the pubkey to ensure one bet per person)
- `name`: Display name of the person submitting the bet
- `t`: Game identifier tag for relay indexing (e.g., 'superbowl-2025')

**Content:**
JSON object containing the bet answers, where keys are question IDs and values are the selected answers:

```json
{
  "patriots_points": "Under 20.5",
  "coin_toss": "Heads",
  "tiebreaker": "48",
  ...
}
```

**Example:**
```json
{
  "kind": 39553,
  "content": "{\"patriots_points\":\"Under 20.5\",\"coin_toss\":\"Heads\"}",
  "tags": [
    ["d", "abc123..."],
    ["name", "John Doe"],
    ["t", "superbowl-2025"],
    ["alt", "Prop bet submission for superbowl-2025 by John Doe"]
  ],
  "created_at": 1704067200,
  ...
}
```

### Kind 31359: Game Configuration

An addressable event representing the game configuration and lock status. Only one instance exists per game.

**Required Tags:**
- `d`: Game identifier (e.g., 'superbowl-2025')
- `locked`: Boolean string ('true' or 'false') indicating if bets are finalized
- `admin`: Pubkey of the game administrator who can lock bets and submit answers

**Content:**
Empty string (all data is in tags)

**Example:**
```json
{
  "kind": 31359,
  "content": "",
  "tags": [
    ["d", "superbowl-2025"],
    ["locked", "false"],
    ["admin", "abc123..."],
    ["alt", "Game configuration for superbowl-2025"]
  ],
  "created_at": 1704067200,
  ...
}
```

### Kind 32501: Game Answers

An addressable event representing the official answers for a game. Published by the game administrator.

**Required Tags:**
- `d`: Game identifier (e.g., 'superbowl-2025')
- `t`: Game identifier tag for relay indexing (same as d-tag)

**Content:**
JSON object containing the official answers, where keys are question IDs and values are the correct answers:

```json
{
  "patriots_points": "Under 20.5",
  "coin_toss": "Heads",
  "tiebreaker": "52",
  ...
}
```

**Example:**
```json
{
  "kind": 32501,
  "content": "{\"patriots_points\":\"Under 20.5\",\"coin_toss\":\"Heads\"}",
  "tags": [
    ["d", "superbowl-2025"],
    ["t", "superbowl-2025"],
    ["alt", "Official answers for superbowl-2025"]
  ],
  "created_at": 1704067200,
  ...
}
```

## Security Model

- **Bet Modification:** Since bets are addressable events (kind 39553), users can update their bets by publishing a new event with the same `d` tag. The most recent event replaces previous ones.
- **Lock Mechanism:** Once the game configuration (kind 31359) is updated with `locked: "true"`, the UI should prevent bet modifications, though the protocol itself doesn't enforce this.
- **Admin Authority:** Only events published by the admin pubkey specified in the game configuration should be considered valid for answers and lock status changes.
- **NIP-31 Alt Tags:** All custom events include `alt` tags to provide human-readable descriptions for clients that don't support these custom kinds.

## Implementation Notes

- Bets can be updated anytime before the lock status is set to true
- The tiebreaker question accepts numeric input for precise scoring
- All events are public and can be queried by anyone
- Users generate ephemeral keypairs for betting (no traditional login required)
- Return links include the user's nsec for bet modification access
