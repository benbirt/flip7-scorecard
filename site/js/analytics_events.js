// What usage analytics counts and when, with no DOM or PostHog, so that
// tests/ can check it under Node.

export const PRODUCTION_HOST = "flip7.benbirt.io";

// env fields match location.hostname and the navigator properties.
export function mayCount(env) {
  return (
    env.hostname === PRODUCTION_HOST && !env.webdriver && env.doNotTrack !== "1" && env.globalPrivacyControl !== true
  );
}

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
