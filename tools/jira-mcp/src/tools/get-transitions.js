const Joi = require('joi');
const { getTransitions } = require('../services/jira-api.service.js');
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
 * Get available status transitions for a Jira ticket
 * @param {Object} args - Tool arguments
 * @param {string} args.ticketKey - Issue key (e.g., PROJ-123)
 * @returns {Promise<Object>} Available transitions with status names and IDs
 */
exports.handler = async (args) => {
  // Validate input
  const { error, value } = schema.validate(args);
  if (error) {
    logger.warn('Invalid getJiraTransitions arguments', { error: error.details });
    throw new Error(`Validation error: ${error.details[0].message}`);
  }

  const { ticketKey } = value;

  logger.info('Fetching transitions for ticket', { ticketKey });

  try {
    const result = await getTransitions(ticketKey);

    // Format transitions for clarity
    const formattedTransitions = result.transitions.map((t) => ({
      id: t.id,
      name: t.name,
      toStatus: t.to?.name || 'Unknown',
      toStatusCategory: t.to?.statusCategory?.name || '',
    }));

    logger.info('Successfully fetched transitions', {
      ticketKey,
      count: formattedTransitions.length,
    });

    return {
      ticketKey,
      total: result.total,
      transitions: formattedTransitions,
      currentStatus: result.transitions[0]?.to?.name || null, // Placeholder - need to fetch issue to get current status
    };
  } catch (error) {
    logger.error('Failed to fetch transitions', {
      ticketKey,
      error: error.message,
    });
    throw error;
  }
};

// Tool metadata for MCP server registration
exports.toolDefinition = {
  name: 'getJiraTransitions',
  description: 'Get all possible status transitions for a Jira ticket. Returns the statuses the issue can be moved to (e.g., "In Progress", "In Review", "Done"). Useful for understanding workflow and updating ticket status.',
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
