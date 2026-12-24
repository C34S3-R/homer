<template>
  <ul class="sysstats-list storage-tree">
    <li v-for="item in items" :key="item.path" class="storage-node">
      <div class="storage-row">
        <button
          v-if="expandable && item.is_dir && item.path !== '/'"
          type="button"
          class="storage-toggle"
          :aria-expanded="isExpanded(item.path)"
          @click.stop="toggleExpand(item)"
        >
          {{ isExpanded(item.path) ? "▾" : "▸" }}
        </button>
        <span v-else-if="item.path === '/'" class="storage-spacer"></span>
        <span v-else class="storage-spacer"></span>
        <span class="storage-icon" aria-hidden="true">
          <i :class="item.is_dir ? 'fas fa-folder' : 'fas fa-file'"></i>
        </span>
        <span class="path" :title="item.path">{{ displayName(item.path) }}</span>
        <span class="size">{{ item.bytes != null ? formatBytes(item.bytes) : "" }}</span>
        <button
          v-if="!isProtected(item.path)"
          type="button"
          class="storage-actions-btn"
          aria-label="Toggle actions"
          @click.stop="toggleActions(item.path)"
        >
          ⋯
        </button>
      </div>

      <div v-if="actionsOpen[item.path]" class="storage-actions">
        <button
          type="button"
          class="storage-action is-danger"
          :disabled="deleting[item.path]"
          @click.stop="confirmDelete(item)"
        >
          {{ deleting[item.path] ? "Deleting…" : "Delete" }}
        </button>
      </div>

      <div v-if="expandable && item.is_dir && isExpanded(item.path)" class="storage-children">
        <div v-if="loading[item.path]" class="sysstats-muted">
          <span class="sysstats-spinner" aria-hidden="true"></span>
          Loading…
        </div>
        <div v-else-if="error[item.path]" class="sysstats-panel-error">
          {{ error[item.path] }}
        </div>
        <StorageTree
          v-else
          :items="children[item.path] || []"
          :expandable="expandable"
          @changed="$emit('changed')"
        />
      </div>
    </li>
  </ul>
</template>

<script setup>
import { ref } from "vue";

defineProps({
  items: { type: Array, default: () => [] },
  expandable: { type: Boolean, default: true },
});

const emit = defineEmits(["changed"]);

const expanded = ref({});
const actionsOpen = ref({});
const loading = ref({});
const error = ref({});
const children = ref({});
const deleting = ref({});

function isExpanded(path) {
  return !!expanded.value[path];
}

const PROTECTED = ["/", "/bin", "/boot", "/dev", "/etc", "/lib", "/lib64", "/proc", "/root", "/sbin", "/sys", "/usr", "/var"];

function isProtected(path) {
  if (!path) return false;
  if (PROTECTED.indexOf(path) !== -1) return true;
  for (const p of PROTECTED) {
    if (p !== "/" && String(path).startsWith(p + "/")) return true;
  }
  // Never let the dashboard delete itself.
  if (String(path).startsWith("/home/admin/homepage")) return true;
  return false;
}

function displayName(path) {
  if (!path) return "";
  const parts = String(path).split("/").filter(Boolean);
  return parts.length ? parts[parts.length - 1] : path;
}

function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  const units = ["B", "KB", "MB", "GB", "TB"];
  let index = 0;
  let size = value;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  return `${size.toFixed(size >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
}

async function toggleExpand(item) {
  if (!item || !item.is_dir) return;
  if (expanded.value[item.path]) {
    delete expanded.value[item.path];
    return;
  }
  expanded.value[item.path] = true;
  if (!children.value[item.path]) {
    loading.value[item.path] = true;
    error.value[item.path] = null;
    try {
      const r = await fetch(
        "/api/storage/list?path=" + encodeURIComponent(item.path)
      );
      if (!r.ok) throw new Error(await r.text());
      const data = await r.json();
      if (data.error) throw new Error(data.error);
      children.value[item.path] = data.entries || [];
    } catch (e) {
      error.value[item.path] = `Could not list folder (${e?.message || e})`;
    } finally {
      loading.value[item.path] = false;
    }
  }
}

function toggleActions(path) {
  actionsOpen.value[path] = !actionsOpen.value[path];
}

async function confirmDelete(item) {
  const isDir = !!item.is_dir;
  const msg = isDir
    ? `Delete folder "${item.path}" and ALL of its contents? This cannot be undone.`
    : `Delete file "${item.path}"? This cannot be undone.`;
  if (!window.confirm(msg)) return;
  deleting.value[item.path] = true;
  try {
    const r = await fetch("/api/storage/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: item.path }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.error) {
      window.alert(`Delete failed: ${data.error || r.statusText}`);
      return;
    }
    // Remove from any cached children lists.
    for (const key of Object.keys(children.value)) {
      children.value[key] = (children.value[key] || []).filter(
        (e) => e.path !== item.path && !String(e.path).startsWith(item.path + "/")
      );
    }
    delete expanded.value[item.path];
    delete actionsOpen.value[item.path];
    emit("changed");
  } catch (e) {
    window.alert(`Delete failed: ${e?.message || e}`);
  } finally {
    deleting.value[item.path] = false;
  }
}
</script>

<style scoped>
.storage-tree {
  margin: 0;
}

.storage-node {
  padding: 4px 2px;
}

.storage-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.storage-toggle {
  flex: 0 0 auto;
  width: 18px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text, #222);
  cursor: pointer;
  font-size: 0.75rem;
}

.storage-spacer {
  flex: 0 0 18px;
}

.storage-icon {
  flex: 0 0 auto;
  opacity: 0.7;
  font-size: 0.8rem;
  color: var(--highlight-secondary, #636b2f);
}

.storage-row .path {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.76rem;
}

.storage-row .size {
  flex: 0 0 auto;
  font-variant-numeric: tabular-nums;
  font-size: 0.72rem;
  opacity: 0.75;
  white-space: nowrap;
}

.storage-actions-btn {
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--text, #222);
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
}

.storage-actions-btn:hover {
  background: rgba(127, 127, 127, 0.18);
}

.storage-actions {
  display: flex;
  gap: 6px;
  padding: 4px 0 4px 26px;
}

.storage-action {
  padding: 3px 10px;
  font-size: 0.72rem;
  font-weight: 600;
  border: 1px solid rgba(127, 127, 127, 0.4);
  border-radius: 999px;
  background: transparent;
  color: var(--text, #222);
  cursor: pointer;
}

.storage-action.is-danger {
  color: #ff8a94;
  border-color: rgba(255, 138, 148, 0.5);
}

.storage-action:disabled {
  opacity: 0.45;
  cursor: default;
}

.storage-children {
  margin-left: 18px;
  padding-left: 8px;
  border-left: 1px dashed rgba(127, 127, 127, 0.25);
}
</style>
