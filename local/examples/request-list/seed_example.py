"""What the Request List example walks through, on top of the governance demo (./local/synapse seed --demo runs it
after demo.py). Fake data only; safe to re-run.

  Request List demo   a project, shared with every signed-in user, holding the Dataset "Cross-tier study", whose items
                      are one file from each of Tier 3 (click-through terms), Tier 4 (the ACT) and Tier 5 (the Second
                      Committee), so one item in the Request List asks for terms and two committee reviews
  visitor             a certified user who has accepted and requested nothing, in /state/request-list.json

Every demo user, the visitor included, has the project in their favorites, and the visitor the tiers too, since search
is off.
"""
import json
import os
import sys
import urllib.error

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))

from demo import AUTHENTICATED, DEMO_STATE, create, entity_child, share  # noqa: E402
from seed import call, certified_user, read_json, write_private  # noqa: E402

STATE = "/state/request-list.json"
PROJECT = "Request List demo"
DATASET = "Cross-tier study"
CROSS_TIER = (3, 4, 5)
DATASET_FILE = "assay_summary.csv"  # one of the two files in each tier's data folder


def token(user):
    """A fresh access token: demo.json's are as old as the demo, and a backend restart ends them."""
    return call("GET", f"/admin/user/{user['userId']}/token", basic=True)["accessToken"]


def add_favorites(user_token, entity_ids):
    """The entities in the user's favorites; adding one that is already there is an error."""
    favorites = {f["id"] for f in call("GET", "/favorite?offset=0&limit=200", token=user_token)["results"]}
    for entity_id in entity_ids:
        if entity_id not in favorites:
            call("POST", f"/favorite/{entity_id}", token=user_token)


def dataset_items(steward, demo):
    """The Dataset's items: each cross-tier tier's DATASET_FILE, at its current version."""
    items = []
    for tier in CROSS_TIER:
        files = [call("GET", f"/entity/{file_id}", token=steward) for file_id in demo["tiers"][str(tier)]["files"]]
        file = next(f for f in files if f["name"] == DATASET_FILE)
        items.append({"entityId": file["id"], "versionNumber": file["versionNumber"]})
    return items


def main():
    demo = read_json(DEMO_STATE)
    if not demo.get("complete"):
        sys.exit("The Request List example needs the governance demo: ./local/synapse seed --demo")
    admin = call("GET", "/admin/user/1/token", basic=True)["accessToken"]
    steward = token(demo["users"]["steward"])
    visitor = certified_user(admin, "local-demo-visitor", read_json(STATE).get("visitor", {}).get("password"))

    project_id = entity_child(steward, PROJECT)
    if not project_id:
        project_id = create(steward, "Project", PROJECT)
        call("POST", f"/entity/{project_id}/wiki", {"title": PROJECT, "markdown": (
            f"# {PROJECT}\nThe Dataset here lists one file from each of Tiers 3, 4 and 5, so adding it to the Request "
            "List asks for click-through terms and two committee reviews. Fake data.")}, steward)
    share(steward, project_id, AUTHENTICATED, ["READ", "DOWNLOAD"])

    # The governance demo makes its tiers again when it is seeded again, with new files
    items = dataset_items(steward, demo)
    dataset_id = entity_child(steward, DATASET, project_id)
    if not dataset_id:
        dataset_id = create(steward, "table.Dataset", DATASET, project_id, items=items)
    else:
        dataset = call("GET", f"/entity/{dataset_id}", token=steward)
        if dataset.get("items") != items:
            call("PUT", f"/entity/{dataset_id}", {**dataset, "items": items}, steward)

    tier_projects = [t["project"] for t in demo["tiers"].values()]
    for user in demo["users"].values():
        add_favorites(token(user), [project_id])
    add_favorites(visitor["accessToken"], [project_id, *tier_projects])

    write_private(STATE, json.dumps({"project": project_id, "dataset": dataset_id, "visitor": visitor}, indent=2))
    print(f"seeded the Request List example: {PROJECT} ({project_id}) with {DATASET} ({dataset_id}); "
          f"visitor ({visitor['userName']}) in local/.state/request-list.json")


if __name__ == "__main__":
    try:
        main()
    except urllib.error.HTTPError as e:
        sys.exit(f"{e.code} {e.url}: {e.read()[:300].decode(errors='replace')}")
