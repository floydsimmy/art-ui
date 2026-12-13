# Run one shared Art UI registry

The registry belongs behind the trusted build service. All users of the product must go through that service. Give the registry credential only to trusted build workers. Keep the database path, endpoint, agent runner and renderer under operator control. Never let a browser or customer choose the registry or supply arbitrary fingerprints, code for a privileged build process, or screenshots as proof.

## Start locally

From the checkout on Node 24.12 or newer, choose a **new** persistent location. Keep it outside the checkout. Use a local filesystem with working SQLite locks.

```sh
mkdir -p "$HOME/.local/state/art-ui"
export ART_UI_REGISTRY_DB="$HOME/.local/state/art-ui/registry.sqlite"
export ART_UI_REGISTRY_TOKENS="$(node -p 'crypto.randomBytes(32).toString("hex")')"
export ART_UI_REGISTRY_URL=http://127.0.0.1:4317
export ART_UI_REGISTRY_TOKEN="$ART_UI_REGISTRY_TOKENS"
npm run registry:init
npm run registry
```

Initialize once. Start the worker with the same URL and a single matching token in its own environment. For additional workers provide distinct, comma-separated credentials in the registry's `ART_UI_REGISTRY_TOKENS`. Keep credentials in the host's secret store. Store local project history separately. A registry restart must reuse the initialized database. A blank or missing file fails startup.

## Container

Build from the repository root. On first deployment, initialize a new durable volume once. The image runs as the node user and needs write access to /data. For local verification bind only loopback.

```sh
docker build -f deploy/registry.Dockerfile -t art-ui-registry:1.1 .
docker volume create art-ui-claims
docker run --rm -v art-ui-claims:/data art-ui-registry:1.1 init
docker run --rm -p 127.0.0.1:4317:4317 -v art-ui-claims:/data \
  -e ART_UI_REGISTRY_TOKENS art-ui-registry:1.1
```

Use one instance and one persistent local volume for the shared service. Expose it to trusted workers through HTTPS with request rate limits. The container listens on port 4317 or PORT. The health endpoint is GET /health. After a failure, restore the authoritative history and reconcile any receipts issued after the backup before allowing new builds. A new volume, an old snapshot or multiple independent services break cross-user coverage. Keep the public site independent of registry availability. Only new design deliveries require a live registry.

## What qualifies

- The client sends four normalized structural hashes and four classification hashes. Three matching fields in either group reject the design. The independent critic classifies the dominant visual mark, encoding, relationship and arrangement after choosing a direction.
- POST /v1/check is advisory. POST /v1/claim repeats the comparison while holding a write transaction and adds two screenshot fingerprints. An exact pixel hash or a sufficiently similar edge layout at **either** viewport rejects the claim. Screenshots are non-interlaced PNGs at 1440 × 900 and 390 × 844. The renderer must capture a meaningful first view with stable data.
- HTTP 201 returns a new receipt ID. HTTP 409 means duplicate. Reject unavailable, ambiguous, unauthorized or invalid responses. Save the receipt with the exact staged artifact before release. Never transfer a receipt to a different artifact. Lost responses can consume a design without confirming delivery. Investigate the registry before retrying. Do not erase a claim to get a pass.
- The service stores fingerprints and IDs. It does not require the brief, generated copy, raw screenshots or account identifiers. Treat fingerprints as sensitive derived data. Project history is local to the worker under ART_UI_STATE_DIR. Give each project its own persistent working directory and keep tenants isolated.

The matcher uses a coarse directional edge grid. Whole-view cosine similarity of 0.82 or higher is blocked. For significantly different list lengths it also checks a shared region at 0.87. Distinct dense pages may collide, and heavily reflowed equivalents may escape. Very sparse screens fail validation. The service scans existing claims in one transaction. Benchmark with representative volume before high-traffic use. The gate covers registered designs from participating builds. It cannot certify originality against work it has never seen or prevent a caller from bypassing a locally modified SDK.
