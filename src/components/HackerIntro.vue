<template>
  <div class="boot" role="dialog" aria-label="Terminal boot sequence">
    <div class="boot-wall" aria-hidden="true"></div>
    <canvas ref="canvas" class="boot-rain" aria-hidden="true"></canvas>
    <div class="boot-scan" aria-hidden="true"></div>
    <div class="boot-vignette" aria-hidden="true"></div>

    <div class="boot-shell">
      <div class="boot-bar">
        <span class="boot-dot is-red" aria-hidden="true"></span>
        <span class="boot-dot is-amber" aria-hidden="true"></span>
        <span class="boot-dot is-green" aria-hidden="true"></span>
        <span class="boot-title">ghostshell v3.7 — root@mesh</span>
        <button type="button" class="boot-skip" @click="skip">
          skip [esc]
        </button>
      </div>

      <div ref="screen" class="boot-screen">
        <p
          v-for="(line, index) in lines"
          :key="index"
          class="boot-line"
          :class="line.cls"
        >
          <span v-if="line.prompt" class="boot-prompt">{{ line.prompt }}</span>
          <span>{{ line.text }}</span>
          <span
            v-if="index === lines.length - 1 && typing && !access"
            class="boot-caret"
            aria-hidden="true"
            >▌</span
          >
        </p>

        <div class="boot-access" :class="{ show: access }">
          <div class="boot-glitch" data-text="ROOT ACCESS GRANTED">
            ROOT ACCESS GRANTED
          </div>
          <p>uplink encrypted · trace scrubbed · welcome back, operator</p>
        </div>
      </div>

      <div class="boot-foot">
        <div class="boot-meter" aria-hidden="true">
          <i :style="{ width: `${progress}%` }"></i>
        </div>
        <div class="boot-meta">
          <span>SESSION 0x7F3A · TTY1</span>
          <span>{{ access ? "shell ready" : `${progress}%` }}</span>
        </div>
      </div>
    </div>

    <p class="boot-hint">
      press <kbd>esc</kbd> or <kbd>enter</kbd> to enter the dashboard
    </p>
  </div>
</template>

<script>
// Kept deliberately short: the whole boot lands in roughly 3.5s so the
// dashboard is not stuck behind a loading screen.
const SCRIPT = [
  { delay: 90, cls: "dim", text: "[ boot ] ghostshell v3.7 — secure uplink initializing" },
  { delay: 120, cls: "ok", text: "[ ok ] kernel modules loaded" },
  { delay: 100, cls: "ok", text: "[ ok ] mac spoofed · 00:1a:c2:7f:00:01" },
  { delay: 120, cls: "dim", text: "[ .. ] resolving target 10.10.10.5" },
  {
    delay: 160,
    type: true,
    prompt: "root@mesh:~#",
    text: "nmap -sS -p- --min-rate 2000 10.10.10.5",
  },
  { delay: 90, cls: "out", text: "22/tcp  open  ssh   OpenSSH 8.9p1" },
  { delay: 60, cls: "out", text: "80/tcp  open  http  nginx 1.18.0" },
  {
    delay: 120,
    type: true,
    prompt: "root@mesh:~#",
    text: "hydra -l root -P rockyou.txt ssh://10.10.10.5",
  },
  {
    delay: 180,
    cls: "warn",
    text: "[22][ssh] host: 10.10.10.5  login: root  password: toor",
  },
  {
    delay: 100,
    type: true,
    prompt: "root@mesh:~#",
    text: "ssh root@10.10.10.5",
  },
  { delay: 120, cls: "ok", text: "uid=0(root) gid=0(root) groups=0(root)" },
  {
    delay: 100,
    type: true,
    prompt: "root@mesh:~#",
    text: "cat /root/flag.txt",
  },
  { delay: 120, cls: "flag", text: "FLAG{r00t_4cc3ss_gr4nt3d}" },
  {
    delay: 140,
    cls: "dim",
    text: "[ done ] 4 hosts owned · 12 credentials harvested · session persisted",
  },
];

export default {
  name: "HackerIntro",
  emits: ["done"],
  data() {
    return {
      lines: [],
      progress: 0,
      access: false,
      typing: false,
      reduced: false,
      finished: false,
      cancelled: false,
      timers: new Map(),
      raf: null,
      removeResize: null,
      previousOverflow: "",
    };
  },
  mounted() {
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", this.onKeydown);
    if (!this.reduced) this.startRain();
    this.play();
  },
  beforeUnmount() {
    this.cancelled = true;
    window.removeEventListener("keydown", this.onKeydown);
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.removeResize) this.removeResize();
    for (const [timer, resolve] of this.timers) {
      clearTimeout(timer);
      resolve();
    }
    this.timers.clear();
    document.body.style.overflow = this.previousOverflow;
  },
  methods: {
    onKeydown(event) {
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        this.skip();
      }
    },
    skip() {
      this.finish();
    },
    finish() {
      if (this.finished) return;
      this.finished = true;
      this.cancelled = true;
      this.$emit("done");
    },
    sleep(ms) {
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          this.timers.delete(timer);
          resolve();
        }, ms);
        this.timers.set(timer, resolve);
      });
    },
    scrollScreen() {
      this.$nextTick(() => {
        const screen = this.$refs.screen;
        if (screen) screen.scrollTop = screen.scrollHeight;
      });
    },
    async play() {
      if (this.reduced) {
        this.lines = SCRIPT.map((item) => ({
          cls: item.type ? "cmd" : item.cls,
          prompt: item.prompt || "",
          text: item.text,
        }));
        this.progress = 100;
        this.access = true;
        await this.sleep(600);
        if (!this.cancelled) this.finish();
        return;
      }

      for (let index = 0; index < SCRIPT.length; index += 1) {
        if (this.cancelled) return;
        const item = SCRIPT[index];
        if (item.type) {
          this.typing = true;
          const line = { cls: "cmd", prompt: item.prompt, text: "" };
          this.lines.push(line);
          this.scrollScreen();
          for (let char = 0; char < item.text.length; char += 1) {
            if (this.cancelled) return;
            line.text = item.text.slice(0, char + 1);
            await this.sleep(3 + Math.random() * 4);
          }
          this.typing = false;
          await this.sleep(item.delay);
        } else {
          await this.sleep(item.delay);
          if (this.cancelled) return;
          this.lines.push({ cls: item.cls, prompt: "", text: item.text });
          this.scrollScreen();
        }
        this.progress = Math.round(((index + 1) / SCRIPT.length) * 100);
      }

      if (this.cancelled) return;
      this.access = true;
      this.scrollScreen();
      await this.sleep(500);
      if (!this.cancelled) this.finish();
    },
    startRain() {
      const canvas = this.$refs.canvas;
      if (!canvas) return;
      const context = canvas.getContext("2d");
      if (!context) return;

      const fontSize = 14;
      const alphabet = "01ABCDEF{}#$%&@<>/\\|=+*";
      let width = 0;
      let height = 0;
      let drops = [];

      const resize = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = Math.max(1, Math.floor(width * ratio));
        canvas.height = Math.max(1, Math.floor(height * ratio));
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        const columns = Math.max(1, Math.floor(width / fontSize));
        drops = Array.from(
          { length: columns },
          () => Math.random() * (height / fontSize),
        );
      };

      resize();
      window.addEventListener("resize", resize);
      this.removeResize = () => window.removeEventListener("resize", resize);

      const draw = () => {
        if (this.cancelled) return;
        context.fillStyle = "rgba(2, 7, 4, 0.18)";
        context.fillRect(0, 0, width, height);
        context.font = `${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
        for (let column = 0; column < drops.length; column += 1) {
          const char = alphabet[Math.floor(Math.random() * alphabet.length)];
          const y = drops[column] * fontSize;
          context.fillStyle =
            Math.random() > 0.96
              ? "rgba(190, 255, 220, 0.7)"
              : "rgba(52, 235, 133, 0.42)";
          context.fillText(char, column * fontSize, y);
          if (y > height && Math.random() > 0.975) drops[column] = 0;
          else drops[column] += 0.65;
        }
        this.raf = requestAnimationFrame(draw);
      };

      draw();
    },
  },
};
</script>

<style scoped lang="scss">
.boot {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 22px;
  overflow: hidden;
  background:
    radial-gradient(1000px 600px at 50% 10%, rgba(92, 242, 168, 0.1), transparent 65%),
    #06070a;
  color: #c3ccd6;
  font-family: "JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular,
    Menlo, monospace;
}

.boot-rain {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0.28;
}

// Samurai wallpaper behind the terminal, dimmed so the boot log stays readable.
.boot-wall {
  position: absolute;
  inset: -2%;
  pointer-events: none;
  background-image:
    radial-gradient(
      900px 520px at 50% 108%,
      rgba(92, 242, 168, 0.12),
      transparent 72%
    ),
    linear-gradient(180deg, rgba(6, 7, 9, 0.88), rgba(3, 4, 5, 0.95)),
    url("/assets/wallpapers/home-bg.jpg");
  background-size:
    auto,
    auto,
    cover;
  background-position:
    center,
    center,
    76% 40%;
  background-repeat: no-repeat;
  filter: blur(1.2px) saturate(0.7) brightness(0.8);
  opacity: 0.9;
}

.boot-scan {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: repeating-linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0) 0,
    rgba(0, 0, 0, 0) 2px,
    rgba(0, 0, 0, 0.22) 3px,
    rgba(0, 0, 0, 0) 4px
  );
  opacity: 0.6;
}

.boot-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    ellipse at center,
    transparent 40%,
    rgba(0, 0, 0, 0.72) 100%
  );
}

.boot-shell {
  position: relative;
  z-index: 1;
  width: min(920px, 100%);
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(10, 12, 15, 0.9);
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.6),
    0 0 60px rgba(92, 242, 168, 0.08),
    0 40px 90px rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(3px);
}

.boot-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 9px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(13, 16, 19, 0.92);
}

.boot-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.boot-dot.is-red {
  background: #ff5f57;
}

.boot-dot.is-amber {
  background: #febc2e;
}

.boot-dot.is-green {
  background: #28c840;
}

.boot-title {
  margin-left: 8px;
  font-size: 0.66rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #77828f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.boot-skip {
  margin-left: auto;
  padding: 3px 9px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: transparent;
  color: #9aa6b2;
  font: inherit;
  font-size: 0.6rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
}

.boot-skip:hover {
  background: rgba(92, 242, 168, 0.1);
  border-color: rgba(92, 242, 168, 0.5);
  color: #eafff2;
}

.boot-screen {
  min-height: 300px;
  max-height: 54vh;
  overflow-y: auto;
  padding: 18px 20px;
  scrollbar-width: thin;
  scrollbar-color: #2a4440 transparent;
}

.boot-line {
  margin: 0 0 4px;
  font-size: 0.76rem;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}

.boot-line.cmd {
  color: #eef3f1;
}

.boot-prompt {
  margin-right: 8px;
  color: #5cf2a8;
  font-weight: 700;
}

.boot-line.dim {
  color: #6e7a86;
}

.boot-line.ok {
  color: #5cf2a8;
}

.boot-line.out {
  color: #aab6c0;
}

.boot-line.warn {
  color: #ffc46b;
}

.boot-line.flag {
  margin-top: 6px;
  padding: 4px 8px;
  display: inline-block;
  border-radius: 4px;
  background: rgba(92, 242, 168, 0.1);
  border: 1px solid rgba(92, 242, 168, 0.3);
  color: #d8ffe9;
  text-shadow: 0 0 12px rgba(92, 242, 168, 0.45);
}

.boot-caret {
  margin-left: 2px;
  color: #5cf2a8;
  animation: boot-blink 1s steps(1) infinite;
}

.boot-access {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px dashed rgba(255, 255, 255, 0.14);
  opacity: 0;
  transform: translateY(8px);
  transition:
    opacity 0.35s ease,
    transform 0.35s ease;
}

.boot-access.show {
  opacity: 1;
  transform: translateY(0);
}

.boot-glitch {
  position: relative;
  font-size: clamp(1.45rem, 5vw, 2.5rem);
  font-weight: 800;
  letter-spacing: 0.12em;
  line-height: 1.2;
  color: #eafff2;
  text-shadow:
    2px 0 rgba(255, 84, 112, 0.6),
    -2px 0 rgba(72, 199, 232, 0.55),
    0 0 30px rgba(92, 242, 168, 0.25);
  animation: boot-flicker 3.4s infinite;
}

.boot-glitch::before,
.boot-glitch::after {
  content: attr(data-text);
  position: absolute;
  inset: 0;
  overflow: hidden;
  opacity: 0.55;
}

.boot-glitch::before {
  animation: boot-shift 2.4s infinite linear alternate;
  clip-path: inset(12% 0 58% 0);
  color: #a8ffd0;
}

.boot-glitch::after {
  animation: boot-shift 1.7s infinite linear alternate-reverse;
  clip-path: inset(62% 0 8% 0);
  color: #67d9f0;
}

.boot-access p {
  margin: 8px 0 0;
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  color: #77828f;
}

.boot-foot {
  padding: 10px 14px 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(9, 11, 13, 0.9);
}

.boot-meter {
  height: 4px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.08);
}

.boot-meter i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #1c7a55, #5cf2a8);
  box-shadow: 0 0 10px rgba(92, 242, 168, 0.4);
  transition: width 0.4s ease;
}

.boot-meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-top: 6px;
  font-size: 0.58rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #5f6a76;
}

.boot-hint {
  position: relative;
  z-index: 1;
  margin: 0;
  font-size: 0.6rem;
  letter-spacing: 0.08em;
  color: #5f6a76;
}

.boot-hint kbd {
  padding: 1px 5px;
  border-radius: 3px;
  border: 1px solid rgba(92, 242, 168, 0.3);
  background: rgba(20, 24, 29, 0.8);
  color: #a8ffd0;
  font: inherit;
}

@keyframes boot-blink {
  50% {
    opacity: 0;
  }
}

@keyframes boot-flicker {
  0%,
  92%,
  100% {
    opacity: 1;
  }
  93% {
    opacity: 0.5;
  }
  94% {
    opacity: 1;
  }
  96% {
    opacity: 0.7;
  }
}

@keyframes boot-shift {
  0% {
    transform: translateX(-2px);
  }
  100% {
    transform: translateX(2px);
  }
}

@media (max-width: 700px) {
  .boot {
    padding: 12px;
  }

  .boot-shell {
    border-radius: 9px;
  }

  .boot-screen {
    min-height: 260px;
    max-height: 58vh;
    padding: 14px;
  }

  .boot-line {
    font-size: 0.66rem;
  }

  .boot-title {
    font-size: 0.56rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .boot-caret,
  .boot-glitch,
  .boot-glitch::before,
  .boot-glitch::after {
    animation: none;
  }

  .boot-access,
  .boot-meter i {
    transition: none;
  }
}
</style>
