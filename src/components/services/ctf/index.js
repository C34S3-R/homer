import web from "./web.js";
import pwn from "./pwn.js";
import rev from "./rev.js";
import crypto from "./crypto.js";
import forensics from "./forensics.js";
import osint from "./osint.js";
import misc from "./misc.js";
import cloud from "./cloud.js";
import mobile from "./mobile.js";

export const CATEGORIES = [
  {
    id: "web",
    name: "Web",
    short: "Web",
    icon: "fas fa-globe",
    blurb: "HTTP, auth, injection, server-side bugs and the browser attack surface.",
  },
  {
    id: "pwn",
    name: "Binary Exploitation",
    short: "Pwn",
    icon: "fas fa-bomb",
    blurb: "Memory corruption, ROP, heap internals and kernel bugs.",
  },
  {
    id: "rev",
    name: "Reverse Engineering",
    short: "Reversing",
    icon: "fas fa-microchip",
    blurb: "Crackmes, bytecode, firmware, anti-debugging and custom VMs.",
  },
  {
    id: "crypto",
    name: "Cryptography",
    short: "Crypto",
    icon: "fas fa-key",
    blurb: "Classical ciphers, RSA, block modes, oracles and hash attacks.",
  },
  {
    id: "forensics",
    name: "Forensics",
    short: "Forensics",
    icon: "fas fa-magnifying-glass",
    blurb: "PCAP, memory, disk images, documents and steganography.",
  },
  {
    id: "osint",
    name: "OSINT",
    short: "OSINT",
    icon: "fas fa-user-secret",
    blurb: "People, places, infrastructure and public-record investigation.",
  },
  {
    id: "misc",
    name: "Misc & PrivEsc",
    short: "Misc",
    icon: "fas fa-puzzle-piece",
    blurb: "Jails, encoding chains, Linux privilege escalation and scripting.",
  },
  {
    id: "cloud",
    name: "Cloud & Containers",
    short: "Cloud",
    icon: "fas fa-cloud",
    blurb: "Object storage, IAM, Kubernetes RBAC and container escapes.",
  },
  {
    id: "mobile",
    name: "Mobile",
    short: "Mobile",
    icon: "fas fa-mobile-screen",
    blurb: "APK reversing, insecure storage and TLS pinning bypass.",
  },
];

export const SKILL_META = {
  "web-recon": "Web Recon",
  "source-review": "Source Review",
  sqli: "SQL Injection",
  "auth-bypass": "Auth Bypass",
  "db-enum": "DB Enumeration",
  xss: "Cross-Site Scripting",
  csrf: "CSRF",
  lfi: "File Inclusion",
  "file-upload": "File Upload",
  ssrf: "SSRF",
  xxe: "XXE",
  ssti: "SSTI",
  jwt: "JWT Attacks",
  deserialization: "Deserialization",
  "race-condition": "Race Conditions",
  graphql: "GraphQL",
  cors: "CORS",
  cmdi: "Command Injection",
  privesc: "Linux PrivEsc",
  "buffer-overflow": "Buffer Overflow",
  shellcode: "Shellcode",
  rop: "ROP",
  "format-string": "Format Strings",
  heap: "Heap Exploitation",
  kernel: "Kernel Exploitation",
  gdb: "GDB",
  asm: "Assembly",
  ghidra: "Ghidra",
  "static-analysis": "Static Analysis",
  "dynamic-analysis": "Dynamic Analysis",
  "anti-debug": "Anti-Debugging",
  unpacking: "Unpacking",
  firmware: "Firmware Analysis",
  "vm-reversing": "VM Reversing",
  "crypto-classic": "Classical Crypto",
  rsa: "RSA",
  aes: "AES",
  "padding-oracle": "Padding Oracles",
  "hash-attacks": "Hash Attacks",
  dh: "Diffie-Hellman",
  pcap: "PCAP Analysis",
  "memory-forensics": "Memory Forensics",
  "disk-forensics": "Disk Forensics",
  stego: "Steganography",
  "file-forensics": "Document Forensics",
  osint: "OSINT",
  "social-media": "Social Media Intel",
  geolocation: "Geolocation",
  dns: "DNS Intelligence",
  cloud: "Cloud Security",
  iam: "IAM Exploitation",
  kubernetes: "Kubernetes",
  container: "Container Escape",
  mobile: "Mobile Security",
  android: "Android",
  frida: "Frida",
  python: "Python",
  bash: "Bash",
  encoding: "Encoding Chains",
  "privilege-escalation": "Linux PrivEsc",
};

export const CHALLENGES = [
  ...web,
  ...pwn,
  ...rev,
  ...crypto,
  ...forensics,
  ...osint,
  ...misc,
  ...cloud,
  ...mobile,
];

export const CATEGORY_BY_ID = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category]),
);

// External training ranges, keyed by the platform prefix in `source`.
// Only challenges without a local `lab` fall back to these.
export const PRACTICE_RANGES = [
  {
    match: "PortSwigger Academy",
    name: "PortSwigger Web Security Academy",
    url: "https://portswigger.net/web-security/all-labs",
  },
  { match: "pwn.college", name: "pwn.college", url: "https://pwn.college/" },
  { match: "picoCTF", name: "picoCTF", url: "https://picoctf.org/" },
  { match: "OSINT Dojo", name: "OSINT Dojo", url: "https://www.osintdojo.com/" },
  { match: "Cryptopals", name: "Cryptopals", url: "https://cryptopals.com/" },
  { match: "crackmes.one", name: "crackmes.one", url: "https://crackmes.one/" },
  { match: "OWASP MASTG", name: "OWASP MASTG", url: "https://mas.owasp.org/MASTG/" },
  {
    match: "CyberDefenders",
    name: "CyberDefenders",
    url: "https://cyberdefenders.org/",
  },
  {
    match: "CryptoHack",
    name: "CryptoHack",
    url: "https://cryptohack.org/challenges/",
  },
  { match: "flAWS", name: "flAWS", url: "http://flaws.cloud/" },
  { match: "TryHackMe", name: "TryHackMe", url: "https://tryhackme.com/" },
  {
    match: "Kubernetes Goat",
    name: "Kubernetes Goat",
    url: "https://github.com/madhuakula/kubernetes-goat",
  },
  {
    match: "HackTheBox",
    name: "Hack The Box",
    url: "https://app.hackthebox.com/machines",
  },
  {
    match: "how2heap",
    name: "how2heap",
    url: "https://github.com/shellphish/how2heap",
  },
  {
    match: "OverTheWire",
    name: "OverTheWire",
    url: "https://overthewire.org/wargames/",
  },
  {
    match: "Blue Team Labs",
    name: "Blue Team Labs Online",
    url: "https://blueteamlabs.online/",
  },
];

const PORTSWIGGER_TOPICS = {
  "SQL injection": "sql-injection",
  "UNION attacks": "sql-injection/union-attacks",
  "blind SQLi": "sql-injection/blind",
  XSS: "cross-site-scripting",
  CSRF: "csrf",
  "file inclusion": "file-path-traversal",
  "file upload": "file-upload",
  deserialization: "deserialization",
  "race conditions": "race-conditions",
  XXE: "xxe",
  SSRF: "ssrf",
  SSTI: "server-side-template-injection",
  JWT: "jwt",
  GraphQL: "graphql",
  CORS: "cors",
};

export function rangeFor(challenge) {
  if (!challenge || challenge.lab || challenge.url) return null;
  const source = challenge.source || "";
  // PortSwigger: deep-link to the specific topic instead of the lab index.
  if (source.startsWith("PortSwigger Academy")) {
    const topic = source.split("·").pop()?.trim();
    const slug = topic ? PORTSWIGGER_TOPICS[topic] : null;
    const url = slug
      ? `https://portswigger.net/web-security/${slug}`
      : "https://portswigger.net/web-security/all-labs";
    return { name: "PortSwigger Web Security Academy", url };
  }
  const range = PRACTICE_RANGES.find((entry) => source.startsWith(entry.match));
  return range ? { name: range.name, url: range.url } : null;
}
