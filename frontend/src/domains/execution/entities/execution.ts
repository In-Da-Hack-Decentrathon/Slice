// Execution domain operates through Agreement status transitions
// (POST /deals/{id}/execute → Agreement with status "executed")
// and forced transfers (POST /transfers/initiate → voting → resolve).
//
// No separate execution entity exists in the API — use Agreement from
// the agreement domain and TransferRepository from this domain.

export type { ActiveTransfer, InitiateTransferInput } from "../repositories/transfer.repository";
