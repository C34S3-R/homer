<template>
  <div class="nx-page">
    <section class="nx-panel">
      <header class="nx-panel-head">
        <div>
          <strong>Activity Logs</strong>
          <span>Uploads, downloads, projects, deployments, backups and configuration changes</span>
        </div>
        <button type="button" class="nx-btn nx-btn-ghost" :disabled="loading" @click="load">
          <i class="fas fa-rotate-right"></i> Refresh
        </button>
      </header>

      <div class="nx-filebar">
        <label class="nx-inline-search">
          <i class="fas fa-magnifying-glass" aria-hidden="true"></i>
          <input v-model="query" type="search" placeholder="Search activity…" @input="debouncedLoad" />
        </label>
        <select v-model="kind" class="nx-select" @change="load" aria-label="Filter by type">
          <option value="">All types</option>
          <option v-for="k in kinds" :key="k" :value="k">{{ k }}</option>
        </select>
      </div>

      <p v-if="error" class="nx-form-error">{{ error }}</p>

      <ul class="nx-history-list nx-activity-list" v-if="items.length">
        <li v-for="entry in items" :key="entry.id">
          <span>
            <span class="nx-badge nx-badge-muted">{{ entry.kind }}</span>
            {{ entry.message }}
          </span>
          <small>{{ formatTime(entry.ts) }}</small>
        </li>
      </ul>
      <div v-else class="nx-empty">
        <span class="nx-empty-icon"><i class="fas fa-clipboard-list" aria-hidden="true"></i></span>
        <strong>No activity recorded</strong>
        <span>Actions in Homer will appear here.</span>
      </div>
    </section>
  </div>
</template>

<script>
import { apiGet, formatTime } from "../../utils/platform.js";

export default {
  name: "ActivityView",
  data() {
    return {
      items: [],
      kinds: [],
      query: "",
      kind: "",
      loading: false,
      error: null,
      timer: null,
      searchTimer: null,
    };
  },
  mounted() {
    this.load();
    this.timer = setInterval(() => {
      if (!document.hidden) this.load();
    }, 15000);
  },
  beforeUnmount() {
    clearInterval(this.timer);
  },
  methods: {
    formatTime,
    async load() {
      this.loading = true;
      try {
        const params = new URLSearchParams({ limit: "200" });
        if (this.query.trim()) params.set("q", this.query.trim());
        if (this.kind) params.set("kind", this.kind);
        const data = await apiGet(`api/activity?${params.toString()}`);
        this.items = data.items || [];
        this.kinds = data.kinds || [];
        this.error = null;
      } catch (error) {
        this.error = error?.message || String(error);
      } finally {
        this.loading = false;
      }
    },
    debouncedLoad() {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(this.load, 300);
    },
  },
};
</script>
