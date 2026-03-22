const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { checkConnection } = require('./services/jira-api.service.js');
const { dispatch, toolDefinitions } = require('./tools/index.js');
const logger = require('./utils/logger.js');
const dotenv = require('dotenv');
const z = require('zod');

// Load environment variables
dotenv.config();

async function main() {
  const server = new McpServer(
    {
      name: process.env.MCP_SERVER_NAME || 'jira-mcp',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Define Zod schemas for each tool's arguments
  const schemas = {
    getJiraTicket: z.object({
      ticketKey: z.string().regex(/^[A-Z][A-Z0-9]+-\d+$/, {
        message: 'Invalid issue key format. Expected format: PROJ-123',
      }),
      fields: z.array(z.string()).optional(),
    }),
    searchJiraIssues: z.object({
      jql: z.string().min(1),
      maxResults: z.number().int().min(1).optional(),
      startAt: z.number().int().min(0).optional(),
    }),
    getJiraComments: z.object({
      ticketKey: z.string().regex(/^[A-Z][A-Z0-9]+-\d+$/),
    }),
    getJiraAttachments: z.object({
      ticketKey: z.string().regex(/^[A-Z][A-Z0-9]+-\d+$/),
    }),
    getJiraTransitions: z.object({
      ticketKey: z.string().regex(/^[A-Z][A-Z0-9]+-\d+$/),
    }),
  };

  // Register tools
  for (const def of toolDefinitions) {
    server.registerTool(def.name, {
      description: def.description,
      inputSchema: schemas[def.name],
      // output can be any; we send JSON string
      async handler(args) {
        logger.debug('Tool call', { tool: def.name, args });
        try {
          const result = await dispatch(def.name, args);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        } catch (error) {
          logger.error('Tool error', { tool: def.name, error: error.message });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  error: true,
                  message: error.message,
                  code: error.code || 'TOOL_ERROR',
                }),
              },
            ],
            isError: true,
          };
        }
      },
    });
  }

  // Set up signal handlers for graceful shutdown
  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully`);
    await server.close();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  // Handle uncaught errors
  process.on('unhandledRejection', (error) => {
    logger.error('Unhandled promise rejection', { error: error.message });
  });

  process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception', { error: error.message });
    process.exit(1);
  });

  // Start the server
  try {
    const transport = new StdioServerTransport();

    logger.info('Starting Jira MCP Server', {
      serverName: process.env.MCP_SERVER_NAME || 'jira-mcp',
      jiraUrl: process.env.JIRA_BASE_URL,
    });

    // Verify Jira connection before accepting requests
    logger.info('Verifying Jira connection...');
    try {
      const health = await checkConnection();
      logger.info('Jira connection verified', {
        version: health.version,
        baseUrl: health.baseUrl,
      });
    } catch (error) {
      logger.error('Failed to connect to Jira - server will not start', {
        error: error.message,
      });
      process.exit(1);
    }

    await server.connect(transport);
    logger.info('Jira MCP Server listening on stdio');
  } catch (error) {
    logger.error('Failed to start MCP server', { error: error.message });
    process.exit(1);
  }
}

main().catch((error) => {
  logger.error('Fatal error in main', { error: error.message, stack: error.stack });
  process.exit(1);
});
