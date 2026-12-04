"""Forward read-only demo telemetry from the Trading-ai Windows bridge."""

import argparse
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

MAX_RESPONSE = 2_000_000


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def origin(value):
    parsed = urllib.parse.urlsplit(value)
    local = parsed.hostname in {"localhost", "127.0.0.1", "::1"}
    if (
        (parsed.scheme != "https" and not (parsed.scheme == "http" and local))
        or not parsed.hostname
        or parsed.username or parsed.password
        or parsed.path not in ("", "/") or parsed.query or parsed.fragment
    ):
        raise ValueError("Use an HTTPS origin, or HTTP on loopback")
    return value.rstrip("/")


def exchange(opener, url, token, data=None):
    body = json.dumps(data).encode("utf-8") if data is not None else None
    headers = {"Authorization": f"Bearer {token}", "Accept": "application/json"}
    if body is not None:
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(url, data=body, headers=headers)
    with opener.open(request, timeout=7) as response:
        content = response.read(MAX_RESPONSE + 1)
    if len(content) > MAX_RESPONSE:
        raise ValueError("Telemetry exceeds the permitted size")
    return json.loads(content)


def minimal_telemetry(snapshot):
    if (
        snapshot.get("mode") != "READ_ONLY"
        or snapshot.get("account", {}).get("account_type") != "DEMO"
        or snapshot.get("broker_orders") is not False
    ):
        raise ValueError("Expected read-only DEMO account telemetry")
    return {
        "accountType": "DEMO",
        "mode": "READ_ONLY",
        "brokerOrders": False,
        "observedAt": snapshot["timestamp"],
        "positions": snapshot.get("open_positions"),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--once", action="store_true", help="Send one heartbeat and exit")
    args = parser.parse_args()
    source = origin(os.getenv("ATLAS_MT5_SOURCE", "http://127.0.0.1:8765"))
    destination = origin(os.environ["ATLAS_COMMAND_ORIGIN"])
    source_token = os.environ["ATLAS_MT5_BRIDGE_TOKEN"].strip()
    destination_token = os.environ["ATLAS_BRIDGE_TOKEN"].strip()
    if not source_token or len(destination_token) < 32 or source_token == destination_token:
        raise SystemExit("Configure separate source and destination bridge tokens")
    opener = urllib.request.build_opener(NoRedirect())
    delay = 15
    while True:
        try:
            snapshot = exchange(opener, source + "/telemetry", source_token)
            result = exchange(opener, destination + "/api/bridge/heartbeat", destination_token, minimal_telemetry(snapshot))
            if not result.get("accepted"):
                raise ValueError("Heartbeat was not accepted")
            print("MT5 DEMO heartbeat accepted", flush=True)
            delay = 15
            if args.once:
                return
        except (OSError, ValueError, KeyError, AttributeError) as exc:
            detail = f"HTTP {exc.code}" if isinstance(exc, urllib.error.HTTPError) else type(exc).__name__
            print(f"MT5 DEMO heartbeat unavailable ({detail})", flush=True)
            if args.once:
                raise SystemExit(1)
            delay = min(delay * 2, 60)
        time.sleep(delay)


if __name__ == "__main__":
    main()
