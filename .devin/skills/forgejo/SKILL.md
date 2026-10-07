---
name: forgejo
description: Work with the project's self-hosted Forgejo instance at forgejo.dgst.me (git remote, API, issues/PRs)
argument-hint: "[status|issues|pr|api <path>]"
allowed-tools:
  - read
  - exec
  - grep
  - glob
---

Help the user work with this project's Forgejo instance.

## Environment

- Forgejo `16.0.2` at `https://forgejo.dgst.me` — REST API is Gitea-1.22-compatible: `https://forgejo.dgst.me/api/v1`.
- Repo remote: `ssh://git@forgejo.dgst.me:2222/choihunchul/piano.git` (note the non-default SSH port `2222`; plain `git` commands just work via the configured remote).
- Owner `choihunchul`, repo `piano`.

## Auth

- git push/pull over SSH needs no token.
- API calls need a Forgejo access token. Check `$FORGEJO_TOKEN` first; if missing, ask the user to create one in the Forgejo UI (Settings → Applications → Generate Token) and export it — do not handle or store the token yourself.
- Call shape: `curl -s -H "Authorization: token $FORGEJO_TOKEN" https://forgejo.dgst.me/api/v1/<path>`.

## Common operations

- `status`: show `git remote -v`, current branch, upstream state, and `curl -s https://forgejo.dgst.me/api/v1/version`.
- `issues`: `GET /repos/choihunchul/piano/issues?state=open` — summarize title/number/labels.
- `pr`: list or create pull requests via `/repos/choihunchul/piano/pulls`. Before pushing a new branch, confirm the branch name and target base with the user.
- `api <path>`: arbitrary GET against `/api/v1/<path>`; ask before mutating endpoints.

## Rules

- Never push or open PRs without the user's explicit request; never force-push.
- If SSH fails, check `ssh -p 2222 git@forgejo.dgst.me` connectivity and the user's `~/.ssh/config` rather than regenerating keys.
