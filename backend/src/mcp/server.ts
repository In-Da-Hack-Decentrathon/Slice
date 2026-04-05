import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function createMcpServer() {
  const mcp = new McpServer({
    name: "slide",
    version: "0.1.0",
  });

  // Example tool: ping
  mcp.tool("ping", "Health check tool", {}, async () => ({
    content: [{ type: "text", text: "pong" }],
  }));

  // Example tool: echo
  mcp.tool(
    "echo",
    "Echo back the provided message",
    { message: z.string().describe("Message to echo") },
    async ({ message }) => ({
      content: [{ type: "text", text: message }],
    })
  );

  return mcp;
}
