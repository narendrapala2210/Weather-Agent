/**
 * Standard Tool Definition compatible with Ollama & OpenAI Tool Calling JSON Schemas
 */
export interface AgentToolParameterProperty {
  type: string;
  description: string;
  enum?: string[];
  default?: any;
}

export interface AgentToolParameters {
  type: "object";
  properties: Record<string, AgentToolParameterProperty>;
  required?: string[];
}

export interface AgentTool {
  name: string;
  description: string;
  parameters: AgentToolParameters;
  execute: (args: any) => Promise<any>;
}

export interface OllamaToolFormat {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: AgentToolParameters;
  };
}
