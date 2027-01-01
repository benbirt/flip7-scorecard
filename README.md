# Flip 7 Scorecard

A scorecard for the card game Flip 7, made for phones: <https://flip7.benbirt.io>

- Enter each round's scores on a big keypad, with buttons for a bust and the
  Flip 7 bonus (+15).
- **With a Vengeance**: turn it on when setting up a game to allow negative
  scores.
- Plays to 200 by default, or any target. The game ends after the round in
  which someone reaches it; the highest total wins, and players tied for the
  lead play another round.
- Shows the dealer, each player's place and points to go, and every round,
  any of which can be changed or deleted.
- Celebrates the winner with champagne, fireworks, confetti, a trophy or a
  surprise, chosen in Settings, with optional sound.
- Keeps the game in the browser's local storage, so a reload loses nothing.
  The game never leaves the browser. For what the deployed site counts, see
  [Usage analytics](#usage-analytics).

This is an unofficial scorecard. Flip 7 is a game by The Op.

## Development

The site is plain HTML, CSS and JavaScript modules, with no bundler or compile
step. The browser loads the modules in `site/js` as they are; the only build
step for the site copies `posthog-js` (`//site/js:posthog`) and its licence
(`//site:posthog_licence`) into it. TypeScript is used only for the PostHog
dashboard (`posthog/insights.ts`). Bazel runs the tests under Node and
assembles the site.

```sh
bazel test //...              # the tests in tests/ and //tools:bazelrc_test
bazel run //:serve            # the site at http://localhost:8080/
bazel build //:public         # the site as deployed, in bazel-bin/public
bazel run //tools:format      # format every file (benbirt/bazel-style)
bazel run //tools:lint        # lint the Starlark
```

The rules live in `site/js/game.js`, apart from the page so that they can be
tested on their own. `site/js/analytics_events.js` holds `PRODUCTION_HOST` and
the two events, split out the same way; `//tests:analytics_test` checks them
alongside `mayCount` in `site/js/analytics.js` and the built site in
`//:public`. `site/js/app.js` is the page, `site/js/celebrate.js` Flip 7's four
celebration scenes and `site/js/sound.js` its sound effects.

Four modules in `site/js` contain nothing specific to Flip 7: `analytics.js` is
the PostHog client, `celebration.js` the celebration overlay, `particles.js`
the particle system it draws with and `synth.js` the Web Audio synthesiser.
benbirt/skyjo-scorecard builds these four files and the development server
(`tools/serve/serve.js`, package `//tools/serve`) into its own site through a
`bazel_dep` on this module pinned by commit, so a change to any of them here
reaches that site when its pin moves.

## Usage analytics

The deployed site (`flip7.benbirt.io`) counts visits with PostHog on its EU
cloud (`eu.i.posthog.com`), in cookieless mode. The SDK stores nothing in the
browser: no cookies, local storage or session storage. (The scorecard keeps
the game in local storage under `flip7-scorecard/v1`; that is unrelated and
never sent.) PostHog's servers count daily visitors from a hash of IP address
and user agent with a salt discarded each day. Unique visitors are therefore
per day only, and person profiles are off.

All automatic collection in the SDK is off: autocapture, page leave, heatmaps,
session recording, surveys, feature flags, exceptions and web vitals. The SDK
loads no scripts from PostHog's servers
(`disable_external_dependency_loading`).

The only events sent are `$pageview` (from `site/js/analytics.js`) and the two
built in `site/js/analytics_events.js`:

- `$pageview`: once the page has loaded.
- `game_started`: when a game begins from the setup form or with Rematch.
  Properties: `players` (count), `target`, `vengeance` (boolean) and
  `rematch` (boolean).
- `game_won`: when saving or deleting a round turns an unfinished game into a
  won one. Properties: `players`, `rounds`, `vengeance` and `celebration` (the
  Settings choice, which may be `random`). Changing rounds so that a won game
  becomes unfinished and is won again counts again.

Player names and scores are never sent. PostHog's SDK adds the page's address,
without anything after `#`, and standard browser details (browser, OS, screen
size, language, time zone and referrer).

A visit is counted only when the hostname is `flip7.benbirt.io`, the browser
is not automated (`navigator.webdriver`), Do Not Track is not `"1"` and Global
Privacy Control is not on (`mayCount` in `site/js/analytics.js`).
Otherwise nothing is sent and `js/posthog.js` is never fetched, so
`bazel run //:serve`, tests and forks are not counted. Events triggered before
`js/posthog.js` has loaded are queued. If `js/posthog.js` cannot load (an ad
blocker, say), nothing is counted.

`posthog-js` is an npm dependency in `package.json` and `pnpm-lock.yaml`,
fetched by Bazel through `aspect_rules_js`. Install scripts are disabled in
`pnpm-workspace.yaml`. `//site/js:posthog` copies the package's
`dist/module.no-external.js` (about 470 kB; the one file in the package that
needs no others) to `js/posthog.js`, and `//site:posthog_licence` copies its
licence to `posthog-LICENSE.txt`.

Events go to a PostHog project shared with `benbirt.io`, `eavesbard.com` and
`tlog.benbirt.io`, told apart by host. The project token in
`site/js/analytics.js` is public and can only send events.

### Dashboard

The "Flip 7 Scorecard usage" dashboard lives in that PostHog project (306168);
the other sites' dashboards are managed in their own repositories. Its insights
are defined in `posthog/insights.ts`, written as `insights.json` by
`//posthog:insights` for `posthog/dashboard.tf`. The query builders
(`@benbirt/posthog-dashboard`), the `posthog_insights` macro and the OpenTofu
dashboard module come from [benbirt/posthog](https://github.com/benbirt/posthog),
pinned by commit in `MODULE.bazel`. The builders are typed against the `Event`
type in `posthog/insights.ts`, so a chart can only use an event and property
listed there. Because the site is plain JavaScript, `Event` is written by hand
to match `site/js/analytics.js` and `site/js/analytics_events.js`: an event or
property added to the site must be added to `Event` before a chart can use it.
Every insight counts only events whose `$host` is `flip7.benbirt.io`.
`tofu plan` does not check PostHog queries, so `//posthog:insights.check` runs
each one through PostHog's query API (needs `POSTHOG_API_KEY`). Any change made
in PostHog's UI is put back by the next apply.

OpenTofu runs through [rules_tofu](https://github.com/benbirt/rules_tofu):

```sh
bazel build //posthog           # validate the configuration (no credentials)
posthog/run.sh check-queries    # run //posthog:insights.check
posthog/run.sh plan             # preview changes (keys from KDE Wallet)
posthog/run.sh apply            # apply changes to PostHog
```

`.github/workflows/posthog.yml` calls benbirt/github-infra's `tofu.yml` to check
the queries and run OpenTofu in CI. For changes to `posthog/`, `MODULE.bazel`,
`MODULE.bazel.lock` or the workflow, it plans on pull requests and applies on
pushes to `main` (and manual runs on `main`). A daily run at 07:13 UTC checks
that PostHog still matches and opens a `drift` issue when it does not.

OpenTofu state lives in the Cloudflare R2 bucket `flip7-scorecard-tofu-state`,
used by nothing else. An account-owned Cloudflare API token
(`flip7-scorecard-tofu`) has Object Read & Write on that bucket only. R2's S3
keys come from it by Cloudflare's rule: the access key ID is the token's ID and
the secret is the SHA-256 of the token. The token's ID is in
`.github/workflows/posthog.yml` and `posthog/run.sh`, and changes if the token
is replaced.

CI needs two repository secrets, each set for Actions and again for Dependabot
(so that provider updates are planned):

- `CLOUDFLARE_API_TOKEN`: the `flip7-scorecard-tofu` token.
- `POSTHOG_API_KEY`: a personal API key labelled `eavesbard-config` in PostHog,
  limited to project 306168, with write access to dashboards and insights and
  read access to queries.

`posthog/run.sh` reads both from KDE Wallet, stored with:

```sh
nix shell nixpkgs#libsecret --command secret-tool store --label="Cloudflare flip7-scorecard-tofu" service cloudflare token flip7-scorecard-tofu
nix shell nixpkgs#libsecret --command secret-tool store --label="PostHog eavesbard-config" service posthog project 306168
```

## Deployment and updates

- `.github/workflows/ci.yml` calls benbirt/github-infra's `bazel-ci` action
  on pull requests and pushes to `main` to run tests, formatting and lint
  checks, and deploys `main` to GitHub Pages.
- [benbirt/github-infra](https://github.com/benbirt/github-infra) runs
  `scheduled-bazel-updates.yml` daily to open pull requests for Bazel, Bazel
  module and Node updates and turn on auto-merge; its
  `dependabot-auto-merge.yml` runs hourly to turn on auto-merge for the
  weekly npm, OpenTofu provider and GitHub Actions pull requests from
  `.github/dependabot.yml`. Both workflows use benbirt/github-infra's
  `AUTOMATION_TOKEN`, so this repository needs no `AUTOMATION_TOKEN` secret;
  pull requests merge once CI passes. To change an npm package version by
  hand, use the `pnpm` command in `MODULE.bazel`.
- The `flip7.benbirt.io` DNS record is in
  [benbirt/benbirt.io](https://github.com/benbirt/benbirt.io)'s `infra/`.
