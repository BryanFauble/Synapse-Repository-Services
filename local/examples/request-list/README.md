# Example: the Request List prototype on a local stack

The Request List lets a researcher collect datasets, folders and files from anywhere in Synapse, then complete every access requirement they fall under in one pass, with each review committee getting its own request.
Luca Foschini prototyped it in synapse-in-a-box (its `request-list` branch: the design note `docs/design/multi-dataset-access.md`, a demo video, and the code as two patch files).
This example is that code as branches of the repositories it changes, replayed onto their latest tips, so it runs on `./local/synapse` and could become pull requests.

It is a snapshot, not kept in sync: each branch was cut from its repository's tip on 2026-12-14 and holds the prototype's one commit, applied without conflicts.

| Repository | Branch | Base | Prototype commit |
|---|---|---|---|
| SynapseWebClient | `request-list-example` | `develop` at `cf87dcceb2` | `ed15bb44c0` (16 files: the `/RequestList:0` place, "Add to Request List" in the download and Tools menus) |
| synapse-web-monorepo | `request-list-example` | `main` at `93e642b7a8` | `be831cac56` (8 files: `components/RequestList` in synapse-react-client: the store, the access hook, the page, the wizard, the nav drawer entry) |
| Synapse-Repository-Services | `local-synapse-stack-request-list-example` | the local stack | this folder, with the data the walk needs (`seed_example.py`), and `seed --demo` running it |

The backend needs no change: the prototype uses `POST /restrictionInformation/batch`, which the backend already has.

## Run it

1. Check out the two frontend branches beside this checkout, as `../SynapseWebClient` and `../synapse-web-monorepo`, or name them in `local/.env`.
   Until SynapseWebClient#6125 and synapse-web-monorepo#3599 merge, merge them into the branches, since the local stack needs them:

   ```bash
   git -C ../SynapseWebClient fetch https://github.com/Sage-Bionetworks/SynapseWebClient.git refs/pull/6125/head && git -C ../SynapseWebClient merge --no-edit FETCH_HEAD
   git -C ../synapse-web-monorepo fetch https://github.com/Sage-Bionetworks/synapse-web-monorepo.git refs/pull/3599/head && git -C ../synapse-web-monorepo merge --no-edit FETCH_HEAD
   ```

2. Build the web client with the monorepo's synapse-react-client, which holds the Request List, by setting `SYNAPSE_LOCAL_REACT_CLIENT=1` in `local/.env`.
   Without it, the web client builds against the published synapse-react-client, which has no Request List.

3. Start the stack and seed the walk:

   ```bash
   ./local/synapse up
   ./local/synapse seed --demo    # the governance demo, then this example's data (seed_example.py here)
   ```

4. Open `http://localhost:8888/RequestList:0`, signed in as a user from `local/.state/demo.json` or the visitor in `local/.state/request-list.json`.

## What the seed adds

On top of the governance demo's five tiers, two committees and requests in each state:

- **Request List demo**, a project every signed-in user can read, with the Dataset **Cross-tier study**, whose items are `assay_summary.csv` from Tier 3 (click-through terms), Tier 4 (reviewed by the ACT) and Tier 5 (reviewed by the Second Committee).
  Adding the Dataset to the Request List asks for the terms and two committee reviews at once.
- **visitor**, a certified user who has accepted and requested nothing, for walking the flow from the start.
- The project, and for the visitor the tiers too, in each demo user's favorites, since search is off locally.

## Known gaps in the prototype

Found while replaying it; left as they are, since the example is the prototype as written:

- SynapseWebClient's `AuthenticationControllerImplTest.testLogout` fails: `RequestListStorage` calls GWT's `Storage` directly, which a plain JVM test cannot start, instead of the injected `ClientCache`.
- synapse-web-monorepo's lint and format checks flag `CompleteAccessWizard.tsx` (two `hook-use-state`, two `no-nested-ternary`), and the formatter flags it, `RequestListPage.tsx` and `useRequestListAccess.ts`.
- The wizard handles click-through terms and committee-reviewed requirements itself.
  For any other kind (out-of-band ACT, Lock, form-driven, electronically signed certificates) it shows a card that opens today's per-requirement flow, as its design note says.
