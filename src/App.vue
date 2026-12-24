<template>
  <div
    v-if="config"
    id="app"
    :class="[
      `theme-${config.theme}`,
      `page-${currentPage}`,
      `fa-width-${config.defaults.iconWidth}`,
      isDark ? 'dark' : 'light',
      !config.footer ? 'no-footer' : '',
    ]"
  >
    <DynamicTheme v-if="config.colors" :themes="config.colors" />

    <!-- New control-panel layout for the default dashboard page -->
    <div
      v-if="currentPage === 'default'"
      class="nx-shell"
      :class="{
        'is-collapsed': sidebarCollapsed && !isMobileNav,
        'is-compact': settings.compact,
      }"
    >
      <aside class="nx-sidebar" :class="{ 'is-open': sidebarOpen }">
        <div class="nx-brand">
          <a class="nx-brand-link" href="#" @click.prevent="setView('dashboard')">
            <span class="nx-brand-mark">
              <img v-if="config.logo" :src="config.logo" :alt="`${config.title} logo`" />
              <i v-else :class="config.icon || 'fas fa-server'"></i>
            </span>
            <span class="nx-brand-text">
              <strong>HOMER</strong>
              <small>{{ config.title || 'Control panel' }}</small>
            </span>
          </a>
          <button
            type="button"
            class="nx-collapse-btn"
            :title="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
            :aria-label="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
            @click="toggleSidebar"
          >
            <i
              class="fas"
              :class="
                isMobileNav
                  ? 'fa-xmark'
                  : sidebarCollapsed
                    ? 'fa-angles-right'
                    : 'fa-angles-left'
              "
            ></i>
          </button>
        </div>

        <nav class="nx-nav" aria-label="Dashboard navigation">
          <p class="nx-nav-label">Workspace</p>
          <button
            v-for="item in navItems"
            :key="item.id"
            type="button"
            class="nx-nav-item"
            :class="{ active: view === item.id && !settingsOpen }"
            :title="item.label"
            @click="setView(item.id)"
          >
            <i :class="item.icon" aria-hidden="true"></i>
            <span class="nx-nav-text">{{ item.label }}</span>
            <span v-if="item.id === 'services' && totalServices" class="nx-nav-count">
              {{ totalServices }}
            </span>
          </button>

          <a
            v-if="config.links && config.links.length"
            class="nx-nav-item"
            href="#"
            :class="{ active: currentPage !== 'default' && currentPage !== 'ctf' }"
            @click.prevent="setView('dashboard')"
          >
            <i class="fas fa-house" aria-hidden="true"></i>
            <span class="nx-nav-text">Home</span>
          </a>

          <template v-if="config.links && config.links.length">
            <p class="nx-nav-label nx-nav-label-links">Links</p>
            <a
              v-for="(link, index) in config.links.filter((l) => l && l.url && l.url !== '#')"
              :key="`link-${index}`"
              class="nx-nav-item"
              :href="link.url"
              :target="link.target"
              rel="noreferrer"
              :title="link.name"
            >
              <i :class="['fa-fw', link.icon || 'fas fa-link']" aria-hidden="true"></i>
              <span class="nx-nav-text">{{ link.name }}</span>
            </a>
          </template>

          <p class="nx-nav-label nx-nav-label-links">System</p>
          <button
            type="button"
            class="nx-nav-item"
            :class="{ active: view === 'settings' }"
            title="Settings"
            @click="setView('settings')"
          >
            <i class="fas fa-sliders" aria-hidden="true"></i>
            <span class="nx-nav-text">Settings</span>
          </button>
        </nav>

        <div class="nx-sidebar-foot">
          <div class="nx-host-card" :class="healthClass">
            <span class="nx-dot" aria-hidden="true"></span>
            <div class="nx-host-text">
              <strong>{{ stats && stats.hostname ? stats.hostname : 'Local host' }}</strong>
              <span>{{ trackedCount ? `${onlineCount} / ${trackedCount} services online` : healthLabel }}</span>
            </div>
          </div>
        </div>
      </aside>

      <div
        v-if="sidebarOpen"
        class="nx-sidebar-backdrop"
        aria-hidden="true"
        @click="sidebarOpen = false"
      ></div>

      <div class="nx-workspace">
        <header class="nx-topbar">
          <button
            type="button"
            class="nx-menu-btn"
            aria-label="Open navigation"
            @click="sidebarOpen = true"
          >
            <i class="fas fa-bars"></i>
          </button>

          <div class="nx-heading">
            <h1>{{ viewTitle }}</h1>
            <p>{{ viewSubtitle }}</p>
          </div>

          <label class="nx-search">
            <i class="fas fa-magnifying-glass" aria-hidden="true"></i>
            <input
              ref="searchInput"
              v-model="searchText"
              type="search"
              placeholder="Search services…"
              aria-label="Search services"
              @input="onSearchInput($event.target.value)"
            />
            <button
              v-if="searchText"
              type="button"
              class="nx-search-clear"
              aria-label="Clear search"
              @click="clearSearch"
            >
              <i class="fas fa-xmark"></i>
            </button>
          </label>

          <div class="nx-top-status" :class="healthClass" :title="healthDetail">
            <span class="nx-dot" aria-hidden="true"></span>
            <span class="nx-top-status-text">{{ healthLabel }}</span>
          </div>

          <button
            type="button"
            class="nx-icon-btn"
            title="Settings"
            aria-label="Open settings"
            @click="openSettings"
          >
            <i class="fas fa-gear"></i>
          </button>
        </header>

        <main class="nx-main">
          <PerformanceView v-if="view === 'performance'" />
          <ProjectsView v-else-if="view === 'projects'" />
          <FileManagerView v-else-if="view === 'files'" />
          <MediaView v-else-if="view === 'media'" />
          <HostingView v-else-if="view === 'hosting'" />
          <StorageView v-else-if="view === 'storage'" />
          <ActivityView v-else-if="view === 'activity'" />
          <SettingsView
            v-else-if="view === 'settings'"
            :settings="settings"
            :favorites="favorites"
            @toggle-compact="settings.compact = !settings.compact"
            @clear-favorites="clearFavorites"
          />

          <template v-if="view === 'dashboard'">
            <section class="nx-health" :class="healthClass">
              <div class="nx-health-lead">
                <span class="nx-health-icon">
                  <i class="fas fa-heart-pulse" aria-hidden="true"></i>
                </span>
                <div>
                  <strong>System health</strong>
                  <span>{{ healthDetail }}</span>
                </div>
              </div>
              <div class="nx-health-facts">
                <div>
                  <span>Services</span>
                  <strong>{{ trackedCount ? `${onlineCount}/${trackedCount} online` : '—' }}</strong>
                </div>
                <div>
                  <span>Uptime</span>
                  <strong>{{ uptimeShort }}</strong>
                </div>
                <div>
                  <span>Host</span>
                  <strong>{{ stats && stats.hostname ? stats.hostname : '—' }}</strong>
                </div>
                <div>
                  <span>Updated</span>
                  <strong>{{ lastUpdatedLabel }}</strong>
                </div>
              </div>
            </section>

            <section id="monitoring" class="nx-metrics" aria-label="Resource monitoring">
              <article class="nx-metric nx-metric-cpu">
                <div class="nx-metric-head">
                  <span class="nx-metric-icon"><i class="fas fa-microchip"></i></span>
                  <span class="nx-metric-label">CPU</span>
                </div>
                <div class="nx-metric-value">{{ cpuValue }}</div>
                <div class="nx-meter">
                  <span :style="{ width: percentWidth(stats && stats.cpu_percent) }"></span>
                </div>
                <div class="nx-metric-detail">{{ cpuDetail }}</div>
              </article>

              <article class="nx-metric nx-metric-ram">
                <div class="nx-metric-head">
                  <span class="nx-metric-icon"><i class="fas fa-memory"></i></span>
                  <span class="nx-metric-label">RAM</span>
                </div>
                <div class="nx-metric-value">{{ ramValue }}</div>
                <div class="nx-meter">
                  <span :style="{ width: percentWidth(stats && stats.ram_percent) }"></span>
                </div>
                <div class="nx-metric-detail">{{ ramDetail }}</div>
              </article>

              <article class="nx-metric nx-metric-disk">
                <div class="nx-metric-head">
                  <span class="nx-metric-icon"><i class="fas fa-hard-drive"></i></span>
                  <span class="nx-metric-label">Disk</span>
                </div>
                <div class="nx-metric-value">{{ diskValue }}</div>
                <div class="nx-meter">
                  <span :style="{ width: percentWidth(stats && stats.disk_percent) }"></span>
                </div>
                <div class="nx-metric-detail">{{ diskDetail }}</div>
              </article>

              <article class="nx-metric nx-metric-up">
                <div class="nx-metric-head">
                  <span class="nx-metric-icon"><i class="fas fa-clock"></i></span>
                  <span class="nx-metric-label">Uptime</span>
                </div>
                <div class="nx-metric-value nx-metric-value-sm">{{ uptimeShort }}</div>
                <div class="nx-meter nx-meter-soft">
                  <span style="width: 100%"></span>
                </div>
                <div class="nx-metric-detail">{{ uptimeDetail }}</div>
              </article>
            </section>
          </template>

          <div v-if="showServices" class="nx-categories">
            <div v-if="statsError && !stats" class="nx-warning">
              <i class="fas fa-triangle-exclamation" aria-hidden="true"></i>
              Monitoring data is unavailable right now. Service links are still active.
            </div>

            <header v-if="view === 'services'" class="nx-section-head nx-services-head">
              <span class="nx-section-icon"><i class="fas fa-cubes" aria-hidden="true"></i></span>
              <div class="nx-section-title">
                <span class="nx-cat-title">All services</span>
                <small>{{ totalServices }} service links · live status</small>
              </div>
              <button type="button" class="nx-btn" @click="openServiceModal">
                <i class="fas fa-plus" aria-hidden="true"></i> Add shortcut
              </button>
            </header>

            <section
              v-for="(group, groupIndex) in visibleGroups"
              :key="`${currentPage}-${groupIndex}-${group.name || 'group'}`"
              class="nx-category"
            >
              <header class="nx-section-head">
                <span class="nx-section-icon">
                  <i
                    v-if="group.icon"
                    :class="['fa-fw', group.icon]"
                    aria-hidden="true"
                  ></i>
                  <i v-else class="fas fa-layer-group" aria-hidden="true"></i>
                </span>
                <div class="nx-section-title">
                  <span class="nx-cat-title">{{ group.name || 'Services' }}</span>
                  <small>{{ group.items.length }} {{ group.items.length === 1 ? 'service' : 'services' }}</small>
                </div>
                <span class="nx-section-count">{{ String(group.items.length).padStart(2, '0') }}</span>
              </header>

              <div class="nx-grid">
                <div
                  v-for="(item, index) in group.items"
                  :key="`srv-${groupIndex}-${index}-${item.name || item.type}`"
                  class="nx-grid-item"
                  :class="item.class || group.class"
                >
                  <Service :item="item" :proxy="config.proxy" />
                </div>
              </div>
            </section>

            <div v-if="!visibleGroups.length" class="nx-empty">
              <span class="nx-empty-icon">
                <i class="fas fa-magnifying-glass" aria-hidden="true"></i>
              </span>
              <strong>No matching services</strong>
              <span>Try a different search term.</span>
              <button type="button" class="nx-btn" @click="clearSearch">
                Clear search
              </button>
            </div>
          </div>
        </main>

        <footer class="nx-footer">
          <div v-if="config.footer" class="nx-footer-html" v-html="config.footer"></div>
          <span class="nx-footer-meta">Homer v{{ version }}</span>
        </footer>
      </div>

      <div
        v-if="serviceModal"
        class="nx-modal"
        role="presentation"
        @click.self="serviceModal = false"
      >
        <section
          class="nx-modal-card nx-modal-wide"
          role="dialog"
          aria-modal="true"
          aria-label="Add service shortcut"
        >
          <header class="nx-modal-head">
            <div>
              <strong>Add service shortcut</strong>
              <span>Extra links appear under Services and get live status checks</span>
            </div>
            <button
              type="button"
              class="nx-icon-btn"
              aria-label="Close"
              @click="serviceModal = false"
            >
              <i class="fas fa-xmark"></i>
            </button>
          </header>
          <form class="nx-form nx-form-grid" @submit.prevent="addServiceShortcut">
            <label>Name<input v-model="serviceForm.name" class="nx-input" required /></label>
            <label>URL<input v-model="serviceForm.url" class="nx-input" placeholder="https://..." required /></label>
            <label>Category<input v-model="serviceForm.category" class="nx-input" placeholder="Custom" /></label>
            <label>Icon (Font Awesome class)<input v-model="serviceForm.icon" class="nx-input" placeholder="fas fa-link" /></label>
            <label class="nx-span-2">Description<input v-model="serviceForm.description" class="nx-input" /></label>
            <p v-if="serviceError" class="nx-form-error nx-span-2">{{ serviceError }}</p>
            <div class="nx-form-actions nx-span-2">
              <button type="submit" class="nx-btn" :disabled="serviceBusy">
                {{ serviceBusy ? 'Saving…' : 'Add shortcut' }}
              </button>
              <button type="button" class="nx-btn nx-btn-ghost" @click="serviceModal = false">Close</button>
            </div>
          </form>
          <div v-if="extraServices.length" class="nx-custom-list">
            <strong>Custom shortcuts</strong>
            <div v-for="item in extraServices" :key="item.id" class="nx-custom-row">
              <span><i :class="item.icon || 'fas fa-link'" aria-hidden="true"></i> {{ item.name }} · {{ item.url }}</span>
              <button type="button" class="nx-mini-btn is-danger" title="Remove shortcut" @click="removeServiceShortcut(item)">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </div>
        </section>
      </div>

      <div
        v-if="diagnosisOpen"
        class="nx-modal"
        role="presentation"
        @click.self="closeDiagnosis"
      >
        <section
          class="nx-modal-card nx-diag-card"
          role="dialog"
          aria-modal="true"
          aria-label="Service diagnosis"
        >
          <header class="nx-modal-head">
            <div>
              <strong>{{ diagnosisName || 'Service diagnosis' }}</strong>
              <span>Offline service diagnosis</span>
            </div>
            <button
              type="button"
              class="nx-icon-btn"
              aria-label="Close diagnosis"
              @click="closeDiagnosis"
            >
              <i class="fas fa-xmark"></i>
            </button>
          </header>

          <div v-if="diagnosisLoading" class="nx-diag-loading">
            <i class="fas fa-circle-notch fa-spin" aria-hidden="true"></i>
            <span>Checking endpoint and local services…</span>
          </div>
          <div v-else-if="diagnosisError" class="nx-diag-error">
            {{ diagnosisError }}
          </div>
          <template v-else-if="diagnosis">
            <p
              class="nx-diag-summary"
              :class="diagnosis.online ? 'is-ok' : 'is-bad'"
            >
              {{ diagnosis.summary }}
            </p>
            <ul class="nx-diag-checks">
              <li
                v-for="(check, index) in diagnosis.checks"
                :key="`diag-${index}`"
                :class="`is-${check.state}`"
              >
                <span class="nx-diag-dot" aria-hidden="true"></span>
                <div>
                  <strong>{{ check.label }}</strong>
                  <span>{{ check.detail }}</span>
                </div>
              </li>
            </ul>
            <p v-if="diagnosis.start_hint" class="nx-diag-hint">
              {{ diagnosis.start_hint }}
            </p>
            <div v-if="diagnosis.unit" class="nx-diag-unit">
              <div>
                <strong>{{ diagnosis.unit.name }}</strong>
                <span>{{ diagnosis.unit.description || 'Local user service' }}</span>
                <small>
                  {{ diagnosis.unit.active_state }} / {{ diagnosis.unit.sub_state }} ·
                  unit file: {{ diagnosis.unit.unit_file_state || 'unknown' }}
                </small>
              </div>
              <pre v-if="diagnosis.logs && diagnosis.logs.length" class="nx-diag-logs">{{ diagnosis.logs.join('\n') }}</pre>
            </div>
            <div class="nx-diag-actions">
              <button
                v-if="diagnosis.can_start"
                type="button"
                class="nx-btn"
                :disabled="diagnosisStarting"
                @click="startDiagnosedService"
              >
                <i class="fas fa-play" aria-hidden="true"></i>
                {{ diagnosisStarting ? 'Starting…' : 'Start service' }}
              </button>
              <button
                type="button"
                class="nx-btn nx-btn-ghost"
                :disabled="diagnosisLoading || diagnosisStarting"
                @click="runDiagnosis(diagnosisUrl)"
              >
                <i class="fas fa-rotate-right" aria-hidden="true"></i>
                Recheck
              </button>
              <span v-if="diagnosisMessage" class="nx-diag-message">
                {{ diagnosisMessage }}
              </span>
            </div>
          </template>
        </section>
      </div>
    </div>

    <!-- Existing layout, kept for pages such as #ctf -->
    <template v-else>
      <div class="inspo-layer" aria-hidden="true">
        <div class="inspo-score">
          <p>score. <em>user_inspiration</em> = <b>(done)</b></p>
          <p>score. <em>your_experience</em> = <b>(done)</b></p>
          <p>score. <em>practice</em> = <b>(done)</b></p>
        </div>
        <span class="inspo-plus">+</span>
        <span class="inspo-glyphs">与人爪トンネルロヲモト</span>
        <span class="inspo-barcode"></span>
      </div>
      <div id="bighead">
        <section v-if="config.header" class="first-line">
          <div v-cloak class="container">
            <div class="logo">
              <a href="#">
                <img v-if="config.logo" :src="config.logo" alt="dashboard logo" />
              </a>
              <i v-if="config.icon" :class="config.icon"></i>
            </div>
            <div class="dashboard-title">
              <span class="headline">{{ config.subtitle }}</span>
              <h1>{{ config.title }}</h1>
            </div>
            <div v-if="clock" class="head-clock" aria-hidden="true">
              <b>{{ clock }}</b>
              <span>{{ dayLabel }}</span>
            </div>
          </div>
        </section>

        <Navbar
          :open="showMenu"
          :links="config.links"
          @navbar-toggle="showMenu = !showMenu"
        >
          <DarkMode
            :default-value="config.defaults.colorTheme"
            @updated="isDark = $event"
          />

          <SettingToggle
            name="vlayout"
            icon="fa-list"
            icon-alt="fa-columns"
            :default-value="config.defaults.layout == 'columns'"
            @updated="vlayout = $event"
          />

          <SearchInput
            class="navbar-item is-inline-block-mobile"
            :hotkey="searchHotkey()"
            @input="filterServices($event)"
            @search-focus="showMenu = true"
            @search-open="navigateToFirstService"
            @search-cancel="filterServices()"
          />
        </Navbar>
      </div>
      <section id="main-section" class="section">
        <div v-cloak class="container">
          <ConnectivityChecker
            v-if="config.connectivityCheck"
            @network-status-update="offline = $event"
          />

          <GetStarted v-if="configurationNeeded" />

          <div v-if="!offline">
            <Message :item="config.message" />

            <div
              :class="[
                'columns',
                'is-multiline',
                { 'layout-vertical': vlayout && !filter },
              ]"
            >
              <ServiceGroup
                v-for="(group, groupIndex) in services"
                :key="`${currentPage}-${groupIndex}`"
                :group="group"
                :is-vertical="vlayout && !filter"
                :proxy="config.proxy"
                :columns="config.columns"
                :group-index="groupIndex"
              />
            </div>
          </div>
        </div>
      </section>

      <footer class="footer">
        <div class="container">
          <div
            v-if="config.footer"
            class="content has-text-centered"
            v-html="config.footer"
          ></div>
        </div>
      </footer>
    </template>
  </div>
</template>

<script>
import { parse } from "yaml";
import merge from "lodash.merge";

import Navbar from "./components/Navbar.vue";
import GetStarted from "./components/GetStarted.vue";
import ConnectivityChecker from "./components/ConnectivityChecker.vue";
import ServiceGroup from "./components/ServiceGroup.vue";
import Service from "./components/Service.vue";
import Message from "./components/Message.vue";
import SearchInput from "./components/SearchInput.vue";
import SettingToggle from "./components/SettingToggle.vue";
import DarkMode from "./components/DarkMode.vue";
import DynamicTheme from "./components/DynamicTheme.vue";
import PerformanceView from "./components/platform/PerformanceView.vue";
import ProjectsView from "./components/platform/ProjectsView.vue";
import FileManagerView from "./components/platform/FileManagerView.vue";
import MediaView from "./components/platform/MediaView.vue";
import HostingView from "./components/platform/HostingView.vue";
import StorageView from "./components/platform/StorageView.vue";
import ActivityView from "./components/platform/ActivityView.vue";
import SettingsView from "./components/platform/SettingsView.vue";

import defaultConfig from "./assets/defaults.yml?raw";

const FAVORITES_KEY = "homer-nexus-favorites";
const SETTINGS_KEY = "homer-nexus-settings";

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default {
  name: "App",
  components: {
    Navbar,
    GetStarted,
    ConnectivityChecker,
    ServiceGroup,
    Service,
    Message,
    SearchInput,
    SettingToggle,
    DarkMode,
    DynamicTheme,
    PerformanceView,
    ProjectsView,
    FileManagerView,
    MediaView,
    HostingView,
    StorageView,
    ActivityView,
    SettingsView,
  },
  provide() {
    return {
      config: () => this.config,
      serviceStatus: () => this.serviceStatus,
      favorites: () => this.favorites,
      toggleFavorite: (name) => this.toggleFavorite(name),
      diagnoseService: (item) => this.openDiagnosis(item),
    };
  },
  data: function () {
    const savedSettings = readJson(SETTINGS_KEY, { compact: false });
    return {
      loaded: false,
      currentPage: null,
      configNotFound: false,
      config: null,
      services: null,
      offline: false,
      filter: "",
      searchText: "",
      vlayout: true,
      isDark: null,
      showMenu: false,
      clock: "",
      dayLabel: "",
      clockTimer: null,
      stats: null,
      statsError: null,
      statsUpdated: 0,
      statsTimer: null,
      serviceStatus: {},
      statusChecked: 0,
      statusError: null,
      statusTimer: null,
      favorites: readJson(FAVORITES_KEY, []),
      view: "dashboard",
      settingsOpen: false,
      diagnosisOpen: false,
      diagnosisName: "",
      diagnosisUrl: "",
      diagnosis: null,
      diagnosisLoading: false,
      diagnosisError: null,
      diagnosisMessage: "",
      diagnosisStarting: false,
      extraServices: [],
      serviceModal: false,
      serviceForm: { name: "", url: "", category: "Custom", icon: "fas fa-link", description: "" },
      serviceError: "",
      serviceBusy: false,
      settings: {
        compact: Boolean(savedSettings && savedSettings.compact),
      },
      sidebarOpen: false,
      sidebarCollapsed: false,
      isMobileNav: false,
      version: typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "",
      onKeydown: null,
      onResize: null,
    };
  },
  computed: {
    configurationNeeded: function () {
      return (this.loaded && !this.services) || this.configNotFound;
    },
    navItems() {
      return [
        { id: "dashboard", label: "Dashboard", icon: "fas fa-gauge-high" },
        { id: "performance", label: "Performance", icon: "fas fa-chart-line" },
        { id: "projects", label: "Projects", icon: "fas fa-diagram-project" },
        { id: "files", label: "File Manager", icon: "fas fa-folder-open" },
        { id: "media", label: "Media Backup", icon: "fas fa-photo-film" },
        { id: "hosting", label: "Web Hosting", icon: "fas fa-globe" },
        { id: "services", label: "Services", icon: "fas fa-cubes" },
        { id: "storage", label: "Storage", icon: "fas fa-hard-drive" },
        { id: "activity", label: "Activity Logs", icon: "fas fa-clipboard-list" },
      ];
    },
    viewTitle() {
      const titles = {
        dashboard: "Dashboard",
        performance: "Performance",
        projects: "Projects",
        files: "File Manager",
        media: "Media Backup",
        hosting: "Web Hosting",
        services: "Services",
        storage: "Storage",
        activity: "Activity Logs",
        settings: "Settings",
      };
      return titles[this.view] || "Dashboard";
    },
    viewSubtitle() {
      const host = this.config && this.config.title ? this.config.title : "Homelab";
      const subtitles = {
        dashboard: `Homelab overview · ${host}`,
        performance: "CPU and memory monitoring from the host",
        projects: "Development workspace and source files",
        files: "Personal documents, archives, images and videos",
        media: "Private photo and video backup",
        hosting: "Static website hosting and deployments",
        services: `All services in ${host}`,
        storage: "Disk capacity and storage usage",
        activity: "Recent platform events",
        settings: "Data, backup and monitoring settings",
      };
      return subtitles[this.view] || `Homelab overview · ${host}`;
    },
    showServices() {
      return this.view === "dashboard" || this.view === "services";
    },
    allServices() {
      const groups = this.services || [];
      if (!this.extraServices.length) return groups;
      const needle = (this.filter || "").toLowerCase();
      const customItems = this.extraServices
        .filter((item) => !needle || (item.name || "").toLowerCase().includes(needle) || (item.url || "").toLowerCase().includes(needle))
        .map((item) => ({
          name: item.name,
          url: item.url,
          icon: item.icon || "fas fa-link",
          subtitle: item.description || item.url,
          category: item.category || "Custom",
          customId: item.id,
        }));
      if (!customItems.length) return groups;
      const byCategory = {};
      for (const item of customItems) {
        const cat = item.category || "Custom";
        if (!byCategory[cat]) byCategory[cat] = { name: cat, icon: "fas fa-link", items: [] };
        byCategory[cat].items.push(item);
      }
      return [...groups, ...Object.values(byCategory)];
    },
    totalServices() {
      return this.allServices.reduce(
        (sum, group) => sum + ((group && group.items) || []).length,
        0,
      );
    },
    visibleGroups() {
      let groups = this.allServices;
      if (this.view === "favorites") {
        groups = groups
          .map((group) => ({
            ...group,
            items: (group.items || []).filter((item) =>
              this.favorites.includes(item.name),
            ),
          }))
          .filter((group) => group.items.length);
      } else if (this.view === "monitoring") {
        const monitoring = groups.filter((group) =>
          (group.items || []).some((item) => item.type === "SysStats"),
        );
        groups = monitoring;
      }
      return groups;
    },
    trackedCount() {
      return Object.keys(this.serviceStatus || {}).length;
    },
    onlineCount() {
      return Object.values(this.serviceStatus || {}).filter((entry) => entry && entry.online)
        .length;
    },
    offlineCount() {
      return Math.max(0, this.trackedCount - this.onlineCount);
    },
    healthClass() {
      if (this.statusError && !this.stats) return "is-bad";
      if (this.trackedCount && this.offlineCount === this.trackedCount) return "is-bad";
      if (this.trackedCount && this.offlineCount > 0) return "is-warn";
      if (this.trackedCount && this.onlineCount === this.trackedCount) return "is-ok";
      if (!this.trackedCount && this.statusChecked) return "is-warn";
      return "is-pending";
    },
    healthLabel() {
      if (this.healthClass === "is-ok") return "All systems normal";
      if (this.healthClass === "is-warn") {
        return this.trackedCount ? `Degraded · ${this.offlineCount} offline` : "Status unavailable";
      }
      if (this.healthClass === "is-bad") return "Services offline";
      return "Checking status…";
    },
    healthDetail() {
      if (this.statsError && !this.stats) return "Monitoring data is not available right now.";
      if (!this.trackedCount) return "Waiting for the first service check.";
      if (this.offlineCount === 0) return `${this.onlineCount} tracked services are responding.`;
      if (this.onlineCount === 0) return "Tracked services are not responding.";
      return `${this.offlineCount} tracked service${this.offlineCount === 1 ? "" : "s"} not responding.`;
    },
    cpuValue() {
      if (!this.stats || this.stats.cpu_percent == null) return "--";
      return `${Math.round(this.stats.cpu_percent)}%`;
    },
    cpuDetail() {
      if (!this.stats || this.stats.cpu_percent == null) return "Waiting for data";
      const cores = this.stats.cpu_count ? `${this.stats.cpu_count} cores · ` : "";
      return `${cores}current load`;
    },
    ramValue() {
      if (!this.stats || this.stats.ram_percent == null) return "--";
      return `${Math.round(this.stats.ram_percent)}%`;
    },
    ramDetail() {
      if (
        !this.stats ||
        this.stats.ram_used_gb == null ||
        this.stats.ram_total_gb == null
      ) {
        return "Waiting for data";
      }
      return `${Number(this.stats.ram_used_gb).toFixed(1)} / ${Number(this.stats.ram_total_gb).toFixed(1)} GB used`;
    },
    diskValue() {
      if (!this.stats || this.stats.disk_percent == null) return "--";
      return `${Math.round(this.stats.disk_percent)}%`;
    },
    diskDetail() {
      if (
        !this.stats ||
        this.stats.disk_used_gb == null ||
        this.stats.disk_total_gb == null
      ) {
        return "Waiting for data";
      }
      return `${Number(this.stats.disk_used_gb).toFixed(0)} / ${Number(this.stats.disk_total_gb).toFixed(0)} GB used`;
    },
    uptimeShort() {
      if (!this.stats || this.stats.uptime_seconds == null) return "--";
      return this.formatUptimeShort(this.stats.uptime_seconds);
    },
    uptimeDetail() {
      if (!this.stats || this.stats.uptime_seconds == null) return "Waiting for data";
      const temp =
        this.stats.temperature_c != null ? `${this.stats.temperature_c}°C · ` : "";
      return `${temp}since last boot`;
    },
    lastUpdatedLabel() {
      if (!this.statsUpdated) return "--";
      return new Date(this.statsUpdated).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    },
  },
  watch: {
    settings: {
      deep: true,
      handler(value) {
        try {
          window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
        } catch {
          // Storage can be blocked in private windows.
        }
      },
    },
  },
  created: async function () {
    this.isMobileNav =
      typeof window !== "undefined" && window.innerWidth <= 960;
    this.buildDashboard();
    window.onhashchange = this.buildDashboard;
    this.tickClock();
    this.clockTimer = setInterval(this.tickClock, 1000);
    this.loaded = true;
    this.onKeydown = (event) => {
      const target = event.target;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (event.key === "Escape") {
        if (this.diagnosisOpen) this.closeDiagnosis();
        else if (this.settingsOpen) this.settingsOpen = false;
        else if (this.searchText) this.clearSearch();
        return;
      }
      if (!typing && event.key === (this.searchHotkey() || "/")) {
        if (this.currentPage === "default" && this.$refs.searchInput) {
          event.preventDefault();
          this.$refs.searchInput.focus();
        }
      }
    };
    this.onResize = () => {
      const mobile = window.innerWidth <= 960;
      this.isMobileNav = mobile;
      if (!mobile) this.sidebarOpen = false;
    };
    document.addEventListener("keydown", this.onKeydown);
    window.addEventListener("resize", this.onResize);
    console.info(`Homer v${this.version}`);
  },
  mounted() {
    this.fetchStats();
    this.fetchStatus();
    this.loadExtraServices();
    this.statsTimer = setInterval(() => {
      if (!document.hidden) this.fetchStats();
    }, 5000);
    this.statusTimer = setInterval(() => {
      if (!document.hidden) this.fetchStatus();
    }, 15000);
  },
  beforeUnmount() {
    window.onhashchange = null;
    clearInterval(this.clockTimer);
    clearInterval(this.statsTimer);
    clearInterval(this.statusTimer);
    if (this.onKeydown) document.removeEventListener("keydown", this.onKeydown);
    if (this.onResize) window.removeEventListener("resize", this.onResize);
  },
  methods: {
    tickClock() {
      const now = new Date();
      this.clock = now.toLocaleTimeString([], { hour12: false });
      this.dayLabel = now
        .toLocaleDateString([], {
          weekday: "short",
          day: "2-digit",
          month: "short",
        })
        .toUpperCase();
    },
    searchHotkey() {
      if (this.config && this.config.hotkey && this.config.hotkey.search) {
        return this.config.hotkey.search;
      }
      return "/";
    },
    setView(view) {
      this.view = view;
      this.sidebarOpen = false;
      if (typeof window !== "undefined" && view !== "dashboard") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    openSettings() {
      this.view = "settings";
      this.sidebarOpen = false;
    },
    openServiceModal() {
      this.serviceError = "";
      this.serviceForm = { name: "", url: "", category: "Custom", icon: "fas fa-link", description: "" };
      this.serviceModal = true;
    },
    async loadExtraServices() {
      try {
        const response = await fetch("api/services/extra", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        this.extraServices = data.items || [];
      } catch {
        // Extra shortcuts are optional; the dashboard still works.
      }
    },
    async addServiceShortcut() {
      if (this.serviceBusy) return;
      this.serviceBusy = true;
      this.serviceError = "";
      try {
        const response = await fetch("api/services/extra", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(this.serviceForm),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
        await this.loadExtraServices();
        await this.fetchStatus();
        this.serviceForm = { name: "", url: "", category: "Custom", icon: "fas fa-link", description: "" };
      } catch (error) {
        this.serviceError = error?.message || String(error);
      } finally {
        this.serviceBusy = false;
      }
    },
    async removeServiceShortcut(item) {
      try {
        await fetch("api/services/extra/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: item.id }),
        });
        await this.loadExtraServices();
        await this.fetchStatus();
      } catch (error) {
        this.serviceError = error?.message || String(error);
      }
    },
    openDiagnosis(item) {
      if (!item || !item.url) return;
      this.diagnosisName = item.name || "Service";
      this.diagnosisUrl = item.url;
      this.diagnosisOpen = true;
      this.diagnosisMessage = "";
      this.diagnosisError = null;
      this.runDiagnosis(item.url);
    },
    closeDiagnosis() {
      this.diagnosisOpen = false;
      this.diagnosisStarting = false;
    },
    async runDiagnosis(url) {
      if (!url) return;
      this.diagnosisLoading = true;
      this.diagnosisError = null;
      this.diagnosisMessage = "";
      try {
        const response = await fetch(
          `api/diagnose?url=${encodeURIComponent(url)}`,
          { cache: "no-store" },
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          if (response.status === 403) {
            throw new Error("Diagnosis is available on the local network only.");
          }
          throw new Error(data.error || `HTTP ${response.status}`);
        }
        this.diagnosis = data;
      } catch (error) {
        this.diagnosis = null;
        this.diagnosisError = error?.message || String(error);
      } finally {
        this.diagnosisLoading = false;
      }
    },
    async startDiagnosedService() {
      if (!this.diagnosisUrl || this.diagnosisStarting) return;
      this.diagnosisStarting = true;
      this.diagnosisError = null;
      this.diagnosisMessage = "";
      let message = "";
      try {
        const response = await fetch("api/diagnose/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: this.diagnosisUrl }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
        message = data.message || "Start requested.";
        await this.runDiagnosis(this.diagnosisUrl);
        await this.fetchStatus();
      } catch (error) {
        message = error?.message || String(error);
      } finally {
        this.diagnosisMessage = message;
        this.diagnosisStarting = false;
      }
    },
    toggleSidebar() {
      if (window.innerWidth <= 960) {
        this.sidebarOpen = !this.sidebarOpen;
      } else {
        this.sidebarCollapsed = !this.sidebarCollapsed;
      }
    },
    onSearchInput(value) {
      this.searchText = value;
      this.filterServices(value);
    },
    clearSearch() {
      this.searchText = "";
      this.filterServices("");
      if (this.$refs.searchInput) this.$refs.searchInput.focus();
    },
    toggleFavorite(name) {
      if (!name) return;
      const index = this.favorites.indexOf(name);
      if (index === -1) this.favorites.push(name);
      else this.favorites.splice(index, 1);
      try {
        window.localStorage.setItem(
          FAVORITES_KEY,
          JSON.stringify(this.favorites),
        );
      } catch {
        // Storage can be blocked in private windows.
      }
    },
    clearFavorites() {
      this.favorites.splice(0, this.favorites.length);
      try {
        window.localStorage.setItem(FAVORITES_KEY, "[]");
      } catch {
        // Storage can be blocked in private windows.
      }
    },
    percentWidth(value) {
      const pct = Math.max(0, Math.min(100, Number(value) || 0));
      return `${pct}%`;
    },
    formatUptimeShort(seconds) {
      const total = Math.max(0, Number(seconds) || 0);
      const days = Math.floor(total / 86400);
      const hours = Math.floor((total % 86400) / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      if (days > 0) return `${days}d ${hours}h`;
      if (hours > 0) return `${hours}h ${minutes}m`;
      return `${minutes}m`;
    },
    async fetchStats() {
      try {
        const response = await fetch("api/stats", { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        this.stats = data;
        this.statsError = null;
        this.statsUpdated = Date.now();
      } catch (error) {
        this.statsError = error?.message || String(error);
      }
    },
    async fetchStatus() {
      try {
        const response = await fetch("api/status", { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        this.serviceStatus = (data && data.results) || {};
        this.statusChecked = (data && data.checked) || Math.floor(Date.now() / 1000);
        this.statusError = null;
      } catch (error) {
        this.statusError = error?.message || String(error);
        this.statusChecked = Math.floor(Date.now() / 1000);
      }
    },
    buildDashboard: async function () {
      const defaults = parse(defaultConfig);
      let config;
      try {
        config = await this.getConfig();
        this.currentPage = window.location.hash.substring(1) || "default";

        if (this.currentPage !== "default") {
          let pageConfig = await this.getConfig(
            `assets/${this.currentPage}.yml`,
          );
          config = Object.assign(config, pageConfig);
        }
      } catch (error) {
        console.log(error);
        config = this.handleErrors("⚠️ Error loading configuration", error);
      }
      this.config = merge(defaults, config);
      this.services = this.config.services;
      if (this.currentPage === "default") {
        const params = new URLSearchParams(window.location.search);
        const initialSearch = params.get("search");
        if (initialSearch) {
          this.searchText = initialSearch;
          this.filterServices(initialSearch);
        }
      }

      document.title =
        this.config.documentTitle ||
        [this.config.title, this.config.subtitle].filter(Boolean).join(" | ");

      if (this.config.stylesheet) {
        let stylesheet = "";
        let addtionnal_styles = this.config.stylesheet;
        if (!Array.isArray(addtionnal_styles)) {
          addtionnal_styles = [addtionnal_styles];
        }
        for (const file of addtionnal_styles) {
          stylesheet += `@import "${file}";`;
        }
        this.createStylesheet(stylesheet);
      }
    },
    getConfig: function (path = "assets/config.yml") {
      return fetch(path).then((response) => {
        if (response.status == 404 || response.redirected) {
          this.configNotFound = true;
          return {};
        }

        if (!response.ok) {
          throw Error(`${response.statusText}: ${response.body}`);
        }

        const that = this;
        return response
          .text()
          .then((body) => {
            return parse(body, { merge: true });
          })
          .then(function (config) {
            if (config.externalConfig) {
              return that.getConfig(config.externalConfig);
            }
            return config;
          });
      });
    },
    matchesFilter: function (item) {
      const needle = (this.filter || "").toLowerCase();
      if (!needle) return true;
      return (
        item.name.toLowerCase().includes(needle) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(needle)) ||
        (item.tag && item.tag.toLowerCase().includes(needle)) ||
        (item.keywords && item.keywords.toLowerCase().includes(needle))
      );
    },
    navigateToFirstService: function (target) {
      try {
        const service = this.services[0].items[0];
        window.open(service.url, target || service.target || "_self");
      } catch {
        console.warn("fail to open service");
      }
    },
    filterServices: function (filter) {
      this.filter = (filter || "").toLowerCase();

      if (!this.filter) {
        this.services = this.config.services;
        return;
      }

      const filteredGroups = [];
      for (const group of this.config.services || []) {
        const items = (group.items || []).filter((item) => this.matchesFilter(item));
        if (items.length) {
          filteredGroups.push({ ...group, items });
        }
      }
      this.services = filteredGroups;
    },
    handleErrors: function (title, content) {
      return {
        message: {
          title: title,
          style: "is-danger",
          content: content,
        },
      };
    },
    createStylesheet: function (css) {
      let style = document.createElement("style");
      style.appendChild(document.createTextNode(css));
      document.head.appendChild(style);
    },
  },
};
</script>
