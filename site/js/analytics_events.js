// Where usage analytics counts and what it sends, with no DOM or PostHog, so
// that tests/ can check it under Node.

// The only address visits are counted at.
export const PRODUCTION_HOST = "flip7.benbirt.io";

// Events sent besides "$pageview". Keep player names and scores out of them.

export function gameStarted(game, { rematch }) {
  return {
    name: "game_started",
    players: game.players.length,
    target: game.target,
    vengeance: game.vengeance,
    rematch,
  };
}

// celebration is the Settings choice, including "random".
export function gameWon(game, celebration) {
  return {
    name: "game_won",
    players: game.players.length,
    rounds: game.rounds.length,
    vengeance: game.vengeance,
    celebration,
  };
}
