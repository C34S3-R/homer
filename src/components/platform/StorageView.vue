<template>
  <div class="nx-page">
    <div v-if="error" class="nx-warning">
      <i class="fas fa-triangle-exclamation" aria-hidden="true"></i>
      {{ error }}
    </div>

    <section class="nx-panel">
      <header class="nx-panel-head">
        <div>
          <strong>Disk capacity</strong>
          <span>Root filesystem · updated {{ updatedLabel }}</span>
        </div>
        <button type="button" class="nx-btn nx-btn-ghost" :disabled="loading" @click="rescan">
          <i class="fas fa-rotate-right"></i> {{ loading ? "Scanning…" : "Rescan" }}
        </button>
      </header>
      <div class="nx-storage-main" v-if="data">
        <div class="nx-storage-bar">
          <span :style="{ width: `${data.disk.percent}%` }"></span>
        </div>
        <div class="nx-health-facts">
          <div><span>Total</span><strong>{{ data.disk.total_gb }} GB</strong></div>
          <div><span>Used</span><strong>{{ data.disk.used_gb }} GB</strong></div>
          <div><span>Available</span><strong>{{ data.disk.free_gb }} GB</strong></div>
          <div><span>Usage</span><strong>{{ data.disk.percent }}%</strong></div>
        </div>
      </div>
    </section>

    <section class="nx-summary-grid" v-if="data">
      <button
        v-for="cat in categories"
        :key="cat.key"
        type="button"
        class="nx-stat nx-stat-card is-clickable"
        :class="{ active: activeCategory === cat.key }"
        @click="selectCategory(cat.key)"
      >
        <span>{{ cat.label }}</span>
        <strong>{{ formatBytes(cat.bytes) }}</strong>
        <small>{{ cat.hint }}</small>
      </button>
    </section>

    <section class="nx-panel" v-if="data">
      <header class="nx-panel-head">
        <div>
          <strong>Storage breakdown</strong>
          <span>Click a row to see what is stored there</span>
        </div>
      </header>
      <div class="nx-storage-rows">
        <button
          v-for="cat in categories"
          :key="`row-${cat.key}`"
          type="button"
          class="nx-core-row is-clickable"
          :class="{ active: activeCategory === cat.key }"
          @click="selectCategory(cat.key)"
        >
          <span>{{ cat.label }}</span>
          <div class="nx-progress">
            <span :style="{ width: `${percentOf(cat.bytes, maxCategory)}%` }"></span>
          </div>
          <strong>{{ formatBytes(cat.bytes) }}</strong>
        </button>
        <div class="nx-core-row">
          <span>System and other files</span>
          <div class="nx-progress">
            <span :style="{ width: `${percentOf(data.other_bytes, maxCategory)}%` }"></span>
          </div>
          <strong>{{ formatBytes(data.other_bytes) }}</strong>
        </div>
      </div>
      <p class="nx-muted">
        Monitored storage total: {{ formatBytes(data.data_total) }} · Other disk usage: {{ data.other_gb }} GB. Files are never deleted automatically.
      </p>
    </section>

    <section class="nx-panel" v-if="data && activeCategory">
      <header class="nx-panel-head">
        <div>
          <strong>{{ detail ? detail.title : categoryLabel(activeCategory) }}</strong>
          <span>{{ detail ? detail.note : "Loading…" }}<template v-if="detail"> · {{ formatBytes(detail.total) }}</template></span>
        </div>
      </header>
      <p v-if="detailError" class="nx-form-error">{{ detailError }}</p>
      <div v-else-if="detail && detail.items.length" class="nx-table-wrap">
        <table class="nx-table">
          <thead><tr><th>Name</th><th>Details</th><th>Size</th><th>Modified</th><th class="nx-right">Open</th></tr></thead>
          <tbody>
            <tr v-for="item in detail.items" :key="`${item.name}-${item.subtitle}`">
              <td><strong>{{ item.name }}</strong></td>
              <td class="nx-ellipsis">{{ item.subtitle || "—" }}</td>
              <td>{{ formatBytes(item.size) }}</td>
              <td>{{ item.modified ? formatTime(item.modified) : "—" }}</td>
              <td class="nx-right">
                <a v-if="item.url" :href="item.url" target="_blank" rel="noreferrer" class="nx-mini-btn" title="Open">
                  <i class="fas fa-arrow-up-right-from-square"></i>
                </a>
                <span v-else class="nx-muted">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else-if="detail" class="nx-empty">
        <span class="nx-empty-icon"><i class="fas fa-folder-open" aria-hidden="true"></i></span>
        <strong>Nothing stored here yet</strong>
        <span>Items added to this category will appear here.</span>
      </div>
    </section>

    <section class="nx-panel">
      <header class="nx-panel-head">
        <div>
          <strong>Additional storage devices</strong>
          <span>External drives and mounted volumes are detected automatically. Press Rescan after you plug in a drive.</span>
        </div>
        <button type="button" class="nx-btn nx-btn-ghost" :disabled="loading" @click="rescan">
          <i class="fas fa-rotate-right"></i> Rescan
        </button>
      </header>
      <div v-if="data && data.devices.length" class="nx-table-wrap">
        <table class="nx-table">
          <thead><tr><th>Device</th><th>Mount point</th><th>Used</th><th>Capacity</th><th>Free</th><th>Status</th></tr></thead>
          <tbody>
            <tr v-for="dev in data.devices" :key="dev.device + dev.path">
              <td>
                <strong>{{ dev.label }}</strong>
                <small class="nx-muted"> {{ dev.device }}<template v-if="dev.fstype"> · {{ dev.fstype }}</template></small>
              </td>
              <td class="nx-ellipsis">{{ dev.mounted ? dev.path : "Not mounted" }}</td>
              <td>{{ dev.used_bytes != null ? formatBytes(dev.used_bytes) : "—" }}</td>
              <td>{{ dev.capacity_bytes ? formatBytes(dev.capacity_bytes) : "—" }}</td>
              <td>{{ dev.free_bytes != null ? formatBytes(dev.free_bytes) : "—" }}</td>
              <td>
                <span class="nx-badge" :class="dev.mounted ? 'nx-badge-ok' : 'nx-badge-muted'">
                  {{ dev.mounted ? "Mounted" : dev.removable ? "Removable" : "Detected" }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="nx-muted">No external drives detected. Connect a drive, then press Rescan.</p>
    </section>
  </div>
</template>

<script>
import { apiGet, formatBytes, formatTime } from "../../utils/platform.js";

export default {
  name: "StorageView",
  data() {
    return {
      data: null,
      error: null,
      loading: false,
      activeCategory: "files",
      detail: null,
      detailError: null,
      timer: null,
    };
  },
  computed: {
    categories() {
      if (!this.data) return [];
      const c = this.data.categories;
      return [
        { key: "files", label: "Personal files", bytes: c.files, hint: "Desktop, Documents, Downloads and more" },
        { key: "media", label: "Media backups", bytes: c.media, hint: `${formatBytes(c.photos)} photos · ${formatBytes(c.videos)} videos` },
        { key: "projects", label: "Projects", bytes: c.projects, hint: "Platform project source trees" },
        { key: "hosting", label: "Hosted applications", bytes: c.hosting, hint: "Deployed site snapshots" },
        { key: "backups", label: "Backups", bytes: c.backups, hint: "Platform export archives" },
      ];
    },
    maxCategory() {
      return Math.max(1, ...this.categories.map((c) => c.bytes || 0), this.data?.other_bytes || 0);
    },
    updatedLabel() {
      return this.data && this.data.updated ? formatTime(this.data.updated) : "—";
    },
  },
  mounted() {
    this.load();
    this.timer = setInterval(() => {
      if (!document.hidden) this.load();
    }, 60000);
  },
  beforeUnmount() {
    clearInterval(this.timer);
  },
  methods: {
    formatBytes,
    formatTime,
    categoryLabel(key) {
      const found = this.categories.find((c) => c.key === key);
      return found ? found.label : "Details";
    },
    async load(force = false) {
      this.loading = true;
      try {
        this.data = await apiGet(`api/storage/overview${force ? "?force=1" : ""}`);
        this.error = null;
      } catch (error) {
        this.error = error?.message || String(error);
      } finally {
        this.loading = false;
      }
      if (this.data && this.activeCategory) this.loadCategory(this.activeCategory);
    },
    async loadCategory(name) {
      this.detailError = null;
      try {
        this.detail = await apiGet(`api/storage/category?name=${encodeURIComponent(name)}`);
      } catch (error) {
        this.detailError = error?.message || String(error);
        this.detail = null;
      }
    },
    selectCategory(name) {
      this.activeCategory = name;
      this.loadCategory(name);
    },
    async rescan() {
      await this.load(true);
    },
    percentOf(value, max) {
      return Math.round((Number(value || 0) / max) * 100);
    },
  },
};
</script>
