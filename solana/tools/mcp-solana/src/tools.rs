use rmcp::handler::server::tool::ToolRouter;
use rmcp::model::{
    CallToolResult, Content, Implementation, ProtocolVersion, ServerCapabilities, ServerInfo,
};
use rmcp::ErrorData as McpError;
use rmcp::{tool, tool_handler, tool_router, ServerHandler};
use serde::Deserialize;

const DEFAULT_RPC: &str = "https://api.devnet.solana.com";

#[derive(Clone)]
pub struct SolanaMcpServer {
    tool_router: ToolRouter<Self>,
}

// --- Parameter schemas ---

#[derive(Debug, Deserialize, schemars::JsonSchema)]
pub struct BalanceParams {
    #[schemars(description = "Solana wallet address (base58)")]
    address: String,
    #[schemars(description = "RPC URL (default: devnet)")]
    rpc_url: Option<String>,
}

#[derive(Debug, Deserialize, schemars::JsonSchema)]
pub struct AccountInfoParams {
    #[schemars(description = "Solana account address (base58)")]
    address: String,
    #[schemars(description = "RPC URL (default: devnet)")]
    rpc_url: Option<String>,
}

#[derive(Debug, Deserialize, schemars::JsonSchema)]
pub struct TransactionParams {
    #[schemars(description = "Transaction signature (base58)")]
    signature: String,
    #[schemars(description = "RPC URL (default: devnet)")]
    rpc_url: Option<String>,
}

#[derive(Debug, Deserialize, schemars::JsonSchema)]
pub struct ClusterParams {
    #[schemars(description = "RPC URL (default: devnet)")]
    rpc_url: Option<String>,
}

#[derive(Debug, Deserialize, schemars::JsonSchema)]
pub struct CrateSearchParams {
    #[schemars(description = "Crate name to search on crates.io")]
    query: String,
    #[schemars(description = "Max results (default: 5, max: 20)")]
    limit: Option<u32>,
}

#[derive(Debug, Deserialize, schemars::JsonSchema)]
pub struct GlossaryParams {
    #[schemars(description = "Blockchain/Solana term to look up")]
    term: String,
}

#[derive(Debug, Deserialize, schemars::JsonSchema)]
pub struct ProgramLogsParams {
    #[schemars(description = "Program ID (base58)")]
    program_id: String,
    #[schemars(description = "Max transactions to scan (default: 5)")]
    limit: Option<usize>,
    #[schemars(description = "RPC URL (default: devnet)")]
    rpc_url: Option<String>,
}

#[derive(Debug, Deserialize, schemars::JsonSchema)]
pub struct TokenAccountsParams {
    #[schemars(description = "Wallet address (base58)")]
    owner: String,
    #[schemars(description = "RPC URL (default: devnet)")]
    rpc_url: Option<String>,
}

// --- Helpers ---

async fn rpc_call(url: &str, method: &str, params: serde_json::Value) -> Result<serde_json::Value, McpError> {
    let client = reqwest::Client::new();
    let body = serde_json::json!({
        "jsonrpc": "2.0",
        "id": 1,
        "method": method,
        "params": params,
    });

    let resp = client
        .post(url)
        .json(&body)
        .send()
        .await
        .map_err(|e| McpError::internal_error(format!("RPC request failed: {e}"), None))?;

    let json: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| McpError::internal_error(format!("Failed to parse RPC response: {e}"), None))?;

    if let Some(error) = json.get("error") {
        return Err(McpError::internal_error(
            format!("RPC error: {error}"),
            None,
        ));
    }

    Ok(json)
}

fn rpc_url(custom: &Option<String>) -> &str {
    custom.as_deref().unwrap_or(DEFAULT_RPC)
}

fn format_lamports(lamports: u64) -> String {
    let sol = lamports as f64 / 1_000_000_000.0;
    format!("{sol:.9} SOL ({lamports} lamports)")
}

fn glossary_lookup(term: &str) -> Option<&'static str> {
    let term_lower = term.to_lowercase();
    let entries: &[(&str, &str)] = &[
        ("pda", "Program Derived Address — a deterministic address derived from seeds and a program ID. Cannot sign transactions. Used for program-controlled accounts."),
        ("program derived address", "See PDA. Deterministic address from seeds + program_id via find_program_address()."),
        ("cpi", "Cross-Program Invocation — one Solana program calling another program's instruction within a transaction."),
        ("cross-program invocation", "See CPI. Allows composability between on-chain programs."),
        ("lamport", "Smallest unit of SOL. 1 SOL = 1,000,000,000 lamports. Named after Leslie Lamport."),
        ("sol", "Native token of Solana. Used for transaction fees, staking, and rent. 1 SOL = 10^9 lamports."),
        ("rent", "Storage cost on Solana. Accounts must maintain minimum balance (rent-exempt threshold) or pay rent per epoch. Most accounts are rent-exempt."),
        ("rent exemption", "Minimum lamport balance to keep an account alive permanently without paying rent. ~0.00089 SOL per byte of data."),
        ("epoch", "A period of ~2-3 days on Solana mainnet (~432,000 slots). Staking rewards distributed per epoch."),
        ("slot", "A ~400ms window for a leader to produce a block. Solana targets 400ms slot times."),
        ("borsh", "Binary Object Representation Serializer for Hashing. Deterministic binary serialization used by Solana for account data."),
        ("anchor", "Framework for Solana programs in Rust. Provides macros for account validation, serialization, and error handling. Simplifies development significantly."),
        ("spl token", "Solana Program Library token standard. Fungible and non-fungible tokens on Solana."),
        ("associated token account", "ATA — deterministic token account address for a wallet+mint pair. Created via the ATA program."),
        ("ata", "Associated Token Account. See 'associated token account'."),
        ("transaction", "Atomic unit of execution on Solana. Contains one or more instructions. Max size 1232 bytes. All-or-nothing execution."),
        ("instruction", "A single operation within a transaction. Specifies: program_id, accounts, and instruction data."),
        ("signer", "An account that has cryptographically signed the transaction. Required for authority checks."),
        ("owner", "The program that owns an account and can modify its data. System program owns SOL accounts; SPL Token program owns token accounts."),
        ("system program", "Core Solana program (address: 11111...1111). Creates accounts, transfers SOL, assigns account ownership."),
        ("validator", "Node that processes transactions and produces blocks. Validators stake SOL and earn rewards."),
        ("staking", "Delegating SOL to a validator to earn rewards and secure the network. ~6-8% APY on mainnet."),
        ("proof of history", "PoH — Solana's clock mechanism. SHA-256 hash chain that proves passage of time between events without consensus."),
        ("poh", "Proof of History. See 'proof of history'."),
        ("tower bft", "Solana's consensus mechanism built on top of PoH. PBFT-like with reduced communication overhead."),
        ("compute units", "CU — measure of computational resources consumed by a transaction. Default limit: 200,000 CU per instruction, 1.4M per transaction."),
        ("cu", "Compute Units. See 'compute units'."),
        ("priority fee", "Additional fee paid to validators for transaction priority. Measured in micro-lamports per compute unit."),
        ("blockhash", "Recent block hash included in transactions for replay protection. Valid for ~60-90 seconds (~150 slots)."),
        ("durable nonce", "Alternative to blockhash for offline/delayed signing. Nonce account stores a nonce value that replaces blockhash."),
        ("versioned transaction", "Transaction format supporting address lookup tables. V0 transactions enable more accounts per transaction."),
        ("lookup table", "Address Lookup Table (ALT) — stores account addresses on-chain to reduce transaction size. Enables up to 256 accounts per tx."),
        ("metaplex", "NFT standard and tooling ecosystem on Solana. Provides metadata, collections, and marketplace infrastructure."),
        ("clockwork", "Automation framework for Solana. Schedules on-chain cron jobs and triggers."),
        ("jito", "MEV infrastructure on Solana. Jito-Solana client with block engine for bundle auctions."),
        ("mev", "Maximal Extractable Value — profit from reordering/inserting transactions. On Solana, Jito provides MEV infrastructure."),
        ("tvl", "Total Value Locked — aggregate value of assets deposited in DeFi protocols."),
        ("amm", "Automated Market Maker — DEX mechanism using liquidity pools instead of order books. Examples: Raydium, Orca."),
        ("dex", "Decentralized Exchange — peer-to-peer trading without centralized intermediary."),
        ("defi", "Decentralized Finance — financial services built on blockchain without traditional intermediaries."),
        ("nft", "Non-Fungible Token — unique digital asset. On Solana, typically uses Metaplex standard."),
        ("dao", "Decentralized Autonomous Organization — community-governed entity with on-chain voting. SPL Governance or Realms on Solana."),
        ("idl", "Interface Description Language — JSON schema describing an Anchor program's instructions, accounts, and types."),
        ("keypair", "Ed25519 public+private key pair. The private key signs transactions; public key is the account address."),
        ("seed", "Byte array used to derive PDAs. Combined with program_id in find_program_address() for deterministic addresses."),
        ("bump", "The u8 value that makes a PDA fall off the Ed25519 curve. find_program_address tries bump 255..0 until valid."),
        ("account discriminator", "First 8 bytes of an Anchor account's data. SHA-256 hash of 'account:<AccountName>'. Used for type safety."),
    ];

    entries
        .iter()
        .find(|(key, _)| term_lower.contains(key))
        .map(|(_, value)| *value)
}

// --- Tool implementations ---

#[tool_router]
impl SolanaMcpServer {
    pub fn new() -> Self {
        Self {
            tool_router: Self::tool_router(),
        }
    }

    #[tool(description = "Get SOL balance for a Solana wallet address")]
    async fn solana_balance(
        rmcp::handler::server::wrapper::Parameters(params): rmcp::handler::server::wrapper::Parameters<BalanceParams>,
    ) -> Result<CallToolResult, McpError> {
        let url = rpc_url(&params.rpc_url);
        let resp = rpc_call(url, "getBalance", serde_json::json!([params.address])).await?;

        let lamports = resp["result"]["value"]
            .as_u64()
            .unwrap_or(0);

        let output = format!(
            "Address: {}\nBalance: {}\nCluster: {url}",
            params.address,
            format_lamports(lamports),
        );

        Ok(CallToolResult::success(vec![Content::text(output)]))
    }

    #[tool(description = "Get detailed account information from Solana cluster")]
    async fn solana_account(
        rmcp::handler::server::wrapper::Parameters(params): rmcp::handler::server::wrapper::Parameters<AccountInfoParams>,
    ) -> Result<CallToolResult, McpError> {
        let url = rpc_url(&params.rpc_url);
        let resp = rpc_call(
            url,
            "getAccountInfo",
            serde_json::json!([params.address, {"encoding": "base64"}]),
        )
        .await?;

        let result = &resp["result"]["value"];
        if result.is_null() {
            return Ok(CallToolResult::success(vec![Content::text(format!(
                "Account {} not found on {url}",
                params.address
            ))]));
        }

        let lamports = result["lamports"].as_u64().unwrap_or(0);
        let owner = result["owner"].as_str().unwrap_or("unknown");
        let executable = result["executable"].as_bool().unwrap_or(false);
        let rent_epoch = result["rentEpoch"].as_u64().unwrap_or(0);
        let data_len = result["data"][0]
            .as_str()
            .map(|d| {
                base64::Engine::decode(&base64::engine::general_purpose::STANDARD, d)
                    .map(|b| b.len())
                    .unwrap_or(0)
            })
            .unwrap_or(0);

        let output = format!(
            "Address: {}\n\
             Balance: {}\n\
             Owner program: {owner}\n\
             Executable: {executable}\n\
             Data size: {data_len} bytes\n\
             Rent epoch: {rent_epoch}\n\
             Cluster: {url}",
            params.address,
            format_lamports(lamports),
        );

        Ok(CallToolResult::success(vec![Content::text(output)]))
    }

    #[tool(description = "Get transaction details by signature from Solana cluster")]
    async fn solana_transaction(
        rmcp::handler::server::wrapper::Parameters(params): rmcp::handler::server::wrapper::Parameters<TransactionParams>,
    ) -> Result<CallToolResult, McpError> {
        let url = rpc_url(&params.rpc_url);
        let resp = rpc_call(
            url,
            "getTransaction",
            serde_json::json!([params.signature, {"encoding": "jsonParsed", "maxSupportedTransactionVersion": 0}]),
        )
        .await?;

        let result = &resp["result"];
        if result.is_null() {
            return Ok(CallToolResult::success(vec![Content::text(format!(
                "Transaction {} not found on {url}",
                params.signature
            ))]));
        }

        let slot = result["slot"].as_u64().unwrap_or(0);
        let block_time = result["blockTime"].as_i64().unwrap_or(0);
        let fee = result["meta"]["fee"].as_u64().unwrap_or(0);
        let status = if result["meta"]["err"].is_null() {
            "Success"
        } else {
            "Failed"
        };
        let compute_units = result["meta"]["computeUnitsConsumed"].as_u64().unwrap_or(0);

        let log_messages: Vec<&str> = result["meta"]["logMessages"]
            .as_array()
            .map(|arr| arr.iter().filter_map(|v| v.as_str()).collect())
            .unwrap_or_default();

        let logs_display = if log_messages.len() > 20 {
            let mut truncated: Vec<&str> = log_messages[..20].to_vec();
            truncated.push("... (truncated)");
            truncated.join("\n  ")
        } else {
            log_messages.join("\n  ")
        };

        let output = format!(
            "Signature: {}\n\
             Status: {status}\n\
             Slot: {slot}\n\
             Block time: {block_time}\n\
             Fee: {fee} lamports\n\
             Compute units: {compute_units}\n\
             Logs:\n  {logs_display}",
            params.signature,
        );

        Ok(CallToolResult::success(vec![Content::text(output)]))
    }

    #[tool(description = "Check Solana cluster health and version info")]
    async fn solana_cluster_info(
        rmcp::handler::server::wrapper::Parameters(params): rmcp::handler::server::wrapper::Parameters<ClusterParams>,
    ) -> Result<CallToolResult, McpError> {
        let url = rpc_url(&params.rpc_url);

        let version = rpc_call(url, "getVersion", serde_json::json!([])).await?;
        let health = rpc_call(url, "getHealth", serde_json::json!([])).await?;
        let epoch = rpc_call(url, "getEpochInfo", serde_json::json!([])).await?;
        let supply = rpc_call(url, "getSupply", serde_json::json!([])).await?;

        let solana_version = version["result"]["solana-core"]
            .as_str()
            .unwrap_or("unknown");
        let health_status = health["result"].as_str().unwrap_or("unknown");
        let current_epoch = epoch["result"]["epoch"].as_u64().unwrap_or(0);
        let current_slot = epoch["result"]["absoluteSlot"].as_u64().unwrap_or(0);
        let slot_index = epoch["result"]["slotIndex"].as_u64().unwrap_or(0);
        let slots_in_epoch = epoch["result"]["slotsInEpoch"].as_u64().unwrap_or(1);
        let total_supply = supply["result"]["value"]["total"].as_u64().unwrap_or(0);

        let epoch_progress = (slot_index as f64 / slots_in_epoch as f64) * 100.0;

        let output = format!(
            "Cluster: {url}\n\
             Solana version: {solana_version}\n\
             Health: {health_status}\n\
             Epoch: {current_epoch} ({epoch_progress:.1}% complete)\n\
             Current slot: {current_slot}\n\
             Total supply: {} SOL",
            total_supply / 1_000_000_000,
        );

        Ok(CallToolResult::success(vec![Content::text(output)]))
    }

    #[tool(description = "Search for Rust crates on crates.io — get version, description, downloads")]
    async fn crate_search(
        rmcp::handler::server::wrapper::Parameters(params): rmcp::handler::server::wrapper::Parameters<CrateSearchParams>,
    ) -> Result<CallToolResult, McpError> {
        let limit = params.limit.unwrap_or(5).min(20);
        let url = format!(
            "https://crates.io/api/v1/crates?q={}&per_page={limit}",
            params.query
        );

        let client = reqwest::Client::builder()
            .user_agent("mcp-solana/0.1.0")
            .build()
            .map_err(|e| McpError::internal_error(format!("HTTP client error: {e}"), None))?;

        let resp: serde_json::Value = client
            .get(&url)
            .send()
            .await
            .map_err(|e| McpError::internal_error(format!("crates.io request failed: {e}"), None))?
            .json()
            .await
            .map_err(|e| McpError::internal_error(format!("Failed to parse response: {e}"), None))?;

        let crates = resp["crates"]
            .as_array()
            .ok_or_else(|| McpError::internal_error("Unexpected response format", None))?;

        if crates.is_empty() {
            return Ok(CallToolResult::success(vec![Content::text(format!(
                "No crates found for '{}'",
                params.query
            ))]));
        }

        let mut output = format!("Search results for '{}' ({} found):\n\n", params.query, crates.len());

        for c in crates {
            let name = c["name"].as_str().unwrap_or("?");
            let version = c["newest_version"].as_str().unwrap_or("?");
            let description = c["description"].as_str().unwrap_or("No description");
            let downloads = c["downloads"].as_u64().unwrap_or(0);
            let docs = format!("https://docs.rs/{name}");

            output.push_str(&format!(
                "  {name} v{version}\n\
                 \x20   {description}\n\
                 \x20   Downloads: {downloads} | Docs: {docs}\n\n"
            ));
        }

        Ok(CallToolResult::success(vec![Content::text(output)]))
    }

    #[tool(description = "Look up Solana/blockchain term definitions and concepts")]
    async fn blockchain_glossary(
        rmcp::handler::server::wrapper::Parameters(params): rmcp::handler::server::wrapper::Parameters<GlossaryParams>,
    ) -> Result<CallToolResult, McpError> {
        match glossary_lookup(&params.term) {
            Some(definition) => {
                let output = format!("**{}**\n\n{definition}", params.term);
                Ok(CallToolResult::success(vec![Content::text(output)]))
            }
            None => {
                let available: Vec<&str> = [
                    "PDA", "CPI", "lamport", "SOL", "rent", "epoch", "slot", "borsh",
                    "anchor", "SPL token", "ATA", "transaction", "instruction", "signer",
                    "owner", "system program", "validator", "staking", "PoH", "compute units",
                    "priority fee", "blockhash", "durable nonce", "versioned transaction",
                    "lookup table", "metaplex", "jito", "MEV", "TVL", "AMM", "DEX", "DeFi",
                    "NFT", "DAO", "IDL", "keypair", "seed", "bump", "account discriminator",
                ].to_vec();

                Ok(CallToolResult::success(vec![Content::text(format!(
                    "Term '{}' not found.\n\nAvailable terms:\n{}",
                    params.term,
                    available.join(", ")
                ))]))
            }
        }
    }

    #[tool(description = "Get recent transaction signatures for a Solana program")]
    async fn solana_program_logs(
        rmcp::handler::server::wrapper::Parameters(params): rmcp::handler::server::wrapper::Parameters<ProgramLogsParams>,
    ) -> Result<CallToolResult, McpError> {
        let url = rpc_url(&params.rpc_url);
        let limit = params.limit.unwrap_or(5).min(20);

        let resp = rpc_call(
            url,
            "getSignaturesForAddress",
            serde_json::json!([params.program_id, {"limit": limit}]),
        )
        .await?;

        let sigs = resp["result"]
            .as_array()
            .ok_or_else(|| McpError::internal_error("Unexpected response", None))?;

        if sigs.is_empty() {
            return Ok(CallToolResult::success(vec![Content::text(format!(
                "No recent transactions for program {}",
                params.program_id
            ))]));
        }

        let mut output = format!(
            "Recent transactions for program {} (last {}):\n\n",
            params.program_id,
            sigs.len()
        );

        for sig in sigs {
            let signature = sig["signature"].as_str().unwrap_or("?");
            let slot = sig["slot"].as_u64().unwrap_or(0);
            let err = if sig["err"].is_null() { "OK" } else { "FAILED" };
            let memo = sig["memo"].as_str().unwrap_or("");

            output.push_str(&format!("  [{err}] slot {slot}: {signature}"));
            if !memo.is_empty() {
                output.push_str(&format!(" (memo: {memo})"));
            }
            output.push('\n');
        }

        Ok(CallToolResult::success(vec![Content::text(output)]))
    }

    #[tool(description = "Get SPL token accounts owned by a wallet")]
    async fn solana_token_accounts(
        rmcp::handler::server::wrapper::Parameters(params): rmcp::handler::server::wrapper::Parameters<TokenAccountsParams>,
    ) -> Result<CallToolResult, McpError> {
        let url = rpc_url(&params.rpc_url);

        let resp = rpc_call(
            url,
            "getTokenAccountsByOwner",
            serde_json::json!([
                params.owner,
                {"programId": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"},
                {"encoding": "jsonParsed"}
            ]),
        )
        .await?;

        let accounts = resp["result"]["value"]
            .as_array()
            .ok_or_else(|| McpError::internal_error("Unexpected response", None))?;

        if accounts.is_empty() {
            return Ok(CallToolResult::success(vec![Content::text(format!(
                "No token accounts found for {}",
                params.owner
            ))]));
        }

        let mut output = format!(
            "Token accounts for {} ({} found):\n\n",
            params.owner,
            accounts.len()
        );

        for acc in accounts {
            let pubkey = acc["pubkey"].as_str().unwrap_or("?");
            let info = &acc["account"]["data"]["parsed"]["info"];
            let mint = info["mint"].as_str().unwrap_or("?");
            let amount = info["tokenAmount"]["uiAmountString"]
                .as_str()
                .unwrap_or("0");
            let decimals = info["tokenAmount"]["decimals"].as_u64().unwrap_or(0);

            output.push_str(&format!(
                "  Mint: {mint}\n\
                 \x20   Account: {pubkey}\n\
                 \x20   Balance: {amount} (decimals: {decimals})\n\n"
            ));
        }

        Ok(CallToolResult::success(vec![Content::text(output)]))
    }
}

#[tool_handler]
impl ServerHandler for SolanaMcpServer {
    fn get_info(&self) -> ServerInfo {
        ServerInfo {
            protocol_version: ProtocolVersion::V_2025_06_18,
            capabilities: ServerCapabilities::builder().enable_tools().build(),
            server_info: Implementation::from_build_env(),
            instructions: Some(
                "Solana/Rust/Blockchain MCP server. Tools: solana_balance, solana_account, \
                 solana_transaction, solana_cluster_info, solana_program_logs, \
                 solana_token_accounts, crate_search, blockchain_glossary"
                    .into(),
            ),
        }
    }

    async fn initialize(
        &self,
        _request: rmcp::model::InitializeRequestParam,
        _context: rmcp::service::RequestContext<rmcp::RoleServer>,
    ) -> Result<rmcp::model::InitializeResult, McpError> {
        Ok(self.get_info())
    }
}
