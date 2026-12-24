export default [
  {
    id: "for-pcap-http",
    title: "Credentials in the Wire",
    category: "forensics",
    difficulty: "easy",
    points: 50,
    source: "picoCTF · forensics",
    summary:
      "A packet capture contains a cleartext login and a follow-up request with the flag. Reconstruct the session.",
    skills: ["pcap", "web-recon"],
    hint: "Filter for POST requests, then follow the TCP stream.",
    tools: [
      {
        name: "Wireshark",
        cmd: "http.request.method == \"POST\" || http.authorization",
        why: "Narrows thousands of packets to the authentication exchange.",
      },
      {
        name: "Wireshark",
        cmd: "Right-click the request → Follow → HTTP Stream",
        why: "Shows the full request/response, including cookies and the flag body.",
      },
      {
        name: "tshark",
        cmd: "tshark -r capture.pcap -Y 'http.request' -T fields -e http.host -e http.request.uri -e http.cookie",
        why: "Extracts the interesting fields non-interactively for scripting.",
      },
    ],
    path: [
      "Open the capture and filter HTTP POSTs.",
      "Follow the login stream; note the credentials.",
      "Find the authenticated request and read the response body.",
      "Submit the flag from the response.",
    ],
    flags: [
      "-r — read a capture file",
      "-Y — display filter expression",
      "-T fields -e — print only the chosen fields",
    ],
  },
  {
    id: "for-dns-exfil",
    title: "DNS Tunneling",
    category: "forensics",
    difficulty: "medium",
    points: 100,
    source: "CyberDefenders · network",
    summary:
      "A host leaks data through DNS queries. Extract the query names, decode the labels, and rebuild the exfiltrated file.",
    skills: ["pcap", "dns", "encoding"],
    hint: "The subdomain labels are base32 chunks; sort by query time before decoding.",
    tools: [
      {
        name: "tshark",
        cmd: "tshark -r exfil.pcap -Y 'dns.flags.response == 0' -T fields -e frame.time_epoch -e dns.qry.name",
        why: "Lists outbound queries in order, including the encoded labels.",
      },
      {
        name: "python3",
        cmd: "python3 -c \"import base64; print(base64.b32decode('...'))\"",
        why: "Decodes each label and concatenates the chunks.",
      },
    ],
    path: [
      "Filter DNS queries and ignore responses.",
      "Separate the encoded label from the attacker domain.",
      "Decode the labels in timestamp order.",
      "Reassemble the payload and submit the flag file contents.",
    ],
    flags: [
      "-Y 'dns.flags.response == 0' — queries only",
      "-e frame.time_epoch — preserve ordering",
      "-e dns.qry.name — print the queried name",
    ],
  },
  {
    id: "for-memory",
    title: "Memory Never Forgets",
    category: "forensics",
    difficulty: "medium",
    points: 120,
    source: "CyberDefenders · memory",
    summary:
      "A Windows memory image contains a malicious process and the flag in its command line. Profile, list, dump.",
    skills: ["memory-forensics", "file-forensics"],
    hint: "Start with windows.info, then pslist → cmdline → filescan → dumpfiles.",
    tools: [
      {
        name: "Volatility 3",
        cmd: "vol -f mem.raw windows.info",
        why: "Identifies the OS build so the right symbol tables load.",
      },
      {
        name: "Volatility 3",
        cmd: "vol -f mem.raw windows.pslist && vol -f mem.raw windows.cmdline",
        why: "Spots suspicious processes and their full command lines.",
      },
      {
        name: "Volatility 3",
        cmd: "vol -f mem.raw windows.filescan | grep -i flag && vol -f mem.raw windows.dumpfiles --virtaddr ADDR",
        why: "Finds and dumps the file containing the flag.",
      },
    ],
    path: [
      "Profile the image and list processes.",
      "Inspect command lines and parent/child relationships.",
      "Scan for the flag file and dump its contents.",
      "Extract the flag from the dumped file or process memory.",
    ],
    flags: [
      "-f — memory image path",
      "--virtaddr — virtual address of the file object",
      "windows.cmdline — full process command lines",
    ],
  },
  {
    id: "for-disk",
    title: "Deleted but Recoverable",
    category: "forensics",
    difficulty: "medium",
    points: 110,
    source: "Blue Team Labs · disk",
    summary:
      "An NTFS image has a deleted evidence file. Recover the MFT entry and carve the file back out.",
    skills: ["disk-forensics", "file-forensics"],
    hint: "fls -r lists deleted entries with a * marker; icat extracts by inode.",
    tools: [
      {
        name: "mmls",
        cmd: "mmls disk.img",
        why: "Shows partition offsets so you can target the right filesystem.",
      },
      {
        name: "fls",
        cmd: "fls -r -p -o 2048 disk.img | grep '\\*'",
        why: "Recursively lists files, including deleted MFT entries.",
      },
      {
        name: "icat",
        cmd: "icat -o 2048 disk.img 42 > recovered.docx",
        why: "Extracts the file content by inode even when the directory entry is gone.",
      },
    ],
    path: [
      "Find the partition offset with mmls.",
      "List deleted entries with fls and identify the evidence file.",
      "Extract it with icat, or carve with photorec if the entry is overwritten.",
      "Open the recovered document and submit the flag.",
    ],
    flags: [
      "-r — recursive listing",
      "-p — full path output",
      "-o 2048 — partition sector offset",
      "\\* — fls marker for deleted entries",
    ],
  },
  {
    id: "for-stego",
    title: "Hidden in Plain Pixels",
    category: "forensics",
    difficulty: "easy",
    points: 60,
    source: "picoCTF · steganography",
    summary:
      "A PNG looks ordinary but carries data in its least-significant bits. Detect the channel, extract, decode.",
    skills: ["stego", "encoding"],
    hint: "zsteg -a checks every channel and bit plane before you write your own extractor.",
    tools: [
      {
        name: "zsteg",
        cmd: "zsteg -a image.png",
        why: "Tries all bit planes and common signatures in one pass.",
      },
      {
        name: "steghide",
        cmd: "steghide extract -sf image.jpg -p ''",
        why: "Extracts data embedded by steghide, often with an empty passphrase.",
      },
      {
        name: "stegsolve",
        cmd: "Open the image and cycle colour planes/bit planes",
        why: "A visual check for hidden text or QR codes in a single bit plane.",
      },
    ],
    path: [
      "Run file and exiftool to rule out metadata.",
      "Run zsteg -a (or steghide) and inspect the candidate payload.",
      "Decode base64/hex layers until readable text appears.",
      "Submit the flag.",
    ],
    flags: [
      "-a — all extraction strategies in zsteg",
      "-sf — stego file for steghide",
      "-p '' — empty passphrase",
    ],
  },
  {
    id: "for-pdf",
    title: "Weaponised PDF",
    category: "forensics",
    difficulty: "medium",
    points: 100,
    source: "CyberDefenders · malware",
    summary:
      "A PDF opens a URL and runs JavaScript. Extract the script, deobfuscate it, and find the second-stage payload.",
    skills: ["file-forensics", "encoding"],
    hint: "pdfid shows /JavaScript and /OpenAction; pdf-parser --search extracts the object.",
    tools: [
      {
        name: "pdfid",
        cmd: "pdfid suspicious.pdf",
        why: "Flags dangerous keywords like /JavaScript, /OpenAction and /EmbeddedFile.",
      },
      {
        name: "pdf-parser",
        cmd: "pdf-parser --search JavaScript --raw suspicious.pdf",
        why: "Dumps the script stream without executing it.",
      },
      {
        name: "CyberChef",
        cmd: "From Base64 → XOR → Gunzip as needed",
        why: "Layers of encoding are common; Magic mode suggests the next step.",
      },
    ],
    path: [
      "Triage the PDF for script and action keywords.",
      "Extract the JavaScript stream and deobfuscate string concatenation.",
      "Decode the embedded payload URL or blob.",
      "Retrieve the flag from the decoded second stage.",
    ],
    flags: [
      "--search — find objects containing a keyword",
      "--raw — print the raw stream",
      "-f — select an object by ID",
    ],
  },
];
