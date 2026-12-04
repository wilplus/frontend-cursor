#!/bin/bash
set -euo pipefail

udid="$1"
bundle="$RUNNER_TEMP/ChatFixtures.app"
mkdir -p "$bundle"
sdk="$(xcrun --sdk iphonesimulator --show-sdk-path)"
xcrun --sdk iphonesimulator clang -target "$(uname -m)-apple-ios17.0-simulator" -isysroot "$sdk" -fobjc-arc -framework Foundation -framework UIKit qa/iphone-chat/FixtureApp.m -o "$bundle/ChatFixtures"
cp public/papers/EBCP.pdf "$bundle/Chat-check.pdf"
python3 - "$bundle/Info.plist" <<'PY'
import plistlib, sys
with open(sys.argv[1], "wb") as file:
    plistlib.dump({
        "CFBundleIdentifier": "com.willpowerlab.qa.chatfixtures",
        "CFBundleDisplayName": "Chat Fixtures", "CFBundleName": "Chat Fixtures",
        "CFBundleExecutable": "ChatFixtures", "CFBundlePackageType": "APPL",
        "CFBundleInfoDictionaryVersion": "6.0", "CFBundleVersion": "1",
        "CFBundleShortVersionString": "1.0", "MinimumOSVersion": "17.0",
        "CFBundleSupportedPlatforms": ["iPhoneSimulator"], "UIDeviceFamily": [1, 2],
        "LSRequiresIPhoneOS": True, "UIFileSharingEnabled": True, "LSSupportsOpeningDocumentsInPlace": True,
    }, file)
PY
codesign --force --sign - "$bundle"
xcrun simctl install "$udid" "$bundle"
xcrun simctl launch "$udid" com.willpowerlab.qa.chatfixtures
docs="$(xcrun simctl get_app_container "$udid" com.willpowerlab.qa.chatfixtures data)/Documents"
for attempt in {1..20}; do
    if [[ -s "$docs/Chat-check.pdf" ]]; then break; fi
    sleep 1
done
cmp public/papers/EBCP.pdf "$docs/Chat-check.pdf"
xcrun simctl terminate "$udid" com.willpowerlab.qa.chatfixtures
