export default [
  {
    id: "mobile-apk-secret",
    title: "Hardcoded Secret",
    category: "mobile",
    difficulty: "easy",
    points: 60,
    source: "OWASP MASTG · Android",
    summary:
      "An APK ships an API key in its resources. Decompile, grep, and use the key to pull the flag from the backend.",
    skills: ["android", "mobile", "static-analysis"],
    hint: "strings is fast, but jadx shows how the key is assembled and used.",
    tools: [
      {
        name: "apktool",
        cmd: "apktool d app.apk -o decoded",
        why: "Decodes resources, the manifest and smali bytecode.",
      },
      {
        name: "jadx",
        cmd: "jadx -d java-out app.apk",
        why: "Produces readable Java for the key handling logic.",
      },
      {
        name: "grep",
        cmd: "grep -RniE 'api[_-]?key|secret|token' decoded java-out | head -50",
        why: "Finds hardcoded credentials and their call sites.",
      },
    ],
    path: [
      "Decode the APK with apktool and jadx.",
      "Grep for key/secret/token strings and inspect the surrounding code.",
      "Call the backend endpoint with the recovered key.",
      "Read the flag from the response.",
    ],
    flags: [
      "-d — decompile output directory",
      "-R — recursive grep",
      "-niE — line numbers, case-insensitive, extended regex",
    ],
  },
  {
    id: "mobile-storage",
    title: "Insecure Data Storage",
    category: "mobile",
    difficulty: "easy",
    points: 60,
    source: "OWASP MASTG · storage",
    summary:
      "The app stores the session token in plaintext SharedPreferences. Pull it from a debuggable build and impersonate the user.",
    skills: ["android", "mobile"],
    hint: "adb shell run-as works on debuggable apps; adb backup works on older targets.",
    tools: [
      {
        name: "adb",
        cmd: "adb shell run-as com.target.app ls shared_prefs",
        why: "Reads the app's private data directory without root on debuggable builds.",
      },
      {
        name: "adb",
        cmd: "adb backup -f backup.ab -noapk com.target.app",
        why: "Creates a backup containing app data for offline inspection.",
      },
      {
        name: "abe",
        cmd: "java -jar abe.jar unpack backup.ab backup.tar",
        why: "Unpacks the Android backup format into a tar archive.",
      },
    ],
    path: [
      "Identify the package and check android:debuggable.",
      "List and cat shared_prefs/*.xml.",
      "Extract the token or credentials.",
      "Replay them against the API to retrieve the flag.",
    ],
    flags: [
      "run-as — execute as the app UID",
      "-noapk — exclude the APK from the backup",
      "-f — backup output file",
    ],
  },
  {
    id: "mobile-pinning",
    title: "Pinning Bypass",
    category: "mobile",
    difficulty: "medium",
    points: 120,
    source: "OWASP MASTG · network",
    summary:
      "The app pins its certificate and blocks your proxy. Bypass pinning with Frida or patch the APK, then inspect the API.",
    skills: ["android", "frida", "mobile"],
    hint: "objection's android sslpinning disable is the fastest first attempt.",
    tools: [
      {
        name: "objection",
        cmd: "objection -g com.target.app explore  # then: android sslpinning disable",
        why: "Hooks common pinning implementations without writing a script.",
      },
      {
        name: "frida",
        cmd: "frida -U -f com.target.app -l pinning-bypass.js --no-pause",
        why: "Loads a custom hook to disable TrustManager/OkHttp pinning.",
      },
      {
        name: "apk-mitm",
        cmd: "apk-mitm app.apk",
        why: "Patches the APK's network security config and repackages it for interception.",
      },
    ],
    path: [
      "Set up a proxy and confirm traffic is blocked by pinning.",
      "Try objection, then a Frida pinning-bypass script.",
      "If needed, patch with apk-mitm and reinstall.",
      "Inspect the authenticated API response and extract the flag.",
    ],
    flags: [
      "-g — attach to the app package",
      "-U — target the USB device",
      "-f — spawn the app",
      "--no-pause — resume immediately after loading the script",
    ],
  },
];
