export default [
  {
    id: "osint-username",
    title: "One Handle, Many Doors",
    category: "osint",
    difficulty: "easy",
    points: 50,
    source: "OSINT Dojo · beginner",
    summary:
      "A single username appears across social and developer sites. Pivot through the accounts and recover the verification phrase.",
    skills: ["osint", "social-media"],
    hint: "Check the profile bio on each hit; the phrase is split across two of them.",
    tools: [
      {
        name: "Sherlock",
        cmd: "sherlock target_handle --print-found",
        why: "Checks the handle against hundreds of sites and prints only hits.",
      },
      {
        name: "WhatsMyName",
        cmd: "whatsmyname -u target_handle",
        why: "A second index catches sites Sherlock misses.",
      },
    ],
    path: [
      "Enumerate accounts with Sherlock and WhatsMyName.",
      "Open each hit and read bios, pinned posts and profile links.",
      "Correlate the shared name, location or avatar.",
      "Combine the phrase fragments and submit the flag.",
    ],
    flags: [
      "--print-found — only print positive matches",
      "--timeout 10 — avoid hanging on slow sites",
      "-u — username to enumerate",
    ],
  },
  {
    id: "osint-geolocation",
    title: "Where in the World",
    category: "osint",
    difficulty: "medium",
    points: 100,
    source: "OSINT Dojo · geolocation",
    summary:
      "A photo has no GPS tag, but the skyline, signage and shadows are enough. Identify the exact location.",
    skills: ["osint", "geolocation"],
    hint: "Read shop names, then use the shadow angle and sun position to confirm the hemisphere.",
    tools: [
      {
        name: "exiftool",
        cmd: "exiftool photo.jpg",
        why: "Rules out GPS and gives camera/time hints that anchor the search.",
      },
      {
        name: "Google Lens / Yandex",
        cmd: "Reverse image search the cropped storefront and skyline",
        why: "Finds matching locations and travel photos.",
      },
      {
        name: "SunCalc",
        cmd: "Enter candidate coordinates and the EXIF timestamp",
        why: "Confirms the shadow direction matches the claimed time.",
      },
    ],
    path: [
      "Extract metadata and note any visible time/date.",
      "Identify text, flags, licence plates and architecture.",
      "Reverse image search distinctive landmarks.",
      "Confirm with map street view and shadow direction.",
    ],
    flags: [
      "-a -G -s — exiftool grouped, short metadata",
      "-r — recurse through a folder of photos",
      "GPSLatitude / GPSLongitude — the tags you hope to find",
    ],
  },
  {
    id: "osint-cert-transparency",
    title: "Certificate Transparency",
    category: "osint",
    difficulty: "easy",
    points: 60,
    source: "OSINT Dojo · infrastructure",
    summary:
      "Certificate logs leak internal hostnames for a target domain. Enumerate subdomains and find the staging panel.",
    skills: ["osint", "dns"],
    hint: "crt.sh with the %.domain query, then resolve each host.",
    tools: [
      {
        name: "crt.sh",
        cmd: "curl -s 'https://crt.sh/?q=%25.example.com&output=json' | jq -r '.[].name_value' | sort -u",
        why: "Lists every hostname that ever appeared in a public certificate.",
      },
      {
        name: "dig",
        cmd: "dig +short staging.example.com",
        why: "Confirms which leaked names still resolve.",
      },
      {
        name: "amass",
        cmd: "amass enum -passive -d example.com",
        why: "Correlates CT logs with other passive sources.",
      },
    ],
    path: [
      "Query crt.sh for the apex domain.",
      "Deduplicate hostnames and resolve them.",
      "Inspect unusual names like staging, vpn, git or admin.",
      "Find the exposed service and the flag on it.",
    ],
    flags: [
      "output=json — machine-readable crt.sh response",
      "-r — print raw strings in jq",
      "+short — dig answer only",
      "-passive — no active DNS probing in amass",
    ],
  },
  {
    id: "osint-metadata",
    title: "Documents Tell Tales",
    category: "osint",
    difficulty: "easy",
    points: 50,
    source: "OSINT Dojo · metadata",
    summary:
      "A published report still carries author, software and revision metadata. Recover the insider's identity.",
    skills: ["osint", "file-forensics"],
    hint: "exiftool shows author and last-modified-by even when the visible document hides them.",
    tools: [
      {
        name: "exiftool",
        cmd: "exiftool report.pdf",
        why: "Reads PDF/DOCX metadata including author and company fields.",
      },
      {
        name: "mat2",
        cmd: "mat2 --show report.docx",
        why: "Shows metadata that office suites still embed.",
      },
    ],
    path: [
      "Run exiftool and note author, company and revision fields.",
      "Pivot the username/email through public sources.",
      "Confirm the identity with a second data point.",
      "Submit the flag tied to the author.",
    ],
    flags: [
      "-a -G -s — show all tags with group names",
      "--show — mat2 metadata display mode",
      "-json — structured metadata output",
    ],
  },
  {
    id: "osint-corporate",
    title: "Corporate Footprint",
    category: "osint",
    difficulty: "medium",
    points: 100,
    source: "OSINT Dojo · corporate",
    summary:
      "Map a company's email format, key staff and exposed infrastructure using only public sources.",
    skills: ["osint", "dns", "social-media"],
    hint: "TheHarvester with -b all gives emails and hosts in one pass.",
    tools: [
      {
        name: "theHarvester",
        cmd: "theHarvester -d example.com -b all -l 500",
        why: "Collects emails, hosts and employee names from public sources.",
      },
      {
        name: "whois",
        cmd: "whois example.com",
        why: "Registration details, name servers and abuse contacts.",
      },
      {
        name: "dnsrecon",
        cmd: "dnsrecon -d example.com -t std,brt",
        why: "Standard records plus a quick subdomain brute force.",
      },
    ],
    path: [
      "Collect emails and infer the corporate format.",
      "Map hosts and identify third-party services.",
      "Correlate staff names with roles on LinkedIn.",
      "Find the exposed internal tool and submit the flag.",
    ],
    flags: [
      "-b all — use every theHarvester source",
      "-l 500 — result limit",
      "-t std,brt — DNS record types / brute force",
    ],
  },
];
