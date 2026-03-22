const { tools, toolDefinitions, dispatch } = require('../src/tools/index.js');

describe('Tools Index', () => {
  it('should export all tools', () => {
    expect(tools).toBeDefined();
    expect(typeof tools).toBe('object');

    // Check all expected tools are present
    expect(tools.getJiraTicket).toBeDefined();
    expect(tools.searchJiraIssues).toBeDefined();
    expect(tools.getJiraComments).toBeDefined();
    expect(tools.getJiraAttachments).toBeDefined();
    expect(tools.getJiraTransitions).toBeDefined();
  });

  it('should export tool definitions with correct structure', () => {
    expect(toolDefinitions).toBeDefined();
    expect(Array.isArray(toolDefinitions)).toBe(true);
    expect(toolDefinitions.length).toBe(5);

    toolDefinitions.forEach((def) => {
      expect(def).toHaveProperty('name');
      expect(def).toHaveProperty('description');
      expect(def).toHaveProperty('inputSchema');
      expect(typeof def.name).toBe('string');
      expect(typeof def.description).toBe('string');
      expect(def.inputSchema).toHaveProperty('type', 'object');
      expect(def.inputSchema).toHaveProperty('properties');
    });
  });

  it('should dispatch to correct handler', async () => {
    const mockHandler = jest.fn().mockResolvedValue({ success: true });
    tools.getJiraTicket = { handler: mockHandler };

    const result = await dispatch('getJiraTicket', { ticketKey: 'PROJ-123' });

    expect(mockHandler).toHaveBeenCalledWith({ ticketKey: 'PROJ-123' });
    expect(result.success).toBe(true);
  });

  it('should throw on unknown tool', async () => {
    await expect(dispatch('unknownTool', {})).rejects.toThrow('Unknown tool: unknownTool');
  });

  it('toolDefinition names should match handler names', () => {
    const definedTools = toolDefinitions.map((def) => def.name);
    const handlerNames = Object.keys(tools);

    definedTools.forEach((name) => {
      expect(handlerNames).toContain(name);
    });
  });
});
