import unittest
from types import SimpleNamespace

from mt5_investor_forwarder import terminal_snapshot


class Terminal:
    ACCOUNT_TRADE_MODE_DEMO = 0

    def __init__(self):
        self.account = dict(login=123456789, server="FxPro-Test-Demo", company="FxPro Test",
                            trade_mode=0, trade_allowed=False)
        self.terminal = dict(connected=True, trade_allowed=False)
        self.closed = False
        self.switched = False
        self.reads = 0

    def initialize(self, path, *, timeout):
        return path == "terminal64.exe" and timeout == 4000

    def account_info(self):
        self.reads += 1
        snapshot = dict(self.account)
        if self.switched and self.reads > 1:
            snapshot["login"] = 111111111
        snapshot["balance"] = 500.0 + self.reads  # May change without account switch.
        return SimpleNamespace(**snapshot)

    def terminal_info(self):
        return SimpleNamespace(**self.terminal)

    def positions_total(self):
        return 0

    def shutdown(self):
        self.closed = True


class VerifyInvestorTerminal(unittest.TestCase):
    config = ("123456789", "FxPro-Test-Demo", "terminal64.exe")

    def test_verified_and_minimal(self):
        terminal = Terminal()
        result = terminal_snapshot(terminal, self.config)
        self.assertEqual(result["provider"], "FXPRO_MT5")
        self.assertEqual(result["positions"], 0)
        self.assertIs(result["brokerOrders"], False)
        self.assertNotIn("balance", result)
        self.assertTrue(terminal.closed)

    def test_fails_closed_and_shuts_down(self):
        for field, value in [("login", 111111111), ("server", "Other"), ("company", "Other"),
                             ("trade_mode", 2), ("trade_allowed", True), ("trade_allowed", None)]:
            with self.subTest(field=field, value=value):
                terminal = Terminal()
                terminal.account[field] = value
                with self.assertRaisesRegex(ValueError, "investor_demo_verification_failed"):
                    terminal_snapshot(terminal, self.config)
                self.assertTrue(terminal.closed)

    def test_terminal_algo_and_switch_are_rejected(self):
        terminal = Terminal()
        terminal.terminal["trade_allowed"] = True
        with self.assertRaisesRegex(ValueError, "investor_demo_verification_failed"):
            terminal_snapshot(terminal, self.config)
        terminal = Terminal()
        terminal.switched = True
        with self.assertRaisesRegex(ValueError, "account_changed_during_read"):
            terminal_snapshot(terminal, self.config)


if __name__ == "__main__":
    unittest.main()

