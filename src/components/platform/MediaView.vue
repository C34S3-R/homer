<template>
  <div class="nx-page">
    <div v-if="error" class="nx-warning">
      <i class="fas fa-triangle-exclamation" aria-hidden="true"></i>
      {{ error }}
    </div>

    <section class="nx-summary-grid">
      <article class="nx-stat nx-stat-card">
        <span>Photos</span>
        <strong>{{ summary.photos.count }}</strong>
        <small>{{ formatBytes(summary.photos.bytes) }}</small>
      </article>
      <article class="nx-stat nx-stat-card">
        <span>Videos</span>
        <strong>{{ summary.videos.count }}</strong>
        <small>{{ formatBytes(summary.videos.bytes) }}</small>
      </article>
      <article class="nx-stat nx-stat-card">
        <span>Total backup</span>
        <strong>{{ formatBytes(summary.total_bytes) }}</strong>
        <small>{{ summary.total_count }} original files</small>
      </article>
      <article class="nx-stat nx-stat-card">
        <span>Duplicate files</span>
        <strong>{{ summary.duplicates.length }}</strong>
        <small>{{ formatBytes(summary.duplicate_wasted) }} extra copies</small>
      </article>
    </section>

    <section class="nx-panel">
      <header class="nx-panel-head">
        <div>
          <strong>Media Backup</strong>
          <span>Original files are kept unchanged. Uploads never overwrite existing backups.</span>
        </div>
        <div class="nx-toolbar">
          <button type="button" class="nx-btn" @click="pickFiles('photo')">
            <i class="fas fa-image" aria-hidden="true"></i> Upload photos
          </button>
          <button type="button" class="nx-btn nx-btn-ghost" @click="pickFiles('video')">
            <i class="fas fa-video" aria-hidden="true"></i> Upload videos
          </button>
          <button type="button" class="nx-btn nx-btn-ghost" @click="albumModal = true">
            <i class="fas fa-folder-plus" aria-hidden="true"></i> New album
          </button>
        </div>
      </header>

      <input ref="mediaInput" class="nx-hidden-input" type="file" multiple :accept="acceptForUpload" @change="onFilesPicked" />

      <div class="nx-filebar">
        <div class="nx-tabs">
          <button type="button" class="nx-tab" :class="{ active: kind === 'photo' }" @click="setKind('photo')">Photos</button>
          <button type="button" class="nx-tab" :class="{ active: kind === 'video' }" @click="setKind('video')">Videos</button>
        </div>
        <select v-model="album" class="nx-select" @change="loadItems" aria-label="Album">
          <option value="">All albums</option>
          <option value="__root__">Unsorted</option>
          <option v-for="a in albumsForKind" :key="`${a.kind}-${a.album}`" :value="a.album">{{ a.album }} ({{ a.count }})</option>
        </select>
        <label class="nx-inline-search">
          <i class="fas fa-magnifying-glass" aria-hidden="true"></i>
          <input v-model="query" type="search" placeholder="Search media…" @input="debouncedLoad" />
        </label>
        <select v-model="sort" class="nx-select" @change="loadItems" aria-label="Sort">
          <option value="date">Newest first</option>
          <option value="date_asc">Oldest first</option>
          <option value="name">Name</option>
          <option value="size">Largest first</option>
        </select>
      </div>

      <div class="nx-upload-target">
        <label>
          Upload to album
          <input v-model="uploadAlbum" class="nx-input" list="album-options" placeholder="Leave empty for Unsorted" />
          <datalist id="album-options">
            <option v-for="a in albumsForKind" :key="a.album" :value="a.album"></option>
          </datalist>
        </label>
      </div>

      <div v-if="uploads.length" class="nx-uploads">
        <div v-for="up in uploads" :key="up.id" class="nx-upload-row">
          <span class="nx-ellipsis">{{ up.name }}</span>
          <div class="nx-progress"><span :style="{ width: `${up.progress}%` }"></span></div>
          <strong>{{ up.error ? "Failed" : up.progress >= 100 ? "Done" : `${up.progress}%` }}</strong>
        </div>
      </div>

      <div v-if="items.length" class="nx-gallery">
        <button
          v-for="item in items"
          :key="item.path"
          type="button"
          class="nx-gallery-item"
          :title="item.name"
          @click="openViewer(item)"
        >
          <div class="nx-gallery-thumb" v-if="!failedThumbs[item.path]">
            <img :src="`api/media/thumb?path=${encodeURIComponent(item.path)}`" :alt="item.name" loading="lazy" @error="markThumbFailed(item.path)" />
            <span v-if="item.kind === 'video'" class="nx-play-badge"><i class="fas fa-play"></i></span>
          </div>
          <div class="nx-gallery-thumb nx-thumb-fallback" v-else>
            <i :class="item.kind === 'video' ? 'fas fa-film' : 'fas fa-image'"></i>
          </div>
          <div class="nx-gallery-meta">
            <span class="nx-ellipsis">{{ item.name }}</span>
            <small>{{ formatBytes(item.size) }}</small>
          </div>
        </button>
      </div>
      <div v-else class="nx-empty">
        <span class="nx-empty-icon"><i class="fas fa-photo-film" aria-hidden="true"></i></span>
        <strong>No {{ kind === 'photo' ? 'photos' : 'videos' }} yet</strong>
        <span>Upload media to start your backup library.</span>
      </div>
    </section>

    <div class="nx-two-col">
      <section class="nx-panel">
        <header class="nx-panel-head">
          <div><strong>Duplicate files</strong><span>Detected by file content hash</span></div>
        </header>
        <div v-if="summary.duplicates.length" class="nx-table-wrap">
          <table class="nx-table">
            <thead><tr><th>Sample name</th><th>Copies</th><th>Total size</th><th>Wasted</th></tr></thead>
            <tbody>
              <tr v-for="dup in summary.duplicates" :key="dup.sha256">
                <td class="nx-ellipsis">{{ dup.sample }}</td>
                <td>{{ dup.count }}</td>
                <td>{{ formatBytes(dup.bytes) }}</td>
                <td>{{ formatBytes(dup.wasted) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="nx-muted">No duplicate files found.</p>
      </section>

      <section class="nx-panel">
        <header class="nx-panel-head">
          <div><strong>Backup history</strong><span>Recent manual uploads</span></div>
        </header>
        <ul class="nx-history-list" v-if="summary.recent && summary.recent.length">
          <li v-for="(entry, index) in summary.recent" :key="index">
            <span>{{ entry.message }}</span>
            <small>{{ formatTime(entry.time) }}</small>
          </li>
        </ul>
        <p v-else class="nx-muted">No backup uploads yet.</p>
      </section>
    </div>

    <!-- Lightbox -->
    <div v-if="viewer" class="nx-modal nx-lightbox" @click.self="viewer = null">
      <section class="nx-lightbox-card">
        <header class="nx-modal-head">
          <div>
            <strong>{{ viewer.name }}</strong>
            <span>{{ viewer.album || "Unsorted" }} · {{ formatBytes(viewer.size) }} · {{ formatDate(viewer.created) }}</span>
          </div>
          <div class="nx-toolbar">
            <a class="nx-btn nx-btn-ghost" :href="`api/media/download?path=${encodeURIComponent(viewer.path)}`" download>
              <i class="fas fa-download"></i> Original
            </a>
            <button type="button" class="nx-icon-btn" @click="viewer = null"><i class="fas fa-xmark"></i></button>
          </div>
        </header>
        <div class="nx-lightbox-body">
          <img v-if="viewer.kind === 'photo'" :src="`api/media/file?path=${encodeURIComponent(viewer.path)}`" :alt="viewer.name" />
          <video v-else-if="viewer.playable" :src="`api/media/file?path=${encodeURIComponent(viewer.path)}`" controls playsinline></video>
          <div v-else class="nx-empty">
            <span class="nx-empty-icon"><i class="fas fa-file-video"></i></span>
            <strong>Browser playback not supported for this format</strong>
            <span>Download the original file to play it.</span>
          </div>
        </div>
      </section>
    </div>

    <!-- New album -->
    <div v-if="albumModal" class="nx-modal" @click.self="albumModal = false">
      <section class="nx-modal-card">
        <header class="nx-modal-head">
          <div><strong>New album</strong><span>Creates a folder for {{ kind === 'photo' ? 'photos' : 'videos' }}</span></div>
          <button type="button" class="nx-icon-btn" @click="albumModal = false"><i class="fas fa-xmark"></i></button>
        </header>
        <form class="nx-form" @submit.prevent="createAlbum">
          <label>Album name<input v-model="albumName" class="nx-input" placeholder="e.g. Holidays 2026" /></label>
          <p v-if="albumError" class="nx-form-error">{{ albumError }}</p>
          <div class="nx-form-actions">
            <button type="submit" class="nx-btn">Create</button>
            <button type="button" class="nx-btn nx-btn-ghost" @click="albumModal = false">Cancel</button>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>

<script>
import { apiGet, apiPost, uploadFile, formatBytes, formatTime, formatDate } from "../../utils/platform.js";

export default {
  name: "MediaView",
  data() {
    return {
      kind: "photo",
      album: "",
      query: "",
      sort: "date",
      items: [],
      albums: [],
      summary: { photos: { count: 0, bytes: 0 }, videos: { count: 0, bytes: 0 }, total_count: 0, total_bytes: 0, albums: [], duplicates: [], duplicate_wasted: 0, recent: [] },
      uploads: [],
      uploadAlbum: "",
      uploadKindForPicker: "photo",
      albumModal: false,
      albumName: "",
      albumError: "",
      viewer: null,
      failedThumbs: {},
      error: null,
      searchTimer: null,
    };
  },
  computed: {
    albumsForKind() {
      return (this.albums || []).filter((a) => a.kind === this.kind && a.album);
    },
    acceptForUpload() {
      return this.uploadKindForPicker === "video" ? "video/*" : "image/*";
    },
  },
  mounted() {
    this.loadAll();
  },
  methods: {
    formatBytes,
    formatTime,
    formatDate,
    async loadAll() {
      await Promise.all([this.loadItems(), this.loadSummary()]);
    },
    async loadItems() {
      try {
        const params = new URLSearchParams({ kind: this.kind, sort: this.sort });
        if (this.album) params.set("album", this.album);
        if (this.query.trim()) params.set("q", this.query.trim());
        const data = await apiGet(`api/media?${params.toString()}`);
        this.items = data.items || [];
        this.error = null;
      } catch (error) {
        this.error = error?.message || String(error);
      }
    },
    async loadSummary() {
      try {
        const data = await apiGet("api/media/summary");
        this.summary = data;
        this.albums = data.albums || [];
      } catch {
        // keep previous summary
      }
    },
    setKind(kind) {
      this.kind = kind;
      this.album = "";
      this.loadItems();
    },
    debouncedLoad() {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(this.loadItems, 300);
    },
    pickFiles(kind) {
      this.uploadKindForPicker = kind;
      this.$nextTick(() => this.$refs.mediaInput.click());
    },
    async onFilesPicked(event) {
      const files = Array.from(event.target.files || []);
      event.target.value = "";
      if (!files.length) return;
      const album = this.uploadAlbum.trim();
      this.kind = this.uploadKindForPicker;
      for (const file of files) {
        const id = `${Date.now()}-${Math.random()}`;
        const entry = { id, name: file.name, progress: 0, error: false };
        this.uploads.unshift(entry);
        const params = new URLSearchParams({ kind: this.uploadKindForPicker, name: file.name });
        if (album) params.set("album", album);
        try {
          await uploadFile(`api/media/upload?${params.toString()}`, file, (pct) => {
            const found = this.uploads.find((u) => u.id === id);
            if (found) found.progress = pct;
          });
        } catch {
          const found = this.uploads.find((u) => u.id === id);
          if (found) found.error = true;
        }
      }
      await this.loadAll();
    },
    async createAlbum() {
      const name = this.albumName.trim();
      if (!name) {
        this.albumError = "Enter an album name.";
        return;
      }
      try {
        await apiPost("api/media/album", { name, kind: this.kind === "video" ? "video" : "photo" });
        this.albumName = "";
        this.albumError = "";
        this.albumModal = false;
        await this.loadSummary();
      } catch (error) {
        this.albumError = error?.message || String(error);
      }
    },
    openViewer(item) {
      this.viewer = item;
    },
    markThumbFailed(path) {
      this.failedThumbs = { ...this.failedThumbs, [path]: true };
    },
  },
};
</script>
