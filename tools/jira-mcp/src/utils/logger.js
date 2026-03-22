const winston = require('winston');

const { combine, timestamp, errors, json, colorize, simple } = winston.format;

// Determine log format based on environment
const isDevelopment = process.env.NODE_ENV !== 'production';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    timestamp(),
    errors({ stack: true }),
    isDevelopment ? colorize() : json()
  ),
  defaultMeta: {
    service: process.env.MCP_SERVER_NAME || 'jira-mcp',
    version: '1.0.0'
  },
  transports: [
    new winston.transports.Console({
      format: isDevelopment ? combine(simple(), colorize()) : json()
    })
  ]
});

// Add a transport for errors in production (optional)
if (!isDevelopment) {
  logger.add(new winston.transports.Console({
    level: 'error',
    format: json()
  }));
}

module.exports = logger;
