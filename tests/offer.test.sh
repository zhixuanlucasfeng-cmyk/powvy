#!/bin/sh
set -eu

# The deployment offer now lives in Contact. Check both rendered languages and
# the actual WhatsApp destination, without contacting anyone.
check_contact() {
  page=$1
  grep -Fq 'id="contact"' "$page"
  grep -Fq 'data-chat-open' "$page"
  grep -Fq 'data-chat-note' "$page"
  grep -F 'href="https://wa.me/8618707737002?text=' "$page" |
    grep -F 'AI%20customer%20service%20deployment' |
    grep -F 'target="_blank" rel="noopener"' |
    grep -Fq "$2"
  grep -Fq '<meta property="og:image" content="https://powvy.org/assets/social/powvy.png">' "$page"
}
check_contact "${1:-index.html}" 'WhatsApp 咨询部署'
check_contact en/index.html 'Ask about deployment on WhatsApp'
test -s assets/social/powvy.png
test -s assets/social/ai-customer-service.png
echo "PASS bilingual contact, deployment link and share image"
