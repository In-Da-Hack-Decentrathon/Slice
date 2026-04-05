/**
 * Canonical skill + MCP theme pairings — must match Lead Orchestrator
 * `AGENTS.md` specialist catalog (STA-27-B). Paraphrase in issue text is allowed
 * if meaning aligns.
 */
export interface SpecialistTrackRow {
  track: string;
  focus: string;
  /** Comma-separated skill theme names for executor context */
  skillThemes: string;
  /** MCP-oriented themes */
  mcpThemes: string;
}

export const specialistTrackRows: readonly SpecialistTrackRow[] = [
  {
    track: "Architecture / CTO",
    focus: "Roadmap, architecture, tech debt, diagrams",
    skillThemes: "strategic-planning, diagram tools",
    mcpThemes: "UML / Mermaid MCPs",
  },
  {
    track: "BA",
    focus: "Requirements, backlog, INVEST",
    skillThemes: "agile-product-owner, pm-skills",
    mcpThemes: "Jira / Confluence MCPs",
  },
  {
    track: "UI/UX",
    focus: "Design systems, accessibility",
    skillThemes: "interface-design",
    mcpThemes: "Figma / Miro MCPs",
  },
  {
    track: "Frontend",
    focus: "Nuxt/Vue/TS, E2E",
    skillThemes: "antfu/skills, nuxt/ui, webapp-testing",
    mcpThemes: "Nuxt / Storybook / Playwright MCPs",
  },
  {
    track: "Backend",
    focus: "Bun/Elysia, Go, Rust, Solana",
    skillThemes: "bun-elysia-expert-skill, solana-auditor-skills",
    mcpThemes: "language-runtime and chain MCPs",
  },
  {
    track: "Code review",
    focus: "Quality, patterns, security",
    skillThemes: "code-review-checklist",
    mcpThemes: "SonarQube / linter MCPs",
  },
  {
    track: "Pentest",
    focus: "Scope, findings",
    skillThemes: "pentest-checklist",
    mcpThemes:
      "approved offensive-security MCPs (sanctioned environments only)",
  },
  {
    track: "DevSecOps",
    focus: "CI/CD, deps, cloud config",
    skillThemes: "aws-skills, Secure SDLC",
    mcpThemes: "Snyk, GitHub, trivy/checkov-class MCPs",
  },
  {
    track: "Slidev",
    focus: "Decks from markdown",
    skillThemes: "slidev, slidev-presentation-builder",
    mcpThemes: "Slidev / deck-preview MCPs",
  },
  {
    track: "Speaker",
    focus: "Narrative, timing, notes",
    skillThemes: "presentation-creator, speaking-notes",
    mcpThemes: "timing / speaker-notes MCPs",
  },
] as const;
