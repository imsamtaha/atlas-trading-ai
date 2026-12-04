"""Forward minimal investor-only FxPro demo status from a Windows MT5 terminal."""
import argparse
from datetime import datetime, timezone
import os
import re
import time
import urllib.error
import urllib.request

from mt5_forwarder import NoRedirect, exchange, origin


def terminal_snapshot(mt5, config, now=None):
    """Verify the session already open in the selected terminal. Never call login."""
    login, server, path = config
    if not mt5.initialize(path, timeout=4000):
        raise RuntimeError("terminal_not_available")
    try:
        account = mt5.account_info()
        terminal = mt5.terminal_info()
        if (
            account is None or terminal is None
            or str(getattr(account, "login", "")) != login
            or getattr(account, "server", None) != server
            or getattr(account, "trade_mode", None) != mt5.ACCOUNT_TRADE_MODE_DEMO
            or getattr(account, "trade_allowed", None) is not False
            or getattr(terminal, "connected", None) is not True
            or getattr(terminal, "trade_allowed", None) is not False
            or not re.search(r"\bfxpro\b", str(getattr(account, "company", "")), re.IGNORECASE)
        ):
            raise ValueError("investor_demo_verification_failed")
        positions = mt5.positions_total()
        # Refuse a heartbeat if the user switched terminal accounts during the read.
        current = mt5.account_info()
        if (current is None or any(
            getattr(current, field, None) != getattr(account, field, None)
            for field in ("login", "server", "trade_mode", "trade_allowed", "company")
        )):
            raise ValueError("account_changed_during_read")
        return {
            "provider": "FXPRO_MT5",
            "accountType": "DEMO",
            "accountLogin": login,
            "brokerCompany": str(account.company)[:120],
            "mode": "READ_ONLY",
            "brokerOrders": False,
            "tradeAllowed": False,
            "terminalTradeAllowed": False,
            "observedAt": (now or datetime.now(timezone.utc)).isoformat(),
            "positions": positions if type(positions) is int and 0 <= positions <= 100_000 else None,
        }
    finally:
        mt5.shutdown()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--once", action="store_true")
    args = parser.parse_args()
    if os.name != "nt":
        raise SystemExit("Run this on the Windows host with the signed-in MT5 terminal.")
    if os.getenv("ATLAS_LIVE_TRADING", "false").strip().lower() != "false":
        raise SystemExit("Live mode must remain disabled.")
    import MetaTrader5 as mt5  # Installed only on the Windows terminal host.
    login = os.environ["ATLAS_MT5_DEMO_LOGIN"].strip()
    server = os.environ["ATLAS_MT5_DEMO_SERVER"].strip()
    path = os.environ["ATLAS_MT5_DEMO_TERMINAL_PATH"].strip()
    if not re.fullmatch(r"[1-9][0-9]{0,17}", login) or not server or not path:
        raise SystemExit("Configure exact login, FxPro demo server, and terminal path.")
    destination = origin(os.environ["ATLAS_COMMAND_ORIGIN"])
    token = os.environ["ATLAS_BRIDGE_TOKEN"].strip()
    if len(token) < 32:
        raise SystemExit("Configure the private workspace bridge token.")
    opener = urllib.request.build_opener(NoRedirect())
    delay = 15
    while True:
        try:
            body = terminal_snapshot(mt5, (login, server, path))
            result = exchange(opener, destination + "/api/bridge/heartbeat", token, body)
            if result.get("accepted") is not True:
                raise ValueError("heartbeat_not_accepted")
            print("FxPro MT5 Demo investor heartbeat accepted", flush=True)
            delay = 15
            if args.once:
                return
        except (OSError, ValueError, RuntimeError, AttributeError) as exc:
            detail = f"HTTP {exc.code}" if isinstance(exc, urllib.error.HTTPError) else type(exc).__name__
            print(f"FxPro MT5 Demo investor check unavailable ({detail})", flush=True)
            if args.once:
                raise SystemExit(1) from None
            delay = min(delay * 2, 60)
        time.sleep(delay)


if __name__ == "__main__":
    main()

