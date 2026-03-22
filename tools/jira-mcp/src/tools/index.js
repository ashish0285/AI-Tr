const getTicketHandler = require('./get-ticket.js');
const searchIssuesHandler = require('./search-issues.js');
const getCommentsHandler = require('./get-comments.js');
const getAttachmentsHandler = require('./get-attachments.js');
const getTransitionsHandler = require('./get-transitions.js');

// All tool handlers
exports.tools = {
  'getJiraTicket': getTicketHandler,
  'searchJiraIssues': searchIssuesHandler,
  'getJiraComments': getCommentsHandler,
  'getJiraAttachments': getAttachmentsHandler,
  'getJiraTransitions': getTransitionsHandler,
};

// Tool definitions for MCP server
exports.toolDefinitions = [
  getTicketHandler.toolDefinition,
  searchIssuesHandler.toolDefinition,
  getCommentsHandler.toolDefinition,
  getAttachmentsHandler.toolDefinition,
  getTransitionsHandler.toolDefinition,
];

// Dispatch function to call a tool by name
exports.dispatch = async (toolName, args) => {
  const handler = exports.tools[toolName];
  if (!handler) {
    throw new Error(`Unknown tool: ${toolName}`);
  }

  return await handler.handler(args);
};

module.exports = {
  tools: exports.tools,
  toolDefinitions: exports.toolDefinitions,
  dispatch: exports.dispatch,
};
