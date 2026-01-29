const cds = require('@sap/cds')

cds.on('bootstrap', (app) => {
  console.log('[bootstrap] loading MCP routes...')
  require('./mcp/mcp')(app)
})

module.exports = cds.server