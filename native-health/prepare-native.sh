#!/usr/bin/env bash
# Run on connected development machine. Does not publish. Review native permissions before release.
set -euo pipefail
cd "$(dirname "$0")/../frontend"
: "${RP_APP_ID:?Set final store bundle/application ID before running}"
: "${REACT_APP_BACKEND_URL:?Set verified HTTPS backend URL and configure CORS for native origins}"
npm install --save-exact @capacitor/core@8 @capacitor/android@8 @capacitor/ios@8 @capgo/capacitor-health@8
npm install --save-dev --save-exact @capacitor/cli@8
node -e 'const fs=require("fs"); if(!fs.existsSync("capacitor.config.json")) fs.writeFileSync("capacitor.config.json",JSON.stringify({appId:process.env.RP_APP_ID,appName:"ReprogrAme-se",webDir:"build"},null,2));'
npm run build
[ -d android ] || npx cap add android
if [ "$(uname)" = Darwin ]; then [ -d ios ] || npx cap add ios; fi
npx cap sync
printf '\nNative projects prepared. Complete permissions, entitlements, privacy, auth/CORS and device tests in native-health/README.md.\n'
