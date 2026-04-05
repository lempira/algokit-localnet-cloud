#!/bin/bash
# Reset AlgoKit LocalNet on this VM.
# Usage: reset-localnet.sh [--wipe] [--update]
#
#   --wipe    Remove all data volumes (fresh chain)
#   --update  Pull latest container images before restarting

set -euo pipefail

LOCALNET_DIR="/opt/algokit-localnet"
COMPOSE_DOWN="docker compose --profile https -f ${LOCALNET_DIR}/docker-compose.yml"
WIPE=false
UPDATE=false

for arg in "$@"; do
    case $arg in
        --wipe) WIPE=true ;;
        --update) UPDATE=true ;;
    esac
done

# Check if HTTPS is configured
DOMAIN_VAL=$(grep -s '^DOMAIN=' "${LOCALNET_DIR}/.env" 2>/dev/null | cut -d= -f2 || true)
if [ -n "${DOMAIN_VAL}" ]; then
    export DOMAIN="${DOMAIN_VAL}"
    COMPOSE_UP="docker compose --profile https -f ${LOCALNET_DIR}/docker-compose.yml"
else
    COMPOSE_UP="docker compose -f ${LOCALNET_DIR}/docker-compose.yml"
fi

echo "Resetting LocalNet..."

# Stop containers (always include https profile to ensure Caddy and its network are cleaned up)
if [ "$WIPE" = true ]; then
    echo "  Stopping containers and removing volumes..."
    ${COMPOSE_DOWN} down -v
else
    echo "  Stopping containers..."
    ${COMPOSE_DOWN} down
fi

# Pull latest images
if [ "$UPDATE" = true ]; then
    echo "  Pulling latest images..."
    ${COMPOSE_UP} pull --quiet
fi

# Restart
echo "  Starting containers..."
${COMPOSE_UP} up -d

echo "LocalNet reset complete."