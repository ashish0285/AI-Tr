const handler = require('../../src/tools/get-attachments.js');
const { getAttachments } = require('../../src/services/jira-api.service.js');

jest.mock('../../src/services/jira-api.service.js');
jest.mock('../../src/utils/logger.js', () => ({
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

describe('getJiraAttachments Tool', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch and format attachments', async () => {
    const mockIssue = {
      fields: {
        attachment: [
          {
            id: '10001',
            filename: 'design.pdf',
            size: 102400,
            content: 'https://jira.example.com/attachment/10001',
            author: { displayName: 'John Doe' },
            created: '2025-03-20T10:00:00Z',
            mimeType: 'application/pdf',
          },
          {
            id: '10002',
            filename: 'screenshot.png',
            size: 51200,
            content: 'https://jira.example.com/attachment/10002',
            author: { displayName: 'Jane Smith' },
            created: '2025-03-20T11:00:00Z',
            mimeType: 'image/png',
          },
        ],
      },
    };

    getAttachments.mockResolvedValue({
      attachments: mockIssue.fields.attachment,
      total: mockIssue.fields.attachment.length,
    });

    const result = await handler.handler({ ticketKey: 'PROJ-123' });

    expect(result.ticketKey).toBe('PROJ-123');
    expect(result.total).toBe(2);
    expect(result.attachments).toHaveLength(2);
    expect(result.attachments[0].filename).toBe('design.pdf');
    expect(result.attachments[0].size).toBe(102400);
    expect(result.attachments[0].sizeFormatted).toBe('100 KB');
    expect(result.attachments[0].contentType).toBe('application/pdf');
    expect(result.downloadNote).toContain('Jira authentication');
  });

  it('should validate ticket key format', async () => {
    await expect(handler.handler({ ticketKey: 'abc' })).rejects.toThrow('Validation error');
    await expect(handler.handler({ ticketKey: '123-ABC' })).rejects.toThrow('Validation error');
  });

  it('should handle no attachments', async () => {
    const mockIssue = {
      fields: {
        attachment: [],
      },
    };

    getAttachments.mockResolvedValue({
      attachments: [],
      total: 0,
    });

    const result = await handler.handler({ ticketKey: 'PROJ-123' });

    expect(result.total).toBe(0);
    expect(result.attachments).toEqual([]);
  });

  it('should propagate JiraApiError', async () => {
    const error = new Error('Issue not found');
    error.status = 404;
    error.code = 'ISSUE_NOT_FOUND';
    getAttachments.mockRejectedValue(error);

    await expect(handler.handler({ ticketKey: 'PROJ-999' })).rejects.toThrow('Issue not found');
  });

  it('should include toolDefinition', () => {
    expect(handler.toolDefinition).toBeDefined();
    expect(handler.toolDefinition.name).toBe('getJiraAttachments');
  });
});
