<template>
  <!-- The whole card is clickable: the metric blocks open their own panel,
       any other click on the card falls back to the process list. -->
  <div class="sysstats-wrap" @click="onCardClick">
    <Generic :item="item" class="sysstats">
      <template #content>
        <p class="title is-4 sysstats-head">
          <span
            :class="[
              'sysstats-dot',
              online === true ? 'is-on' : online === false ? 'is-off' : 'is-pending',
            ]"
            aria-hidden="true"
          ></span>
          {{ item.name }}
          <span class="sysstats-state">{{
            online === true ? "ONLINE" : online === false ? "OFFLINE" : "CHECKING"
          }}</span>
        </p>
        <p v-if="item.subtitle" class="subtitle is-6 sysstats-sub">
          {{ item.subtitle }}
        </p>
        <div v-if="error" class="subtitle is-6 sysstats-error">{{ error }}</div>
        <div v-else class="sysstats-grid">
          <div
            class="sysstats-metric"
            role="button"
            tabindex="0"
            title="Show running processes"
            @click.stop.prevent="openPanel('processes', 'cpu')"
            @keydown.enter.prevent="openPanel('processes', 'cpu')"
            @keydown.space.prevent="openPanel('processes', 'cpu')"
          >
            <div class="sysstats-value">{{ cpuText }}</div>
            <div class="sysstats-label">CPU</div>
            <div class="sysstats-meter">
              <div :style="{ width: meter(cpu) }"></div>
            </div>
          </div>
          <div
            class="sysstats-metric"
            role="button"
            tabindex="0"
            title="Show processes by memory"
            @click.stop.prevent="openPanel('processes', 'mem')"
            @keydown.enter.prevent="openPanel('processes', 'mem')"
            @keydown.space.prevent="openPanel('processes', 'mem')"
          >
            <div class="sysstats-value">{{ ramText }}</div>
            <div class="sysstats-label">RAM</div>
            <div class="sysstats-meter">
              <div :style="{ width: meter(ram) }"></div>
            </div>
            <div class="sysstats-detail">{{ ramDetail }}</div>
          </div>
          <div
            class="sysstats-metric"
            role="button"
            tabindex="0"
            title="Show what is using the disk"
            @click.stop.prevent="openPanel('storage')"
            @keydown.enter.prevent="openPanel('storage')"
            @keydown.space.prevent="openPanel('storage')"
          >
            <div class="sysstats-value">{{ diskText }}</div>
            <div class="sysstats-label">Storage</div>
            <div class="sysstats-meter">
              <div :style="{ width: meter(disk) }"></div>
            </div>
            <div class="sysstats-detail">{{ diskDetail }}</div>
          </div>
          <div
            class="sysstats-metric"
            role="button"
            tabindex="0"
            title="Show system, network and service details"
            @click.stop.prevent="openPanel('system')"
            @keydown.enter.prevent="openPanel('system')"
            @keydown.space.prevent="openPanel('system')"
          >
            <div class="sysstats-value">{{ uptimeText }}</div>
            <div class="sysstats-label">Uptime</div>
            <div class="sysstats-detail">{{ footText }}</div>
          </div>
        </div>
      </template>
    </Generic>

    <div
      v-if="panel"
      class="sysstats-modal"
      @click.stop="onOverlayClick"
      @keydown.esc.stop="closePanel"
    >
      <section
        ref="panelEl"
        class="sysstats-panel"
        role="dialog"
        aria-modal="true"
        :aria-label="panelTitle"
        tabindex="-1"
      >
        <header class="sysstats-panel-head">
          <nav class="sysstats-tabs" aria-label="System details">
            <button
              type="button"
              :class="{ active: panel === 'processes' }"
              @click="openPanel('processes', processSort)"
            >
              Processes
            </button>
            <button
              type="button"
              :class="{ active: panel === 'storage' }"
              @click="openPanel('storage')"
            >
              Storage
            </button>
            <button
              type="button"
              :class="{ active: panel === 'system' }"
              @click="openPanel('system')"
            >
              System
            </button>
          </nav>
          <div class="sysstats-panel-actions">
            <button
              type="button"
              class="is-ghost"
              title="Refresh"
              aria-label="Refresh"
              :disabled="panelLoading"
              @click="refreshPanel"
            >
              ↻
            </button>
            <button
              type="button"
              class="is-ghost"
              title="Close"
              aria-label="Close"
              @click="closePanel"
            >
              ×
            </button>
          </div>
        </header>

        <div class="sysstats-panel-body">
          <div v-if="panelLoading" class="sysstats-muted">Loading…</div>
          <div v-else-if="panelError" class="sysstats-panel-error">
            {{ panelError }}
          </div>

          <template v-else-if="panel === 'processes'">
            <div class="sysstats-panel-sub">
              <span>Top processes by {{ processSort === "mem" ? "memory" : "CPU" }}</span>
              <span class="sysstats-sort">
                <button
                  type="button"
                  :class="{ active: processSort === 'cpu' }"
                  @click="openPanel('processes', 'cpu')"
                >
                  CPU
                </button>
                <button
                  type="button"
                  :class="{ active: processSort === 'mem' }"
                  @click="openPanel('processes', 'mem')"
                >
                  Memory
                </button>
              </span>
            </div>
            <div class="sysstats-table-wrap">
              <table class="sysstats-table">
                <thead>
                  <tr>
                    <th>PID</th>
                    <th>User</th>
                    <th>CPU%</th>
                    <th>MEM%</th>
                    <th>Time</th>
                    <th>Command</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in processes" :key="p.pid">
                    <td>{{ p.pid }}</td>
                    <td>{{ p.user }}</td>
                    <td>{{ p.cpu.toFixed(1) }}</td>
                    <td>{{ p.mem.toFixed(1) }}</td>
                    <td>{{ p.etime }}</td>
                    <td class="cmd" :title="p.command">{{ p.command }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <template v-else-if="panel === 'storage'">
            <div v-if="!storage || !storage.ready" class="sysstats-scanning">
              <span class="sysstats-spinner" aria-hidden="true"></span>
              Scanning the disk… this can take a few minutes on a full drive.
            </div>
            <template v-else>
              <p class="sysstats-panel-sub">
                <span>
                  {{ storage.partial ? "Partial scan" : "Full scan" }} · updated
                  {{ storageAge }} · {{ storage.dirs.length }} directories,
                  {{ storage.files.length }} files
                </span>
                <button
                  type="button"
                  class="sysstats-rescan"
                  :disabled="storage.scanning"
                  @click="rescanStorage"
                >
                  Rescan
                </button>
              </p>
              <p class="sysstats-muted storage-hint">
                Click ▸ to expand a folder and browse its contents. Use ⋯ to delete a file or folder.
              </p>
              <div class="sysstats-storage-grid">
                <div>
                  <h3>Largest directories</h3>
                  <StorageTree
                    :items="storage.dirs"
                    :expandable="true"
                    @changed="onStorageChanged"
                  />
                </div>
                <div>
                  <h3>Largest files</h3>
                  <StorageTree
                    :items="storage.files"
                    :expandable="false"
                    @changed="onStorageChanged"
                  />
                </div>
              </div>
            </template>
          </template>

          <template v-else-if="panel === 'system'">
            <div class="sysstats-system-grid">
              <div><span>Host</span><strong>{{ system.hostname }}</strong></div>
              <div><span>Kernel</span><strong>{{ system.kernel }}</strong></div>
              <div><span>CPU cores</span><strong>{{ system.cpu_count }}</strong></div>
              <div><span>Load</span><strong>{{ system.load.join(" / ") }}</strong></div>
              <div><span>Uptime</span><strong>{{ formatUptime(system.uptime_seconds) }}</strong></div>
              <div>
                <span>Temperature</span>
                <strong>{{ system.temperature_c != null ? system.temperature_c + "°C" : "n/a" }}</strong>
              </div>
              <div>
                <span>Memory</span>
                <strong>{{ system.memory.used_gb }} / {{ system.memory.total_gb }} GB</strong>
              </div>
              <div>
                <span>Swap</span>
                <strong>{{ system.memory.swap_used_gb }} / {{ system.memory.swap_total_gb }} GB</strong>
              </div>
              <div>
                <span>Disk</span>
                <strong>{{ system.disk.used_gb }} / {{ system.disk.total_gb }} GB</strong>
              </div>
            </div>

            <h3>Network</h3>
            <ul class="sysstats-list compact">
              <li v-for="n in system.network" :key="n.iface">
                <span class="path">{{ n.iface }} <em>{{ n.state }}</em></span>
                <span class="size" :title="n.addresses.join(' ')">{{ n.addresses.join(" ") }}</span>
              </li>
            </ul>

            <h3>Running services <small>{{ system.services.length }}</small></h3>
            <ul class="sysstats-list compact">
              <li v-for="s in system.services" :key="s.scope + s.unit">
                <span class="path" :title="s.description">{{ s.unit }} <em>{{ s.scope }}</em></span>
                <span class="size">{{ s.state }}</span>
              </li>
            </ul>

            <template v-if="system.failed_services.length">
              <h3 class="is-danger">Failed services</h3>
              <ul class="sysstats-list compact">
                <li v-for="s in system.failed_services" :key="s.scope + s.unit">
                  <span class="path">{{ s.unit }} <em>{{ s.scope }}</em></span>
                  <span class="size">{{ s.state }}</span>
                </li>
              </ul>
            </template>
          </template>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
import service from "@/mixins/service.js";
import StorageTree from "./StorageTree.vue";

export default {
  name: "SysStats",
  components: { StorageTree },
  mixins: [service],
  props: {
    item: Object,
  },
  data: () => ({
    cpu: null,
    ram: null,
    ramUsed: null,
    ramTotal: null,
    disk: null,
    diskUsed: null,
    diskTotal: null,
    uptimeSeconds: null,
    temperature: null,
    gpu: null,
    gpuNote: null,
    online: null,
    error: null,
    panel: null,
    panelLoading: false,
    panelError: null,
    processSort: "cpu",
    processes: [],
    storage: null,
    system: null,
    storageTimer: null,
  }),
  computed: {
    cpuText() {
      return this.cpu == null ? "--" : `${Math.round(this.cpu)}%`;
    },
    ramText() {
      if (this.ramUsed == null || this.ramTotal == null) return "--";
      return `${this.ramUsed.toFixed(1)} / ${this.ramTotal.toFixed(1)} GB`;
    },
    ramDetail() {
      return this.ram == null ? "--" : `${Math.round(this.ram)}% used`;
    },
    diskText() {
      if (this.diskUsed == null || this.diskTotal == null) return "--";
      return `${this.diskUsed.toFixed(0)} / ${this.diskTotal.toFixed(0)} GB`;
    },
    diskDetail() {
      return this.disk == null ? "--" : `${Math.round(this.disk)}% used`;
    },
    uptimeText() {
      if (this.uptimeSeconds == null) return "--";
      const h = Math.floor(this.uptimeSeconds / 3600);
      const m = Math.floor((this.uptimeSeconds % 3600) / 60);
      if (h > 0) return `${h}h ${m}m`;
      return `${m}m`;
    },
    footText() {
      const parts = [];
      if (this.temperature != null) parts.push(`${this.temperature}°C`);
      if (this.gpu) parts.push(this.gpu);
      else if (this.gpuNote) parts.push(this.gpuNote);
      return parts.join(" · ") || "live";
    },
    panelTitle() {
      if (this.panel === "processes") return "Running processes";
      if (this.panel === "storage") return "Disk usage";
      if (this.panel === "system") return "System details";
      return "System details";
    },
    storageAge() {
      if (!this.storage || !this.storage.updated) return "never";
      return new Date(this.storage.updated * 1000).toLocaleTimeString();
    },
  },
  created() {
    // Re-run on the global scheduler interval (updateIntervalMs).
    this.autoUpdateMethod = this.fetchStat;

    // Initial data fetch
    this.fetchStat();
  },
  beforeUnmount() {
    this.clearStorageTimer();
  },
  methods: {
    // NOTE: this.fetch() resolves against item.url/endpoint, so the card
    // must use url: "" (same origin, served by server.py at /api/stats).
    // Native fetch is intentionally not used here so proxy headers,
    // credentials and the mock server (endpoint: <mock>/sysstats) keep
    // working through the shared mixin.
    fetchStat: async function () {
      this.fetch("api/stats")
        .then((response) => {
          this.error = null;
          this.online = true;
          this.cpu = response.cpu_percent;
          this.ram = response.ram_percent;
          this.ramUsed = response.ram_used_gb;
          this.ramTotal = response.ram_total_gb;
          this.disk = response.disk_percent;
          this.diskUsed = response.disk_used_gb;
          this.diskTotal = response.disk_total_gb;
          this.uptimeSeconds = response.uptime_seconds;
          this.temperature = response.temperature_c;
          this.gpu = response.gpu_label;
          this.gpuNote = response.gpu_mem_note;
        })
        .catch((e) => {
          console.log(e);
          this.online = false;
          // Surface the reason (bad URL vs. bad payload) so the card
          // itself tells us why the backend is unreachable.
          this.error = `Unable to get system stats (${e?.message || e})`;
        });
    },
    meter(value) {
      const pct = Math.max(0, Math.min(100, Number(value) || 0));
      return `${pct}%`;
    },
    clearStorageTimer() {
      if (this.storageTimer) {
        clearTimeout(this.storageTimer);
        this.storageTimer = null;
      }
    },
    onCardClick() {
      // Clicks on a metric block stop propagation, so only "empty" card
      // clicks land here; show processes by default.
      if (!this.panel) this.openPanel("processes", "cpu");
    },
    onOverlayClick(event) {
      if (event.target === event.currentTarget) this.closePanel();
    },
    openPanel(panel, sort) {
      this.panel = panel;
      if (sort) this.processSort = sort;
      this.panelError = null;
      this.refreshPanel();
      this.$nextTick(() => this.$refs.panelEl?.focus());
    },
    closePanel() {
      this.panel = null;
      this.clearStorageTimer();
    },
    refreshPanel() {
      this.clearStorageTimer();
      if (this.panel === "processes") this.fetchProcesses();
      else if (this.panel === "storage") this.fetchStorage();
      else if (this.panel === "system") this.fetchSystem();
    },
    fetchProcesses() {
      this.panelLoading = true;
      this.fetch(`api/processes?sort=${this.processSort}`)
        .then((response) => {
          this.processes = response.processes || [];
          this.panelError = null;
        })
        .catch((e) => {
          this.panelError = `Could not load processes (${e?.message || e})`;
        })
        .finally(() => {
          this.panelLoading = false;
        });
    },
    fetchStorage(force = false) {
      const firstLoad = !this.storage;
      if (firstLoad) this.panelLoading = true;
      this.fetch(force ? "api/storage?force=1" : "api/storage")
        .then((response) => {
          this.storage = response;
          this.panelError = null;
          if (firstLoad) this.panelLoading = false;
          if (!response.ready && this.panel === "storage") {
            this.storageTimer = setTimeout(() => this.fetchStorage(), 2500);
          }
        })
        .catch((e) => {
          this.panelLoading = false;
          this.panelError = `Could not load storage (${e?.message || e})`;
        });
    },
    rescanStorage() {
      this.clearStorageTimer();
      if (this.storage) this.storage = { ...this.storage, ready: false, scanning: true };
      this.fetchStorage(true);
    },
    onStorageChanged() {
      // Backend already updated its cached scan on delete; just refresh
      // (non-force) so the UI reflects the change without a full rescan.
      this.fetchStorage(false);
    },
    fetchSystem() {
      this.panelLoading = true;
      this.fetch("api/system")
        .then((response) => {
          this.system = response;
          this.panelError = null;
        })
        .catch((e) => {
          this.panelError = `Could not load system info (${e?.message || e})`;
        })
        .finally(() => {
          this.panelLoading = false;
        });
    },
    formatBytes(bytes) {
      const value = Number(bytes) || 0;
      const units = ["B", "KB", "MB", "GB", "TB"];
      let index = 0;
      let size = value;
      while (size >= 1024 && index < units.length - 1) {
        size /= 1024;
        index += 1;
      }
      return `${size.toFixed(size >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
    },
    formatUptime(seconds) {
      if (seconds == null) return "--";
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      if (days > 0) return `${days}d ${hours}h ${minutes}m`;
      if (hours > 0) return `${hours}h ${minutes}m`;
      return `${minutes}m`;
    },
  },
};
</script>

<style scoped lang="scss">
// Homer caps every card at 85px; a 4-metric grid needs its natural height.
:deep(.card-content) {
  height: auto;
}
:deep(.media-content) {
  // Without this the flex item refuses to shrink and the nowrap subtitle
  // inflates the card content to ~414px inside a ~360px card, pushing the
  // Storage block and the meters outside the card.
  min-width: 0;
  overflow: visible;
}

// Keep the card subtitle readable in every palette (it was inheriting the
// low-contrast subtitle color in dark mode).
.sysstats-sub {
  color: var(--text, #222);
  opacity: 0.9;
}

.sysstats-detail {
  opacity: 0.85;
}

.sysstats-label {
  opacity: 0.8;
}

// A real wrapper (not display:contents): the card has to be a grid/flex item
// of the dashboard layout, and that only works if this box exists.
.sysstats-wrap {
  min-width: 0;
}

// The card is clickable now that Generic renders a div for url-less cards.
:deep(.card) {
  cursor: pointer;
}

.sysstats-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sysstats-state {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.sysstats-sub {
  margin-bottom: 2px;
}

.sysstats-error {
  margin-top: 6px;
}

// Modz dashboard look: small metric blocks with a gradient headline,
// uppercase label and a thin glowing meter bar.
.sysstats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 12px;
  margin-top: 10px;
}

.sysstats-metric {
  min-width: 0;
  cursor: pointer;
}

.sysstats-metric:focus-visible {
  outline: 2px solid var(--highlight-secondary);
  outline-offset: 3px;
}

.sysstats-value {
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  // Follows the active palette instead of a hardcoded gradient, so the
  // numbers stay readable in light mode and in any theme color set.
  color: var(--text-title);
}

.sysstats-label {
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  opacity: 0.65;
  margin-top: 2px;
}

.sysstats-detail {
  font-size: 0.72rem;
  opacity: 0.65;
  margin-top: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
}

.sysstats-meter {
  margin-top: 8px;
  height: 6px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(127, 127, 127, 0.25);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25);
}

.sysstats-meter > div {
  height: 100%;
  border-radius: inherit;
  // Palette accent (olive in both modes) instead of a fixed blue/violet.
  background: var(--highlight-secondary);
  box-shadow: 0 0 10px -2px var(--highlight-secondary);
  transition: width 0.7s ease;
}

// Status dot with the modz glow (ping ring only when motion is allowed).
.sysstats-dot {
  position: relative;
  width: 9px;
  height: 9px;
  flex: 0 0 9px;
  border-radius: 50%;
  display: inline-block;

  &.is-on {
    background: #3ecf8e;
    box-shadow: 0 0 8px rgba(62, 207, 142, 0.5);
  }

  &.is-off {
    background: #ef5d6a;
  }

  &.is-pending {
    background: #f59e0b;
  }

  &.is-on::after {
    content: "";
    position: absolute;
    inset: -3px;
    border-radius: 50%;
    border: 1px solid currentColor;
    color: #3ecf8e;
    opacity: 0.6;
    animation: sysstats-ping 1.9s ease-out infinite;
  }
}

@keyframes sysstats-ping {
  from {
    transform: scale(0.7);
    opacity: 0.7;
  }
  to {
    transform: scale(2.1);
    opacity: 0;
  }
}

// ---------------------------------------------------------------------------
// Admin drill-down
// ---------------------------------------------------------------------------
.sysstats-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.62);
}

.sysstats-panel {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: min(1000px, 100%);
  max-width: 100%;
  max-height: min(84vh, 820px);
  overflow: hidden;
  color: var(--text, #222);
  background: var(--card-background, #fff);
  border-radius: 12px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.55);
  outline: none;
}

// Make sure values in the system grid stand out against the card background.
.sysstats-system-grid strong {
  color: var(--text-title, #222);
}

.sysstats-system-grid span {
  color: var(--text, #222);
  opacity: 0.75;
}

.sysstats-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  padding: 10px 14px;
  color: var(--text-header, #fff);
  background: var(--highlight-secondary, #636b2f);
  border-bottom: 1px solid rgba(127, 127, 127, 0.25);
}

.sysstats-panel-head .sysstats-tabs button {
  color: var(--text-header, #fff);
}

.sysstats-panel-head .sysstats-panel-actions .is-ghost {
  color: var(--text-header, #fff);
}

.sysstats-tabs {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
}

.sysstats-tabs button,
.sysstats-sort button {
  padding: 5px 12px;
  color: var(--text, #222);
  font-size: 0.76rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  background: transparent;
  border: 0;
  border-radius: 999px;
  cursor: pointer;

  &.active {
    color: #fff;
    background: var(--highlight-secondary, #636b2f);
  }

  &:hover:not(.active) {
    background: rgba(127, 127, 127, 0.18);
  }
}

.sysstats-panel-actions {
  display: flex;
  gap: 2px;
}

.sysstats-panel-actions .is-ghost {
  width: 30px;
  height: 30px;
  padding: 0;
  color: var(--text, #222);
  font-size: 1rem;
  line-height: 1;
  background: transparent;
  border: 0;
  border-radius: 6px;
  cursor: pointer;

  &:hover {
    background: rgba(127, 127, 127, 0.18);
  }

  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
}

.sysstats-panel-body {
  padding: 14px 16px 18px;
  overflow-x: hidden;
  overflow-y: auto;
}

.sysstats-panel-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 10px;
  margin-bottom: 10px;
  font-size: 0.75rem;
  opacity: 0.75;

  > span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
}

.sysstats-rescan {
  flex: 0 0 auto;
  padding: 4px 10px;
  color: var(--text, #222);
  font-size: 0.7rem;
  font-weight: 600;
  background: transparent;
  border: 1px solid rgba(127, 127, 127, 0.4);
  border-radius: 999px;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: rgba(127, 127, 127, 0.18);
  }

  &:disabled {
    opacity: 0.45;
    cursor: default;
  }
}

.sysstats-muted,
.sysstats-scanning {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 4px;
  font-size: 0.85rem;
  opacity: 0.75;
  overflow-wrap: anywhere;
}

.sysstats-spinner {
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
  border: 2px solid rgba(127, 127, 127, 0.35);
  border-top-color: var(--highlight-secondary, #636b2f);
  border-radius: 50%;
  animation: sysstats-spin 0.8s linear infinite;
}

@keyframes sysstats-spin {
  to {
    transform: rotate(360deg);
  }
}

.sysstats-panel-error {
  padding: 12px;
  color: #ff8a94;
  font-size: 0.82rem;
  overflow-wrap: anywhere;
}

.sysstats-table-wrap {
  width: 100%;
  max-width: 100%;
  overflow: auto;
}

.sysstats-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 0.76rem;
  font-variant-numeric: tabular-nums;

  th,
  td {
    padding: 6px 8px;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    border-bottom: 1px solid rgba(127, 127, 127, 0.18);
  }

  th:nth-child(1),
  td:nth-child(1) {
    width: 64px;
  }

  th:nth-child(2),
  td:nth-child(2) {
    width: 84px;
  }

  th:nth-child(3),
  td:nth-child(3),
  th:nth-child(4),
  td:nth-child(4) {
    width: 62px;
  }

  th:nth-child(5),
  td:nth-child(5) {
    width: 82px;
  }

  th {
    position: sticky;
    top: 0;
    z-index: 1;
    font-size: 0.66rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    opacity: 0.75;
    background: var(--card-background, #fff);
  }

  tbody tr:hover {
    background: rgba(127, 127, 127, 0.1);
  }

  .cmd {
    max-width: none;
  }
}

.sysstats-storage-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
  gap: 20px;

  > div {
    min-width: 0;
  }

  h3,
  .sysstats-panel-body h3 {
    margin: 4px 0 8px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    opacity: 0.65;
  }
}

.sysstats-list {
  margin: 0;
  padding: 0;
  list-style: none;
  max-height: 46vh;
  overflow: auto;

  li {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 5px 2px;
    min-width: 0;
    font-size: 0.76rem;
    border-bottom: 1px solid rgba(127, 127, 127, 0.14);
  }

  .path {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }

  .path em {
    font-style: normal;
    opacity: 0.55;
  }

  .size {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 55%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    opacity: 0.75;
  }

  &.compact {
    max-height: 26vh;
  }
}

.sysstats-system-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(190px, 100%), 1fr));
  gap: 8px 18px;
  margin-bottom: 16px;

  div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    min-width: 0;
    padding: 6px 0;
    font-size: 0.78rem;
    border-bottom: 1px solid rgba(127, 127, 127, 0.14);
  }

  span {
    flex: 0 0 auto;
    opacity: 0.6;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  strong {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
    text-align: right;
  }
}

h3 {
  margin: 14px 0 8px;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  opacity: 0.65;

  small {
    font-size: 0.7rem;
    opacity: 0.7;
  }

  &.is-danger {
    color: #ff8a94;
    opacity: 1;
  }
}

@media (max-width: 560px) {
  .sysstats-panel-head {
    align-items: flex-start;
  }

  .sysstats-table {
    th:nth-child(2),
    td:nth-child(2),
    th:nth-child(5),
    td:nth-child(5) {
      display: none;
    }

    th:nth-child(1),
    td:nth-child(1) {
      width: 54px;
    }

    th:nth-child(3),
    td:nth-child(3),
    th:nth-child(4),
    td:nth-child(4) {
      width: 54px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .sysstats-dot.is-on::after,
  .sysstats-meter > div,
  .sysstats-spinner {
    animation: none;
    transition: none;
  }
}
</style>
