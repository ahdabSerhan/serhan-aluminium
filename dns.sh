#!/usr/bin/env bash
# Moves alumserhan.co.il DNS to Google Cloud DNS, pointing the site at the load balancer.
# Copies the current mail records (MX, SPF, DMARC, DKIM, mail hosts) so email keeps working.
# Safe to re-run: the zone's records are replaced by the ones built here each time.
set -euo pipefail

PROJECT="${PROJECT:-cs-poc-powbbzquo5jfciibv06ma0z}"
DOMAIN="alumserhan.co.il"
ZONE="alumserhan-co-il"
OLD_NS="${OLD_NS:-ns1.upress.io}"
SITE_IP="$(gcloud compute addresses describe serhan-aluminium-ip --global \
  --project="$PROJECT" --format='value(address)')"

# Prints one zone-file line per record currently served by the old name server.
copy() {
  local name="$1" type="$2" host
  [[ "$name" == "@" ]] && host="$DOMAIN" || host="$name.$DOMAIN"
  dig +short "$type" "$host" @"$OLD_NS" | while read -r value; do
    # dig also prints CNAME targets for A lookups, so A keeps IP addresses only.
    if [[ "$type" != "A" || "$value" =~ ^[0-9.]+$ ]]; then
      echo "$name 3600 IN $type $value"
    fi
  done
}

ZONE_FILE="$(mktemp)"
{
  echo "\$ORIGIN $DOMAIN."
  echo "@ 300 IN A $SITE_IP"
  echo "www 300 IN A $SITE_IP"
  copy @ MX
  copy @ TXT
  copy _dmarc TXT
  copy default._domainkey TXT
  copy google._domainkey TXT
  for host in mail webmail smtp imap pop; do
    # A name holds either a CNAME or an A record, never both.
    if [[ -n "$(dig +short CNAME "$host.$DOMAIN" @"$OLD_NS")" ]]; then
      copy "$host" CNAME
    else
      copy "$host" A
    fi
  done
  copy autodiscover CNAME
} > "$ZONE_FILE"

echo "Records for $DOMAIN:"
sed 's/^/  /' "$ZONE_FILE"
echo

gcloud services enable dns.googleapis.com --project="$PROJECT"

if ! gcloud dns managed-zones describe "$ZONE" --project="$PROJECT" >/dev/null 2>&1; then
  gcloud dns managed-zones create "$ZONE" --project="$PROJECT" \
    --dns-name="$DOMAIN." --description="Serhan Aluminium site"
fi

gcloud dns record-sets import "$ZONE_FILE" --zone="$ZONE" --project="$PROJECT" \
  --zone-file-format --delete-all-existing
rm -f "$ZONE_FILE"

echo
echo "Set these name servers for $DOMAIN at its registrar (replacing ns1/ns2.upress.io):"
gcloud dns managed-zones describe "$ZONE" --project="$PROJECT" \
  --format='value(nameServers)' | tr ';' '\n' | sed 's/^/  /'
