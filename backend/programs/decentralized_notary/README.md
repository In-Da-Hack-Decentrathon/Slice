# `decentralized_notary` (Anchor)

Solana program for a **decentralized digital notary** with liveness, quorum, and emergency mode. Implements Paperclip **STA-91** (child of STA-90 — decentralized notary epic).

## Build & test

Requires **Solana CLI**, **Anchor**, and a system C toolchain (`gcc` / `clang`) for BPF builds.

```bash
anchor build
anchor test
```

If `anchor` is not installed: [Anchor installer](https://www.anchor-lang.com/docs/installation). Sync the program id after `anchor keys list`:

```bash
anchor keys sync
```

## Program id

Declared in `lib.rs` (`declare_id!`) and `[programs.localnet]` in `Anchor.toml`. Replace with your keypair for deployments.

## PDA seeds

| Account        | Seeds |
|----------------|--------|
| `GlobalState`  | `["global_state"]` |
| `NotaryAccount` | `["notary", notary_id.to_le_bytes()]` — `notary_id` is a little-endian `u32` (genesis uses `0..=9`). |
| `ProposalAccount` | `["proposal", candidate, initiator]` — 32-byte pubkeys for candidate and the active notary who opened the proposal. |

## Instructions

| Instruction | Who / what |
|-------------|------------|
| `initialize_system` | Creates `GlobalState` and **10** genesis `NotaryAccount`s (ids `0..9`). Args: `genesis_owners[10]`, `genesis_recovery[10]`, `admin_dao`. Sets `next_notary_id = 10`, `total_active_notaries = 10`. |
| `propose_notary` | **Active** notary (signer) proposes a new candidate; creates `ProposalAccount`. Blocked when `emergency_mode`. Updates proposer `last_active_timestamp`. |
| `confirm_notary` | **Active** notary votes on a proposal; at **3** confirmations, creates the next `NotaryAccount` (id = `next_notary_id`), increments counters. Pass the **expected** new-notary PDA (for current `next_notary_id`) as `new_notary`; it must be empty until the finalizing vote. Blocked in emergency. |
| `ping_heartbeat` | Cheap liveness ping; **owner** signer; **Active**; not in emergency. |
| `check_and_update_status` | **Permissionless** crank: if `Active` and `now - last_active_timestamp > 90 days`, sets **Inactive** and decrements `total_active_notaries`. |
| `claim_recovery` | **`recovery_pubkey` signer**; notary **Inactive** and `now - last_active_timestamp > 180 days`; sets new `owner_pubkey` (arg), **Active**, increments `total_active_notaries`. |
| `trigger_emergency_dao` | Anyone; if `total_active_notaries < 3`, sets `emergency_mode = true` (pauses normal notary ops in this program). |
| `dao_clear_emergency` | Signer must be `admin_dao_pubkey`; clears `emergency_mode`. Full on-chain **re-bootstrap** after emergency is out of scope here. |

## Quorum & emergency

- **Onboarding quorum:** `3` distinct active-notary votes on a proposal create the next notary.
- **Emergency:** `total_active_notaries < 3` ⇒ `trigger_emergency_dao` sets `emergency_mode`. While active, `propose_notary`, `confirm_notary`, and `ping_heartbeat` fail with `EmergencyMode`.
- **Active count** is adjusted when a notary becomes inactive (liveness) or is re-activated (`claim_recovery`), and when a new notary is created from a proposal.

## Notes

- New notaries created from proposals use `recovery_pubkey = candidate_pubkey` until a dedicated recovery flow exists.
- Proposal voter set is capped at **32** pubkeys (`VoterListFull`).
