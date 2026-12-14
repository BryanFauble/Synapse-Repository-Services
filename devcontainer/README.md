# The whole stack inside the local-synapse-stack devcontainer

The local-synapse-stack devcontainer starts with its own Docker engine and every tool, holds no credentials, and runs ./local/synapse up and verify inside the container.

**PASS**, recorded 2026-12-14 06:32 UTC on a local stack (`./local/synapse`).

Proves: Sage-Bionetworks/Synapse-Repository-Services#5979

| Repository | Commit |
|---|---|
| Synapse-Repository-Services | `5c019573ad` |

[The whole session as a video](video.webm)

## 1. The devcontainer starts, and its Docker engine with it

![The devcontainer starts, and its Docker engine with it](01-the-devcontainer-starts-and-its-docker-engine-with-it.png)

## 2. Inside: the tools, and no credentials

![Inside: the tools, and no credentials](02-inside-the-tools-and-no-credentials.png)

## 3. Inside: ./local/synapse up builds the checkout and starts the stack

![Inside: ./local/synapse up builds the checkout and starts the stack](03-inside-local-synapse-up-builds-the-checkout-and-starts-the-s.png)

## 4. Inside: ./local/synapse verify passes every check

![Inside: ./local/synapse verify passes every check](04-inside-local-synapse-verify-passes-every-check.png)
