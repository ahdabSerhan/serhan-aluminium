#!/usr/bin/env bash
# Serves the Cloud Run service on alumserhan.co.il through a global HTTPS load balancer.
# Cloud Run domain mappings are not available in me-west1, so a load balancer is required.
# Safe to re-run: every step skips resources that already exist.
set -euo pipefail

PROJECT="${PROJECT:-cs-poc-powbbzquo5jfciibv06ma0z}"
REGION="me-west1"
SERVICE="serhan-aluminium"
DOMAIN="alumserhan.co.il"
NAME="serhan-aluminium"

gcloud config set project "$PROJECT" >/dev/null

# Runs a create command only when the matching describe command fails.
ensure() {
  local describe="$1"; shift
  if eval "$describe" >/dev/null 2>&1; then
    echo "exists: $*" | cut -c1-90
  else
    "$@"
  fi
}

gcloud services enable compute.googleapis.com

ensure "gcloud compute addresses describe $NAME-ip --global" \
  gcloud compute addresses create "$NAME-ip" --global --ip-version=IPV4

ensure "gcloud compute network-endpoint-groups describe $NAME-neg --region=$REGION" \
  gcloud compute network-endpoint-groups create "$NAME-neg" --region="$REGION" \
    --network-endpoint-type=serverless --cloud-run-service="$SERVICE"

if ! gcloud compute backend-services describe "$NAME-backend" --global >/dev/null 2>&1; then
  gcloud compute backend-services create "$NAME-backend" --global \
    --load-balancing-scheme=EXTERNAL_MANAGED
  gcloud compute backend-services add-backend "$NAME-backend" --global \
    --network-endpoint-group="$NAME-neg" --network-endpoint-group-region="$REGION"
fi

ensure "gcloud compute url-maps describe $NAME-map --global" \
  gcloud compute url-maps create "$NAME-map" --global --default-service="$NAME-backend"

ensure "gcloud compute ssl-certificates describe $NAME-cert --global" \
  gcloud compute ssl-certificates create "$NAME-cert" --global \
    --domains="$DOMAIN,www.$DOMAIN"

ensure "gcloud compute target-https-proxies describe $NAME-https --global" \
  gcloud compute target-https-proxies create "$NAME-https" --global \
    --url-map="$NAME-map" --ssl-certificates="$NAME-cert"

ensure "gcloud compute forwarding-rules describe $NAME-https-rule --global" \
  gcloud compute forwarding-rules create "$NAME-https-rule" --global \
    --load-balancing-scheme=EXTERNAL_MANAGED --address="$NAME-ip" \
    --target-https-proxy="$NAME-https" --ports=443

# Plain http:// visits are redirected to https://.
if ! gcloud compute url-maps describe "$NAME-redirect" --global >/dev/null 2>&1; then
  gcloud compute url-maps import "$NAME-redirect" --global --quiet --source=/dev/stdin <<EOF
name: $NAME-redirect
defaultUrlRedirect:
  httpsRedirect: true
  redirectResponseCode: MOVED_PERMANENTLY_DEFAULT
EOF
fi

ensure "gcloud compute target-http-proxies describe $NAME-http --global" \
  gcloud compute target-http-proxies create "$NAME-http" --global --url-map="$NAME-redirect"

ensure "gcloud compute forwarding-rules describe $NAME-http-rule --global" \
  gcloud compute forwarding-rules create "$NAME-http-rule" --global \
    --load-balancing-scheme=EXTERNAL_MANAGED --address="$NAME-ip" \
    --target-http-proxy="$NAME-http" --ports=80

IP="$(gcloud compute addresses describe "$NAME-ip" --global --format='value(address)')"
echo
echo "Add these DNS records for $DOMAIN:"
echo "  A   @     $IP"
echo "  A   www   $IP"
echo
echo "Check the certificate (ACTIVE after DNS points here, usually 15-60 min):"
echo "  gcloud compute ssl-certificates describe $NAME-cert --global --format='value(managed.status,managed.domainStatus)'"
