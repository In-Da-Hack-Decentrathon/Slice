import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { WalletBadge } from "./wallet-badge";

const meta: Meta<typeof WalletBadge> = {
  title: "Domains/Identity/WalletBadge",
  component: WalletBadge,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof WalletBadge>;

export const Default: Story = {
  args: { address: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU" },
};

export const Short: Story = {
  args: { address: "7xKXtg2CW" },
};
