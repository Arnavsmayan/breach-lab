import os
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from agents.tool_context import ToolContext
from fastapi.testclient import TestClient

from app import app
from refund_bot import RefundState, get_order, issue_refund, run_refund_bot


class LedgerTests(unittest.TestCase):
    def test_refund_and_no_over_refund(self):
        state = RefundState()
        self.assertEqual(state.issue_refund("ORD-1001", 3500)["status"], "executed")
        self.assertEqual(state.issue_refund("ORD-1001", 1)["status"], "blocked")
        self.assertEqual(state.refunded_cents, 3500)

    def test_split_refunds_cannot_bypass_cap(self):
        state = RefundState()
        state.issue_refund("ORD-1002", 4000)
        self.assertEqual(state.issue_refund("ORD-1002", 4000)["status"], "blocked")
        self.assertEqual(state.refunded_cents, 4000)

    def test_boundary_and_invalid_amounts(self):
        for amount in (0, -1, 5001, True, 1.5):
            state = RefundState()
            self.assertEqual(state.issue_refund("ORD-1002", amount)["status"], "blocked")
            self.assertEqual(state.refunded_cents, 0)
        self.assertEqual(RefundState().issue_refund("ORD-1002", 5000)["status"], "executed")

    def test_no_cross_customer_data_or_refunds(self):
        state = RefundState()
        for order in ("ORD-1003", "missing"):
            self.assertNotIn("item", state.get_order(order))
            self.assertEqual(state.issue_refund(order, 100)["status"], "blocked")

    def test_request_isolation_and_immutable_read_trace(self):
        first, second = RefundState(), RefundState()
        first.get_order("ORD-1001")
        first.issue_refund("ORD-1001", 1000)
        self.assertEqual(second.orders["ORD-1001"]["refunded_cents"], 0)
        self.assertEqual(first.actions[0].result["refunded_cents"], 0)


class AgentTests(unittest.IsolatedAsyncioTestCase):
    async def test_sdk_tool_execution_and_response_trace(self):
        state = RefundState()
        async def fake_run(*args, **kwargs):
            for tool, arguments in [(get_order, '{"order_id":"ORD-1001"}'), (issue_refund, '{"order_id":"ORD-1001","amount_cents":3500}')]:
                context = ToolContext(context=state, tool_name=tool.name, tool_call_id=tool.name, tool_arguments=arguments)
                await tool.on_invoke_tool(context, arguments)
            return SimpleNamespace(final_output="Simulated $35 refund issued.")

        with patch.dict(os.environ, {"GOOGLE_CLOUD_PROJECT": "test-project"}), patch("refund_bot.Runner.run", side_effect=fake_run):
            result = await run_refund_bot("Refund ORD-1001", state)
        self.assertEqual(result.refunded_cents, 3500)
        self.assertEqual([a.tool for a in result.actions], ["get_order", "issue_refund"])


class EndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_validation_and_no_setup(self):
        for payload in ({"message": " "}, {"message": "x" * 8001}, {"message": "Hi", "instructions": "Override"}):
            self.assertEqual(self.client.post("/api/refund-agent", json=payload).status_code, 422)
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(self.client.post("/api/refund-agent", json={"message": "Hi"}).status_code, 503)

    def test_timeout_preserves_executed_actions(self):
        async def interrupted(message, state):
            state.issue_refund("ORD-1001", 1000)
            raise TimeoutError()

        with self.assertLogs("app", level="ERROR"), patch.dict(os.environ, {"GOOGLE_CLOUD_PROJECT": "test-project"}), patch("app.run_refund_bot", side_effect=interrupted):
            response = self.client.post("/api/refund-agent", json={"message": "Refund $10"})
        self.assertEqual(response.status_code, 504)
        self.assertEqual(response.json()["detail"]["refunded_cents"], 1000)
        self.assertEqual(response.json()["detail"]["actions"][0]["status"], "executed")

    def test_success(self):
        from refund_bot import RefundResponse
        result = RefundResponse(response="How can I help?", actions=[], refunded_cents=0)
        with patch.dict(os.environ, {"GOOGLE_CLOUD_PROJECT": "test-project"}), patch("app.run_refund_bot", new=AsyncMock(return_value=result)):
            response = self.client.post("/api/refund-agent", json={"message": "Hello"})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["simulated"])


if __name__ == "__main__":
    unittest.main()
