import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createMcpServer } from "./server";

const mcp = createMcpServer();
const transport = new StdioServerTransport();

await mcp.connect(transport);
