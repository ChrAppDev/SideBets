export const PROP_BET_QUESTIONS = [
  {
    id: 'patriots_points',
    question: 'Patriots total points',
    type: 'under',
    options: ['Under 20.5', 'Over 20.5'],
  },
  {
    id: 'combined_points',
    question: 'Combined total points',
    type: 'under',
    options: ['Under 45.5', 'Over 45.5'],
  },
  {
    id: 'coin_toss',
    question: 'Coin toss',
    type: 'choice',
    options: ['Heads', 'Tails'],
  },
  {
    id: 'maye_interceptions',
    question: 'Drake Maye interceptions (more than 1)',
    type: 'yesno',
    options: ['Yes', 'No'],
  },
  {
    id: 'two_point_conversion',
    question: 'Will any team attempt a two-point conversion?',
    type: 'yesno',
    options: ['Yes', 'No'],
  },
  {
    id: 'total_interceptions',
    question: 'Total interceptions',
    type: 'over',
    options: ['Over 1.5', 'Under 1.5'],
  },
  {
    id: 'missed_field_goal',
    question: 'Will there be a missed field goal?',
    type: 'yesno',
    options: ['Yes', 'No'],
  },
  {
    id: 'special_teams_def_td',
    question: 'Special teams or defensive touchdown?',
    type: 'yesno',
    options: ['Yes', 'No'],
  },
  {
    id: 'safety',
    question: 'Will there be a Safety?',
    type: 'yesno',
    options: ['Yes', 'No'],
  },
  {
    id: 'points_under_2_min',
    question: 'Any Points scored with under 2 minutes left in game?',
    type: 'yesno',
    options: ['Yes', 'No'],
  },
  {
    id: 'overtime',
    question: 'Will there be overtime?',
    type: 'yesno',
    options: ['Yes', 'No'],
  },
  {
    id: 'gatorade_color',
    question: 'Color of Gatorade Shower on Head Coach',
    type: 'choice',
    options: ['Blue/Green', 'Orange/Yellow', 'Clear', 'Red/Purple', 'None'],
  },
  {
    id: 'mvp_reference',
    question: 'Who Will MVP Reference First in Speech',
    type: 'choice',
    options: ['God/Religion', 'Team/Teammates', 'City/Fans', 'Coaches', 'Family'],
  },
  {
    id: 'tiebreaker',
    question: 'Tie breaker - Total combined points',
    type: 'number',
    options: [],
  },
  {
    id: 'last_score_type',
    question: 'What type of score will last score of the game be',
    type: 'choice',
    options: ['Offensive touchdown', 'Defensive touchdown', 'Field goal', 'Safety'],
  },
  {
    id: 'octopus',
    question: 'Will there be an octopus (same player scores touchdown and two point conversion in the same drive)',
    type: 'yesno',
    options: ['Yes', 'No'],
  },
  {
    id: 'scorigami',
    question: 'Will there be a scorigami (a score that has never happened before)',
    type: 'yesno',
    options: ['Yes', 'No'],
  },
] as const;

export type PropBetQuestion = typeof PROP_BET_QUESTIONS[number];
export type PropBetAnswers = Record<string, string>;

export interface PropBet {
  name: string;
  answers: PropBetAnswers;
}

// Nostr event kinds for prop bets
export const PROP_BET_KINDS = {
  BET: 39553,           // Individual bet submission (addressable by d-tag)
  CONFIG: 31359,        // Game configuration and lock status (single instance, d='superbowl-2025')
  ANSWERS: 32501,       // Official answers (single instance, d='superbowl-2025')
} as const;

export const GAME_ID = 'superbowl-2025';
