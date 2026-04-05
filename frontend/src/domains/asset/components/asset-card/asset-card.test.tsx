import { describe, it, expect } from "vitest";
import { axe, toHaveNoViolations } from "jest-axe";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import { AssetCard } from "./asset-card";
import { mockAssets } from "@/domains/asset/repositories/asset.repository.mock";

expect.extend(toHaveNoViolations);

const verifiedAsset = mockAssets[0]!;
const pendingAsset = mockAssets[1]!;

describe("AssetCard", () => {
  it("renders description", () => {
    renderWithProviders(<AssetCard asset={verifiedAsset} />);
    expect(screen.getByText(verifiedAsset.description)).toBeInTheDocument();
  });

  it("renders verification count", () => {
    renderWithProviders(<AssetCard asset={verifiedAsset} />);
    expect(screen.getByText("3/3")).toBeInTheDocument();
  });

  it("renders status badge for verified", () => {
    renderWithProviders(<AssetCard asset={verifiedAsset} />);
    expect(screen.getByText("Verified")).toBeInTheDocument();
  });

  it("renders status badge for pending", () => {
    renderWithProviders(<AssetCard asset={pendingAsset} />);
    expect(screen.getByText("Pending Verification")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = renderWithProviders(<AssetCard asset={verifiedAsset} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("uses semantic article element", () => {
    renderWithProviders(<AssetCard asset={verifiedAsset} />);
    expect(screen.getByRole("article")).toBeInTheDocument();
  });
});
