#!/bin/bash
# Test AlgoKit LocalNet endpoints on a VM deployment.
# Usage: ./test-endpoints.sh <IP> [DOMAIN]

IP=${1:-""}
DOMAIN=${2:-""}
TOKEN="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

if [ -z "$IP" ]; then
    echo -e "${RED}Usage: $0 <IP> [DOMAIN]${NC}"
    exit 1
fi

ALGOD="http://${IP}:4001"
INDEXER="http://${IP}:8980"
KMD="http://${IP}:4002"

echo "Testing AlgoKit LocalNet at $IP"
echo ""

# Algod status
echo -n "algod status ....... "
r=$(curl -sf -H "X-Algo-API-Token: $TOKEN" "$ALGOD/v2/status")
if echo "$r" | grep -q "last-round"; then
    echo -e "${GREEN}OK${NC} (round $(echo "$r" | jq -r '.["last-round"]' 2>/dev/null))"
else echo -e "${RED}FAIL${NC}"; fi

# Algod versions
echo -n "algod versions ..... "
r=$(curl -sf -H "X-Algo-API-Token: $TOKEN" "$ALGOD/versions")
if echo "$r" | grep -q "genesis_id"; then
    echo -e "${GREEN}OK${NC} ($(echo "$r" | jq -r '.genesis_id' 2>/dev/null))"
else echo -e "${RED}FAIL${NC}"; fi

# KMD
echo -n "kmd versions ....... "
r=$(curl -sf -H "X-KMD-API-Token: $TOKEN" "$KMD/versions")
if echo "$r" | grep -q "v1"; then
    echo -e "${GREEN}OK${NC}"
else echo -e "${RED}FAIL${NC}"; fi

# Indexer health
echo -n "indexer health ..... "
r=$(curl -sf "$INDEXER/health")
if echo "$r" | grep -q "round\|version"; then
    echo -e "${GREEN}OK${NC} (round $(echo "$r" | jq -r '.round' 2>/dev/null))"
else echo -e "${YELLOW}STARTING${NC}"; fi

# Indexer accounts
echo -n "indexer accounts ... "
r=$(curl -sf "$INDEXER/v2/accounts?limit=1")
if echo "$r" | grep -q "accounts"; then
    echo -e "${GREEN}OK${NC}"
else echo -e "${YELLOW}SYNCING${NC}"; fi

# Optional HTTPS subdomain tests
if [ -n "$DOMAIN" ]; then
    echo ""
    echo "Testing HTTPS subdomains ($DOMAIN)"

    echo -n "algod.$DOMAIN ...... "
    r=$(curl -sf -H "X-Algo-API-Token: $TOKEN" "https://algod.$DOMAIN/v2/status")
    if echo "$r" | grep -q "last-round"; then
        echo -e "${GREEN}OK${NC}"
    else echo -e "${RED}FAIL${NC}"; fi

    echo -n "indexer.$DOMAIN .... "
    r=$(curl -sf "https://indexer.$DOMAIN/health")
    if echo "$r" | grep -q "round\|version"; then
        echo -e "${GREEN}OK${NC}"
    else echo -e "${RED}FAIL${NC}"; fi

    echo -n "kmd.$DOMAIN ........ "
    r=$(curl -sf -H "X-KMD-API-Token: $TOKEN" "https://kmd.$DOMAIN/versions")
    if echo "$r" | grep -q "v1"; then
        echo -e "${GREEN}OK${NC}"
    else echo -e "${RED}FAIL${NC}"; fi
fi