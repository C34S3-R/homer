export default [
  {
    id: "rev-crackme",
    title: "Crackme: Keygen Me",
    category: "rev",
    difficulty: "easy",
    points: 60,
    source: "crackmes.one · beginner",
    summary:
      "A small native binary validates a serial. Recover the comparison logic and write a keygen instead of guessing.",
    skills: ["static-analysis", "ghidra", "asm"],
    hint: "The serial is checked character by character after a simple transform. Look at main in Ghidra.",
    tools: [
      {
        name: "file + strings",
        cmd: "file ./crackme && strings -n 6 ./crackme | less",
        why: "Identify the architecture and spot success/failure strings that anchor the analysis.",
      },
      {
        name: "Ghidra",
        cmd: "Import the binary, run auto-analysis, open main in the decompiler",
        why: "The decompiler turns the validation loop into readable C-like pseudocode.",
      },
      {
        name: "angr",
        cmd: "python3 -c \"import angr; p=angr.Project('./crackme'); s=p.factory.entry_state(); s=solver...\"",
        why: "Symbolic execution can solve the serial automatically once you know the success address.",
      },
    ],
    path: [
      "Run the binary with a dummy serial and note the failure message.",
      "Find that string's cross-reference in Ghidra to locate the check.",
      "Reverse the transform (XOR/add/rotate) applied to each character.",
      "Generate a valid serial, run the binary and capture the flag.",
    ],
    flags: [
      "-n 6 — strings minimum length",
      "auto-analysis — Ghidra's initial disassembly/decompilation pass",
      "find_addr_to_avoid — angr success-address pattern",
    ],
  },
  {
    id: "rev-pyc",
    title: "Bytecode Autopsy",
    category: "rev",
    difficulty: "easy",
    points: 50,
    source: "picoCTF · Python reversing",
    summary:
      "You get a .pyc and no source. Decompile it, recover the flag check, and reverse the transformation.",
    skills: ["python", "static-analysis"],
    hint: "Start with `python3 -m dis` if the magic number blocks your decompiler.",
    tools: [
      {
        name: "uncompyle6 / decompyle3",
        cmd: "uncompyle6 chall.pyc > chall.py",
        why: "Reconstructs source for matching Python versions.",
      },
      {
        name: "pycdc",
        cmd: "pycdc chall.pyc",
        why: "A modern decompiler that handles newer bytecode than uncompyle6.",
      },
      {
        name: "dis",
        cmd: "python3 -m dis chall.pyc",
        why: "Falls back to readable bytecode when decompilation fails.",
      },
    ],
    path: [
      "Check the magic number to identify the Python version.",
      "Decompile with pycdc or uncompyle6.",
      "Read the comparison and invert the per-character operation.",
      "Reconstruct the flag and verify against the script.",
    ],
    flags: [
      "-m dis — disassemble a code object/module",
      "-o — output path for some decompilers",
      "co_consts — bytecode constants often contain the key",
    ],
  },
  {
    id: "rev-go",
    title: "Stripped but Not Silent",
    category: "rev",
    difficulty: "medium",
    points: 100,
    source: "HackTheBox · reversing",
    summary:
      "A stripped Go binary hides its logic, but Go's runtime metadata and string table survive. Recover functions and the check.",
    skills: ["static-analysis", "ghidra", "asm"],
    hint: "Go binaries keep pclntab; use redress or go tool nm before diving into assembly.",
    tools: [
      {
        name: "go tool nm",
        cmd: "go tool nm ./chall | grep -i 'main\\.'",
        why: "Recovers function names from Go symbol tables even on stripped binaries.",
      },
      {
        name: "redress",
        cmd: "redress -src ./chall | grep -A20 'main.check'",
        why: "Reconstructs Go package and function structure into readable pseudocode.",
      },
      {
        name: "Ghidra",
        cmd: "Import with the Go analyzer enabled, then inspect main.main",
        why: "Cross-references strings and maps them back to validation routines.",
      },
    ],
    path: [
      "Identify the Go build and list main.* functions.",
      "Locate string comparisons and the flag-building routine.",
      "Reverse the key schedule or recover the embedded encrypted blob.",
      "Decrypt/transform and submit the flag.",
    ],
    flags: [
      "-src — redress source-style output",
      "grep 'main\\.' — filter Go main-package functions",
      "-i — case-insensitive symbol search",
    ],
  },
  {
    id: "rev-anti-debug",
    title: "Stop Looking at Me",
    category: "rev",
    difficulty: "medium",
    points: 110,
    source: "crackmes.one · anti-debugging",
    summary:
      "The binary refuses to run under a debugger and forks decoys. Neutralise ptrace checks and follow the real path.",
    skills: ["anti-debug", "dynamic-analysis", "gdb"],
    hint: "strace will show repeated ptrace calls. Patch the conditional jump or hide the tracer.",
    tools: [
      {
        name: "strace",
        cmd: "strace -f -e trace=ptrace,write ./chall",
        why: "Reveals anti-debug syscalls and the decoy writes.",
      },
      {
        name: "gdb",
        cmd: "gdb ./chall -ex 'catch syscall ptrace' -ex run -ex 'set $rax=0'",
        why: "Skip the ptrace failure path by forcing the return value.",
      },
      {
        name: "radare2",
        cmd: "r2 -A ./chall; afl~main; pdf @ main",
        why: "Patch the jump that branches on the anti-debug result.",
      },
    ],
    path: [
      "Trace syscalls to find ptrace and timing checks.",
      "Set a catchpoint and force success, or patch the branch.",
      "Follow the real validation path after the decoy exits.",
      "Recover the flag from the patched run or memory.",
    ],
    flags: [
      "-f — follow forks in strace",
      "-e trace=ptrace — filter to anti-debug syscalls",
      "catch syscall ptrace — gdb catchpoint",
      "pdf @ main — print disassembly of main in radare2",
    ],
  },
  {
    id: "rev-upx",
    title: "Unpack the Present",
    category: "rev",
    difficulty: "easy",
    points: 60,
    source: "picoCTF · packing",
    summary:
      "The sample is packed with UPX. Unpack it, then find the hidden comparison and the encoded flag.",
    skills: ["unpacking", "static-analysis"],
    hint: "Check sections for UPX0/UPX1 before wasting time in the decompiler.",
    tools: [
      {
        name: "Detect It Easy",
        cmd: "diec ./chall",
        why: "Identifies the packer and compiler before you unpack.",
      },
      {
        name: "upx",
        cmd: "upx -d ./chall -o chall.unpacked",
        why: "Decompresses a standard UPX sample losslessly.",
      },
      {
        name: "Ghidra",
        cmd: "Analyze chall.unpacked and inspect the strings/xrefs",
        why: "The real validation logic appears only after unpacking.",
      },
    ],
    path: [
      "Confirm UPX from section names or DIE.",
      "Unpack with upx -d and verify the entry point changed.",
      "Locate the flag comparison in the unpacked binary.",
      "Decode the embedded blob and submit the flag.",
    ],
    flags: [
      "-d — decompress the executable",
      "-o — output file path",
      "-l — list UPX info without unpacking",
    ],
  },
  {
    id: "rev-firmware",
    title: "Router Firmware Teardown",
    category: "rev",
    difficulty: "medium",
    points: 120,
    source: "HackTheBox · hardware",
    summary:
      "A vendor firmware image hides a hardcoded admin backdoor. Extract the filesystem and audit the CGI binaries.",
    skills: ["firmware", "static-analysis", "ghidra"],
    hint: "binwalk -eM gets you the squashfs; then grep init scripts for credentials.",
    tools: [
      {
        name: "binwalk",
        cmd: "binwalk -eM firmware.bin",
        why: "Recursively extracts known signatures (kernel, squashfs, gzip).",
      },
      {
        name: "unsquashfs",
        cmd: "unsquashfs -d rootfs squashfs-root.sqsh",
        why: "Mounts the extracted filesystem for normal file auditing.",
      },
      {
        name: "firmwalker",
        cmd: "./firmwalker.sh rootfs",
        why: "Greps for passwords, keys, URLs and interesting binaries automatically.",
      },
    ],
    path: [
      "Fingerprint the image and extract nested filesystems.",
      "Search scripts and /etc for credentials or a backdoor account.",
      "Load the suspicious CGI binary in Ghidra and recover the auth check.",
      "Use the recovered secret against the emulated service to get the flag.",
    ],
    flags: [
      "-e — extract signatures",
      "-M — recursively scan extracted files",
      "-d — destination directory for unsquashfs",
    ],
  },
  {
    id: "rev-vm",
    title: "Custom VM",
    category: "rev",
    difficulty: "hard",
    points: 190,
    source: "crackmes.one · VM reversing",
    summary:
      "The binary is a bytecode interpreter for a made-up ISA. Recover the opcode handlers, disassemble the program, and solve it.",
    skills: ["vm-reversing", "ghidra", "asm", "python"],
    hint: "Build a Python disassembler from the interpreter switch, then read the VM program instead of x86.",
    tools: [
      {
        name: "Ghidra",
        cmd: "Find the dispatch loop, label each opcode handler and the register file",
        why: "Turns the interpreter's switch into an ISA specification.",
      },
      {
        name: "Unicorn",
        cmd: "python3 -c \"from unicorn import Uc, UC_ARCH_X86, UC_MODE_64; ...\"",
        why: "Emulate just the VM handlers and trace register/memory changes.",
      },
      {
        name: "angr",
        cmd: "Symbolically execute the VM entry with a symbolic input buffer",
        why: "Solves the check once the success address is known.",
      },
    ],
    path: [
      "Locate the dispatch loop and enumerate opcodes.",
      "Write a disassembler for the embedded bytecode.",
      "Recover the checking algorithm from the disassembly.",
      "Invert it or use z3/angr to produce the accepted input.",
    ],
    flags: [
      "find= / avoid= — angr explore() success and failure addresses",
      "z3 Solver — model the arithmetic constraints",
      "-A — enable auto-analysis before reading the dispatch loop",
    ],
  },
];
