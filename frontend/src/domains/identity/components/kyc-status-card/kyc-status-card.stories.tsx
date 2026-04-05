import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { KycStatusCard } from "./kyc-status-card";

const meta: Meta<typeof KycStatusCard> = {
  title: "Domains/Identity/KycStatusCard",
  component: KycStatusCard,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof KycStatusCard>;

export const NotStarted: Story = {
  args: { attestation: null },
};

export const Verified: Story = {
  args: {
    attestation: {
      wallet: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      provider: 255,
      statusHash: "mock-hash",
      verifiedAt: "2026-03-28T00:00:00Z",
      expiresAt: "2027-03-28T00:00:00Z",
      isValid: true,
    },
  },
};

export const Pending: Story = {
  args: {
    attestation: {
      wallet: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      provider: 0,
      statusHash: "pending-hash",
      verifiedAt: "",
      expiresAt: "",
      isValid: false,
    },
  },
};
