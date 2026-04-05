import type { IUserRepository, UserSearchParams } from "../repositories/user.repository";
import type { IPublicKeyRepository } from "../repositories/public-key.repository";
import type { IKycAttestationRepository } from "../repositories/kyc-attestation.repository";
import type { IReputationRepository } from "../repositories/reputation.repository";
import type { IAccountWalletRepository } from "../../auth/repositories/account-wallet.repository";
import type { User } from "../entities/user";
import type { PublicKeyRecord } from "../entities/public-key-record";
import type { KycAttestation } from "../entities/kyc-attestation";
import type { UserReputation } from "../entities/user-reputation";
import { Role, type KycProvider } from "../../../shared/types";
import { NotFoundError, ConflictError } from "../../../shared/errors";
import type { PaginatedResult } from "../../../shared/pagination";

export type { CacheOpts } from "../repositories/user.repository";

export class IdentityService {
  constructor(
    private userRepo: IUserRepository,
    private keyRepo: IPublicKeyRepository,
    private kycRepo: IKycAttestationRepository,
    private reputationRepo: IReputationRepository,
    private walletRepo?: IAccountWalletRepository,
  ) {}

  /** Resolve email for a wallet address (returns null if wallet has no linked account). */
  async getEmailForWallet(wallet: string): Promise<string | null> {
    if (!this.walletRepo) return null;
    return this.walletRepo.findEmailByWallet(wallet);
  }

  async registerUser(wallet: string, nameHash: string): Promise<User> {
    const existing = await this.userRepo.findByWallet(wallet);
    if (existing) {
      throw new ConflictError(`User already registered: ${wallet}`);
    }

    const user: User = {
      wallet,
      nameHash,
      role: Role.Regular,
      createdAt: new Date(),
    };

    await this.userRepo.save(user);
    return user;
  }

  async getUserByWallet(wallet: string, opts?: CacheOpts): Promise<User> {
    const user = await this.userRepo.findByWallet(wallet, opts);
    if (user) return user;

    // Auto-register: if wallet exists in auth accounts but not in user repo
    if (this.walletRepo) {
      const accountWallet = await this.walletRepo.findByWallet(wallet).catch(() => null);
      if (accountWallet) {
        const nameHash = "0x" + Buffer.from(wallet).subarray(0, 32).toString("hex").padEnd(64, "0");
        const newUser: User = { wallet, nameHash, role: Role.Regular, createdAt: new Date() };
        await this.userRepo.save(newUser);
        return newUser;
      }
    }

    throw new NotFoundError("User", wallet);
  }

  async grantRole(wallet: string, role: Role): Promise<User> {
    const user = await this.getUserByWallet(wallet);
    await this.userRepo.updateRole(wallet, role);
    return { ...user, role };
  }

  async grantVerifierRole(wallet: string): Promise<User> {
    return this.grantRole(wallet, Role.Verifier);
  }

  async listVerifiers(_opts?: CacheOpts): Promise<User[]> {
    return this.userRepo.findByRole(Role.Verifier);
  }

  async listByRole(role: Role, _opts?: CacheOpts): Promise<User[]> {
    return this.userRepo.findByRole(role);
  }

  async searchUsers(params: UserSearchParams): Promise<PaginatedResult<User>> {
    const { users, total } = await this.userRepo.search(params);
    return {
      items: users,
      total,
      limit: params.limit,
      offset: params.offset,
      hasMore: params.offset + params.limit < total,
    };
  }

  async getReputation(wallet: string): Promise<UserReputation> {
    const rep = await this.reputationRepo.findByWallet(wallet);
    if (!rep) throw new NotFoundError("UserReputation", wallet);
    return rep;
  }

  async updateReputation(wallet: string, deltaScore: number, success: boolean): Promise<void> {
    await this.reputationRepo.updateReputation(wallet, deltaScore, success);
  }

  async addPublicKey(
    ownerWallet: string,
    publicKeyHash: string,
    rightGrantedBy: string,
    publicKey: string,
  ): Promise<PublicKeyRecord> {
    const user = await this.getUserByWallet(ownerWallet);

    const existing = await this.keyRepo.findByHash(publicKeyHash);
    if (existing) {
      throw new ConflictError(`Public key already registered: ${publicKeyHash}`);
    }

    const record: PublicKeyRecord = {
      publicKeyHash,
      publicKey,
      ownerWallet: user.wallet,
      ownerNameHash: user.nameHash,
      rightGrantedBy,
      isActive: true,
      createdAt: new Date(),
    };

    await this.keyRepo.save(record);
    return record;
  }

  async getKeyOwner(publicKeyHash: string, _opts?: CacheOpts): Promise<PublicKeyRecord> {
    const record = await this.keyRepo.findByHash(publicKeyHash);
    if (!record) {
      throw new NotFoundError("PublicKeyRecord", publicKeyHash);
    }
    return record;
  }

  async createKycAttestation(
    wallet: string,
    provider: KycProvider,
    statusHash: string,
    expiresAt: Date,
  ): Promise<KycAttestation> {
    await this.getUserByWallet(wallet);

    const existing = await this.kycRepo.findByWalletAndProvider(wallet, provider);
    if (existing) {
      throw new ConflictError(`KYC attestation already exists for provider ${provider}`);
    }

    const attestation: KycAttestation = {
      wallet,
      provider,
      statusHash,
      verifiedAt: new Date(),
      expiresAt,
      isValid: true,
    };

    await this.kycRepo.save(attestation);
    return attestation;
  }

  async getKycStatus(wallet: string, _opts?: CacheOpts): Promise<KycAttestation[]> {
    return this.kycRepo.findByWallet(wallet);
  }

  async getKycByProvider(wallet: string, provider: KycProvider): Promise<KycAttestation> {
    const attestation = await this.kycRepo.findByWalletAndProvider(wallet, provider);
    if (!attestation) {
      throw new NotFoundError("KycAttestation", `${wallet}:${provider}`);
    }
    return attestation;
  }

  async revokeKycAttestation(wallet: string, provider: KycProvider): Promise<void> {
    await this.kycRepo.revoke(wallet, provider);
  }

  async isKycValid(wallet: string, _opts?: CacheOpts): Promise<boolean> {
    const attestations = await this.kycRepo.findByWallet(wallet);
    const now = Date.now();
    return attestations.some((a) => a.isValid && a.expiresAt.getTime() > now);
  }
}
