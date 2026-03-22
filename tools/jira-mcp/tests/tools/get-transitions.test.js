const handler = require('../../src/tools/get-transitions.js');
const { getTransitions } = require('../../src/services/jira-api.service.js');

jest.mock('../../src/services/jira-api.service.js');
jest.mock('../../src/utils/logger.js', () => ({
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

describe('getJiraTransitions Tool', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch and format transitions', async () => {
    const mockResponse = {
      transitions: [
        { id: '31', name: 'Start Progress', to: { name: 'In Progress', statusCategory: { name: 'In Progress' } } },
        { id: '41', name: 'Resolve Issue', to: { name: 'Done', statusCategory: { name: 'Done' } } },
      ],
      total: 2,
    };

    getTransitions.mockResolvedValue(mockResponse);

    const result = await handler.handler({ ticketKey: 'PROJ-123' });

    expect(result.ticketKey).toBe('PROJ-123');
    expect(result.total).toBe(2);
    expect(result.transitions).toHaveLength(2);
    expect(result.transitions[0].id).toBe('31');
    expect(result.transitions[0].name).toBe('Start Progress');
    expect(result.transitions[0].toStatus).toBe('In Progress');
    expect(result.transitions[1].toStatus).toBe('Done');
  });

  it('should validate ticket key format', async () => {
    await expect(handler.handler({ ticketKey: 'bad-key' })).rejects.toThrow('Validation error');
    await expect(handler.handler({})).rejects.toThrow('Validation error');
  });

  it('should handle no transitions', async () => {
    getTransitions.mockResolvedValue({ transitions: [], total: 0 });

    const result = await handler.handler({ ticketKey: 'PROJ-123' });

    expect(result.total).toBe(0);
    expect(result.transitions).toEqual([]);
  });

  it('should propagate JiraApiError', async () => {
    const error = new Error('Issue not found');
    error.status = 404;
    error.code = 'ISSUE_NOT_FOUND';
    getTransitions.mockRejectedValue(error);

    await expect(handler.handler({ ticketKey: 'PROJ-999' })).rejects.toThrow('Issue not found');
  });

  it('should include toolDefinition', () => {
    expect(handler.toolDefinition).toBeDefined();
    expect(handler.toolDefinition.name).toBe('getJiraTransitions');
    expect(handler.toolDefinition.description).toContain('status transitions');
  });
});
