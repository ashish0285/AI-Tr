const Joi = require('joi');
const { getComments } = require('../services/jira-api.service.js');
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
 * Get all comments for a Jira ticket
 * @param {Object} args - Tool arguments
 * @param {string} args.ticketKey - Issue key (e.g., PROJ-123)
 * @returns {Promise<Object>} Comments with author, body, timestamps
 */
exports.handler = async (args) => {
  // Validate input
  const { error, value } = schema.validate(args);
  if (error) {
    logger.warn('Invalid getJiraComments arguments', { error: error.details });
    throw new Error(`Validation error: ${error.details[0].message}`);
  }

  const { ticketKey } = value;

  logger.info('Fetching comments for ticket', { ticketKey });

  try {
    const result = await getComments(ticketKey);

    // Format comments for readability
    const formattedComments = result.comments.map((comment) => ({
      author: comment.author?.displayName || 'Unknown',
      email: comment.author?.emailAddress,
      body: comment.body?.content
        ? formatCommentBody(comment.body)
        : comment.body?.plainText || comment.body || '',
      created: comment.created,
      updated: comment.updated,
      visibility: comment.visibility
        ? {
            type: comment.visibility.type,
            value: comment.visibility.value,
          }
        : null,
    }));

    logger.info('Successfully fetched comments', {
      ticketKey,
      count: formattedComments.length,
    });

    return {
      ticketKey,
      total: result.total,
      comments: formattedComments,
    };
  } catch (error) {
    logger.error('Failed to fetch comments', {
      ticketKey,
      error: error.message,
    });
    throw error;
  }
};

// Helper to format Atlassian Document Format (ADF) to plain text
const formatCommentBody = (doc) => {
  if (!doc || !doc.content) return '';

  const extractText = (node) => {
    // Text nodes may have a 'text' property directly (whether type='text' or not)
    if (node.text) {
      return node.text;
    }
    if (node.content && Array.isArray(node.content)) {
      return node.content.map(extractText).join('');
    }
    return '';
  };

  return doc.content.map(extractText).join('\n').trim();
};

// Tool metadata for MCP server registration
exports.toolDefinition = {
  name: 'getJiraComments',
  description: 'Retrieve all comments on a Jira ticket, including author, timestamp, and content. Useful for understanding discussion history, decisions, and clarifications.',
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
