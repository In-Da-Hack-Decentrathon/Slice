import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StatusBadge } from "./status-badge";

const meta: Meta<typeof StatusBadge> = {
  title: "UI/StatusBadge",
  component: StatusBadge,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["pending", "success", "active", "completed", "error", "expired"],
    },
  },
};

export default meta;
type Story = StoryObj<typeof StatusBadge>;

export const Pending: Story = { args: { variant: "pending", children: "Pending Verification" } };
export const Success: Story = { args: { variant: "success", children: "Verified" } };
export const Active: Story = { args: { variant: "active", children: "Locked in Contract" } };
export const Completed: Story = { args: { variant: "completed", children: "Executed" } };
export const Error: Story = { args: { variant: "error", children: "Rejected" } };
export const Expired: Story = { args: { variant: "expired", children: "Expired" } };

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <StatusBadge variant="pending">Pending</StatusBadge>
      <StatusBadge variant="success">Verified</StatusBadge>
      <StatusBadge variant="active">Locked</StatusBadge>
      <StatusBadge variant="completed">Executed</StatusBadge>
      <StatusBadge variant="error">Rejected</StatusBadge>
      <StatusBadge variant="expired">Expired</StatusBadge>
    </div>
  ),
};
