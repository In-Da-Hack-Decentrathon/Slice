import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DealCard } from "./deal-card";
import { mockDeals } from "@/domains/agreement/repositories/agreement.repository.mock";

const meta: Meta<typeof DealCard> = {
  title: "Domains/Agreement/DealCard",
  component: DealCard,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof DealCard>;

export const Proposed: Story = { args: { deal: mockDeals[0] } };
export const Locked: Story = { args: { deal: mockDeals[1] } };
export const Executed: Story = { args: { deal: mockDeals[2] } };
export const Expired: Story = { args: { deal: mockDeals[3] } };

export const Grid: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {mockDeals.map((deal) => (
        <DealCard key={deal.agreementId} deal={deal} />
      ))}
    </div>
  ),
};
