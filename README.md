# ATLAS Command Center by JUST AI

A private, bilingual PAPER operations app that combines both Atlas Command Center decks. It contains a 3D Tiger dashboard, an ATLAS Intelligence Council training tracker with historical PAPER evaluations, a server-side paper Risk Governor and decision log, an MT5 DEMO bridge view, and ATLAS AI with per-user history, memory notes and dated follow-ups. The application has no broker order route.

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

The Council's quantitative signal study card shows the 5 December 2026
synthetic OHLCV results and gives signed-in workspace members the
[original PDF](public/research/ATLAS_scikit-learn_Report.pdf). The 51.2% holdout
accuracy and 0.519 ROC-AUC are research figures. The card is separate from
workspace training-session imports.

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
