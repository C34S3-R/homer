<template>
  <div class="nx-page">
    <div v-if="error" class="nx-warning">
      <i class="fas fa-triangle-exclamation" aria-hidden="true"></i>
      {{ error }}
    </div>

    <template v-if="!active">
      <section class="nx-panel">
        <header class="nx-panel-head">
          <div>
            <strong>Projects</strong>
            <span>{{ projects.length }} project{{ projects.length === 1 ? '' : 's' }} · source files stay separate from deployments</span>
          </div>
          <button type="button" class="nx-btn" @click="openCreate"><i class="fas fa-plus" aria-hidden="true"></i> New Project</button>
        </header>

        <div v-if="projects.length" class="nx-project-grid">
          <article v-for="project in projects" :key="project.id" class="nx-project-card">
            <button type="button" class="nx-project-main" @click="openProject(project.id)">
              <span class="nx-project-icon"><i :class="project.icon || 'fas fa-code'" aria-hidden="true"></i></span>
              <div>
                <strong>{{ project.name }}</strong>
                <span class="nx-project-desc">{{ project.description || "No description" }}</span>
              </div>
            </button>
            <div class="nx-project-meta">
              <span v-if="project.external" class="nx-badge nx-badge-muted">existing</span>
              <span class="nx-badge">{{ project.type }}</span>
              <span v-if="project.language" class="nx-badge nx-badge-cyan">{{ project.language }}</span>
              <span class="nx-badge nx-badge-muted">{{ formatBytes(project.bytes) }}</span>
              <span v-if="project.app" class="nx-badge nx-badge-ok">hosted</span>
            </div>
            <small class="nx-muted">Modified {{ formatTime(project.modified) }}</small>
          </article>
        </div>
        <div v-else class="nx-empty">
          <span class="nx-empty-icon"><i class="fas fa-diagram-project" aria-hidden="true"></i></span>
          <strong>No projects yet</strong>
          <span>Create an empty project, upload files or a ZIP, or import a Git repository.</span>
          <button type="button" class="nx-btn" @click="openCreate">New Project</button>
        </div>
      </section>
    </template>

    <template v-else>
      <section class="nx-panel">
        <header class="nx-panel-head">
          <div class="nx-project-head">
            <button type="button" class="nx-icon-btn" title="Back to projects" @click="closeProject"><i class="fas fa-arrow-left"></i></button>
            <span class="nx-project-icon"><i :class="active.icon || 'fas fa-code'" aria-hidden="true"></i></span>
            <div>
              <strong>{{ active.name }}</strong>
              <span>{{ active.type }}<template v-if="active.language"> · {{ active.language }}</template> · {{ formatBytes(active.bytes) }}</span>
            </div>
          </div>
          <div class="nx-toolbar">
            <a v-if="active.app" class="nx-btn nx-btn-ghost" :href="active.app.url" target="_blank" rel="noreferrer">
              <i class="fas fa-arrow-up-right-from-square"></i> Open app
            </a>
            <button type="button" class="nx-icon-btn" title="Refresh" @click="loadDetail(active.id)"><i class="fas fa-rotate-right"></i></button>
          </div>
        </header>

        <div class="nx-tabs nx-workspace-tabs">
          <button
            v-for="tab in tabs"
            :key="tab"
            type="button"
            class="nx-tab"
            :class="{ active: workspaceTab === tab }"
            @click="workspaceTab = tab"
          >
            {{ tab }}
          </button>
        </div>

        <div v-if="workspaceTab === 'Overview'" class="nx-workspace-body">
          <div class="nx-stat-grid">
            <div class="nx-stat"><span>Status</span><strong>{{ active.status }}</strong><small>Created {{ formatDate(active.created) }}</small></div>
            <div class="nx-stat"><span>Storage</span><strong>{{ formatBytes(active.bytes) }}</strong><small>Source only</small></div>
            <div class="nx-stat"><span>Type</span><strong>{{ active.type }}</strong><small>{{ active.category }}
            </small></div>
            <div class="nx-stat"><span>Hosted app</span><strong>{{ active.app ? active.app.name : "Not hosted" }}</strong><small>{{ active.app ? `Port ${active.app.port}` : "Deploy from the Deployment tab" }}</small></div>
          </div>
          <p class="nx-muted">{{ active.description || "No description set." }}</p>
          <div class="nx-panel-sub">
            <p><span>Source folder</span><strong>{{ active.source_dir }}</strong></p>
            <p><span>Last modified</span><strong>{{ formatTime(active.modified) }}</strong></p>
          </div>
        </div>

        <div v-else-if="workspaceTab === 'Files'" class="nx-workspace-body">
          <div class="nx-filebar">
            <nav class="nx-crumbs">
              <button type="button" class="nx-crumb" @click="loadFiles('')">Source</button>
              <template v-for="(part, index) in fileParts" :key="`${part}-${index}`">
                <span class="nx-crumb-sep">/</span>
                <button type="button" class="nx-crumb" @click="loadFiles(fileParts.slice(0, index + 1).join('/'))">{{ part }}</button>
              </template>
            </nav>
            <button v-if="!active.external" type="button" class="nx-btn nx-btn-ghost" @click="filesInputFor = 'project'; $refs.projectFileInput.click()">
              <i class="fas fa-upload"></i> Upload files
            </button>
          </div>
          <p v-if="active.external" class="nx-muted">This is an existing folder on this machine shown read-only. Create a new project to upload files.</p>
          <input ref="projectFileInput" class="nx-hidden-input" type="file" multiple @change="onProjectFilesPicked" />
          <div class="nx-table-wrap">
            <table class="nx-table">
              <thead><tr><th>Name</th><th>Size</th><th>Modified</th></tr></thead>
              <tbody>
                <tr v-for="file in projectFiles" :key="file.path">
                  <td>
                    <button type="button" class="nx-file-name" @click="file.is_dir ? loadFiles(file.path) : null">
                      <i :class="file.is_dir ? 'fas fa-folder' : 'fas fa-file'" aria-hidden="true"></i>
                      <span>{{ file.name }}</span>
                    </button>
                  </td>
                  <td>{{ file.is_dir ? "—" : formatBytes(file.size) }}</td>
                  <td>{{ formatTime(file.modified) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-if="!projectFiles.length" class="nx-muted">This folder is empty.</p>
        </div>

        <div v-else-if="workspaceTab === 'Deployment'" class="nx-workspace-body">
          <div v-if="active.app">
            <div class="nx-panel-sub">
              <p><span>App</span><strong>{{ active.app.name }}</strong></p>
              <p><span>URL</span><strong><a :href="active.app.url" target="_blank" rel="noreferrer">{{ active.app.url }}</a></strong></p>
              <p><span>Status</span><strong>{{ active.app.running ? "Running" : "Stopped" }}</strong></p>
              <p><span>Current deployment</span><strong>{{ active.app.current ? `#${active.app.current.id} · ${formatTime(active.app.current.created)}` : "None" }}</strong></p>
            </div>
            <div class="nx-toolbar">
              <button type="button" class="nx-btn" :disabled="deployBusy" @click="deployProject(true)">
                <i class="fas fa-rocket"></i> Deploy latest source
              </button>
              <button v-if="!active.app.running" type="button" class="nx-btn" :disabled="deployBusy" @click="hostingAction('start')">Start</button>
              <button v-else type="button" class="nx-btn nx-btn-ghost" :disabled="deployBusy" @click="hostingAction('stop')">Stop</button>
              <button type="button" class="nx-btn nx-btn-ghost" :disabled="deployBusy" @click="hostingAction('restart')">Restart</button>
            </div>
          </div>
          <div v-else>
            <p class="nx-muted">This project is not hosted yet. Create a static site host for it now. This stays local (127.0.0.1) by default.</p>
            <button type="button" class="nx-btn" :disabled="deployBusy" @click="createHost">
              <i class="fas fa-server"></i> Create hosted site
            </button>
          </div>
          <p v-if="deployMessage" class="nx-muted">{{ deployMessage }}</p>
        </div>

        <div v-else-if="workspaceTab === 'Configuration'" class="nx-workspace-body">
          <form class="nx-form nx-form-grid" @submit.prevent="saveProject">
            <label>Name<input v-model="edit.name" class="nx-input" /></label>
            <label>Type
              <select v-model="edit.type" class="nx-select">
                <option v-for="t in types" :key="t" :value="t">{{ t }}</option>
              </select>
            </label>
            <label>Language<input v-model="edit.language" class="nx-input" /></label>
            <label>Category<input v-model="edit.category" class="nx-input" /></label>
            <label>Icon (Font Awesome class)<input v-model="edit.icon" class="nx-input" /></label>
            <label>Status
              <select v-model="edit.status" class="nx-select">
                <option value="ready">ready</option>
                <option value="in-progress">in-progress</option>
                <option value="archived">archived</option>
              </select>
            </label>
            <label class="nx-span-2">Description<textarea v-model="edit.description" class="nx-input" rows="3"></textarea></label>
            <div class="nx-form-actions nx-span-2">
              <button type="submit" class="nx-btn" :disabled="saving">Save changes</button>
              <button type="button" class="nx-btn nx-btn-danger" @click="deleteConfirm = true">Delete project</button>
              <span v-if="saveMessage" class="nx-muted">{{ saveMessage }}</span>
            </div>
          </form>
        </div>

        <div v-else-if="workspaceTab === 'Activity'" class="nx-workspace-body">
          <ul class="nx-history-list" v-if="active.activity && active.activity.length">
            <li v-for="entry in active.activity" :key="entry.id">
              <span><span class="nx-badge nx-badge-muted">{{ entry.kind }}</span> {{ entry.message }}</span>
              <small>{{ formatTime(entry.ts) }}</small>
            </li>
          </ul>
          <p v-else class="nx-muted">No activity recorded for this project yet.</p>
        </div>

        <div v-else-if="workspaceTab === 'Logs'" class="nx-workspace-body">
          <pre class="nx-log-view" v-if="active.logs && active.logs.length">{{ active.logs.join('\n') }}</pre>
          <p v-else class="nx-muted">No project logs yet. Logs appear after imports and deployments.</p>
        </div>
      </section>
    </template>

    <!-- New project modal -->
    <div v-if="createOpen" class="nx-modal" @click.self="closeCreate">
      <section class="nx-modal-card nx-modal-wide">
        <header class="nx-modal-head">
          <div><strong>New Project</strong><span>Create empty, upload a folder or ZIP, or import from Git</span></div>
          <button type="button" class="nx-icon-btn" @click="closeCreate"><i class="fas fa-xmark"></i></button>
        </header>
        <form class="nx-form nx-form-grid" @submit.prevent="createProject">
          <div class="nx-span-2 nx-tabs">
            <button type="button" class="nx-tab" :class="{ active: createMode === 'empty' }" @click="createMode = 'empty'">Empty project</button>
            <button type="button" class="nx-tab" :class="{ active: createMode === 'folder' }" @click="createMode = 'folder'">Upload folder</button>
            <button type="button" class="nx-tab" :class="{ active: createMode === 'zip' }" @click="createMode = 'zip'">Upload ZIP</button>
            <button type="button" class="nx-tab" :class="{ active: createMode === 'git' }" @click="createMode = 'git'">Import Git repo</button>
          </div>

          <label>Project name<input v-model="form.name" class="nx-input" required /></label>
          <label>Project type
            <select v-model="form.type" class="nx-select">
              <option v-for="t in types" :key="t" :value="t">{{ t }}</option>
            </select>
          </label>
          <label>Language<input v-model="form.language" class="nx-input" placeholder="e.g. JavaScript, Python" /></label>
          <label>Category<input v-model="form.category" class="nx-input" placeholder="e.g. Web, Tools" /></label>
          <label>Icon (Font Awesome class)<input v-model="form.icon" class="nx-input" /></label>
          <label class="nx-span-2">Description<textarea v-model="form.description" class="nx-input" rows="2"></textarea></label>

          <label v-if="createMode === 'git'" class="nx-span-2">Git repository URL
            <input v-model="form.gitUrl" class="nx-input" placeholder="https://github.com/user/repo.git" />
          </label>
          <label v-if="createMode === 'zip'" class="nx-span-2">ZIP archive
            <input type="file" accept=".zip,application/zip" class="nx-input" @change="onZipPicked" />
            <small class="nx-muted" v-if="form.zipFile">{{ form.zipFile.name }} · {{ formatBytes(form.zipFile.size) }}</small>
          </label>
          <label v-if="createMode === 'folder'" class="nx-span-2">Project folder
            <input ref="folderInput" type="file" webkitdirectory multiple class="nx-input" @change="onFolderPicked" />
            <small class="nx-muted" v-if="form.folderFiles.length">{{ form.folderFiles.length }} files selected</small>
          </label>

          <p v-if="form.error" class="nx-form-error nx-span-2">{{ form.error }}</p>
          <p v-if="form.progress" class="nx-muted nx-span-2">{{ form.progress }}</p>
          <div class="nx-form-actions nx-span-2">
            <button type="submit" class="nx-btn" :disabled="form.busy">
              {{ form.busy ? "Working…" : "Create project" }}
            </button>
            <button type="button" class="nx-btn nx-btn-ghost" :disabled="form.busy" @click="closeCreate">Cancel</button>
          </div>
        </form>
      </section>
    </div>

    <!-- Delete confirm -->
    <div v-if="deleteConfirm" class="nx-modal" @click.self="deleteConfirm = false">
      <section class="nx-modal-card">
        <header class="nx-modal-head">
          <div><strong>Delete {{ active && active.name }}?</strong><span>The project source files will be removed. Hosted apps are not deleted.</span></div>
          <button type="button" class="nx-icon-btn" @click="deleteConfirm = false"><i class="fas fa-xmark"></i></button>
        </header>
        <div class="nx-form-actions">
          <button type="button" class="nx-btn nx-btn-danger" @click="deleteProject">Delete</button>
          <button type="button" class="nx-btn nx-btn-ghost" @click="deleteConfirm = false">Cancel</button>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
import { apiGet, apiPost, uploadFile, formatBytes, formatTime, formatDate } from "../../utils/platform.js";

export default {
  name: "ProjectsView",
  data() {
    return {
      projects: [],
      types: ["static", "html", "vue", "react", "python", "node", "java", "source", "game", "docs", "other"],
      error: null,
      active: null,
      workspaceTab: "Overview",
      tabs: ["Overview", "Files", "Deployment", "Configuration", "Activity", "Logs"],
      projectFiles: [],
      filePath: "",
      filesInputFor: "",
      createOpen: false,
      createMode: "empty",
      form: this.emptyForm(),
      edit: {},
      saving: false,
      saveMessage: "",
      deployBusy: false,
      deployMessage: "",
      deleteConfirm: false,
    };
  },
  computed: {
    fileParts() {
      return this.filePath ? this.filePath.split("/").filter(Boolean) : [];
    },
  },
  mounted() {
    this.loadProjects();
  },
  methods: {
    formatBytes,
    formatTime,
    formatDate,
    emptyForm() {
      return {
        name: "", description: "", type: "static", language: "", category: "General",
        icon: "fas fa-code", gitUrl: "", zipFile: null, folderFiles: [],
        busy: false, progress: "", error: "",
      };
    },
    async loadProjects() {
      try {
        const data = await apiGet("api/projects");
        this.projects = data.projects || [];
        if (data.types && data.types.length) this.types = data.types;
        this.error = null;
      } catch (error) {
        this.error = error?.message || String(error);
      }
    },
    async openProject(id) {
      await this.loadDetail(id);
      this.workspaceTab = "Overview";
    },
    async loadDetail(id) {
      try {
        const data = await apiGet(`api/projects/detail?id=${id}`);
        this.active = data.project;
        this.edit = {
          name: this.active.name,
          description: this.active.description || "",
          type: this.active.type,
          language: this.active.language || "",
          category: this.active.category || "",
          icon: this.active.icon || "fas fa-code",
          status: this.active.status || "ready",
        };
        this.loadFiles("");
      } catch (error) {
        this.error = error?.message || String(error);
      }
    },
    closeProject() {
      this.active = null;
      this.loadProjects();
    },
    async loadFiles(rel) {
      if (!this.active) return;
      this.filePath = rel || "";
      try {
        const data = await apiGet(
          `api/projects/browse?id=${this.active.id}&path=${encodeURIComponent(rel || "")}`,
        );
        this.projectFiles = data.entries || [];
      } catch (error) {
        this.error = error?.message || String(error);
      }
    },
    onProjectFilesPicked(event) {
      const files = Array.from(event.target.files || []);
      event.target.value = "";
      this.uploadProjectFiles(files);
    },
    async uploadProjectFiles(files) {
      if (!this.active) return;
      for (const file of files) {
        const name = file.webkitRelativePath || file.name;
        const rel = [this.filePath, name].filter(Boolean).join("/");
        try {
          await uploadFile(`api/projects/upload-file?slug=${encodeURIComponent(this.active.slug)}&rel=${encodeURIComponent(rel)}`, file);
        } catch (error) {
          this.error = error?.message || String(error);
        }
      }
      await this.loadDetail(this.active.id);
      this.workspaceTab = "Files";
    },
    openCreate() {
      this.form = this.emptyForm();
      this.createMode = "empty";
      this.createOpen = true;
    },
    closeCreate() {
      if (this.form.busy) return;
      this.createOpen = false;
    },
    onZipPicked(event) {
      this.form.zipFile = (event.target.files || [])[0] || null;
    },
    onFolderPicked(event) {
      this.form.folderFiles = Array.from(event.target.files || []);
    },
    async createProject() {
      const form = this.form;
      if (!form.name.trim()) {
        form.error = "Project name is required.";
        return;
      }
      form.busy = true;
      form.error = "";
      try {
        if (this.createMode === "empty") {
          const data = await apiPost("api/projects/create", {
            name: form.name, description: form.description, type: form.type,
            language: form.language, category: form.category, icon: form.icon,
          });
          this.createOpen = false;
          await this.openProject(data.project_id);
        } else if (this.createMode === "git") {
          form.progress = "Cloning repository…";
          const data = await apiPost("api/projects/import", {
            name: form.name, description: form.description, type: form.type,
            language: form.language, category: form.category, icon: form.icon, url: form.gitUrl,
          });
          this.createOpen = false;
          await this.openProject(data.project_id);
        } else if (this.createMode === "zip") {
          if (!form.zipFile) throw new Error("Choose a ZIP archive first.");
          form.progress = "Uploading and extracting archive…";
          const params = new URLSearchParams({
            name: form.name, description: form.description, type: form.type,
            language: form.language, category: form.category, icon: form.icon,
          });
          const data = await uploadFile(`api/projects/upload-zip?${params.toString()}`, form.zipFile, (pct) => {
            form.progress = `Uploading archive… ${pct}%`;
          });
          this.createOpen = false;
          await this.openProject(data.project_id);
        } else if (this.createMode === "folder") {
          if (!form.folderFiles.length) throw new Error("Choose a project folder first.");
          const data = await apiPost("api/projects/create", {
            name: form.name, description: form.description, type: form.type,
            language: form.language, category: form.category, icon: form.icon,
          });
          const total = form.folderFiles.length;
          for (let i = 0; i < total; i += 1) {
            const file = form.folderFiles[i];
            const rel = file.webkitRelativePath || file.name;
            form.progress = `Uploading ${i + 1} of ${total}: ${file.name}`;
            await uploadFile(`api/projects/upload-file?slug=${encodeURIComponent(data.slug)}&rel=${encodeURIComponent(rel)}`, file);
          }
          this.createOpen = false;
          await this.openProject(data.project_id);
        }
        await this.loadProjects();
      } catch (error) {
        form.error = error?.message || String(error);
      } finally {
        form.busy = false;
        form.progress = "";
      }
    },
    async saveProject() {
      if (!this.active) return;
      this.saving = true;
      this.saveMessage = "";
      try {
        await apiPost("api/projects/update", { id: this.active.id, ...this.edit });
        this.saveMessage = "Saved.";
        await this.loadDetail(this.active.id);
      } catch (error) {
        this.saveMessage = error?.message || String(error);
      } finally {
        this.saving = false;
      }
    },
    async deleteProject() {
      if (!this.active) return;
      try {
        await apiPost("api/projects/delete", { id: this.active.id });
        this.deleteConfirm = false;
        this.active = null;
        await this.loadProjects();
      } catch (error) {
        this.error = error?.message || String(error);
        this.deleteConfirm = false;
      }
    },
    async createHost() {
      if (!this.active) return;
      this.deployBusy = true;
      this.deployMessage = "";
      try {
        await apiPost("api/hosting/create", { name: this.active.name, project_id: this.active.id });
        await apiPost("api/hosting/action", { id: (await this.findAppId()), action: "redeploy" });
        this.deployMessage = "Hosted site deployed.";
        await this.loadDetail(this.active.id);
      } catch (error) {
        this.deployMessage = error?.message || String(error);
      } finally {
        this.deployBusy = false;
      }
    },
    async findAppId() {
      const data = await apiGet("api/projects/detail?id=" + this.active.id);
      this.active = data.project;
      return this.active.app && this.active.app.id;
    },
    async deployProject(sync) {
      if (!this.active || !this.active.app) return;
      this.deployBusy = true;
      this.deployMessage = "";
      try {
        await apiPost("api/hosting/action", {
          id: this.active.app.id, action: "redeploy", sync_project: Boolean(sync),
        });
        this.deployMessage = "Deployed latest project source.";
        await this.loadDetail(this.active.id);
      } catch (error) {
        this.deployMessage = error?.message || String(error);
      } finally {
        this.deployBusy = false;
      }
    },
    async hostingAction(action) {
      if (!this.active || !this.active.app) return;
      this.deployBusy = true;
      try {
        await apiPost("api/hosting/action", { id: this.active.app.id, action });
        this.deployMessage = `${action} requested.`;
        await this.loadDetail(this.active.id);
      } catch (error) {
        this.deployMessage = error?.message || String(error);
      } finally {
        this.deployBusy = false;
      }
    },
  },
};
</script>
