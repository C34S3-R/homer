export default [
  {
    id: "crypto-xor",
    title: "Repeating-Key XOR",
    category: "crypto",
    difficulty: "easy",
    points: 50,
    source: "Cryptopals · set 1",
    summary:
      "A flag is XORed with a short repeating key. Recover the key length and plaintext with frequency analysis.",
    skills: ["crypto-classic", "python"],
    hint: "Try keys 1–32 bytes; the correct length minimises Hamming distance between blocks.",
    tools: [
      {
        name: "xortool",
        cmd: "xortool -l 8 -c 20 cipher.bin",
        why: "Guesses key length and the most likely single-byte key per position.",
      },
      {
        name: "python3",
        cmd: "python3 -c \"from itertools import cycle; ...\"",
        why: "A short script makes crib-dragging and scoring explicit.",
      },
    ],
    path: [
      "Guess the key length using index-of-coincidence or Hamming distance.",
      "Split the ciphertext into single-byte XOR columns.",
      "Score each column against English letter frequency.",
      "Combine the key bytes and decrypt the flag.",
    ],
    flags: [
      "-l 8 — likely key length",
      "-c 20 — most common plaintext character (space)",
      "-b — brute-force single-byte XOR keys",
    ],
  },
  {
    id: "crypto-rsa-small-e",
    title: "RSA: Small e, No Padding",
    category: "crypto",
    difficulty: "easy",
    points: 60,
    source: "CryptoHack · RSA",
    summary:
      "e=3 and the message is short, so m^3 is smaller than n. Take the integer cube root — no private key needed.",
    skills: ["rsa", "python"],
    hint: "If c is a perfect cube over the integers, plain textbook RSA is broken.",
    tools: [
      {
        name: "openssl",
        cmd: "openssl rsa -pubin -in pub.pem -text -noout",
        why: "Reads n and e from the public key.",
      },
      {
        name: "python3 + gmpy2",
        cmd: "python3 -c \"import gmpy2; print(bytes.fromhex(hex(gmpy2.iroot(c,3)[0])[2:]))\"",
        why: "Computes the exact integer cube root without floating-point loss.",
      },
      {
        name: "RsaCtfTool",
        cmd: "python3 RsaCtfTool.py --publickey pub.pem --uncipherfile flag.enc",
        why: "Automates small-e and related textbook RSA attacks.",
      },
    ],
    path: [
      "Parse n and e; note the tiny exponent.",
      "Verify c < n and check whether c is a perfect cube.",
      "Compute the integer cube root and convert it back to bytes.",
      "Submit the recovered plaintext flag.",
    ],
    flags: [
      "--publickey — load the RSA public key",
      "--uncipherfile — decrypt a ciphertext file",
      "iroot(c, 3) — exact integer cube root",
    ],
  },
  {
    id: "crypto-common-modulus",
    title: "Common Modulus",
    category: "crypto",
    difficulty: "medium",
    points: 100,
    source: "CryptoHack · RSA",
    summary:
      "Two users share an RSA modulus with different exponents. Combine the ciphertexts with the extended Euclidean algorithm.",
    skills: ["rsa", "python"],
    hint: "Find a·e1 + b·e2 = 1, then c1^a · c2^b mod n is the plaintext.",
    tools: [
      {
        name: "python3",
        cmd: "python3 -c \"from math import gcd; ...\"",
        why: "Extended gcd gives the Bezout coefficients for the recombination.",
      },
      {
        name: "RsaCtfTool",
        cmd: "python3 RsaCtfTool.py --publickey key1.pem --publickey key2.pem --uncipherfile c1.bin",
        why: "Detects shared moduli and applies the common-modulus attack.",
      },
    ],
    path: [
      "Confirm both public keys have the same n.",
      "Compute Bezout coefficients for e1 and e2.",
      "Combine c1^a and c2^b mod n, handling negative exponents with modular inverse.",
      "Decode the plaintext and submit the flag.",
    ],
    flags: [
      "pow(c, -1, n) — modular inverse in Python 3.8+",
      "--publickey (twice) — supply both keys to RsaCtfTool",
      "gcd(e1, e2) — must be 1 for the attack to work",
    ],
  },
  {
    id: "crypto-ecb-oracle",
    title: "ECB Byte-at-a-Time",
    category: "crypto",
    difficulty: "medium",
    points: 110,
    source: "Cryptopals · set 2",
    summary:
      "An encryption oracle appends the flag to your input under AES-ECB. Recover the secret one byte at a time.",
    skills: ["aes", "python"],
    hint: "Align the unknown byte at the end of a block, then dictionary-match the ciphertext block.",
    tools: [
      {
        name: "python3 + pwntools",
        cmd: "python3 exploit.py  # loop: pad, query oracle, match block",
        why: "The oracle is deterministic; a 256-entry dictionary per byte is enough.",
      },
      {
        name: "CyberChef",
        cmd: "AES Decrypt with ECB mode and a known key",
        why: "Useful for quick sanity checks on block boundaries.",
      },
    ],
    path: [
      "Confirm ECB by encrypting 32 identical bytes and spotting duplicate blocks.",
      "Send 15 known bytes so the first unknown byte lands at a block boundary.",
      "Build a dictionary of the target block for all 256 possible bytes.",
      "Repeat, shifting the alignment, until the flag is recovered.",
    ],
    flags: [
      "-aes-128-ecb — force ECB in openssl",
      "-K — hex key for openssl enc",
      "16 — AES block size in bytes",
    ],
  },
  {
    id: "crypto-padding-oracle",
    title: "CBC Padding Oracle",
    category: "crypto",
    difficulty: "hard",
    points: 180,
    source: "Cryptopals · set 3",
    summary:
      "The server distinguishes valid from invalid PKCS#7 padding. Decrypt the cookie byte by byte, then forge an admin value.",
    skills: ["padding-oracle", "aes", "python"],
    hint: "Flip the previous block; 256 guesses per byte reveal intermediate state.",
    tools: [
      {
        name: "PadBuster",
        cmd: "padbuster http://TARGET/account COOKIE 16 -ciphertext CIPHER -encoding 0",
        why: "Automates CBC padding-oracle decryption and encryption.",
      },
      {
        name: "python3",
        cmd: "python3 exploit.py --url http://TARGET --cookie CIPHER",
        why: "A custom script handles the HTTP details and parallelises guesses.",
      },
    ],
    path: [
      "Confirm the oracle: valid padding gives a different response than invalid.",
      "For each byte, flip the previous ciphertext byte until the response changes.",
      "Derive the intermediate byte and XOR with the desired plaintext.",
      "Forge an admin cookie and request the flag endpoint.",
    ],
    flags: [
      "-ciphertext — supply the block to attack",
      "-encoding 0 — raw/base64 encoding mode",
      "-cblock — specify a custom block size",
    ],
  },
  {
    id: "crypto-length-extension",
    title: "Hash Length Extension",
    category: "crypto",
    difficulty: "medium",
    points: 100,
    source: "Cryptopals · set 4",
    summary:
      "A MAC is SHA1(secret || message). Extend the message with extra data and compute a valid MAC without knowing the secret.",
    skills: ["hash-attacks", "python"],
    hint: "You need the secret length; brute-force plausible lengths 1–32.",
    tools: [
      {
        name: "hashpumpy",
        cmd: "hashpumpy -n 16 -m 'user=guest' -a '&admin=1' -d ORIGINAL_MAC",
        why: "Builds the forged message and MAC for a guessed secret length.",
      },
      {
        name: "hash_extender",
        cmd: "hash_extender --data 'user=guest' --secret 16 --append '&admin=1' --format sha1 --signature MAC",
        why: "Alternative implementation with clear output for the forged request.",
      },
    ],
    path: [
      "Confirm the MAC is a plain hash of secret + message.",
      "Guess the secret length and extend the message.",
      "Send the forged message with the new MAC.",
      "Reach the admin branch and read the flag.",
    ],
    flags: [
      "-n 16 — secret length guess",
      "-a '&admin=1' — data to append",
      "-d — original MAC/signature",
      "--format sha1 — hash algorithm",
    ],
  },
  {
    id: "crypto-dh-weak",
    title: "Weak Diffie-Hellman",
    category: "crypto",
    difficulty: "hard",
    points: 170,
    source: "CryptoHack · Diffie-Hellman",
    summary:
      "The DH prime is smooth and the generator has small order. Use Pohlig-Hellman to recover the private exponent.",
    skills: ["dh", "python"],
    hint: "Factor p-1. If it is smooth, solve the discrete log modulo each small factor and CRT them together.",
    tools: [
      {
        name: "sageMath",
        cmd: "discrete_log(Mod(g, p), Mod(A, p), ord=p-1)",
        why: "Sage's discrete_log uses Pohlig-Hellman automatically.",
      },
      {
        name: "python3 + sympy",
        cmd: "python3 -c \"from sympy.ntheory import factorint; print(factorint(p-1))\"",
        why: "Confirms the group order is smooth enough to attack.",
      },
    ],
    path: [
      "Parse p, g, A and B from the transcript.",
      "Factor p-1 and look for small prime factors.",
      "Recover the private exponent modulo each factor, then CRT.",
      "Derive the shared secret, decrypt the flag.",
    ],
    flags: [
      "factorint(p-1) — factor the group order",
      "Mod(g, p) — Sage modular arithmetic",
      "discrete_log — solve the DLP with the known order",
    ],
  },
];
