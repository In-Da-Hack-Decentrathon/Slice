import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AssetCard } from "./asset-card";
import { mockAssets } from "@/domains/asset/repositories/asset.repository.mock";

const meta: Meta<typeof AssetCard> = {
  title: "Domains/Asset/AssetCard",
  component: AssetCard,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof AssetCard>;

export const Verified: Story = {
  args: { asset: mockAssets[0] },
};

export const PendingVerification: Story = {
  args: { asset: mockAssets[1] },
};

export const Locked: Story = {
  args: { asset: mockAssets[2] },
};

export const Grid: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {mockAssets.map((asset) => (
        <AssetCard key={asset.assetId} asset={asset} />
      ))}
    </div>
  ),
};
