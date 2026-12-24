<template>
  <div class="nx-page">
    <div class="nx-warning" v-if="error">
      <i class="fas fa-triangle-exclamation" aria-hidden="true"></i>
      {{ error }}
    </div>

    <section class="nx-panel">
      <header class="nx-panel-head">
        <div>
          <strong>Performance history</strong>
          <span>Live host samples · refreshed every 5 seconds</span>
        </div>
        <div class="nx-tabs nx-range-tabs">
          <button
            v-for="r in ranges"
            :key="r.id"
            type="button"
            class="nx-tab"
            :class="{ active: range === r.id }"
            @click="setRange(r.id)"
          >
            {{ r.label }}
          </button>
        </div>
      </header>
      <div class="nx-charts-grid">
        <div class="nx-chart-card">
          <div class="nx-chart-head">
            <strong>CPU utilization</strong>
            <span>{{ cpuPercent == null ? "Unavailable" : `${cpuPercent}%` }}</span>
          </div>
          <LineChart :series="cpuSeries" color="#6366f1" :y-max="100" legend />
        </div>
        <div class="nx-chart-card">
          <div class="nx-chart-head">
            <strong>Memory utilization</strong>
            <span>{{ memory ? `${memory.percent}%` : "Unavailable" }}</span>
          </div>
          <LineChart :series="memSeries" color="#22d3ee" :y-max="100" legend />
        </div>
      </div>
    </section>

    <div class="nx-two-col">
      <section class="nx-panel">
        <header class="nx-panel-head">
          <div>
            <strong>CPU</strong>
            <span>{{ cpu ? cpu.model : "Waiting for data" }}</span>
          </div>
        </header>

        <div class="nx-stat-grid" v-if="cpu">
          <div class="nx-stat">
            <span>Utilization</span>
            <strong>{{ cpuPercent == null ? "—" : `${cpuPercent}%` }}</strong>
            <div class="nx-progress"><span :style="{ width: `${cpuPercent || 0}%` }"></span></div>
          </div>
          <div class="nx-stat">
            <span>Temperature</span>
            <strong>{{ cpu.temperature_c != null ? `${cpu.temperature_c}°C` : "Unavailable" }}</strong>
            <small v-if="cpu.temperature_c != null">Host sensor</small>
            <small v-else>No sensor exposed by this host</small>
          </div>
          <div class="nx-stat">
            <span>Frequency</span>
            <strong>{{ cpu.freq.current_mhz != null ? `${cpu.freq.current_mhz} MHz` : "Unavailable" }}</strong>
            <small v-if="cpu.freq.max_mhz">Range {{ cpu.freq.min_mhz || "?" }}–{{ cpu.freq.max_mhz }} MHz</small>
          </div>
          <div class="nx-stat">
            <span>Load average</span>
            <strong>{{ cpu.load.length ? cpu.load.join(" · ") : "Unavailable" }}</strong>
            <small>1 / 5 / 15 min</small>
          </div>
        </div>

        <div v-if="cpu" class="nx-cores">
          <div v-for="core in cpu.cores" :key="core.name" class="nx-core-row">
            <span>{{ core.name }}</span>
            <div class="nx-progress"><span :style="{ width: `${core.percent}%` }"></span></div>
            <strong>{{ Math.round(core.percent) }}%</strong>
          </div>
        </div>

        <div class="nx-panel-sub" v-if="cpu">
          <p><span>Processor</span><strong>{{ cpu.model }}</strong></p>
          <p><span>Cores / threads</span><strong>{{ cpu.core_count }} / {{ cpu.threads }}</strong></p>
        </div>
      </section>

      <section class="nx-panel">
        <header class="nx-panel-head">
          <div>
            <strong>Memory</strong>
            <span>{{ memory ? `${memory.total_gb} GB physical` : "Waiting for data" }}</span>
          </div>
        </header>

        <div class="nx-stat-grid" v-if="memory">
          <div class="nx-stat">
            <span>Used</span>
            <strong>{{ memory.used_gb }} GB</strong>
            <div class="nx-progress"><span :style="{ width: `${memory.percent}%` }"></span></div>
          </div>
          <div class="nx-stat">
            <span>Available</span>
            <strong>{{ memory.available_gb }} GB</strong>
            <small>{{ memory.free_gb }} GB completely free</small>
          </div>
          <div class="nx-stat">
            <span>Cached</span>
            <strong>{{ memory.cached_gb }} GB</strong>
            <small>Reclaimable page cache</small>
          </div>
          <div class="nx-stat">
            <span>Swap</span>
            <strong>{{ memory.swap_total_gb ? `${memory.swap_used_gb} / ${memory.swap_total_gb} GB` : "No swap" }}</strong>
            <div class="nx-progress" v-if="memory.swap_total_gb">
              <span :style="{ width: `${memory.swap_percent}%` }"></span>
            </div>
          </div>
        </div>

        <div class="nx-panel-sub" v-if="memory">
          <p><span>Total</span><strong>{{ memory.total_gb }} GB</strong></p>
          <p><span>Swap utilization</span><strong>{{ memory.swap_percent }}%</strong></p>
        </div>

        <h3 class="nx-subhead">Top memory processes</h3>
        <div class="nx-table-wrap" v-if="memory && memory.processes && memory.processes.length">
          <table class="nx-table">
            <thead>
              <tr><th>PID</th><th>User</th><th>Mem</th><th>RSS</th><th>CPU</th><th>Command</th></tr>
            </thead>
            <tbody>
              <tr v-for="p in memory.processes" :key="`${p.pid}-${p.command}`">
                <td>{{ p.pid }}</td>
                <td>{{ p.user }}</td>
                <td>{{ p.mem }}%</td>
                <td>{{ p.rss_mb }} MB</td>
                <td>{{ p.cpu }}%</td>
                <td class="nx-ellipsis" :title="p.command">{{ p.command }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="nx-muted">Process data unavailable.</p>
      </section>
    </div>
  </div>
</template>

<script>
import { apiGet } from "../../utils/platform.js";
import LineChart from "./LineChart.vue";

export default {
  name: "PerformanceView",
  components: { LineChart },
  data() {
    return {
      data: null,
      history: { points: [] },
      range: "1h",
      ranges: [
        { id: "5m", label: "5 min" },
        { id: "1h", label: "1 hour" },
        { id: "24h", label: "24 hours" },
        { id: "7d", label: "7 days" },
      ],
      error: null,
      liveTimer: null,
      historyTimer: null,
    };
  },
  computed: {
    cpu() {
      return this.data ? this.data.cpu : null;
    },
    memory() {
      return this.data ? this.data.memory : null;
    },
    cpuPercent() {
      return this.cpu ? this.cpu.percent : null;
    },
    cpuSeries() {
      return this.seriesFor("cpu", "CPU", "#6366f1");
    },
    memSeries() {
      return this.seriesFor("mem", "RAM", "#22d3ee");
    },
  },
  mounted() {
    this.fetchLive();
    this.fetchHistory();
    this.liveTimer = setInterval(() => {
      if (!document.hidden) this.fetchLive();
    }, 5000);
    this.historyTimer = setInterval(() => {
      if (!document.hidden) this.fetchHistory();
    }, 30000);
  },
  beforeUnmount() {
    clearInterval(this.liveTimer);
    clearInterval(this.historyTimer);
  },
  methods: {
    async fetchLive() {
      try {
        this.data = await apiGet("api/performance");
        this.error = null;
      } catch (error) {
        this.error = error?.message || String(error);
      }
    },
    async fetchHistory() {
      try {
        this.history = await apiGet(`api/performance/history?range=${this.range}`);
      } catch {
        // Keep the previous chart when history fails.
      }
    },
    setRange(range) {
      this.range = range;
      this.fetchHistory();
    },
    seriesFor(key, name, color) {
      const points = (this.history.points || [])
        .filter((p) => p[key] != null)
        .map((p) => ({ t: p.ts, v: p[key] }));
      return [{ name, color, points }];
    },
  },
};
</script>
