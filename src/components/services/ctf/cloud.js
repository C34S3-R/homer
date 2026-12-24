export default [
  {
    id: "cloud-s3",
    title: "Public Bucket",
    category: "cloud",
    difficulty: "easy",
    points: 60,
    source: "flAWS · AWS",
    summary:
      "A company bucket allows anonymous listing and the backups include credentials. Enumerate, download, pivot.",
    skills: ["cloud", "web-recon"],
    hint: "Try --no-sign-request before assuming you need keys.",
    tools: [
      {
        name: "aws cli",
        cmd: "aws s3 ls s3://target-bucket --no-sign-request",
        why: "Tests anonymous ListBucket permission.",
      },
      {
        name: "aws cli",
        cmd: "aws s3 cp s3://target-bucket/backup.zip . --no-sign-request",
        why: "Downloads exposed objects without credentials.",
      },
      {
        name: "s3scanner",
        cmd: "s3scanner scan --bucket target-bucket",
        why: "Checks list/read/write permissions in one pass.",
      },
    ],
    path: [
      "Discover the bucket name from source, DNS or error messages.",
      "List it anonymously and inspect object names.",
      "Download backups/config files and extract credentials.",
      "Use the credentials to read the protected flag object.",
    ],
    flags: [
      "--no-sign-request — anonymous S3 access",
      "--recursive — copy every object",
      "--bucket — target bucket name",
    ],
  },
  {
    id: "cloud-iam",
    title: "IAM Ladder",
    category: "cloud",
    difficulty: "hard",
    points: 200,
    source: "flAWS · AWS",
    summary:
      "A low-privilege role can create a new policy version for itself. Climb from no permissions to admin.",
    skills: ["cloud", "iam"],
    hint: "iam:CreatePolicyVersion with --set-as-default is a one-step takeover.",
    tools: [
      {
        name: "aws sts",
        cmd: "aws sts get-caller-identity",
        why: "Confirms which role/user you are and the account ID.",
      },
      {
        name: "enumerate-iam",
        cmd: "python3 enumerate-iam.py --access-key KEY --secret-key SECRET",
        why: "Brute-forces allowed API calls to map the current permissions.",
      },
      {
        name: "Pacu",
        cmd: "python3 pacu.py  # import_keys, run iam__privesc_scan",
        why: "Finds and executes known IAM privilege-escalation paths.",
      },
    ],
    path: [
      "Enumerate current permissions and attached policies.",
      "Find a mutation permission (CreatePolicyVersion, AttachUserPolicy, PassRole).",
      "Create an admin policy version or attach AdministratorAccess.",
      "Assume the elevated identity and read the flag from Secrets Manager.",
    ],
    flags: [
      "--set-as-default — activate the new policy version immediately",
      "--policy-arn — target policy for the new version",
      "--access-key / --secret-key — credentials for enumerate-iam",
    ],
  },
  {
    id: "cloud-k8s",
    title: "Kubernetes RBAC Creep",
    category: "cloud",
    difficulty: "hard",
    points: 190,
    source: "Kubernetes Goat",
    summary:
      "A pod's service account can read secrets in one namespace. Mine the token, list secrets and impersonate admin.",
    skills: ["kubernetes", "cloud", "container"],
    hint: "The token lives at /var/run/secrets/kubernetes.io/serviceaccount/token.",
    tools: [
      {
        name: "kubectl",
        cmd: "kubectl auth can-i --list",
        why: "Shows exactly what the mounted service account may do.",
      },
      {
        name: "kubectl",
        cmd: "kubectl get secrets -o yaml",
        why: "Reads base64 secrets, often including another token or DB password.",
      },
      {
        name: "kube-hunter",
        cmd: "kube-hunter --remote CLUSTER_IP",
        why: "Finds exposed API servers and weak anonymous access.",
      },
    ],
    path: [
      "Read the mounted token and API server address.",
      "Enumerate permissions with auth can-i --list.",
      "Dump readable secrets and decode them.",
      "Use the recovered admin token or secret to read the flag.",
    ],
    flags: [
      "--list — enumerate all permissions",
      "-o yaml — full secret object output",
      "--remote — scan a cluster over the network",
    ],
  },
  {
    id: "cloud-container-escape",
    title: "Privileged Container",
    category: "cloud",
    difficulty: "insane",
    points: 260,
    source: "Kubernetes Goat · escape",
    summary:
      "The container runs privileged with the host filesystem exposed. Break out through cgroup release_agent or the Docker socket.",
    skills: ["container", "kubernetes", "privesc"],
    hint: "capsh --print first; privileged containers often expose /dev and the host cgroup mount.",
    tools: [
      {
        name: "capsh",
        cmd: "capsh --print",
        why: "Confirms CAP_SYS_ADMIN and other dangerous capabilities.",
      },
      {
        name: "deepce",
        cmd: "./deepce.sh --no-enumeration --exploit SOCK",
        why: "Automates Docker socket and privileged-container escape checks.",
      },
      {
        name: "cgroup",
        cmd: "echo '/bin/sh' > /tmp/x; echo 1 > /tmp/x; mount -t cgroup -o rdma cgroup /tmp/c; ...",
        why: "The release_agent technique executes a host command when a cgroup empties.",
      },
    ],
    path: [
      "Enumerate capabilities, mounts and sockets.",
      "Find the escape primitive: docker.sock, hostPath mount or cgroup release_agent.",
      "Run a command in the host namespace and read /root/flag.txt.",
      "Clean up any temporary cgroup/mount artifacts.",
    ],
    flags: [
      "--print — show capabilities",
      "--no-enumeration — skip slow checks",
      "--exploit SOCK — target the Docker socket",
      "CAP_SYS_ADMIN — the capability that enables mount-based escapes",
    ],
  },
];
