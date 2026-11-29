"""Create the Kiripeta Pages project and verify its deployment target."""
import importlib.util
import json
import os
from pathlib import Path
import urllib.request

spec = importlib.util.spec_from_file_location(
    "cloudflare_connect", Path(__file__).resolve().parents[2] / "tools/cloudflare-connect.py"
)
connect = importlib.util.module_from_spec(spec)
spec.loader.exec_module(connect)

NAME = "kiripeta"
BRANCH = "codex/kiripeta-pages"
BINDINGS = ("d1_databases", "kv_namespaces", "r2_buckets", "service_bindings",
            "env_vars", "durable_object_namespaces")


def main():
    token = os.environ["CLOUDFLARE_API_TOKEN"].strip()
    account = os.environ["CLOUDFLARE_ACCOUNT_ID"].strip()
    projects = f"/accounts/{account}/pages/projects"
    project = connect.api_get(f"{projects}/{NAME}", token)

    if project is None:
        request = urllib.request.Request(
            connect.API + projects,
            headers={"Authorization": "Bearer " + token, "Content-Type": "application/json"},
            data=json.dumps({"name": NAME, "production_branch": BRANCH}).encode(),
            method="POST",
        )
        with urllib.request.build_opener(connect.NoRedirect).open(request, timeout=30) as response:
            result = json.load(response)
        if result.get("success") is not True:
            raise SystemExit("Cloudflare did not confirm project creation.")
        project = result["result"]

    if (project.get("name") != NAME or project.get("production_branch") != BRANCH
            or project.get("source") or project.get("domains", []) != [project.get("subdomain")]
            or any(config.get(key) for config in project.get("deployment_configs", {}).values()
                   for key in BINDINGS)):
        raise SystemExit("Cloudflare project already exists with a different configuration.")
    print("Verified standalone Kiripeta Pages project.")


if __name__ == "__main__":
    main()
