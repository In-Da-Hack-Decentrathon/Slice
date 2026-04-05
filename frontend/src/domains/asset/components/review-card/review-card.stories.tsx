import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ReviewCard } from "./review-card";
import { mockReviews } from "@/domains/asset/repositories/asset.repository.mock";

const meta: Meta<typeof ReviewCard> = {
  title: "Domains/Asset/ReviewCard",
  component: ReviewCard,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof ReviewCard>;

export const Pending: Story = {
  args: { review: mockReviews[0] },
};

export const Signed: Story = {
  args: { review: mockReviews[1] },
};
