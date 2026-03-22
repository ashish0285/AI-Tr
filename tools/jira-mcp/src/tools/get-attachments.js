const Joi = require('joi');
const { getAttachments } = require('../services/jira-api.service.js');
const logger = require('../utils/logger.js');

// Input validation schema
const schema = Joi.object({
  ticketKey: Joi.string()
    .required()
    .pattern(/^[A-Z][A-Z0-9]+-\d+$/)
    .messages({
      'string.pattern.base': 'Invalid issue key format. Expected format: PROJ-123',
    }),
});

/**
 * Get attachments for a Jira ticket
 * @param {Object} args - Tool arguments
 * @param {string} args.ticketKey - Issue key (e.g., PROJ-123)
 * @returns {Promise<Object>} Attachments with filename, size, download URL, author
 */
exports.handler = async (args) => {
  // Validate input
  const { error, value } = schema.validate(args);
  if (error) {
    logger.warn('Invalid getJiraAttachments arguments', { error: error.details });
    throw new Error(`Validation error: ${error.details[0].message}`);
  }

  const { ticketKey } = value;

  logger.info('Fetching attachments for ticket', { ticketKey });

  try {
    const result = await getAttachments(ticketKey);

    // Format attachment data
    const formattedAttachments = result.attachments.map((att) => ({
      id: att.id,
      filename: att.filename,
      size: att.size,
      sizeFormatted: formatBytes(att.size),
      contentType: att.mimeType || 'application/octet-stream',
      contentUrl: att.content, // authenticated URL - requires Jira auth
      author: att.author?.displayName || 'Unknown',
      created: att.created,
      thumbnail: att.thumbnail || null,
    }));

    logger.info('Successfully fetched attachments', {
      ticketKey,
      count: formattedAttachments.length,
    });

    return {
      ticketKey,
      total: result.total,
      attachments: formattedAttachments,
      downloadNote: 'Attachments require Jira authentication. The contentUrl can be used in a browser with your Jira session or via API calls with Basic Auth.',
    };
  } catch (error) {
    logger.error('Failed to fetch attachments', {
      ticketKey,
      error: error.message,
    });
    throw error;
  }
};

// Helper to format file sizes
const formatBytes = (bytes, decimals = 2) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

// Tool metadata for MCP server registration
exports.toolDefinition = {
  name: 'getJiraAttachments',
  description: 'List all files attached to a Jira ticket with metadata (filename, size, author, download URL). The contentUrl is an authenticated link that requires Jira credentials to download.',
  inputSchema: {
    type: 'object',
    properties: {
      ticketKey: {
        type: 'string',
        description: 'Issue key (e.g., PROJ-123)',
        examples: ['PROJ-123', 'ABC-456'],
      },
    },
    required: ['ticketKey'],
  },
};
