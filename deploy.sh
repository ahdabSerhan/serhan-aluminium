#!/usr/bin/env bash
# Deploys the site to Cloud Run through Cloud Build, the same way as the Betak site.
set -euo pipefail

PROJECT=cs-poc-powbbzquo5jfciibv06ma0z
REGION=me-west1
NAME=serhan-aluminium

# The image repository is created once; later runs skip this.
gcloud artifacts repositories describe "$NAME" --location "$REGION" --project "$PROJECT" >/dev/null 2>&1 ||
  gcloud artifacts repositories create "$NAME" --repository-format docker --location "$REGION" --project "$PROJECT"

gcloud builds submit --config cloudbuild.yaml --project "$PROJECT" .

echo "Live at:"
gcloud run services describe "$NAME" --region "$REGION" --project "$PROJECT" --format 'value(status.url)'
