export default [
  {
    id: "pwn-ret2win",
    title: "Ret2Win",
    category: "pwn",
    difficulty: "easy",
    points: 60,
    source: "pwn.college · stack foundations",
    summary:
      "A 64-bit binary reads too much into a stack buffer and ships with a win() that prints the flag. Overwrite the return address.",
    skills: ["buffer-overflow", "asm", "gdb"],
    hint: "Find the offset with a cyclic pattern, then point RIP at win's address.",
    tools: [
      {
        name: "checksec",
        cmd: "pwn checksec ./chall",
        why: "Confirms NX/PIE/canary state. With PIE off, win()'s address is fixed.",
      },
      {
        name: "objdump",
        cmd: "objdump -d ./chall | grep -A30 '<win>:'",
        why: "Reads the win function address and confirms it is a normal function.",
      },
      {
        name: "pwntools",
        cmd: "python3 -c \"from pwn import *; print(cyclic(100))\"",
        why: "Find the exact offset to RIP from the crash value.",
      },
    ],
    path: [
      "Run checksec and note NX plus non-PIE.",
      "Send a cyclic pattern, read the faulting RIP, and calculate the offset (often 40).",
      "Append p64(win_address) after the padding.",
      "Pipe the payload into the binary and capture the flag.",
    ],
    flags: [
      "-d — disassemble in objdump",
      "-A30 — show 30 lines after the match",
      "p64() — pack an address little-endian for x86-64",
    ],
  },
  {
    id: "pwn-shellcode",
    title: "No NX, No Problem",
    category: "pwn",
    difficulty: "medium",
    points: 100,
    source: "pwn.college · shellcode",
    summary:
      "The stack is executable. Put position-independent execve('/bin/sh') shellcode in the buffer and jump to it.",
    skills: ["shellcode", "buffer-overflow", "asm"],
    hint: "NX disabled means the buffer address works; use pwntools shellcraft to avoid writing bytes by hand.",
    tools: [
      {
        name: "checksec",
        cmd: "pwn checksec ./chall",
        why: "Look for NX disabled — without it jump-to-stack fails.",
      },
      {
        name: "pwntools shellcraft",
        cmd: "python3 -c \"from pwn import *; print(asm(shellcraft.sh()))\"",
        why: "Generates compact amd64 execve('/bin/sh') shellcode.",
      },
      {
        name: "gdb + pwndbg",
        cmd: "gdb ./chall -ex 'b *main+42' -ex run -ex 'p/x $rsp'",
        why: "Get the buffer address when ASLR is off or the binary leaks it.",
      },
    ],
    path: [
      "Confirm NX is off and ASLR behaviour of the target.",
      "Leak or compute the stack buffer address.",
      "Send shellcode plus padding plus the buffer address.",
      "Catch the shell and cat the flag.",
    ],
    flags: [
      "b *main+42 — breakpoint at the vulnerable read",
      "p/x $rsp — print the stack pointer in hex",
      "asm(shellcraft.sh()) — assemble shellcode with pwntools",
    ],
  },
  {
    id: "pwn-ret2libc",
    title: "Ret2Libc",
    category: "pwn",
    difficulty: "medium",
    points: 120,
    source: "pwn.college · return-oriented programming",
    summary:
      "NX is on but libc has everything you need. Leak a GOT address, compute the libc base, then call system('/bin/sh').",
    skills: ["rop", "buffer-overflow", "gdb"],
    hint: "Stage one leaks puts@got via puts@plt; stage two returns into main and calls system.",
    tools: [
      {
        name: "ROPgadget",
        cmd: "ROPgadget --binary ./chall --only 'pop|ret'",
        why: "Finds pop rdi; ret to control the first argument.",
      },
      {
        name: "libc-database",
        cmd: "./find puts 0x7ffff7c80ed0",
        why: "Identifies the exact libc from the leaked function address.",
      },
      {
        name: "pwntools ELF",
        cmd: "python3 -c \"from pwn import *; e=ELF('./chall'); print(hex(e.plt['puts']), hex(e.got['puts']))\"",
        why: "Resolves PLT/GOT entries without manual objdump reading.",
      },
    ],
    path: [
      "Build a ROP chain: pop rdi; puts@got; puts@plt; main.",
      "Leak the runtime puts address and subtract its libc offset.",
      "Second stage: pop rdi; binsh; ret (alignment); system.",
      "Send '/bin/sh' or trigger the shell and read the flag.",
    ],
    flags: [
      "--only 'pop|ret' — restrict gadgets to the ones you need",
      "--binary — target for ROPgadget",
      "puts@got — resolved runtime address to leak",
    ],
  },
  {
    id: "pwn-format-string",
    title: "Format String Arbitrary Write",
    category: "pwn",
    difficulty: "medium",
    points: 120,
    source: "pwn.college · format strings",
    summary:
      "A printf wrapper passes user input as the format string. Leak stack values, then write system() into the GOT.",
    skills: ["format-string", "buffer-overflow", "gdb"],
    hint: "Find your input's position with %p.%p.%p…, then use %n to write.",
    tools: [
      {
        name: "pwntools",
        cmd: "python3 -c \"from pwn import *; print(fmtstr_payload(6, {0x404018: 0x401030}))\"",
        why: "Builds the %n write chain for printf@got -> system.",
      },
      {
        name: "gdb",
        cmd: "gdb ./chall -ex 'b printf' -ex run -ex 'x/20gx $rsp'",
        why: "Confirms where your buffer lands relative to the format argument index.",
      },
    ],
    path: [
      "Send `%p.%p.%p.%p.%p.%p` and identify your buffer's offset.",
      "Leak a libc address to defeat ASLR, or target the non-PIE GOT directly.",
      "Write system into printf@got with %n.",
      "Send '/bin/sh' as the next input to get a shell and read the flag.",
    ],
    flags: [
      "%p — leak a pointer from the stack",
      "%n — write the number of printed bytes to an address",
      "fmtstr_payload(offset, writes) — pwntools auto-layout",
    ],
  },
  {
    id: "pwn-canary-rop",
    title: "Canary in the Coal Mine",
    category: "pwn",
    difficulty: "hard",
    points: 170,
    source: "pwn.college · stack canaries",
    summary:
      "A stack canary blocks the obvious overflow, but the program echoes the buffer back. Leak the canary, preserve it, and ROP.",
    skills: ["rop", "buffer-overflow", "gdb", "asm"],
    hint: "The canary's low byte is 0x00. Read it back, keep it in place, then overwrite only the saved RIP.",
    tools: [
      {
        name: "checksec",
        cmd: "pwn checksec ./chall",
        why: "Confirms canary + NX + PIE and tells you which primitives you need.",
      },
      {
        name: "ROPgadget",
        cmd: "ROPgadget --binary ./chall | grep 'pop rdi'",
        why: "Locate argument gadgets after the canary leak.",
      },
      {
        name: "one_gadget",
        cmd: "one_gadget ./libc.so.6",
        why: "Finds a single-address execve gadget when a full chain will not fit.",
      },
    ],
    path: [
      "Leak the canary through the echo/format bug.",
      "Overflow with padding + original canary + saved RBP + ROP chain.",
      "Leak libc if PIE/ASLR requires it, then call system.",
      "Read the flag with the recovered shell.",
    ],
    flags: [
      "pop rdi; ret — set the first function argument",
      "--binary — ROPgadget target",
      "one_gadget constraints — registers that must be NULL/valid",
    ],
  },
  {
    id: "pwn-heap-uaf",
    title: "Tcache Poisoning",
    category: "pwn",
    difficulty: "hard",
    points: 200,
    source: "how2heap · glibc heap",
    summary:
      "A note-taking service frees notes but keeps the pointer. Reuse the dangling chunk to poison tcache and overwrite __free_hook.",
    skills: ["heap", "gdb", "rop"],
    hint: "glibc 2.31: overwrite __free_hook with system, then free a chunk containing '/bin/sh'.",
    tools: [
      {
        name: "checksec + libc version",
        cmd: "pwn checksec ./notes && ./notes  # then strings libc.so.6 | grep 'GNU C Library'",
        why: "Tcache mechanics and hook availability depend on the glibc version.",
      },
      {
        name: "gdb + pwndbg",
        cmd: "gdb ./notes -ex 'b free' -ex run -ex 'heap' -ex 'bins'",
        why: "Watch tcache bins and chunk metadata while triggering the UAF.",
      },
      {
        name: "how2heap",
        cmd: "./glibc_2.31/tcache_poisoning",
        why: "A local reference program that demonstrates the exact primitive.",
      },
    ],
    path: [
      "Map the menu: create, edit, show, delete. Confirm the UAF.",
      "Free two chunks of the same size to build a tcache list.",
      "Overwrite the freed chunk's fd with __free_hook.",
      "Allocate twice, write system to __free_hook, then free '/bin/sh'.",
    ],
    flags: [
      "b free — break on the free path",
      "heap / bins — pwndbg views of chunks and tcache",
      "__free_hook — the classic pre-2.34 overwrite target",
    ],
  },
  {
    id: "pwn-kernel",
    title: "Kernel Module Gone Wrong",
    category: "pwn",
    difficulty: "insane",
    points: 300,
    source: "pwn.college · kernel exploitation",
    summary:
      "A custom char device copies user data into a global buffer without bounds checks. Escape the VM and read the host flag.",
    skills: ["kernel", "rop", "gdb", "asm"],
    hint: "modprobe_path overwrite avoids a full ROP chain: point it at your script.",
    tools: [
      {
        name: "extract-vmlinux",
        cmd: "./extract-vmlinux bzImage > vmlinux && checksec --file=vmlinux",
        why: "Recovers the uncompressed kernel for symbol and gadget analysis.",
      },
      {
        name: "qemu",
        cmd: "qemu-system-x86_64 -kernel bzImage -initrd initramfs.cpio.gz -append 'console=ttyS0 nokaslr' -nographic",
        why: "Boots the challenge locally with a serial console.",
      },
      {
        name: "gdb",
        cmd: "gdb vmlinux -ex 'target remote :1234'",
        why: "Attach to the QEMU gdb stub to inspect creds and kernel memory.",
      },
    ],
    path: [
      "Boot the VM, load the module and inspect /proc/devices and the ioctl handler.",
      "Find the overflow offset and the module base leak.",
      "Overwrite modprobe_path or build a commit_creds ROP chain.",
      "Trigger modprobe or return to userland root, then read /root/flag.txt.",
    ],
    flags: [
      "nokaslr — keep kernel addresses stable while developing",
      "-nographic — serial console only",
      "-s / -S — QEMU gdb stub flags",
      "commit_creds(prepare_kernel_cred(0)) — the classic root primitive",
    ],
  },
];
