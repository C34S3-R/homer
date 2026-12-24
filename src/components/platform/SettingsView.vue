<template>
  <div class="nx-page">
    <div v-if="error" class="nx-warning">
      <i class="fas fa-triangle-exclamation" aria-hidden="true"></i>
      {{ error }}
    </div>

    <section class="nx-panel">
      <header class="nx-panel-head">
        <div>
          <strong>Data & backup</strong>
          <span>Persistent data is stored outside the application source</span>
        </div>
        <a class="nx-btn" href="api/backup" download>
          <i class="fas fa-file-arrow-down" aria-hidden="true"></i> Export backup
        </a>
      </header>
      <div class="nx-panel-sub" v-if="info">
        <p><span>Data directory</span><strong>{{ info.data_dir }}</strong></p>
        <p><span>Database</span><strong>{{ info.db_path }}</strong></p>
        <p><span>Data size</span><strong>{{ formatBytes(info.data_bytes) }}</strong></p>
        <p><span>Disk free</span><strong>{{ info.disk_free_gb }} GB</strong></p>
      </div>
      <p class="nx-muted">
        Export creates a ZIP archive with the database, settings and Homer config.
        Uploaded files, media, projects and deployments stay in the data directory and are not deleted by the export.
      </p>
    </section>

    <section class="nx-panel" v-if="info">
      <header class="nx-panel-head">
        <div>
          <strong>Storage folders</strong>
          <span>Fixed locations inside the data directory. Change HOMER_DATA_DIR in the service unit to move them.</span>
        </div>
      </header>
      <div class="nx-panel-sub">
        <p><span>Personal files</span><strong>{{ info.upload_root }}</strong></p>
        <p><span>Media backup</span><strong>{{ info.media_root }}</strong></p>
        <p><span>Projects</span><strong>{{ info.projects_root }}</strong></p>
        <p><span>Hosted apps</span><strong>{{ info.hosting_root }}</strong></p>
      </div>
    </section>

    <section class="nx-panel" v-if="info">
      <header class="nx-panel-head">
        <div>
          <strong>Monitoring limits</strong>
          <span>Chosen to keep the 2-core / 6 GB host light</span>
        </div>
      </header>
      <div class="nx-setting-row">
        <div><strong>Metric sampling</strong><span>CPU, RAM and load are sampled into SQLite.</span></div>
        <span class="nx-badge nx-badge-muted">every {{ info.thresholds.metrics_interval_seconds }} s</span>
      </div>
      <div class="nx-setting-row">
        <div><strong>Metric retention</strong><span>Older samples are pruned automatically.</span></div>
        <span class="nx-badge nx-badge-muted">{{ info.thresholds.metrics_retention_days }} days</span>
      </div>
      <div class="nx-setting-row">
        <div><strong>Service status cache</strong><span>Shared between all browser tabs.</span></div>
        <span class="nx-badge nx-badge-muted">{{ info.thresholds.status_cache_seconds }} s</span>
      </div>
      <div class="nx-setting-row">
        <div><strong>Storage rescan</strong><span>Folder sizes are cached and refreshed in the background.</span></div>
        <span class="nx-badge nx-badge-muted">{{ info.thresholds.storage_rescan_seconds }} s</span>
      </div>
    </section>

    <section class="nx-panel">
      <header class="nx-panel-head">
        <div>
          <strong>Dashboard preferences</strong>
          <span>Saved in this browser</span>
        </div>
      </header>
      <div class="nx-setting-row">
        <div><strong>Compact cards</strong><span>Use shorter service cards with less empty space.</span></div>
        <button
          type="button"
          class="nx-toggle"
          :class="{ active: settings.compact }"
          :aria-pressed="settings.compact"
          @click="toggleCompact"
        >
          <span></span>
        </button>
      </div>
      <div class="nx-setting-row">
        <div><strong>Favorites</strong><span>{{ favorites.length }} service{{ favorites.length === 1 ? '' : 's' }} saved in this browser.</span></div>
        <button type="button" class="nx-btn nx-btn-ghost" :disabled="!favorites.length" @click="$emit('clear-favorites')">Clear</button>
      </div>
    </section>

    <section class="nx-panel" v-if="info">
      <header class="nx-panel-head">
        <div><strong>Backup & restore</strong><span>Manual steps</span></div>
      </header>
      <ul class="nx-help-list">
        <li><strong>Backup:</strong> use Export backup above, or copy {{ info.data_dir }} to another disk.</li>
        <li><strong>Restore:</strong> stop <code>homepage-stats</code>, put the old <code>homer.db</code> back into the data directory, then start the service.</li>
        <li><strong>Rollback:</strong> hosted apps keep every deployment snapshot, so use Rollback in Web Hosting to return to an older version.</li>
      </ul>
    </section>
  </div>
</template>

<script>
import { apiGet, formatBytes } from "../../utils/platform.js";

export default {
  name: "SettingsView",
  props: {
    settings: { type: Object, default: () => ({ compact: false }) },
    favorites: { type: Array, default: () => [] },
  },
  emits: ["toggle-compact", "clear-favorites"],
  data() {
    return { info: null, error: null };
  },
  mounted() {
    this.load();
  },
  methods: {
    formatBytes,
    async load() {
      try {
        this.info = await apiGet("api/settings");
        this.error = null;
      } catch (error) {
        this.error = error?.message || String(error);
      }
    },
    toggleCompact() {
      this.$emit("toggle-compact");
    },
  },
};
</script>
