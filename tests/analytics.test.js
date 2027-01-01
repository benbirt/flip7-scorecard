import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { mayCount as mayCountAt, withoutContent } from "../site/js/analytics.js";
import { gameStarted, gameWon, PRODUCTION_HOST } from "../site/js/analytics_events.js";
import * as G from "../site/js/game.js";

const mayCount = (env) => mayCountAt(env, PRODUCTION_HOST);

const visitor = {
  hostname: PRODUCTION_HOST,
  webdriver: false,
  doNotTrack: null,
  globalPrivacyControl: undefined,
};

test("only an ordinary visit to the deployed site is counted", () => {
  assert.equal(mayCount(visitor), true);
  assert.equal(mayCount({ ...visitor, doNotTrack: "0" }), true);
  assert.equal(mayCount({ ...visitor, globalPrivacyControl: false }), true);
  for (const change of [
    { hostname: "localhost" },
    { hostname: "127.0.0.1" },
    { hostname: "benbirt.github.io" },
    { hostname: `evil.${PRODUCTION_HOST}` },
    { webdriver: true },
    { doNotTrack: "1" },
    { globalPrivacyControl: true },
  ]) {
    assert.equal(mayCount({ ...visitor, ...change }), false, JSON.stringify(change));
  }
});

test("the page's title and what follows \"#\" in an address are not sent", () => {
  const timestamp = new Date();
  const event = {
    event: "$pageview",
    timestamp,
    properties: {
      title: "Secret",
      $current_url: "https://x.test/a?b=1#Secret",
      $pathname: "/a",
      players: 3,
      rematch: false,
      $referrer: null,
    },
    $set_once: { $initial_current_url: "https://x.test/#Secret", list: ["http://x.test/#Secret"] },
  };
  assert.deepEqual(withoutContent(event), {
    event: "$pageview",
    timestamp,
    properties: { $current_url: "https://x.test/a?b=1", $pathname: "/a", players: 3, rematch: false, $referrer: null },
    $set_once: { $initial_current_url: "https://x.test/", list: ["http://x.test/"] },
  });
});

test("events describe the game's shape, without names or scores", () => {
  let game = G.newGame(["Ana Secret", "Bo Secret", "Cy Secret"], { target: 150, vengeance: true });
  assert.deepEqual(gameStarted(game, { rematch: false }), {
    name: "game_started",
    players: 3,
    target: 150,
    vengeance: true,
    rematch: false,
  });
  assert.equal(gameStarted(G.rematch(game), { rematch: true }).rematch, true);

  const [a, b, c] = game.players;
  game = G.addRound(game, { [a.id]: 77, [b.id]: -3, [c.id]: 0 });
  game = G.addRound(game, { [a.id]: 88, [b.id]: 0, [c.id]: 12 });
  const won = gameWon(game, "random");
  assert.deepEqual(won, { name: "game_won", players: 3, rounds: 2, vengeance: true, celebration: "random" });
  assert.doesNotMatch(JSON.stringify([gameStarted(game, { rematch: false }), won]), /Secret|77|88|165/);
});

test("the built site serves PostHog apart from its own code", () => {
  const site = new URL("../public/", import.meta.url);
  const own = readFileSync(new URL("js/analytics.js", site), "utf8");
  assert.match(own, /import\("\.\/posthog\.js"\)/);
  const sdk = readFileSync(new URL("js/posthog.js", site), "utf8");
  // Self-contained: no static imports.
  assert.doesNotMatch(sdk, /\bimport\s*(\{[^}]*\}|\*\s*as\s+\w+|\w+)?\s*(from)?\s*["']/);
  assert.match(readFileSync(new URL("posthog-LICENSE.txt", site), "utf8"), /PostHog/);
});
