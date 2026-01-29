// srv/mcp/mcp-http.js
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createStreamableHttpServer } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

export function mountMcp(app) {
  const CAP_BASE = process.env.CAP_BASE || "https://lab2-mcp-cap.cfapps.us10-001.hana.ondemand.com";

  async function callCap(tool, input) {
    const r = await fetch(`${CAP_BASE}/mcp/call`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tool, input }),
    });
    if (!r.ok) throw new Error(`CAP tool call failed (${r.status})`);
    return await r.json();
  }

  const mcp = new McpServer({ name: "lab2-mcp-cap", version: "1.0.0" });

  mcp.tool(
    "mock_get_sales_order_status",
    "Mock: retorna status de Sales Order",
    {
      type: "object",
      properties: { salesOrder: { type: "string" } },
      required: ["salesOrder"],
      additionalProperties: false
    },
    async ({ salesOrder }) => callCap("mock_get_sales_order_status", { salesOrder })
  );

  mcp.tool(
    "sap_s4_get_business_partner",
    "Busca Business Partner no S/4 Sandbox",
    {
      type: "object",
      properties: { bpId: { type: "string" } },
      required: ["bpId"],
      additionalProperties: false
    },
    async ({ bpId }) => callCap("sap_s4_get_business_partner", { bpId })
  );

  // Handler HTTP MCP (JSON-RPC + streaming)
  const handler = createStreamableHttpServer(mcp);

  // Monta em /mcp (isso é o que o Copilot vai POSTar)
  app.use("/mcp", (req, res) => handler(req, res));
}