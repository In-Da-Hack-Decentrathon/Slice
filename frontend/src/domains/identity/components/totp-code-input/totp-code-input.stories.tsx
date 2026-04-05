import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { TotpCodeInput } from "./totp-code-input";

const meta: Meta<typeof TotpCodeInput> = {
  title: "Domains/Identity/TotpCodeInput",
  component: TotpCodeInput,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof TotpCodeInput>;

export const Default: Story = {
  render: () => {
    const [value, setValue] = useState("");
    return <TotpCodeInput value={value} onChange={setValue} />;
  },
};

export const Disabled: Story = {
  args: { value: "123456", onChange: () => {}, disabled: true },
};
