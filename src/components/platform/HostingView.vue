<template>
  <div class="nx-page">
    <div v-if="error" class="nx-warning">
      <i class="fas fa-triangle-exclamation" aria-hidden="true"></i>
      {{ error }}
    </div>

    <section class="nx-panel" v-if="currentSites.length">
      <header class="nx-panel-head">
        <div>
          <strong>Currently hosted on this machine</strong>
          <span>{{ currentSites.length }} site{{ currentSites.length === 1 ? '' : 's' }} and app{{ currentSites.length === 1 ? '' : 's' }} already served by this host</span>
        </div>
      </header>
      <div class="nx-hosting-sites">
        <a v-for="site in currentSites" :key="site.url" class="nx-site-card" :href="site.url" target="_blank" rel="noreferrer">
          <strong><i :class="site.icon || 'fas fa-globe'" aria-hidden="true"></i> {{ site.name }}</strong>
          <span>{{ site.subtitle || site.url }}</span>
          <span>{{ site.url }}</span>
        </a>
      </div>
    </section>

    <section class="nx-panel">
      <header class="nx-panel-head">
        <div>
          <strong>Web Hosting</strong>
          <span>Static sites · local-only by default · {{ apps.length }} hosted app{{ apps.length === 1 ? '' : 's' }}</span>
        </div>
        <button type="button" class="nx-btn" @click="openCreate"><i class="fas fa-plus" aria-hidden="true"></i> New site</button>
      </header>

      <div v-if="apps.length" class="nx-hosting-list">
        <article v-for="app in apps" :key="app.id" class="nx-hosting-card">
          <header class="nx-hosting-head">
            <div>
              <strong>{{ app.name }}</strong>
              <span>{{ app.description || "Static website" }}<template v-if="app.project"> · project: {{ app.project.name }}</template></span>
            </div>
            <span class="nx-badge" :class="app.running ? 'nx-badge-ok' : 'nx-badge-muted'">
              {{ app.running ? "Running" : "Stopped" }}
            </span>
          </header>

          <div class="nx-panel-sub">
            <p><span>URL</span><strong><a :href="app.url" target="_blank" rel="noreferrer">{{ app.url }}</a></strong></p>
            <p><span>Bind</span><strong>{{ app.bind === "0.0.0.0" ? "LAN (all interfaces)" : "Local only (127.0.0.1)" }}</strong></p>
            <p><span>Port</span><strong>{{ app.port }}</strong></p>
            <p><span>Current deployment</span><strong>{{ app.current ? `#${app.current.id} · ${formatTime(app.current.created)}` : "Not deployed" }}</strong></p>
            <p><span>Source size</span><strong>{{ formatBytes(app.source_bytes) }}</strong></p>
          </div>

          <div class="nx-toolbar">
            <button v-if="!app.running" type="button" class="nx-btn" :disabled="busyId === app.id" @click="action(app, 'start')"><i class="fas fa-play"></i> Start</button>
            <button v-else type="button" class="nx-btn nx-btn-ghost" :disabled="busyId === app.id" @click="action(app, 'stop')"><i class="fas fa-stop"></i> Stop</button>
            <button type="button" class="nx-btn nx-btn-ghost" :disabled="busyId === app.id" @click="action(app, 'restart')"><i class="fas fa-rotate-right"></i> Restart</button>
            <button type="button" class="nx-btn nx-btn-ghost" :disabled="busyId === app.id" @click="action(app, 'redeploy', { sync_project: Boolean(app.project) })"><i class="fas fa-rocket"></i> Redeploy</button>
            <button type="button" class="nx-btn nx-btn-ghost" @click="pickFiles(app)"><i class="fas fa-upload"></i> Upload files</button>
            <button type="button" class="nx-btn nx-btn-ghost" @click="openEnv(app)"><i class="fas fa-key"></i> Environment</button>
            <button type="button" class="nx-btn nx-btn-ghost" @click="openLogs(app)"><i class="fas fa-terminal"></i> Logs</button>
            <button type="button" class="nx-btn nx-btn-ghost" @click="openEdit(app)"><i class="fas fa-sliders"></i> Settings</button>
            <button type="button" class="nx-btn nx-btn-danger" @click="deleteTarget = app"><i class="fas fa-trash"></i> Delete</button>
          </div>

          <p v-if="appMessage && messageAppId === app.id" class="nx-muted">{{ appMessage }}</p>

          <details class="nx-deploy-details" v-if="app.deployments && app.deployments.length">
            <summary>Deployments ({{ app.deployments.length }})</summary>
            <div class="nx-table-wrap">
              <table class="nx-table">
                <thead><tr><th>#</th><th>Created</th><th>Note</th><th class="nx-right">Action</th></tr></thead>
                <tbody>
                  <tr v-for="dep in app.deployments" :key="dep.id">
                    <td>{{ dep.id }} <span v-if="app.current && app.current.id === dep.id" class="nx-badge nx-badge-ok">current</span></td>
                    <td>{{ formatTime(dep.created) }}</td>
                    <td>{{ dep.note || "—" }}</td>
                    <td class="nx-right">
                      <button
                        v-if="!app.current || app.current.id !== dep.id"
                        type="button"
                        class="nx-mini-btn"
                        title="Roll back to this deployment"
                        :disabled="busyId === app.id"
                        @click="rollback(app, dep)"
                      >
                        <i class="fas fa-clock-rotate-left"></i> Rollback
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </details>
        </article>
      </div>
      <div v-else class="nx-empty">
        <span class="nx-empty-icon"><i class="fas fa-globe" aria-hidden="true"></i></span>
        <strong>No hosted sites yet</strong>
        <span>Host a static website from a project or upload files. Apps stay on 127.0.0.1 unless you choose LAN.</span>
        <button type="button" class="nx-btn" @click="openCreate">New site</button>
      </div>
    </section>

    <input ref="fileInput" class="nx-hidden-input" type="file" multiple @change="onFilesPicked" />

    <!-- Create modal -->
    <div v-if="createOpen" class="nx-modal" @click.self="createOpen = false">
      <section class="nx-modal-card nx-modal-wide">
        <header class="nx-modal-head">
          <div><strong>New hosted site</strong><span>Static website hosting · runtime support can be added later</span></div>
          <button type="button" class="nx-icon-btn" @click="createOpen = false"><i class="fas fa-xmark"></i></button>
        </header>
        <form class="nx-form nx-form-grid" @submit.prevent="createSite">
          <label>Site name<input v-model="create.name" class="nx-input" required /></label>
          <label>Source project
            <select v-model="create.project_id" class="nx-select">
              <option value="">— Upload files later —</option>
              <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </label>
          <label>Port (empty = auto)
            <input v-model="create.port" class="nx-input" type="number" min="1024" max="65535" placeholder="auto" />
          </label>
          <label>Access
            <select v-model="create.bind" class="nx-select">
              <option value="127.0.0.1">Local only (127.0.0.1)</option>
              <option value="0.0.0.0">LAN (all interfaces)</option>
            </select>
          </label>
          <label class="nx-span-2">Description<input v-model="create.description" class="nx-input" /></label>
          <p class="nx-muted nx-span-2">Files upload into the app's staging source. Use Redeploy to publish a snapshot. Old deployments are kept for rollback.</p>
          <p v-if="create.error" class="nx-form-error nx-span-2">{{ create.error }}</p>
          <div class="nx-form-actions nx-span-2">
            <button type="submit" class="nx-btn" :disabled="create.busy">{{ create.busy ? "Working…" : "Create site" }}</button>
            <button type="button" class="nx-btn nx-btn-ghost" @click="createOpen = false">Cancel</button>
          </div>
        </form>
      </section>
    </div>

    <!-- Env modal -->
    <div v-if="envApp" class="nx-modal" @click.self="envApp = null">
      <section class="nx-modal-card nx-modal-wide">
        <header class="nx-modal-head">
          <div><strong>Environment · {{ envApp.name }}</strong><span>Stored in a private file (mode 600). Values stay on this server.</span></div>
          <button type="button" class="nx-icon-btn" @click="envApp = null"><i class="fas fa-xmark"></i></button>
        </header>
        <form class="nx-form" @submit.prevent="saveEnv">
          <div v-for="(row, index) in envRows" :key="index" class="nx-env-row">
            <input v-model="row.key" class="nx-input" placeholder="NAME" />
            <input v-model="row.value" class="nx-input" placeholder="value" />
            <button type="button" class="nx-mini-btn is-danger" title="Remove" @click="envRows.splice(index, 1)"><i class="fas fa-trash"></i></button>
          </div>
          <button type="button" class="nx-btn nx-btn-ghost" @click="envRows.push({ key: '', value: '' })"><i class="fas fa-plus"></i> Add variable</button>
          <p v-if="envError" class="nx-form-error">{{ envError }}</p>
          <div class="nx-form-actions">
            <button type="submit" class="nx-btn" :disabled="envBusy">Save variables</button>
            <button type="button" class="nx-btn nx-btn-ghost" @click="envApp = null">Cancel</button>
          </div>
        </form>
      </section>
    </div>

    <!-- Edit modal -->
    <div v-if="editApp" class="nx-modal" @click.self="editApp = null">
      <section class="nx-modal-card">
        <header class="nx-modal-head">
          <div><strong>Settings · {{ edit.name }}</strong><span>Stop the app before changing its port</span></div>
          <button type="button" class="nx-icon-btn" @click="editApp = null"><i class="fas fa-xmark"></i></button>
        </header>
        <form class="nx-form" @submit.prevent="saveEdit">
          <label>Name<input v-model="edit.name" class="nx-input" /></label>
          <label>Description<input v-model="edit.description" class="nx-input" /></label>
          <label>Port<input v-model="edit.port" class="nx-input" type="number" min="1024" max="65535" /></label>
          <label>Access
            <select v-model="edit.bind" class="nx-select">
              <option value="127.0.0.1">Local only (127.0.0.1)</option>
              <option value="0.0.0.0">LAN (all interfaces)</option>
            </select>
          </label>
          <p v-if="edit.error" class="nx-form-error">{{ edit.error }}</p>
          <div class="nx-form-actions">
            <button type="submit" class="nx-btn" :disabled="edit.busy">Save</button>
            <button type="button" class="nx-btn nx-btn-ghost" @click="editApp = null">Cancel</button>
          </div>
        </form>
      </section>
    </div>

    <!-- Logs modal -->
    <div v-if="logsApp" class="nx-modal" @click.self="logsApp = null">
      <section class="nx-modal-card nx-modal-wide">
        <header class="nx-modal-head">
          <div><strong>Logs · {{ logsApp.name }}</strong><span>Last 150 lines from the app process</span></div>
          <div class="nx-toolbar">
            <button type="button" class="nx-icon-btn" title="Refresh logs" @click="loadLogs(logsApp)"><i class="fas fa-rotate-right"></i></button>
            <button type="button" class="nx-icon-btn" @click="logsApp = null"><i class="fas fa-xmark"></i></button>
          </div>
        </header>
        <pre class="nx-log-view" v-if="logLines.length">{{ logLines.join('\n') }}</pre>
        <p v-else class="nx-muted">No log lines yet.</p>
      </section>
    </div>

    <!-- Delete confirm -->
    <div v-if="deleteTarget" class="nx-modal" @click.self="deleteTarget = null">
      <section class="nx-modal-card">
        <header class="nx-modal-head">
          <div><strong>Delete {{ deleteTarget.name }}?</strong><span>The app process stops and its deployments are removed. Linked project source is kept.</span></div>
          <button type="button" class="nx-icon-btn" @click="deleteTarget = null"><i class="fas fa-xmark"></i></button>
        </header>
        <div class="nx-form-actions">
          <button type="button" class="nx-btn nx-btn-danger" @click="confirmDelete">Delete</button>
          <button type="button" class="nx-btn nx-btn-ghost" @click="deleteTarget = null">Cancel</button>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
import { apiGet, apiPost, uploadFile, formatBytes, formatTime } from "../../utils/platform.js";

export default {
  name: "HostingView",
  data() {
    return {
      apps: [],
      currentSites: [],
      projects: [],
      error: null,
      busyId: null,
      appMessage: "",
      messageAppId: null,
      uploadApp: null,
      createOpen: false,
      create: this.emptyCreate(),
      envApp: null,
      envRows: [],
      envBusy: false,
      envError: "",
      editApp: null,
      edit: {},
      logsApp: null,
      logLines: [],
      deleteTarget: null,
    };
  },
  mounted() {
    this.load();
  },
  methods: {
    formatBytes,
    formatTime,
    emptyCreate() {
      return { name: "", project_id: "", port: "", bind: "127.0.0.1", description: "", busy: false, error: "" };
    },
    async load() {
      try {
        const [hosting, projects] = await Promise.all([apiGet("api/hosting"), apiGet("api/projects")]);
        this.apps = hosting.apps || [];
        this.currentSites = hosting.current_sites || [];
        this.projects = projects.projects || [];
        this.error = null;
      } catch (error) {
        this.error = error?.message || String(error);
      }
    },
    openCreate() {
      this.create = this.emptyCreate();
      this.createOpen = true;
    },
    async createSite() {
      const form = this.create;
      if (!form.name.trim()) {
        form.error = "Site name is required.";
        return;
      }
      form.busy = true;
      form.error = "";
      try {
        const created = await apiPost("api/hosting/create", {
          name: form.name,
          project_id: form.project_id || null,
          port: form.port ? Number(form.port) : 0,
          bind: form.bind,
          description: form.description,
        });
        if (form.project_id) {
          await apiPost("api/hosting/action", { id: created.app_id, action: "redeploy" });
        }
        await this.load();
        this.createOpen = false;
        this.appMessage = form.project_id
          ? "Site created and deployed."
          : "Site created. Upload index.html files, then use Redeploy.";
        this.messageAppId = created.app_id;
      } catch (error) {
        form.error = error?.message || String(error);
      } finally {
        form.busy = false;
      }
    },
    async action(app, act, extra) {
      this.busyId = app.id;
      this.appMessage = "";
      this.messageAppId = app.id;
      try {
        const result = await apiPost("api/hosting/action", { id: app.id, action: act, ...(extra || {}) });
        const data = await apiGet("api/hosting");
        this.apps = data.apps || [];
        const fresh = this.apps.find((a) => a.id === app.id);
        this.appMessage = result.message || (fresh && fresh.current ? `Current deployment #${fresh.current.id}` : "Done.");
      } catch (error) {
        this.appMessage = error?.message || String(error);
      } finally {
        this.busyId = null;
      }
    },
    async rollback(app, dep) {
      this.busyId = app.id;
      this.appMessage = "";
      this.messageAppId = app.id;
      try {
        const result = await apiPost("api/hosting/action", { id: app.id, action: "rollback", deployment_id: dep.id });
        await this.load();
        this.appMessage = result.message || "Rolled back.";
      } catch (error) {
        this.appMessage = error?.message || String(error);
      } finally {
        this.busyId = null;
      }
    },
    pickFiles(app) {
      this.uploadApp = app;
      this.$refs.fileInput.click();
    },
    async onFilesPicked(event) {
      const files = Array.from(event.target.files || []);
      event.target.value = "";
      if (!files.length || !this.uploadApp) return;
      const app = this.uploadApp;
      let uploaded = 0;
      for (const file of files) {
        const rel = file.webkitRelativePath || file.name;
        try {
          await uploadFile(
            `api/hosting/upload?slug=${encodeURIComponent(app.slug)}&rel=${encodeURIComponent(rel)}`,
            file,
          );
          uploaded += 1;
        } catch (error) {
          this.appMessage = error?.message || String(error);
          this.messageAppId = app.id;
        }
      }
      await this.load();
      this.appMessage = `${uploaded} file${uploaded === 1 ? "" : "s"} uploaded. Use Redeploy to publish.`;
      this.messageAppId = app.id;
    },
    openEnv(app) {
      this.envApp = app;
      this.envRows = Object.entries(app.env || {}).map(([key, value]) => ({ key, value }));
      this.envError = "";
    },
    async saveEnv() {
      if (!this.envApp) return;
      this.envBusy = true;
      this.envError = "";
      try {
        const env = {};
        for (const row of this.envRows) {
          if ((row.key || "").trim()) env[row.key.trim()] = row.value || "";
        }
        await apiPost("api/hosting/update", { id: this.envApp.id, env });
        this.envApp = null;
        await this.load();
      } catch (error) {
        this.envError = error?.message || String(error);
      } finally {
        this.envBusy = false;
      }
    },
    openEdit(app) {
      this.editApp = app;
      this.edit = {
        name: app.name, description: app.description || "", port: app.port,
        bind: app.bind, busy: false, error: "",
      };
    },
    async saveEdit() {
      if (!this.editApp) return;
      const form = this.edit;
      form.busy = true;
      form.error = "";
      try {
        await apiPost("api/hosting/update", {
          id: this.editApp.id, name: form.name, description: form.description,
          port: Number(form.port), bind: form.bind,
        });
        this.editApp = null;
        await this.load();
      } catch (error) {
        form.error = error?.message || String(error);
      } finally {
        form.busy = false;
      }
    },
    async openLogs(app) {
      this.logsApp = app;
      await this.loadLogs(app);
    },
    async loadLogs(app) {
      try {
        const data = await apiGet(`api/hosting/logs?id=${app.id}`);
        this.logLines = data.lines || [];
      } catch (error) {
        this.logLines = [error?.message || String(error)];
      }
    },
    async confirmDelete() {
      if (!this.deleteTarget) return;
      try {
        await apiPost("api/hosting/delete", { id: this.deleteTarget.id });
        this.deleteTarget = null;
        await this.load();
      } catch (error) {
        this.error = error?.message || String(error);
        this.deleteTarget = null;
      }
    },
  },
};
</script>
