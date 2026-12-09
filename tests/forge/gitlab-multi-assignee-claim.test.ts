import { describe, expect, it } from "vitest";
import { AMBIGUOUS_CLAIM_ASSIGNEE_LOGIN } from "@/lib/github/types";
import { toGitHubIssue, type GitLabIssueObject } from "@/lib/gitlab/map";

// Issue 1911: the GitHub path reserves the claim for an issue with two or more
// assignees instead of crediting one of them by list order (claimAssigneeLogin
// in src/lib/github/client.ts). The GitLab mapper read assignees[0], so the same
// GitLab issue credited whichever assignee GitLab listed first. Both forges must
// map the same state to the same claim columns.

const issueObject: GitLabIssueObject = {
  id: 6_600_101,
  iid: 101,
  project_id: 278964,
  title: "Broken ledger",
  description: "It broke.",
  state: "opened",
  web_url: "https://gitlab.com/gitlab-org/gitlab/-/issues/101",
  author: { id: 901, username: "sponsor" },
  labels: [],
  created_at: "2026-12-09T06:00:00.000Z",
  updated_at: "2026-12-09T06:30:00Z",
  closed_at: null,
};

describe("GitLab claim assignee mapping", () => {
  it("reserves the claim for two or more assignees, like the GitHub path", () => {
    const mapped = toGitHubIssue(
      {
        ...issueObject,
        assignees: [
          { id: 101, username: "first" },
          { id: 102, username: "second" },
        ],
      },
      [],
      [],
      [],
    );

    expect(mapped.claimAssigneeGitHubLogin).toBe(AMBIGUOUS_CLAIM_ASSIGNEE_LOGIN);
    expect(mapped.claimAssigneeGitHubUserId).toBeNull();
  });

  it("credits the single assignee", () => {
    const mapped = toGitHubIssue(
      { ...issueObject, assignees: [{ id: 902, username: "claimer" }] },
      [],
      [],
      [],
    );

    expect(mapped.claimAssigneeGitHubLogin).toBe("claimer");
    expect(mapped.claimAssigneeGitHubUserId).toBe(902);
  });

  it("keeps an unassigned issue unassigned", () => {
    const mapped = toGitHubIssue({ ...issueObject, assignees: [] }, [], [], []);

    expect(mapped.claimAssigneeGitHubLogin).toBeNull();
    expect(mapped.claimAssigneeGitHubUserId).toBeNull();
  });

  it("falls back to the deprecated singular field when assignees is absent", () => {
    const mapped = toGitHubIssue(
      { ...issueObject, assignee: { id: 903, username: "legacy" } },
      [],
      [],
      [],
    );

    expect(mapped.claimAssigneeGitHubLogin).toBe("legacy");
    expect(mapped.claimAssigneeGitHubUserId).toBe(903);
  });
});
