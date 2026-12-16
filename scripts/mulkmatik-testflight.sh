#!/bin/bash
# Run on an authenticated macOS build host. Default is local archive only.
set -euo pipefail
cd "$(dirname "$0")/../ios-prototype"
: "${TEAM_ID:?Set the Apple Developer team ID}"
: "${BUILD_NUMBER:?Set a new positive integer build number}"
[[ "$TEAM_ID" =~ ^[A-Z0-9]{10}$ && "$BUILD_NUMBER" =~ ^[1-9][0-9]*$ ]] || exit 2
mode=${1:-archive}
[[ "$mode" == archive || "$mode" == upload ]] || exit 2
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
cp -R App "$out/App"
cp -R UITests "$out/UITests"
cp project.yml "$out/"
mkdir "$out/assets" "$out/work"
cp ../assets/emlakcrm-512.png "$out/assets/"
cp icon.swift "$out/work/"
mv "$out/App" "$out/UITests" "$out/project.yml" "$out/work/"
archive="$PWD/build/Mulkmatik-$BUILD_NUMBER.xcarchive"
[[ ! -e "$archive" ]] || { echo "Archive already exists"; exit 1; }
mkdir -p build
cd "$out/work"
swift icon.swift
xcodegen generate
auth=()
if [[ -n "${ASC_KEY_PATH:-}" ]]; then
  [[ -r "$ASC_KEY_PATH" ]] || exit 2
  auth=(-authenticationKeyPath "$ASC_KEY_PATH" -authenticationKeyID "${ASC_KEY_ID:?}" -authenticationKeyIssuerID "${ASC_ISSUER_ID:?}")
fi
xcodebuild -scheme Mulkmatik -configuration Release -destination 'generic/platform=iOS' -archivePath "$archive" -allowProvisioningUpdates ${auth[@]+"${auth[@]}"} DEVELOPMENT_TEAM="$TEAM_ID" CODE_SIGN_STYLE=Automatic CODE_SIGNING_ALLOWED=NO CURRENT_PROJECT_VERSION="$BUILD_NUMBER" archive
app="$archive/Products/Applications/Mulkmatik.app"
[[ $(plutil -extract CFBundleIdentifier raw "$app/Info.plist") == com.mulkmatik.ios ]]
[[ "$mode" == upload ]] || { echo "Created unsigned archive $archive"; exit 0; }
plutil -create xml1 Export.plist
plutil -insert method -string app-store-connect Export.plist
plutil -insert destination -string upload Export.plist
plutil -insert teamID -string "$TEAM_ID" Export.plist
plutil -insert signingStyle -string automatic Export.plist
plutil -insert manageAppVersionAndBuildNumber -bool NO Export.plist
xcodebuild -exportArchive -archivePath "$archive" -exportOptionsPlist Export.plist -exportPath "$out/export" -allowProvisioningUpdates ${auth[@]+"${auth[@]}"}
