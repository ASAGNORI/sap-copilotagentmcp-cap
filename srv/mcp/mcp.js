const express = require("express");

// ---- CONFIG ----
// Coloca isso no ambiente: SAP_API_KEY=<sua_api_key_do_hub>
const SAP_API_KEY = "Xvhw83AAeZ8Ym4zYBKNB0xgwzy8qZRoa";

// Ajuste conforme a API do Sandbox que você escolher
// Exemplo de base (você troca depois):
const SAP_BASE = process.env.SAP_BASE || "https://sandbox.api.sap.com";

module.exports = (app) => {
  const router = express.Router();
  router.use(express.json());

  // Health check
  router.get("/health", (_, res) => res.json({ ok: true }));

  // 1) Handshake / capabilities simplificado (lista tools)
  router.get("/", (_, res) => {
    res.json({
      name: "lab2-mcp-cap",
      version: "0.1.0",
      tools: [
        {
          name: "sap_s4_get_business_partner",
          description: "Busca Business Partner no S/4 Sandbox (API Hub) por ID",
          inputSchema: {
            type: "object",
            properties: { bpId: { type: "string" } },
            required: ["bpId"],
          },
        },
        {
          name: "mock_get_sales_order_status",
          description: "Mock: retorna status de Sales Order",
          inputSchema: {
            type: "object",
            properties: { salesOrder: { type: "string" } },
            required: ["salesOrder"],
          },
        },
      ],
    });
  });

  // 2) Endpoint genérico pra executar tool
  router.post("/call", async (req, res) => {
    try {
      const { tool, input } = req.body || {};
      if (!tool) return res.status(400).json({ error: "Missing tool" });

      if (tool === "mock_get_sales_order_status") {
        return res.json({
          content: [
            { type: "text", text: `SO ${input.salesOrder} = APPROVED (mock)` },
          ],
        });
      }

      if (tool === "sap_s4_get_business_partner") {
        if (!SAP_API_KEY) {
          return res.status(500).json({ error: "SAP_API_KEY not set" });
        }

        // ⚠️ Você vai trocar o path conforme a API real do sandbox
        // Exemplo comum (OData): /s4hanacloud/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner('<ID>')
        const url =
          `${SAP_BASE}/s4hanacloud/sap/opu/odata/sap/API_BUSINESS_PARTNER/` +
          `A_BusinessPartner('${encodeURIComponent(input.bpId)}')?$format=json`;

        const r = await fetch(url, {
          headers: {
            APIKey: SAP_API_KEY,
            Accept: "application/json",
          },
        });

        if (!r.ok) {
          const txt = await r.text();
          return res
            .status(r.status)
            .json({ error: "SAP call failed", details: txt });
        }

        const data = await r.json();
        const bp = data?.d || data;

        return res.json({
          content: [{ type: "json", json: bp }],
        });
      }

      return res.status(400).json({ error: `Unknown tool: ${tool}` });
    } catch (e) {
      return res
        .status(500)
        .json({ error: "Tool execution error", details: e.message });
    }
  });

  app.use("/mcp", router);
};
