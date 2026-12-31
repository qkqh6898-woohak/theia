#!/bin/bash
# Builds the Android shell:  ANDROID_TOOLCHAIN=<folder> bash android/build.sh <output.apk>
# The toolchain folder holds android-35/android.jar, the build tools 35 in android-15/, and a JDK 17 in jdk/<name>/.
# The signing key is made once in android/signing/ (never committed). Every later version must be signed with the same
# key, or phones refuse to install it over the old one: keep that folder.
set -euo pipefail
OUT="${1:?output apk path}"; T="${ANDROID_TOOLCHAIN:?set ANDROID_TOOLCHAIN}"
HERE="$(cd "$(dirname "$0")" && pwd)"; B="$HERE/build"; KEYS="$HERE/signing"
JDK="$(ls -d "$T"/jdk/*/ | head -1)"; BT="$T/android-15"; PLATFORM="$T/android-35/android.jar"
w() { cygpath -w "$1" 2>/dev/null || echo "$1"; }   # Windows tools want Windows paths
rm -rf "$B"; mkdir -p "$B/classes" "$B/dex" "$B/gen" "$KEYS"
if [ ! -f "$KEYS/theia-key.pk8" ] || [ ! -f "$KEYS/theia-cert.pem" ]; then
  [ -f "$KEYS/theia-key.pk8" ] || [ -f "$KEYS/theia-cert.pem" ] && { echo "signing files are incomplete: restore both" >&2; exit 1; }
  # "//CN=" keeps Git Bash from turning the subject into a Windows path
  openssl req -x509 -newkey rsa:3072 -noenc -sha256 -days 9125 -subj "//CN=Theia APK" \
    -keyout "$(w "$B/key.pem")" -out "$(w "$KEYS/theia-cert.pem")" 2> "$B/openssl.log"
  openssl pkcs8 -topk8 -inform PEM -outform DER -nocrypt -in "$(w "$B/key.pem")" -out "$(w "$KEYS/theia-key.pk8")"; rm -f "$B/key.pem"
fi
"$BT/aapt2.exe" compile --dir "$(w "$HERE/res")" -o "$(w "$B/resources.zip")"
"$BT/aapt2.exe" link -I "$(w "$PLATFORM")" --manifest "$(w "$HERE/AndroidManifest.xml")" --java "$(w "$B/gen")" \
  -o "$(w "$B/unsigned.apk")" "$(w "$B/resources.zip")"
find "$HERE/src" "$B/gen" -name '*.java' | while read -r f; do w "$f"; done > "$B/sources.txt"
"$JDK/bin/javac.exe" --release 8 -encoding UTF-8 -Xlint:-options -cp "$(w "$PLATFORM")" -d "$(w "$B/classes")" "@$(w "$B/sources.txt")"
"$JDK/bin/jar.exe" --create --file "$(w "$B/classes.jar")" --no-manifest -C "$(w "$B/classes")" .
"$JDK/bin/java.exe" -cp "$(w "$BT/lib/d8.jar")" com.android.tools.r8.D8 --release --min-api 24 --lib "$(w "$PLATFORM")" \
  --output "$(w "$B/dex")" "$(w "$B/classes.jar")"
"$JDK/bin/jar.exe" --update --file "$(w "$B/unsigned.apk")" --no-manifest -C "$(w "$B/dex")" classes.dex
"$BT/zipalign.exe" -f 4 "$(w "$B/unsigned.apk")" "$(w "$B/aligned.apk")"
"$JDK/bin/java.exe" -jar "$(w "$BT/lib/apksigner.jar")" sign --key "$(w "$KEYS/theia-key.pk8")" --cert "$(w "$KEYS/theia-cert.pem")" \
  --out "$(w "$B/signed.apk")" "$(w "$B/aligned.apk")"
"$JDK/bin/java.exe" -jar "$(w "$BT/lib/apksigner.jar")" verify "$(w "$B/signed.apk")"
"$BT/zipalign.exe" -c 4 "$(w "$B/signed.apk")"
"$BT/aapt2.exe" dump badging "$(w "$B/signed.apk")" | grep -E "^(package:|sdkVersion:|targetSdkVersion:|application-label:|launchable-activity:)"
cp "$B/signed.apk" "$OUT"; ls -l "$OUT" | awk '{print $5 " bytes"}'
