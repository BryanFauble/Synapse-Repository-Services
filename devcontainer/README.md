# The whole stack inside the local-synapse-stack devcontainer

The local-synapse-stack devcontainer starts with its own Docker engine and every tool, holds no credentials of its own, refuses Synapse production and staging and instance metadata, and runs ./local/synapse up and verify inside the container.

**PASS**, recorded 2026-12-14 07:52 UTC on a local stack (`./local/synapse`).

Proves: [Synapse-Repository-Services#5979](https://github.com/Sage-Bionetworks/Synapse-Repository-Services/pull/5979)

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `b8c0799a1f` |

[The whole session as a video](video.webm)

## 1. The devcontainer starts, and its Docker engine with it

![The devcontainer starts, and its Docker engine with it](01-the-devcontainer-starts-and-its-docker-engine-with-it.png)

## 2. Inside: the tools, and check.sh: no credentials, production, staging and instance metadata refused

![Inside: the tools, and check.sh: no credentials, production, staging and instance metadata refused](02-inside-the-tools-and-check-sh-no-credentials-production-stag.png)

## 3. Inside: ./local/synapse up builds the checkout and starts the stack

![Inside: ./local/synapse up builds the checkout and starts the stack](03-inside-local-synapse-up-builds-the-checkout-and-starts-the-s.png)

## 4. Inside: ./local/synapse verify passes every check

![Inside: ./local/synapse verify passes every check](04-inside-local-synapse-verify-passes-every-check.png)
