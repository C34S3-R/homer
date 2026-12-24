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
        <button type="button" class="nx-btn nx-btn-ghost" :disabled="loading" @click="load(true)">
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
      <article v-for="cat in categories" :key="cat.key" class="nx-stat nx-stat-card">
        <span>{{ cat.label }}</span>
        <strong>{{ formatBytes(cat.bytes) }}</strong>
        <small>{{ cat.hint }}</small>
      </article>
    </section>

    <section class="nx-panel" v-if="data">
      <header class="nx-panel-head">
        <div>
          <strong>Storage breakdown</strong>
          <span>Data folder: {{ data.data_dir }}</span>
        </div>
      </header>
      <div class="nx-storage-rows">
        <div v-for="cat in categories" :key="`row-${cat.key}`" class="nx-core-row">
          <span>{{ cat.label }}</span>
          <div class="nx-progress">
            <span :style="{ width: `${percentOf(cat.bytes, maxCategory)}%` }"></span>
          </div>
          <strong>{{ formatBytes(cat.bytes) }}</strong>
        </div>
      </div>
      <p class="nx-muted">Data folder total: {{ formatBytes(data.data_total) }} · Other disk usage: {{ data.other_gb }} GB. Files are never deleted automatically.</p>
    </section>

    <section class="nx-panel">
      <header class="nx-panel-head">
        <div>
          <strong>Additional storage locations</strong>
          <span>Add other drives or folders to monitor them here</span>
        </div>
      </header>
      <form class="nx-inline-form" @submit.prevent="addLocation">
        <input v-model="newLocation.label" class="nx-input" placeholder="Label (e.g. External drive)" />
        <input v-model="newLocation.path" class="nx-input" placeholder="/mnt/drive or /media/..." />
        <button type="submit" class="nx-btn" :disabled="adding"><i class="fas fa-plus"></i> Add path</button>
      </form>
      <p v-if="locationError" class="nx-form-error">{{ locationError }}</p>
      <div v-if="data && data.locations.length" class="nx-table-wrap">
        <table class="nx-table">
          <thead><tr><th>Label</th><th>Path</th><th>Used</th><th>Capacity</th><th>Free</th><th class="nx-right">Action</th></tr></thead>
          <tbody>
            <tr v-for="loc in data.locations" :key="loc.path">
              <td>{{ loc.label }}</td>
              <td class="nx-ellipsis">{{ loc.path }}</td>
              <td>{{ loc.exists ? formatBytes(loc.bytes) : "Missing" }}</td>
              <td>{{ loc.capacity_bytes ? formatBytes(loc.capacity_bytes) : "—" }}</td>
              <td>{{ loc.free_bytes != null ? formatBytes(loc.free_bytes) : "—" }}</td>
              <td class="nx-right">
                <button type="button" class="nx-mini-btn is-danger" title="Remove" @click="removeLocation(loc.path)"><i class="fas fa-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="nx-muted">No additional locations configured. The default data folder is always monitored.</p>
    </section>
  </div>
</template>

<script>
import { apiGet, apiPost, formatBytes, formatTime } from "../../utils/platform.js";

export default {
  name: "StorageView",
  data() {
    return {
      data: null,
      error: null,
      loading: false,
      adding: false,
      locationError: "",
      newLocation: { label: "", path: "" },
      timer: null,
    };
  },
  computed: {
    categories() {
      if (!this.data) return [];
      const c = this.data.categories;
      return [
        { key: "files", label: "Personal files", bytes: c.files, hint: "File manager storage" },
        { key: "media", label: "Media backups", bytes: c.media, hint: `${formatBytes(c.photos)} photos · ${formatBytes(c.videos)} videos` },
        { key: "projects", label: "Projects", bytes: c.projects, hint: "Project source trees" },
        { key: "hosting", label: "Hosted applications", bytes: c.hosting, hint: "Deployed site snapshots" },
        { key: "backups", label: "Backups", bytes: c.backups, hint: "Platform export archives" },
      ];
    },
    maxCategory() {
      return Math.max(1, ...this.categories.map((c) => c.bytes || 0));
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
    },
    percentOf(value, max) {
      return Math.round((Number(value || 0) / max) * 100);
    },
    async addLocation() {
      this.locationError = "";
      if (!this.newLocation.path.trim()) {
        this.locationError = "Enter a folder path.";
        return;
      }
      this.adding = true;
      try {
        await apiPost("api/storage/locations", {
          label: this.newLocation.label.trim(),
          path: this.newLocation.path.trim(),
        });
        this.newLocation = { label: "", path: "" };
        await this.load(true);
      } catch (error) {
        this.locationError = error?.message || String(error);
      } finally {
        this.adding = false;
      }
    },
    async removeLocation(path) {
      try {
        await apiPost("api/storage/locations", { remove: true, path });
        await this.load(true);
      } catch (error) {
        this.locationError = error?.message || String(error);
      }
    },
  },
};
</script>
