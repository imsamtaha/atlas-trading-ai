# ATLAS Command Center by JUST AI

A private, bilingual PAPER operations app that combines both Atlas Command Center decks. It contains a 3D Tiger dashboard, a five-seat deterministic ATLAS CORE council and training tracker with historical PAPER evaluations, a server-side paper Risk Governor and decision log, an MT5 DEMO bridge view, and ATLAS AI with per-user history, memory notes and dated follow-ups. The application has no broker order route.

## Start in Ubuntu

Node.js 24.4+ is required. The application has no npm dependencies.

```bash
npm test
npm run dev
```

Open http://127.0.0.1:3000 on the same device. The isolated preview uses separately persisted SQLite data with demo access. Stop it with Ctrl+C. In private mode use `cp .env.example .env`, set a long unique owner password and session secret, and run `npm start`. Set `ATLAS_SECURE_COOKIE=false` only for loopback HTTP. Use HTTPS and secure cookies for a remote private instance. For Docker, mount a writable persistent volume at `/data` when using SQLite.

## Enable Supabase

Apply the checked-in migration to your intended project after review. Provision a Supabase Auth user, add a workspace row and give the user a membership. Run the following in the Supabase SQL Editor using the actual Auth user UUID.

```sql
insert into public.atlas_cc_state (id) values ('atlas');
insert into public.atlas_cc_members (workspace_id, user_id, role)
values ('atlas', 'AUTH-USER-UUID', 'owner');
```

Set `SUPABASE_URL` to the HTTPS project origin without `/rest/v1`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` in server configuration. Workspace IDs are entered at sign-in. `viewer` members can read dashboard data and use their own assistant, while `owner` members can also change PAPER governance state. The bridge token is scoped to `ATLAS_WORKSPACE` for this deployment. Use a separate deployment or secret boundary for each additional bridge tenant. Session cookies expire after four hours. Rotate the session secret if existing sessions must be invalidated immediately.

## Start ATLAS CORE (PAPER replay only)

Open the Council tab as a workspace owner. Upload
`examples/synthetic-paper-replay.json` for a local smoke test. It contains
fabricated bars, not price history or evidence of trading performance. The
five seats report market regime, volatility-scaled momentum, breakout setup,
risk governance, and a separate data audit. A direction requires at least
two of the three directional ballots, with neither oversight seat vetoing.
Viewers can inspect results. `GET /api/core` exposes authenticated status
and `POST /api/core/replay` records one authenticated owner replay. The most
recent 20 results are saved in the workspace. It does not place orders or
re-enable a paused risk governor. These are deterministic agents; no LLM
or trained model is required or silently promoted.

Replay uses up to 100 completed UTC bars, without fabricated gaps or
price corrections. ATLAS CORE can sort bars and remove exact duplicates.
It abstains on conflicting bars, market-data gaps, open bars or invalid
risk evidence; it cannot rewrite risk policy or alter source data.
Replay input timestamps must be bar-open times. The scenario date is the
UTC date on which the last bar closed. Supported intervals: 1m, 5m, 15m,
1h, and 1d. Use a contiguous segment, never fill gaps to force a result.

### cTrader Demo monitoring

Set `ATLAS_CTRADER_CLIENT_ID`, `ATLAS_CTRADER_CLIENT_SECRET`,
`ATLAS_CTRADER_ACCESS_TOKEN`, and `ATLAS_CTRADER_DEMO_LOGIN` using the
server's secrets/configuration store. The OAuth grant must be read-only
(`SCOPE_VIEW`). The monitor uses only the [cTrader demo JSON endpoint](https://help.ctrader.com/open-api/proxies-endpoints/).
It verifies app authorization, the exact non-live account, and account
authorization. It sends no orders and does not fetch a quote feed.
An unconfigured or stale connection is shown as unverified. Only transient
transport failures get one immediate retry, followed by backoff; auth
rejection never triggers an immediate retry. Run a single monitor process
per workspace. Real credentials are not exercised by repository tests.

The existing Supabase workspace tables can persist current CORE state
without a separate table or another migration if already provisioned.
For a new test/deploy, run the existing migration against the approved
project only. The cTrader monitor writes only private, sanitized demo
connection status, not access keys.

## Connect the Windows bridge

This is compatible with `scripts/atlas_mt5_telemetry_bridge.py` in [Trading-ai](https://github.com/imsamtaha/Trading-ai). Run the existing source from the Trading-ai checkout on the Windows host with an MT5 demo terminal, `ATLAS_MT5_BRIDGE_HOST=127.0.0.1`, a unique `ATLAS_MT5_BRIDGE_TOKEN`, and `ATLAS_LIVE_DEMO=false`. Keep the same source token in the command-center forwarder environment. The destination has a separate `ATLAS_BRIDGE_TOKEN` configured on the app server.

From PowerShell in the command-center checkout on Windows:

```powershell
$env:ATLAS_MT5_SOURCE = 'http://127.0.0.1:8765'
$env:ATLAS_COMMAND_ORIGIN = 'https://YOUR-PRIVATE-ATLAS-ORIGIN'
python bridge/mt5_forwarder.py --once
```

Supply both tokens through your environment or secret manager. Once the one-shot check is accepted and the dashboard shows a fresh connection, run the forwarder without `--once` for continuous heartbeats. The forwarder sends status, timestamp and position count only. The app rejects real accounts, write-enabled telemetry and stale samples. A connection becomes stale after 90 seconds.

## ATLAS Intelligence Council training

Run a scikit-learn session from the [Trading-ai](https://github.com/imsamtaha/Trading-ai/blob/main/docs/council/INDEX.md#offline-mlflow-research) checkout with the training dependencies and an MLflow server that supports its model registry:

```bash
python -m atlas_training.train_agent --agent trend --csv data/XAUUSD_M15.csv \
  --mlflow-uri http://127.0.0.1:5000 --council-report data/council_training_review.json
```

In the private Command Center, open **ATLAS Intelligence Council** and import the generated JSON as a workspace owner. Viewers can read imported results. The tracker shows up to 250 recent sessions per workspace, deduplicated by MLflow run ID. **Pending review** refers to the trainer's STC-04 and STC-09 review queue. The reports record offline classifier evaluation. Importing them grants no execution or model promotion authority.

To record reports from a training job, set a separate `ATLAS_TRAINING_TOKEN` of at least 32 characters on the Command Center and load the same secret on the training host. Use a private HTTPS Command Center origin. After a successful trainer run, send its report to the workspace configured by `ATLAS_WORKSPACE`:

```bash
curl --fail-with-body --silent --show-error --retry 3 \
  -H "Authorization: Bearer ${ATLAS_TRAINING_TOKEN:?}" \
  -H 'Content-Type: application/json' \
  --data-binary @data/council_training_review.json \
  "${ATLAS_COMMAND_ORIGIN:?}/api/council/training"
```

Use a distinct report path for concurrent training jobs. An already recorded run returns HTTP 200. A newly imported run returns HTTP 201.

## ATLAS AI

Local mode supports readiness, council, risk and bridge questions in both languages. It carries forward the previous conversation topic, recalls explicitly saved notes and surfaces the earliest open due-date. Saving a follow-up gives it a persistent open/completed status. Chat, notes and follow-ups are isolated by workspace and signed-in user. The demo is a single synthetic user.

For open-ended model-generated answers, explicitly enable Claude with `ATLAS_AI_PROVIDER=anthropic`, `ANTHROPIC_API_KEY`, and `ANTHROPIC_MODEL`. This sends the question, recent dialogue, saved notes and selected follow-up context to your provider. API keys and account IDs are excluded. When the provider is unavailable the answer is labeled local fallback. Atlas AI answers and summarizes. It has no broker or other write tools.

## Evidence and limits

- The remaining historical agent evaluations are sourced from the two PDF decks. Missing metrics stay blank.
- The server enforces a 0.70% auto-pause threshold, 1:20 weekend leverage cap and 1:3 to 1:4 reward-to-risk band on user-entered PAPER scenarios. Resume needs owner access and a manually reported value below the threshold. This app does not gate transactions in any separate runtime.
- MT5 connection status comes only from a fresh authenticated demo heartbeat. Agent figures come from the supplied evaluation decks, whose source image also supplied the Tiger crop.

## Select the demo provider and verify FxPro MT5

On the Council tab, the owner can select **FxPro MT5 Demo** (default) or
**cTrader Demo**. The choice is stored per workspace; it does not change or
enable broker execution. Both connection statuses remain visible.

Enter the expected numeric login as `ATLAS_MT5_DEMO_LOGIN` in the private
ATLAS dashboard environment, never in source code. On the dedicated Windows
MT5 terminal, log in using the FxPro **investor password** and exact demo
server, turn off Algo Trading, and close any live terminal. This forwarder
attaches to the already signed-in terminal and never receives the password.
Install the official MetaTrader5 Python package on that host. Set the same
`ATLAS_MT5_DEMO_LOGIN`, exact `ATLAS_MT5_DEMO_SERVER`, the
`ATLAS_MT5_DEMO_TERMINAL_PATH`, the private HTTPS `ATLAS_COMMAND_ORIGIN`,
and the workspace's `ATLAS_BRIDGE_TOKEN` in the forwarder's private process
environment. Confirm the first authenticated heartbeat:

```powershell
python bridge/mt5_investor_forwarder.py --once
```

Run without `--once` for continued monitoring. The destination rejects
legacy heartbeat envelopes when an expected login is configured, and won't
show the selected FxPro account as connected without a fresh, exact-match
investor heartbeat. Only a masked login is displayed. A connected broker
account does not supply a settled ATLAS PAPER journal, does not start model
training, and does not authorize orders. Upload authentic settled PAPER
research records to the separate private training job, not broker account
history or the sample replay fixture.
