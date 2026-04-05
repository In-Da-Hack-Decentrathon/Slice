import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { VerificationTimeline } from "./verification-timeline";
import { mockVerifications } from "@/domains/asset/repositories/asset.repository.mock";

const meta: Meta<typeof VerificationTimeline> = {
  title: "Domains/Asset/VerificationTimeline",
  component: VerificationTimeline,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof VerificationTimeline>;

export const Complete: Story = {
  args: { verifications: mockVerifications, threshold: 2 },
};

export const Partial: Story = {
  args: { verifications: mockVerifications.slice(0, 1), threshold: 3 },
};

export const Empty: Story = {
  args: { verifications: [], threshold: 2 },
};
