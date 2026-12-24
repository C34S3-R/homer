<template>
  <div class="nx-page">
    <div v-if="error" class="nx-warning">
      <i class="fas fa-triangle-exclamation" aria-hidden="true"></i>
      {{ error }}
    </div>

    <section class="nx-panel">
      <header class="nx-panel-head">
        <div>
          <strong>Personal files</strong>
          <span>{{ formatBytes(usage.bytes || 0) }} stored · {{ rootLabel }}</span>
        </div>
        <div class="nx-toolbar">
          <button type="button" class="nx-btn" @click="pickFiles('file')">
            <i class="fas fa-upload" aria-hidden="true"></i> Upload files
          </button>
          <button type="button" class="nx-btn nx-btn-ghost" @click="pickFiles('folder')">
            <i class="fas fa-folder-tree" aria-hidden="true"></i> Upload folder
          </button>
          <button type="button" class="nx-btn nx-btn-ghost" @click="openMkdir">
            <i class="fas fa-folder-plus" aria-hidden="true"></i> New folder
          </button>
        </div>
      </header>

      <input
        ref="fileInput"
        class="nx-hidden-input"
        type="file"
        multiple
        @change="onFilesPicked"
      />
      <input
        ref="folderInput"
        class="nx-hidden-input"
        type="file"
        multiple
        webkitdirectory
        @change="onFilesPicked"
      />

      <div class="nx-filebar">
        <nav class="nx-crumbs" aria-label="Breadcrumb">
          <template v-for="(crumb, index) in breadcrumbs" :key="crumb.path">
            <button type="button" class="nx-crumb" @click="openFolder(crumb.path)">
              {{ crumb.name }}
            </button>
            <span v-if="index < breadcrumbs.length - 1" class="nx-crumb-sep">/</span>
          </template>
        </nav>
        <label class="nx-inline-search">
          <i class="fas fa-magnifying-glass" aria-hidden="true"></i>
          <input
            v-model="query"
            type="search"
            placeholder="Search files…"
            @keyup.enter="runSearch"
            @input="onSearchInput"
          />
        </label>
        <select v-model="sortBy" class="nx-select" aria-label="Sort files">
          <option value="default">Default</option>
          <option value="name">Name</option>
          <option value="size">Size</option>
          <option value="type">Type</option>
          <option value="date">Date</option>
        </select>
        <button
          type="button"
          class="nx-icon-btn"
          :title="viewMode === 'grid' ? 'Switch to list view' : 'Switch to grid view'"
          @click="toggleView"
        >
          <i class="fas" :class="viewMode === 'grid' ? 'fa-list' : 'fa-table-cells-large'"></i>
        </button>
      </div>

      <div
        class="nx-dropzone"
        :class="{ dragging }"
        @dragover.prevent="dragging = true"
        @dragleave.prevent="dragging = false"
        @drop.prevent="onDrop"
      >
        <span><i class="fas fa-cloud-arrow-up" aria-hidden="true"></i> Drop files or folders here to upload</span>
      </div>

      <div v-if="uploads.length" class="nx-uploads">
        <div v-for="up in uploads" :key="up.id" class="nx-upload-row">
          <span class="nx-ellipsis">{{ up.name }}</span>
          <div class="nx-progress"><span :style="{ width: `${up.progress}%` }"></span></div>
          <strong>{{ up.error ? "Failed" : up.progress >= 100 ? "Done" : `${up.progress}%` }}</strong>
        </div>
      </div>

      <div v-if="viewMode === 'list'" class="nx-table-wrap">
        <table class="nx-table nx-files-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Size</th>
              <th>Modified</th>
              <th class="nx-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in sortedEntries" :key="item.path">
              <td>
                <button type="button" class="nx-file-name" @click="openItem(item)">
                  <i :class="iconFor(item)" aria-hidden="true"></i>
                  <span class="nx-ellipsis">{{ item.name }}</span>
                </button>
              </td>
              <td>{{ item.is_dir ? "—" : formatBytes(item.size) }}</td>
              <td>{{ formatTime(item.modified) }}</td>
              <td class="nx-right nx-row-actions">
                <button type="button" class="nx-mini-btn" title="Download" v-if="!item.is_dir" @click="download(item)">
                  <i class="fas fa-download"></i>
                </button>
                <button type="button" class="nx-mini-btn" title="Preview" v-if="canPreview(item)" @click="preview(item)">
                  <i class="fas fa-eye"></i>
                </button>
                <button type="button" class="nx-mini-btn" title="Rename" @click="openRename(item)">
                  <i class="fas fa-pen"></i>
                </button>
                <button type="button" class="nx-mini-btn" title="Move or copy" @click="openMove(item)">
                  <i class="fas fa-arrows-up-down-left-right"></i>
                </button>
                <button type="button" class="nx-mini-btn is-danger" title="Delete" @click="askDelete(item)">
                  <i class="fas fa-trash"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="nx-file-grid">
        <article v-for="item in sortedEntries" :key="item.path" class="nx-file-card">
          <button type="button" class="nx-file-card-main" @click="openItem(item)">
            <i :class="iconFor(item)" aria-hidden="true"></i>
            <span class="nx-ellipsis">{{ item.name }}</span>
            <small>{{ item.is_dir ? "Folder" : formatBytes(item.size) }}</small>
          </button>
          <div class="nx-file-card-actions">
            <button type="button" class="nx-mini-btn" title="Rename" @click="openRename(item)"><i class="fas fa-pen"></i></button>
            <button type="button" class="nx-mini-btn" title="Move or copy" @click="openMove(item)"><i class="fas fa-arrows-up-down-left-right"></i></button>
            <button type="button" class="nx-mini-btn is-danger" title="Delete" @click="askDelete(item)"><i class="fas fa-trash"></i></button>
          </div>
        </article>
      </div>

      <div v-if="!loading && !sortedEntries.length" class="nx-empty">
        <span class="nx-empty-icon"><i class="fas fa-folder-open" aria-hidden="true"></i></span>
        <strong>{{ query ? "No files match your search" : "This folder is empty" }}</strong>
        <span>{{ query ? "Try a different search term." : "Upload files or create a folder to get started." }}</span>
      </div>
    </section>

    <!-- New folder / rename modal -->
    <div v-if="nameModal" class="nx-modal" @click.self="nameModal = null">
      <section class="nx-modal-card">
        <header class="nx-modal-head">
          <div><strong>{{ nameModal.mode === "mkdir" ? "New folder" : "Rename" }}</strong><span>{{ nameModal.path || "Files" }}</span></div>
          <button type="button" class="nx-icon-btn" @click="nameModal = null"><i class="fas fa-xmark"></i></button>
        </header>
        <form class="nx-form" @submit.prevent="submitName">
          <label>Name<input v-model="nameModal.value" class="nx-input" autofocus /></label>
          <p v-if="nameModal.error" class="nx-form-error">{{ nameModal.error }}</p>
          <div class="nx-form-actions">
            <button type="submit" class="nx-btn">Save</button>
            <button type="button" class="nx-btn nx-btn-ghost" @click="nameModal = null">Cancel</button>
          </div>
        </form>
      </section>
    </div>

    <!-- Move/copy modal -->
    <div v-if="moveModal" class="nx-modal" @click.self="moveModal = null">
      <section class="nx-modal-card">
        <header class="nx-modal-head">
          <div><strong>Move or copy</strong><span>{{ moveModal.item.name }}</span></div>
          <button type="button" class="nx-icon-btn" @click="moveModal = null"><i class="fas fa-xmark"></i></button>
        </header>
        <form class="nx-form" @submit.prevent="submitMove">
          <label>Destination folder (relative to Files)<input v-model="moveModal.dest" class="nx-input" placeholder="e.g. docs/archive" /></label>
          <p v-if="moveModal.error" class="nx-form-error">{{ moveModal.error }}</p>
          <div class="nx-form-actions">
            <button type="submit" class="nx-btn" :disabled="moveModal.busy">Move</button>
            <button type="button" class="nx-btn nx-btn-ghost" :disabled="moveModal.busy" @click="submitMove(true)">Copy</button>
            <button type="button" class="nx-btn nx-btn-ghost" @click="moveModal = null">Cancel</button>
          </div>
        </form>
      </section>
    </div>

    <!-- Confirm delete -->
    <div v-if="deleteTarget" class="nx-modal" @click.self="deleteTarget = null">
      <section class="nx-modal-card">
        <header class="nx-modal-head">
          <div><strong>Delete {{ deleteTarget.name }}?</strong><span>This cannot be undone.</span></div>
          <button type="button" class="nx-icon-btn" @click="deleteTarget = null"><i class="fas fa-xmark"></i></button>
        </header>
        <p class="nx-muted" v-if="deleteTarget.is_dir">The folder and everything inside it will be deleted.</p>
        <div class="nx-form-actions">
          <button type="button" class="nx-btn nx-btn-danger" @click="confirmDelete">Delete</button>
          <button type="button" class="nx-btn nx-btn-ghost" @click="deleteTarget = null">Cancel</button>
        </div>
        <p v-if="deleteError" class="nx-form-error">{{ deleteError }}</p>
      </section>
    </div>

    <!-- Preview modal -->
    <div v-if="previewItem" class="nx-modal" @click.self="previewItem = null">
      <section class="nx-modal-card nx-preview-card">
        <header class="nx-modal-head">
          <div><strong>{{ previewItem.name }}</strong><span>{{ formatBytes(previewItem.size) }}</span></div>
          <div class="nx-toolbar">
            <button type="button" class="nx-btn nx-btn-ghost" @click="download(previewItem)"><i class="fas fa-download"></i> Download</button>
            <button type="button" class="nx-icon-btn" @click="previewItem = null"><i class="fas fa-xmark"></i></button>
          </div>
        </header>
        <img
          v-if="previewKind === 'image'"
          :src="`api/files/preview?path=${encodeURIComponent(previewItem.path)}`"
          :alt="previewItem.name"
          class="nx-preview-media"
        />
        <pre v-else-if="previewKind === 'text'" class="nx-preview-text">{{ previewText }}</pre>
        <iframe
          v-else-if="previewKind === 'pdf'"
          :src="`api/files/preview?path=${encodeURIComponent(previewItem.path)}`"
          class="nx-preview-frame"
        ></iframe>
        <p v-else class="nx-muted">Preview is not supported for this file type. Download it to open it.</p>
      </section>
    </div>
  </div>
</template>

<script>
import { apiGet, apiPost, uploadFile, formatBytes, formatTime } from "../../utils/platform.js";

const STANDARD_DIRS = ["Desktop", "Documents", "Downloads", "Pictures", "Music", "Videos", "Public", "Templates"];
const IMAGE_EXT = ["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg", "avif"];
const TEXT_EXT = ["txt", "md", "json", "js", "ts", "py", "html", "css", "scss", "yml", "yaml", "xml", "csv", "log", "sh", "ini", "conf", "c", "cpp", "java", "kt", "vue"];

export default {
  name: "FileManagerView",
  data() {
    return {
      path: "",
      entries: [],
      breadcrumbs: [{ name: "Home", path: "" }],
      usage: {},
      loading: false,
      error: null,
      query: "",
      searchResults: null,
      sortBy: "default",
      viewMode: "list",
      dragging: false,
      uploads: [],
      nameModal: null,
      moveModal: null,
      deleteTarget: null,
      deleteError: "",
      previewItem: null,
      previewText: "",
      rootLabel: "/home/admin",
    };
  },
  computed: {
    sortedEntries() {
      const list = [...(this.searchResults || this.entries)];
      const key = this.sortBy;
      const rank = (item) => {
        if (!item.is_dir) return 2;
        if (this.path === "" && STANDARD_DIRS.includes(item.name)) return 0;
        return 1;
      };
      const order = (item) =>
        rank(item) === 0 ? STANDARD_DIRS.indexOf(item.name) : item.name.toLowerCase();
      list.sort((a, b) => {
        if (key === "default") {
          if (rank(a) !== rank(b)) return rank(a) - rank(b);
          if (rank(a) === 0) return STANDARD_DIRS.indexOf(a.name) - STANDARD_DIRS.indexOf(b.name);
          if (a.is_dir !== b.is_dir) return a.is_dir ? -1 : 1;
          return String(order(a)).localeCompare(String(order(b)), undefined, { numeric: true, sensitivity: "base" });
        }
        if (a.is_dir !== b.is_dir) return a.is_dir ? -1 : 1;
        if (key === "size") return (b.size || 0) - (a.size || 0);
        if (key === "type") return (a.ext || "").localeCompare(b.ext || "") || a.name.localeCompare(b.name);
        if (key === "date") return (b.modified || 0) - (a.modified || 0);
        return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
      });
      return list;
    },
    previewKind() {
      if (!this.previewItem) return "";
      const ext = (this.previewItem.ext || "").toLowerCase();
      if (IMAGE_EXT.includes(ext)) return "image";
      if (ext === "pdf") return "pdf";
      if (TEXT_EXT.includes(ext)) return "text";
      return "";
    },
  },
  mounted() {
    this.openFolder("");
  },
  methods: {
    formatBytes,
    formatTime,
    iconFor(item) {
      if (item.is_dir) return "fas fa-folder";
      const ext = (item.ext || "").toLowerCase();
      if (IMAGE_EXT.includes(ext)) return "fas fa-file-image";
      if (["mp4", "mkv", "webm", "mov", "avi"].includes(ext)) return "fas fa-file-video";
      if (["mp3", "wav", "ogg", "flac"].includes(ext)) return "fas fa-file-audio";
      if (["zip", "tar", "gz", "7z", "rar"].includes(ext)) return "fas fa-file-zipper";
      if (["pdf"].includes(ext)) return "fas fa-file-pdf";
      if (TEXT_EXT.includes(ext)) return "fas fa-file-lines";
      return "fas fa-file";
    },
    async openFolder(path) {
      this.loading = true;
      this.error = null;
      this.query = "";
      this.searchResults = null;
      try {
        const data = await apiGet(`api/files?path=${encodeURIComponent(path || "")}`);
        this.path = data.path || "";
        this.entries = data.entries || [];
        this.breadcrumbs = data.breadcrumbs || [{ name: "Files", path: "" }];
        this.usage = data.usage || {};
        if (this.usage.root) {
          const parts = this.usage.root.split("/").filter(Boolean);
          this.rootLabel = `/.../${parts.slice(-2).join("/")}`;
        }
      } catch (error) {
        this.error = error?.message || String(error);
      } finally {
        this.loading = false;
      }
    },
    openItem(item) {
      if (item.is_dir) this.openFolder(item.path);
      else if (this.canPreview(item)) this.preview(item);
      else this.download(item);
    },
    canPreview(item) {
      const ext = (item.ext || "").toLowerCase();
      return IMAGE_EXT.includes(ext) || TEXT_EXT.includes(ext) || ext === "pdf";
    },
    download(item) {
      window.open(`api/files/download?path=${encodeURIComponent(item.path)}`, "_blank");
    },
    async preview(item) {
      this.previewItem = item;
      this.previewText = "";
      const ext = (item.ext || "").toLowerCase();
      if (TEXT_EXT.includes(ext)) {
        try {
          const response = await fetch(`api/files/preview?path=${encodeURIComponent(item.path)}`, { cache: "no-store" });
          const text = await response.text();
          this.previewText = text.length > 200000 ? `${text.slice(0, 200000)}\n… truncated` : text;
        } catch {
          this.previewText = "Could not load this file.";
        }
      }
    },
    toggleView() {
      this.viewMode = this.viewMode === "list" ? "grid" : "list";
    },
    pickFiles(kind) {
      if (kind === "folder") this.$refs.folderInput.click();
      else this.$refs.fileInput.click();
    },
    onFilesPicked(event) {
      const files = Array.from(event.target.files || []);
      event.target.value = "";
      this.uploadFiles(files);
    },
    onDrop(event) {
      this.dragging = false;
      const files = Array.from((event.dataTransfer && event.dataTransfer.files) || []);
      if (files.length) this.uploadFiles(files);
    },
    async uploadFiles(files) {
      for (const file of files) {
        const rel = file.webkitRelativePath || file.name;
        const segments = rel.split("/").filter(Boolean);
        const baseDir = [this.path, ...segments.slice(0, -1)].filter(Boolean).join("/");
        const name = segments[segments.length - 1];
        const id = `${Date.now()}-${Math.random()}`;
        const entry = { id, name: rel, progress: 0, error: false };
        this.uploads.unshift(entry);
        try {
          await uploadFile(
            `api/files/upload?path=${encodeURIComponent(baseDir)}&name=${encodeURIComponent(name)}`,
            file,
            (pct) => {
              const found = this.uploads.find((u) => u.id === id);
              if (found) found.progress = pct;
            },
          );
        } catch {
          const found = this.uploads.find((u) => u.id === id);
          if (found) found.error = true;
        }
      }
      this.openFolder(this.path);
    },
    openMkdir() {
      this.nameModal = { mode: "mkdir", path: this.path, value: "", error: "" };
    },
    openRename(item) {
      this.nameModal = { mode: "rename", path: this.path, item, value: item.name, error: "" };
    },
    async submitName() {
      if (!this.nameModal) return;
      const modal = this.nameModal;
      if (!modal.value.trim()) {
        modal.error = "Enter a name.";
        return;
      }
      try {
        if (modal.mode === "mkdir") {
          await apiPost("api/files/mkdir", { path: modal.path, name: modal.value.trim() });
        } else {
          await apiPost("api/files/rename", { path: modal.item.path, name: modal.value.trim() });
        }
        this.nameModal = null;
        this.openFolder(this.path);
      } catch (error) {
        modal.error = error?.message || String(error);
      }
    },
    openMove(item) {
      this.moveModal = { item, dest: this.path, busy: false, error: "" };
    },
    async submitMove(copy = false) {
      if (!this.moveModal) return;
      const modal = this.moveModal;
      modal.busy = true;
      modal.error = "";
      try {
        await apiPost(copy ? "api/files/copy" : "api/files/move", {
          path: modal.item.path,
          dest: modal.dest.trim(),
        });
        this.moveModal = null;
        this.openFolder(this.path);
      } catch (error) {
        modal.error = error?.message || String(error);
      } finally {
        modal.busy = false;
      }
    },
    askDelete(item) {
      this.deleteTarget = item;
      this.deleteError = "";
    },
    async confirmDelete() {
      if (!this.deleteTarget) return;
      try {
        await apiPost("api/files/delete", { path: this.deleteTarget.path });
        this.deleteTarget = null;
        this.openFolder(this.path);
      } catch (error) {
        this.deleteError = error?.message || String(error);
      }
    },
    onSearchInput() {
      clearTimeout(this.searchTimer);
      if (!this.query.trim()) {
        this.searchResults = null;
        return;
      }
      this.searchTimer = setTimeout(this.runSearch, 300);
    },
    async runSearch() {
      const q = this.query.trim();
      if (!q) {
        this.searchResults = null;
        return;
      }
      try {
        const data = await apiGet(`api/files/search?q=${encodeURIComponent(q)}`);
        this.searchResults = data.items || [];
      } catch (error) {
        this.error = error?.message || String(error);
      }
    },
  },
};
</script>
