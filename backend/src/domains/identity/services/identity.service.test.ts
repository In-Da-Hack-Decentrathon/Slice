import { describe, test, expect, beforeEach } from "bun:test";
import { IdentityService } from "./identity.service";
import { InMemoryUserRepository } from "../repositories/user.repository.mock";
import { InMemoryPublicKeyRepository } from "../repositories/public-key.repository.mock";
import { InMemoryKycAttestationRepository } from "../repositories/kyc-attestation.repository.mock";
import { Role, KycProvider } from "../../../shared/types";
import { NotFoundError, ConflictError } from "../../../shared/errors";

describe("IdentityService", () => {
  let service: IdentityService;
  let userRepo: InMemoryUserRepository;
  let keyRepo: InMemoryPublicKeyRepository;
  let kycRepo: InMemoryKycAttestationRepository;

  beforeEach(() => {
    userRepo = new InMemoryUserRepository();
    keyRepo = new InMemoryPublicKeyRepository();
    kycRepo = new InMemoryKycAttestationRepository();
    service = new IdentityService(userRepo, keyRepo, kycRepo);
  });

  describe("registerUser", () => {
    test("registers a new user with nameHash", async () => {
      const user = await service.registerUser("wallet1", "0xabcdef1234567890");
      expect(user.wallet).toBe("wallet1");
      expect(user.nameHash).toBe("0xabcdef1234567890");
      expect(user.role).toBe(Role.Regular);
      expect(user).not.toHaveProperty("name");
      expect(user).not.toHaveProperty("isKyc");
    });

    test("throws ConflictError if user already exists", async () => {
      await service.registerUser("wallet1", "0xabc");
      expect(service.registerUser("wallet1", "0xdef")).rejects.toBeInstanceOf(ConflictError);
    });
  });

  describe("getUserByWallet", () => {
    test("returns user if found", async () => {
      await service.registerUser("wallet1", "0xabc");
      const user = await service.getUserByWallet("wallet1");
      expect(user.nameHash).toBe("0xabc");
    });

    test("throws NotFoundError if not found", async () => {
      expect(service.getUserByWallet("unknown")).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("grantVerifierRole", () => {
    test("promotes user to verifier", async () => {
      await service.registerUser("wallet1", "0xabc");
      await service.grantVerifierRole("wallet1");
      const user = await service.getUserByWallet("wallet1");
      expect(user.role).toBe(Role.Verifier);
    });

    test("throws NotFoundError if user does not exist", async () => {
      expect(service.grantVerifierRole("unknown")).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("listVerifiers", () => {
    test("returns only verifiers", async () => {
      await service.registerUser("wallet1", "0xabc");
      await service.registerUser("wallet2", "0xdef");
      await service.grantVerifierRole("wallet2");

      const verifiers = await service.listVerifiers();
      expect(verifiers).toHaveLength(1);
      expect(verifiers[0].wallet).toBe("wallet2");
    });
  });

  describe("addPublicKey", () => {
    test("adds a public key record with new fields", async () => {
      await service.registerUser("wallet1", "0xabc");
      await service.addPublicKey("wallet1", "keyhash1", "oracle1", "pubkey_hex_1");

      const owner = await service.getKeyOwner("keyhash1");
      expect(owner.ownerWallet).toBe("wallet1");
      expect(owner.ownerNameHash).toBe("0xabc");
      expect(owner.rightGrantedBy).toBe("oracle1");
      expect(owner.publicKey).toBe("pubkey_hex_1");
      expect(owner.isActive).toBe(true);
    });

    test("throws NotFoundError if user does not exist", async () => {
      expect(service.addPublicKey("unknown", "kh1", "oracle", "pk")).rejects.toBeInstanceOf(NotFoundError);
    });

    test("throws ConflictError if key already exists", async () => {
      await service.registerUser("wallet1", "0xabc");
      await service.addPublicKey("wallet1", "keyhash1", "oracle1", "pk1");
      expect(service.addPublicKey("wallet1", "keyhash1", "oracle1", "pk1")).rejects.toBeInstanceOf(ConflictError);
    });
  });

  describe("getKeyOwner", () => {
    test("throws NotFoundError if key not found", async () => {
      expect(service.getKeyOwner("unknown")).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("createKycAttestation", () => {
    test("creates KYC attestation", async () => {
      await service.registerUser("wallet1", "0xabc");
      const attestation = await service.createKycAttestation(
        "wallet1",
        KycProvider.Sumsub,
        "0xstatushash",
        new Date(Date.now() + 86400000),
      );
      expect(attestation.wallet).toBe("wallet1");
      expect(attestation.provider).toBe(KycProvider.Sumsub);
      expect(attestation.isValid).toBe(true);
    });

    test("throws NotFoundError if user does not exist", async () => {
      expect(
        service.createKycAttestation("unknown", KycProvider.Mock, "0x", new Date()),
      ).rejects.toBeInstanceOf(NotFoundError);
    });

    test("throws ConflictError if attestation for same provider exists", async () => {
      await service.registerUser("wallet1", "0xabc");
      await service.createKycAttestation("wallet1", KycProvider.Sumsub, "0x1", new Date(Date.now() + 86400000));
      expect(
        service.createKycAttestation("wallet1", KycProvider.Sumsub, "0x2", new Date(Date.now() + 86400000)),
      ).rejects.toBeInstanceOf(ConflictError);
    });
  });

  describe("getKycStatus", () => {
    test("returns all attestations for wallet", async () => {
      await service.registerUser("wallet1", "0xabc");
      await service.createKycAttestation("wallet1", KycProvider.Sumsub, "0x1", new Date(Date.now() + 86400000));
      await service.createKycAttestation("wallet1", KycProvider.Mock, "0x2", new Date(Date.now() + 86400000));

      const attestations = await service.getKycStatus("wallet1");
      expect(attestations).toHaveLength(2);
    });

    test("returns empty array for user with no attestations", async () => {
      const attestations = await service.getKycStatus("unknown");
      expect(attestations).toHaveLength(0);
    });
  });

  describe("revokeKycAttestation", () => {
    test("revokes attestation", async () => {
      await service.registerUser("wallet1", "0xabc");
      await service.createKycAttestation("wallet1", KycProvider.Sumsub, "0x1", new Date(Date.now() + 86400000));

      await service.revokeKycAttestation("wallet1", KycProvider.Sumsub);

      const attestation = await service.getKycByProvider("wallet1", KycProvider.Sumsub);
      expect(attestation.isValid).toBe(false);
    });
  });

  describe("isKycValid", () => {
    test("returns true when valid non-expired attestation exists", async () => {
      await service.registerUser("wallet1", "0xabc");
      await service.createKycAttestation("wallet1", KycProvider.Sumsub, "0x1", new Date(Date.now() + 86400000));

      expect(await service.isKycValid("wallet1")).toBe(true);
    });

    test("returns false when all revoked", async () => {
      await service.registerUser("wallet1", "0xabc");
      await service.createKycAttestation("wallet1", KycProvider.Sumsub, "0x1", new Date(Date.now() + 86400000));
      await service.revokeKycAttestation("wallet1", KycProvider.Sumsub);

      expect(await service.isKycValid("wallet1")).toBe(false);
    });

    test("returns false when all expired", async () => {
      await service.registerUser("wallet1", "0xabc");
      await service.createKycAttestation("wallet1", KycProvider.Mock, "0x1", new Date(Date.now() - 1000));

      expect(await service.isKycValid("wallet1")).toBe(false);
    });

    test("returns false when no attestations", async () => {
      expect(await service.isKycValid("wallet1")).toBe(false);
    });
  });
});
