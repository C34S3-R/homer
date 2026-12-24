<template>
  <div class="card ctf">
    <header class="ctf-hero">
      <div class="ctf-hero-copy">
        <p class="ctf-kicker">
          <i class="fas fa-terminal" aria-hidden="true"></i>
          Offensive security training grounds
        </p>
        <h2>CTF Arena</h2>
        <p class="ctf-hero-lede">
          {{ totalCount }} challenges across {{ categories.length }} disciplines.
          Solve labs, submit flags, and watch your skill database level up.
        </p>
        <div class="ctf-hero-actions">
          <button
            v-if="featured"
            type="button"
            class="ctf-btn ctf-btn-light"
            @click="openChallenge(featured)"
          >
            <i class="fas fa-bolt" aria-hidden="true"></i>
            Start the Vaccine lab
          </button>
          <button type="button" class="ctf-btn ctf-btn-ghost" @click="jumpToCatalog">
            Browse all challenges
          </button>
          <span class="ctf-sync" :class="saveState" :title="syncTitle">
            <i
              :class="
                saveState === 'saved'
                  ? 'fas fa-cloud-arrow-up'
                  : 'fas fa-hard-drive'
              "
              aria-hidden="true"
            ></i>
            {{ saveLabel }}
          </span>
        </div>
      </div>
      <div class="ctf-stats" aria-label="CTF progress summary">
        <div class="ctf-stat">
          <b>{{ solvedCount }}<small>/{{ totalCount }}</small></b>
          <span>Solved</span>
        </div>
        <div class="ctf-stat">
          <b>{{ earnedPoints }}<small>/{{ totalPoints }}</small></b>
          <span>Points</span>
        </div>
        <div class="ctf-stat">
          <b>{{ rank }}</b>
          <span>Rank</span>
        </div>
        <div class="ctf-stat">
          <b>{{ activeSkillCount }}</b>
          <span>Skills active</span>
        </div>
      </div>
      <div class="ctf-hero-progress" aria-hidden="true">
        <i :style="{ width: overallPercent + '%' }"></i>
      </div>
    </header>

    <div class="ctf-body">
      <section v-if="featured" class="ctf-featured">
        <div class="ctf-featured-copy">
          <p class="ctf-kicker ctf-kicker-dark">Start here · live target</p>
          <h3>{{ featured.title }}</h3>
          <p>{{ featured.summary }}</p>
          <p class="ctf-target">
            Target:
            <code>{{ labOrigin }}/lab/vaccine/</code>
          </p>
        </div>
        <div class="ctf-featured-side">
          <div class="ctf-mini-term" aria-hidden="true">
            <div class="ctf-mini-bar">
              <span></span><span></span><span></span>
              <em>www-data@vaccine</em>
            </div>
            <pre>root@vaccine:~# sudo -l
(root) NOPASSWD: /usr/bin/cat /home/ubuntu/flag.txt
root@vaccine:~# sudo cat /home/ubuntu/flag.txt
FLAG{••••••••••••••••••••••}</pre>
          </div>
          <div class="ctf-featured-buttons">
            <a
              class="ctf-btn ctf-btn-solid"
              :href="featured.lab"
              target="_blank"
              rel="noopener noreferrer"
            >
              Launch lab
              <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>
            </a>
            <button
              type="button"
              class="ctf-btn ctf-btn-ghost"
              @click="openChallenge(featured)"
            >
              Read the brief
            </button>
          </div>
          <p v-if="isSolved(featured.id)" class="ctf-lab-cleared">
            <i class="fas fa-circle-check" aria-hidden="true"></i>
            Lab cleared
          </p>
        </div>
      </section>

      <section ref="catalog" class="ctf-section">
        <div class="ctf-section-head">
          <div>
            <p class="ctf-kicker ctf-kicker-dark">The library</p>
            <h3>Challenge catalogue</h3>
          </div>
          <div class="ctf-head-actions">
            <button
              type="button"
              class="ctf-btn ctf-btn-ghost ctf-reset"
              :class="{ armed: labResetArmed }"
              :title="labsNote"
              @click="armLabReset"
            >
              <i class="fas fa-flask" aria-hidden="true"></i>
              {{ labResetArmed ? "Confirm lab reset" : "Reset labs" }}
            </button>
            <button
              type="button"
              class="ctf-btn ctf-btn-ghost ctf-reset"
              :class="{ armed: resetArmed }"
              @click="armReset"
            >
              <i class="fas fa-rotate-left" aria-hidden="true"></i>
              {{ resetArmed ? "Confirm reset" : "Reset progress" }}
            </button>
          </div>
        </div>

        <div class="ctf-cats" role="group" aria-label="Filter by category">
          <button
            type="button"
            class="ctf-chip"
            :class="{ active: activeCategory === 'all' }"
            @click="activeCategory = 'all'"
          >
            All
            <span>{{ challenges.length }}</span>
          </button>
          <button
            v-for="category in categories"
            :key="category.id"
            type="button"
            class="ctf-chip"
            :class="{ active: activeCategory === category.id }"
            :title="category.blurb"
            @click="activeCategory = category.id"
          >
            <i :class="category.icon" aria-hidden="true"></i>
            {{ category.name }}
            <span>{{ categoryCounts[category.id] || 0 }}</span>
          </button>
        </div>

        <div class="ctf-toolbar">
          <label class="ctf-search">
            <i class="fas fa-magnifying-glass" aria-hidden="true"></i>
            <input
              v-model="search"
              type="search"
              placeholder="Search title, skill, tool or source…"
              aria-label="Search challenges"
            />
          </label>
          <label class="ctf-select">
            <span>Difficulty</span>
            <select v-model="difficulty" aria-label="Filter by difficulty">
              <option value="all">All</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="insane">Insane</option>
            </select>
          </label>
          <label class="ctf-select">
            <span>Status</span>
            <select v-model="status" aria-label="Filter by status">
              <option value="all">All</option>
              <option value="unsolved">Unsolved</option>
              <option value="solved">Solved</option>
            </select>
          </label>
          <button
            v-if="filtersActive"
            type="button"
            class="ctf-btn ctf-btn-ghost"
            @click="clearFilters"
          >
            Clear filters
          </button>
        </div>

        <p class="ctf-result-count" aria-live="polite">
          Showing {{ filtered.length }} of {{ challenges.length }} challenges
        </p>

        <div v-if="filtered.length" class="ctf-grid">
          <article
            v-for="challenge in filtered"
            :key="challenge.id"
            class="ctf-card"
            :class="{ solved: isSolved(challenge.id) }"
            role="button"
            tabindex="0"
            :aria-label="`Open ${challenge.title}`"
            @click="openChallenge(challenge)"
            @keydown.enter.prevent="openChallenge(challenge)"
            @keydown.space.prevent="openChallenge(challenge)"
          >
            <div class="ctf-card-top">
              <span class="ctf-cat">
                <i :class="categoryIcon(challenge.category)" aria-hidden="true"></i>
                {{ categoryName(challenge.category) }}
              </span>
              <span class="ctf-diff" :class="challenge.difficulty">
                {{ challenge.difficulty }}
              </span>
            </div>
            <h4>{{ challenge.title }}</h4>
            <p class="ctf-summary">{{ challenge.summary }}</p>
            <div class="ctf-card-foot">
              <span class="ctf-points">{{ challenge.points }} pts</span>
              <span v-if="isSolved(challenge.id)" class="ctf-solved">
                <i class="fas fa-circle-check" aria-hidden="true"></i>
                Solved
              </span>
              <span v-else-if="challenge.lab" class="ctf-live">
                <i class="fas fa-satellite-dish" aria-hidden="true"></i>
                Live lab
              </span>
              <span v-else-if="challenge.url" class="ctf-live ctf-live-ext">
                <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>
                Target
              </span>
              <span v-else-if="rangeFor(challenge)" class="ctf-live ctf-live-ext">
                <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>
                Practice range
              </span>
              <span v-else class="ctf-open">Brief →</span>
            </div>
          </article>
        </div>
        <div v-else class="ctf-empty">
          <i class="fas fa-folder-open" aria-hidden="true"></i>
          <p>No challenges match those filters.</p>
          <button type="button" class="ctf-btn ctf-btn-solid" @click="clearFilters">
            Show everything
          </button>
        </div>
      </section>

      <section class="ctf-section ctf-chart-section">
        <div class="ctf-section-head">
          <div>
            <p class="ctf-kicker ctf-kicker-dark">Where you stand</p>
            <h3>Skills chart</h3>
          </div>
          <div class="ctf-chart-tools">
            <span class="ctf-chart-aside">
              {{ solvedCount }}/{{ totalCount }} solved ·
              {{ activeSkillCount }} skills active
            </span>
            <div class="ctf-seg" role="group" aria-label="Chart view">
              <button
                type="button"
                :class="{ active: chartView === 'bars' }"
                @click="chartView = 'bars'"
              >
                Bars
              </button>
              <button
                type="button"
                :class="{ active: chartView === 'radar' }"
                @click="chartView = 'radar'"
              >
                Radar
              </button>
            </div>
          </div>
        </div>
        <div class="ctf-chart">
          <div class="ctf-chart-donut">
            <svg viewBox="0 0 120 120" role="img" aria-label="Overall completion">
              <circle class="ctf-ring-track" cx="60" cy="60" r="52" />
              <circle
                class="ctf-ring-value"
                cx="60"
                cy="60"
                r="52"
                :stroke-dasharray="donutDash"
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div class="ctf-chart-donut-label">
              <b>{{ overallPercent }}%</b>
              <span>{{ earnedPoints }} / {{ totalPoints }} pts</span>
            </div>
          </div>
          <div v-if="chartView === 'bars'" class="ctf-chart-bars">
            <div
              v-for="row in categoryRows"
              :key="row.id"
              class="ctf-chart-row"
            >
              <span class="ctf-chart-name" :title="row.name">
                <i :class="row.icon" aria-hidden="true"></i>
                {{ row.name }}
              </span>
              <div
                class="ctf-chart-track"
                :title="`${row.solved}/${row.total} solved · ${row.earned}/${row.points} pts`"
              >
                <i
                  :style="{
                    width: (row.total ? (row.solved / row.total) * 100 : 0) + '%',
                  }"
                ></i>
              </div>
              <span class="ctf-chart-value">{{ row.solved }}/{{ row.total }}</span>
            </div>
          </div>
          <div v-else class="ctf-radar">
            <svg
              viewBox="0 0 260 260"
              role="img"
              aria-label="Completion per track"
            >
              <polygon
                v-for="(ring, index) in radar.rings"
                :key="`ring-${index}`"
                class="ctf-radar-ring"
                :points="ring"
              />
              <line
                v-for="axis in radar.axes"
                :key="axis.id"
                class="ctf-radar-axis"
                x1="130"
                y1="130"
                :x2="axis.x2"
                :y2="axis.y2"
              />
              <polygon class="ctf-radar-area" :points="radar.polygon" />
              <circle
                v-for="dot in radar.dots"
                :key="`dot-${dot.id}`"
                class="ctf-radar-dot"
                :cx="dot.x"
                :cy="dot.y"
                r="3.2"
              >
                <title>{{ dot.name }}: {{ dot.solved }}/{{ dot.total }}</title>
              </circle>
              <text
                v-for="label in radar.labels"
                :key="`label-${label.id}`"
                class="ctf-radar-label"
                :x="label.x"
                :y="label.y"
                :text-anchor="label.anchor"
              >
                {{ label.name }}
              </text>
            </svg>
          </div>
        </div>
        <p class="ctf-note ctf-chart-note">
          <template v-if="solvedCount">
            <template v-if="chartView === 'bars'">
              Each bar is one track: solved challenges over the challenges it offers.
            </template>
            <template v-else>
              Each spoke is one track; the further out it reaches, the more of that
              track you have cleared. The outline is your overall shape.
            </template>
          </template>
          <template v-else>
            No challenges solved yet — clear a lab and every bar here starts filling in.
          </template>
        </p>
      </section>

      <section class="ctf-section ctf-skills-section">
        <div class="ctf-section-head">
          <div>
            <p class="ctf-kicker ctf-kicker-dark">Progress database</p>
            <h3>Skills matrix</h3>
          </div>
          <div class="ctf-seg" role="group" aria-label="Skill view">
            <button
              type="button"
              :class="{ active: skillView === 'web' }"
              @click="skillView = 'web'"
            >
              Web focus
            </button>
            <button
              type="button"
              :class="{ active: skillView === 'active' }"
              @click="skillView = 'active'"
            >
              Earned
            </button>
            <button
              type="button"
              :class="{ active: skillView === 'all' }"
              @click="skillView = 'all'"
            >
              All
            </button>
          </div>
        </div>
        <p class="ctf-note">
          Experience is the sum of points from solved challenges that train each
          skill. Levels are per-skill; rank follows your total score.
        </p>
        <div class="ctf-skill-grid">
          <div
            v-for="skill in visibleSkills"
            :key="skill.id"
            class="ctf-skill-row"
            :class="{ dormant: skill.xp === 0 }"
          >
            <div class="ctf-skill-head">
              <span>{{ skill.name }}</span>
              <span class="ctf-level">LVL {{ skill.level }}</span>
            </div>
            <div class="ctf-bar" aria-hidden="true">
              <i :style="{ width: skill.percent + '%' }"></i>
            </div>
            <div class="ctf-skill-meta">
              <span>{{ skill.xp }} XP</span>
              <span>{{ skill.solved }}/{{ skill.total }} labs</span>
              <span v-if="skill.next">{{ skill.next - skill.xp }} to next</span>
              <span v-else>maxed</span>
            </div>
          </div>
          <p v-if="!visibleSkills.length" class="ctf-empty-inline">
            Solve a challenge to start earning skill XP.
          </p>
        </div>

        <div v-if="recentSolves.length" class="ctf-recent">
          <h4>Recent activity</h4>
          <ul>
            <li v-for="entry in recentSolves" :key="entry.id">
              <span class="ctf-recent-dot" aria-hidden="true"></span>
              <span class="ctf-recent-title">{{ entry.title }}</span>
              <span class="ctf-recent-meta">
                +{{ entry.points }} XP · {{ formatDate(entry.at) }}
              </span>
            </li>
          </ul>
        </div>
      </section>

      <footer class="ctf-foot">
        <span>
          <i class="fas fa-shield-halved" aria-hidden="true"></i>
          Practice only on systems you own or have written permission to test.
        </span>
        <span>Progress: {{ saveLabel }}.</span>
      </footer>
    </div>

    <Teleport to="body">
      <div
        v-if="selected"
        class="ctf-modal"
        @click.self="closeChallenge"
      >
      <section
        ref="dialog"
        class="ctf-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ctf-dialog-title"
        tabindex="-1"
      >
        <header class="ctf-dialog-head">
          <div>
            <p class="ctf-kicker ctf-kicker-dark">
              {{ categoryName(selected.category) }}
            </p>
            <h3 id="ctf-dialog-title">{{ selected.title }}</h3>
          </div>
          <div class="ctf-dialog-actions">
            <span class="ctf-diff" :class="selected.difficulty">
              {{ selected.difficulty }}
            </span>
            <span class="ctf-points">{{ selected.points }} pts</span>
            <button
              type="button"
              class="ctf-icon-btn"
              aria-label="Close challenge"
              @click="closeChallenge"
            >
              ×
            </button>
          </div>
        </header>

        <div class="ctf-dialog-body">
          <section class="ctf-brief ctf-desc">
          <h4>Description</h4>
          <p class="ctf-dialog-summary">{{ selected.summary }}</p>
          <p v-if="selected.description" class="ctf-dialog-summary">
            {{ selected.description }}
          </p>
        </section>

          <div class="ctf-labbox">
            <div class="ctf-labbox-copy">
              <h4>
                <i
                  :class="
                    selected.lab
                      ? 'fas fa-satellite-dish'
                      : selected.url
                        ? 'fas fa-arrow-up-right-from-square'
                        : selectedRange
                          ? 'fas fa-arrow-up-right-from-square'
                          : 'fas fa-flag-checkered'
                  "
                  aria-hidden="true"
                ></i>
                {{
                  selected.lab
                    ? "Live target"
                    : selected.url
                      ? "Target"
                      : selectedRange
                        ? "Practice range"
                        : "Completion"
                }}
              </h4>
              <p v-if="selected.lab">
                The lab is hosted on this machine. Open it in a new tab, work the
                chain, then paste the flag you captured. SQL and file stages are
                live; the post-exploitation shell is a sandboxed filesystem model,
                so no host commands are executed.
              </p>
              <p v-else-if="selected.url">
                This challenge points at a target you host or a platform of your
                choice. Open it in a new tab, work the challenge, then paste the
                flag you captured.
              </p>
              <p v-else-if="selectedRange">
                This one runs on {{ selectedRange.name }}, not on this server.
                Open the range in a new tab, work the challenge there, then paste
                the flag you captured. Progress and flags stay in this dashboard.
              </p>
              <p v-else>
                Run this exercise in your own lab or on the linked platform, then
                log the solve here.
              </p>
            </div>
            <div class="ctf-labbox-actions">
              <a
                v-if="selected.lab"
                class="ctf-btn ctf-btn-solid"
                :href="selected.lab"
                target="_blank"
                rel="noopener noreferrer"
              >
                Launch target
                <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>
              </a>
              <a
                v-else-if="selected.url"
                class="ctf-btn ctf-btn-solid"
                :href="selected.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open target
                <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>
              </a>
              <a
                v-else-if="selectedRange"
                class="ctf-btn ctf-btn-solid"
                :href="selectedRange.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open practice range
                <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>
              </a>
              <div class="ctf-capture">
                <label class="ctf-capture-label" :for="`ctf-flag-${selected.id}`">
                  <i class="fas fa-flag" aria-hidden="true"></i>
                  Flag you found
                </label>
                <div class="ctf-capture-row">
                  <input
                    :id="`ctf-flag-${selected.id}`"
                    v-model="flagInput"
                    type="text"
                    placeholder="FLAG{...} — paste the flag here"
                    autocomplete="off"
                    spellcheck="false"
                    aria-label="Flag you found"
                    @input="queueCaptured"
                  />
                  <button
                    type="button"
                    class="ctf-btn ctf-btn-ghost"
                    @click="saveCaptured"
                  >
                    Save
                  </button>
                  <button
                    v-if="selected.flag && !isSolved(selected.id)"
                    type="button"
                    class="ctf-btn ctf-btn-solid"
                    @click="submitFlag"
                  >
                    Verify
                  </button>
                </div>
                <p class="ctf-capture-help">
                  Saved with your progress, so you can read it back any time.
                  <span v-if="capturedSaved" class="ctf-capture-ok">
                    <i class="fas fa-circle-check" aria-hidden="true"></i>
                    saved
                  </span>
                </p>
                <p v-if="flagError" class="ctf-flag-error" role="alert">
                  {{ flagError }}
                </p>
                <p v-if="isSolved(selected.id)" class="ctf-flag-ok">
                  <i class="fas fa-circle-check" aria-hidden="true"></i>
                  Solved — {{ selected.points }} XP banked
                  <button type="button" class="ctf-linkbtn" @click="toggleSolved(selected)">
                    undo
                  </button>
                </p>
                <button
                  v-else-if="!selected.flag"
                  type="button"
                  class="ctf-btn ctf-btn-solid"
                  @click="toggleSolved(selected)"
                >
                  Mark as solved
                </button>
                <p
                  v-if="attemptsFor(selected) > 0 && !isSolved(selected.id)"
                  class="ctf-attempts"
                >
                  {{ attemptsFor(selected) }} attempt{{
                    attemptsFor(selected) === 1 ? "" : "s"
                  }}
                  so far
                </p>
              </div>
            </div>
          </div>

          <details class="ctf-hint">
            <summary>Need a nudge? (small hint)</summary>
            <p>{{ selected.hint }}</p>
          </details>

          <button
            type="button"
            class="ctf-writeup-toggle"
            :aria-expanded="writeupOpen"
            @click="writeupOpen = !writeupOpen"
          >
            <i
              :class="writeupOpen ? 'fas fa-eye-slash' : 'fas fa-eye'"
              aria-hidden="true"
            ></i>
            {{ writeupOpen ? "Hide the writeup" : "Reveal the writeup (spoilers)" }}
          </button>

          <div v-if="writeupOpen" class="ctf-writeup">
            <section>
              <h4>Attack path</h4>
              <ol class="ctf-path">
                <li v-for="(step, index) in selected.path" :key="index">
                  {{ step }}
                </li>
              </ol>
            </section>

            <section v-if="selected.steps">
              <h4>Step by step</h4>
              <div
                v-for="step in selected.steps"
                :key="step.title"
                class="ctf-step"
              >
                <h5>{{ step.title }}</h5>
                <div class="ctf-cmd">
                  <pre>{{ step.cmd }}</pre>
                  <button
                    type="button"
                    class="ctf-copy"
                    aria-label="Copy command"
                    @click="copy(step.cmd)"
                  >
                    copy
                  </button>
                </div>
                <p>{{ step.why }}</p>
              </div>
            </section>

            <section>
              <h4>Tools used</h4>
              <div
                v-for="(tool, index) in selected.tools"
                :key="`${tool.name}-${index}`"
                class="ctf-tool"
              >
                <div class="ctf-tool-head">
                  <b>{{ tool.name }}</b>
                  <button
                    type="button"
                    class="ctf-copy"
                    aria-label="Copy tool command"
                    @click="copy(tool.cmd)"
                  >
                    copy
                  </button>
                </div>
                <pre>{{ tool.cmd }}</pre>
                <p>{{ tool.why }}</p>
              </div>
            </section>

            <section>
              <h4>Flags used</h4>
              <ul class="ctf-flaglist">
                <li v-for="flag in selected.flags" :key="flag">{{ flag }}</li>
              </ul>
            </section>

            <section v-if="selected.lessons">
              <h4>Defender notes</h4>
              <ul class="ctf-lessons">
                <li v-for="lesson in selected.lessons" :key="lesson">{{ lesson }}</li>
              </ul>
            </section>

            <p v-if="selected.flag" class="ctf-final-flag">
              Final flag:
              <code>{{ isSolved(selected.id) ? selected.flag : "••••••••••••••••••••••" }}</code>
            </p>
          </div>
        </div>
      </section>
    </div>
    </Teleport>

    <transition name="ctf-toast">
      <div v-if="toast" class="ctf-toast" role="status">{{ toast }}</div>
    </transition>
  </div>
</template>

<script>
import service from "@/mixins/service.js";
import {
  CATEGORIES,
  CATEGORY_BY_ID,
  CHALLENGES,
  SKILL_META,
  rangeFor,
} from "./ctf/index.js";

const STORAGE_KEY = "homer-ctf-progress-v1";
const LEVELS = [0, 50, 120, 220, 360, 540, 780, 1100, 1500, 2000];
const RANKS = [
  [0, "Script Kiddie"],
  [100, "Initiate"],
  [250, "Operator"],
  [500, "Exploit Dev"],
  [900, "Red Teamer"],
  [1500, "Elite Operator"],
];

function emptyProgress() {
  return { solved: {}, attempts: {}, captured: {} };
}

export default {
  name: "CtfHub",
  mixins: [service],
  props: {
    item: Object,
  },
  data() {
    return {
      challenges: CHALLENGES,
      categories: CATEGORIES,
      categoryById: CATEGORY_BY_ID,
      skillMeta: SKILL_META,
      activeCategory: "all",
      difficulty: "all",
      status: "all",
      search: "",
      skillView: "web",
      chartView: "bars",
      selected: null,
      writeupOpen: false,
      progress: emptyProgress(),
      saveState: "idle",
      flagInput: "",
      flagError: "",
      capturedSaved: false,
      toast: "",
      resetArmed: false,
      labResetArmed: false,
      toastTimer: null,
      resetTimer: null,
      labResetTimer: null,
      captureTimer: null,
      previousOverflow: "",
    };
  },
  computed: {
    totalCount() {
      return this.challenges.length;
    },
    totalPoints() {
      return this.challenges.reduce((sum, challenge) => sum + challenge.points, 0);
    },
    solvedChallenges() {
      return this.challenges.filter((challenge) => this.isSolved(challenge.id));
    },
    solvedCount() {
      return this.solvedChallenges.length;
    },
    earnedPoints() {
      return this.solvedChallenges.reduce(
        (sum, challenge) => sum + challenge.points,
        0,
      );
    },
    overallPercent() {
      return this.totalCount
        ? Math.round((this.solvedCount / this.totalCount) * 100)
        : 0;
    },
    rank() {
      let name = RANKS[0][1];
      for (const [threshold, label] of RANKS) {
        if (this.earnedPoints >= threshold) name = label;
      }
      return name;
    },
    featured() {
      return this.challenges.find((challenge) => challenge.id === "web-vaccine");
    },
    selectedRange() {
      return this.selected ? rangeFor(this.selected) : null;
    },
    labOrigin() {
      if (typeof window === "undefined") return "";
      return window.location.origin;
    },
    categoryCounts() {
      const counts = {};
      for (const challenge of this.challenges) {
        counts[challenge.category] = (counts[challenge.category] || 0) + 1;
      }
      return counts;
    },
    categoryRows() {
      return this.categories.map((category) => {
        const items = this.challenges.filter(
          (challenge) => challenge.category === category.id,
        );
        const solved = items.filter((challenge) => this.isSolved(challenge.id));
        return {
          id: category.id,
          name: category.name,
          short: category.short || category.name,
          icon: category.icon,
          solved: solved.length,
          total: items.length,
          earned: solved.reduce((sum, challenge) => sum + challenge.points, 0),
          points: items.reduce((sum, challenge) => sum + challenge.points, 0),
        };
      });
    },
    radar() {
      const rows = this.categoryRows;
      const count = rows.length || 1;
      const cx = 130;
      const cy = 130;
      const radius = 88;
      const at = (index, ratio) => {
        const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
        return {
          x: cx + Math.cos(angle) * radius * ratio,
          y: cy + Math.sin(angle) * radius * ratio,
        };
      };
      const rings = [0.25, 0.5, 0.75, 1].map((ratio) =>
        rows
          .map((row, index) => {
            const point = at(index, ratio);
            return `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
          })
          .join(" "),
      );
      const axes = rows.map((row, index) => {
        const point = at(index, 1);
        return { id: row.id, x2: point.x.toFixed(1), y2: point.y.toFixed(1) };
      });
      const dots = rows.map((row, index) => {
        const ratio = row.total ? row.solved / row.total : 0;
        const point = at(index, ratio);
        return {
          id: row.id,
          name: row.name,
          solved: row.solved,
          total: row.total,
          x: point.x.toFixed(1),
          y: point.y.toFixed(1),
        };
      });
      const labels = rows.map((row, index) => {
        const point = at(index, 1.17);
        const offset = point.x - cx;
        return {
          id: row.id,
          name: row.short,
          x: point.x.toFixed(1),
          y: (point.y + 3).toFixed(1),
          anchor: offset > 14 ? "start" : offset < -14 ? "end" : "middle",
        };
      });
      return {
        rings,
        axes,
        dots,
        labels,
        polygon: dots.map((dot) => `${dot.x},${dot.y}`).join(" "),
      };
    },
    donutDash() {
      const circumference = 2 * Math.PI * 52;
      const filled = (this.overallPercent / 100) * circumference;
      return `${filled.toFixed(1)} ${(circumference - filled).toFixed(1)}`;
    },
    filtered() {
      const needle = this.search.trim().toLowerCase();
      return this.challenges.filter((challenge) => {
        if (
          this.activeCategory !== "all" &&
          challenge.category !== this.activeCategory
        ) {
          return false;
        }
        if (this.difficulty !== "all" && challenge.difficulty !== this.difficulty) {
          return false;
        }
        const solved = this.isSolved(challenge.id);
        if (this.status === "solved" && !solved) return false;
        if (this.status === "unsolved" && solved) return false;
        if (!needle) return true;
        const haystack = [
          challenge.title,
          challenge.summary,
          challenge.source,
          this.categoryName(challenge.category),
          ...challenge.skills.map((skill) => this.skillMeta[skill] || skill),
          ...challenge.tools.map((tool) => tool.name),
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(needle);
      });
    },
    filtersActive() {
      return (
        this.activeCategory !== "all" ||
        this.difficulty !== "all" ||
        this.status !== "all" ||
        this.search.trim() !== ""
      );
    },
    skillRows() {
      return Object.entries(this.skillMeta)
        .map(([id, name]) => {
          const related = this.challenges.filter((challenge) =>
            challenge.skills.includes(id),
          );
          const solved = related.filter((challenge) =>
            this.isSolved(challenge.id),
          );
          const xp = solved.reduce(
            (sum, challenge) => sum + challenge.points,
            0,
          );
          let level = 1;
          for (let index = 0; index < LEVELS.length; index += 1) {
            if (xp >= LEVELS[index]) level = index + 1;
          }
          const base = LEVELS[level - 1] ?? 0;
          const next = LEVELS[level] ?? null;
          const percent = next
            ? Math.max(0, Math.min(100, Math.round(((xp - base) / (next - base)) * 100)))
            : 100;
          return {
            id,
            name,
            xp,
            solved: solved.length,
            total: related.length,
            level,
            next,
            percent,
          };
        })
        .sort((left, right) => right.xp - left.xp || left.name.localeCompare(right.name));
    },
    activeSkillCount() {
      return this.skillRows.filter((skill) => skill.xp > 0).length;
    },
    visibleSkills() {
      if (this.skillView === "active") {
        return this.skillRows.filter((skill) => skill.xp > 0);
      }
      if (this.skillView === "web") {
        const webSkills = new Set(
          this.challenges
            .filter((challenge) => challenge.category === "web")
            .flatMap((challenge) => challenge.skills),
        );
        return this.skillRows.filter((skill) => webSkills.has(skill.id));
      }
      return this.skillRows;
    },
    recentSolves() {
      return this.solvedChallenges
        .map((challenge) => ({
          id: challenge.id,
          title: challenge.title,
          points: challenge.points,
          at: this.progress.solved[challenge.id]?.at,
        }))
        .sort((left, right) =>
          String(right.at || "").localeCompare(String(left.at || "")),
        )
        .slice(0, 5);
    },
    saveLabel() {
      return {
        saved: "Synced",
        local: "Local only",
        saving: "Saving…",
        idle: "Ready",
      }[this.saveState];
    },
    labsNote() {
      return "Clears lab uploads, stage progress and lab sessions on the server. Your challenge progress is untouched.";
    },
    syncTitle() {
      return this.saveState === "saved"
        ? "Progress is stored on this server and mirrored to this browser."
        : "Progress is stored in this browser only (the server API is unavailable or this client is not on the LAN).";
    },
  },
  mounted() {
    this.loadProgress();
    window.addEventListener("keydown", this.onKeydown);
  },
  beforeUnmount() {
    window.removeEventListener("keydown", this.onKeydown);
    this.clearTimers();
    document.body.style.overflow = this.previousOverflow;
  },
  methods: {
    isSolved(id) {
      return Boolean(this.progress.solved[id]);
    },
    attemptsFor(challenge) {
      return Number(this.progress.attempts[challenge.id]) || 0;
    },
    categoryName(id) {
      return this.categoryById[id]?.name || id;
    },
    categoryIcon(id) {
      return this.categoryById[id]?.icon || "fas fa-flag";
    },
    rangeFor(challenge) {
      return rangeFor(challenge);
    },
    formatDate(value) {
      if (!value) return "just now";
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return "just now";
      return date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
    },
    openChallenge(challenge) {
      this.selected = challenge;
      this.writeupOpen = false;
      this.flagInput = this.progress.captured?.[challenge.id] || "";
      this.flagError = "";
      this.capturedSaved = false;
      this.previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      this.$nextTick(() => this.$refs.dialog?.focus());
    },
    closeChallenge() {
      this.selected = null;
      document.body.style.overflow = this.previousOverflow;
    },
    onKeydown(event) {
      if (event.key === "Escape" && this.selected) {
        this.closeChallenge();
      }
    },
    submitFlag() {
      if (!this.selected?.flag) return;
      const value = this.flagInput.trim();
      if (!value) return;
      if (value === this.selected.flag) {
        this.storeCaptured(this.selected.id, value);
        this.recordSolve(this.selected);
        this.flagError = "";
        this.capturedSaved = true;
        this.showToast("Flag accepted — skill XP updated");
      } else {
        const id = this.selected.id;
        this.progress.attempts = {
          ...this.progress.attempts,
          [id]: this.attemptsFor(this.selected) + 1,
        };
        this.flagError = "That flag is not correct. Keep digging.";
        this.persist();
      }
    },
    storeCaptured(id, value) {
      const captured = { ...this.progress.captured };
      const text = String(value || "").trim();
      if (text) captured[id] = text;
      else delete captured[id];
      this.progress.captured = captured;
    },
    queueCaptured() {
      if (!this.selected) return;
      this.storeCaptured(this.selected.id, this.flagInput);
      this.capturedSaved = false;
      clearTimeout(this.captureTimer);
      this.captureTimer = setTimeout(async () => {
        await this.persist();
        this.capturedSaved = true;
      }, 700);
    },
    async saveCaptured() {
      if (!this.selected) return;
      clearTimeout(this.captureTimer);
      this.storeCaptured(this.selected.id, this.flagInput);
      await this.persist();
      this.capturedSaved = true;
      this.showToast("Flag saved to your progress database");
    },
    toggleSolved(challenge) {
      if (this.isSolved(challenge.id)) {
        const solved = { ...this.progress.solved };
        delete solved[challenge.id];
        this.progress.solved = solved;
        this.showToast("Solve removed");
        this.persist();
        return;
      }
      this.recordSolve(challenge);
      this.showToast(`+${challenge.points} XP logged`);
    },
    recordSolve(challenge) {
      this.progress.solved = {
        ...this.progress.solved,
        [challenge.id]: {
          points: challenge.points,
          at: new Date().toISOString(),
        },
      };
      this.persist();
    },
    readLocal() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return null;
        return {
          solved:
            parsed.solved && typeof parsed.solved === "object"
              ? parsed.solved
              : {},
          attempts:
            parsed.attempts && typeof parsed.attempts === "object"
              ? parsed.attempts
              : {},
          captured:
            parsed.captured && typeof parsed.captured === "object"
              ? parsed.captured
              : {},
        };
      } catch {
        return null;
      }
    },
    writeLocal() {
      try {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            solved: this.progress.solved,
            attempts: this.progress.attempts,
            captured: this.progress.captured,
          }),
        );
      } catch {
        // Private browsing may block storage; the server copy still works.
      }
    },
    async loadProgress() {
      const local = this.readLocal();
      try {
        const remote = await this.fetch("api/ctf/progress");
        const remoteSolved =
          remote && remote.solved && typeof remote.solved === "object"
            ? remote.solved
            : {};
        const localHasData =
          local && Object.keys(local.solved || {}).length > 0;
        if (localHasData && Object.keys(remoteSolved).length === 0) {
          // The server lost its copy (or this browser worked offline);
          // push the browser's history back up instead of discarding it.
          this.progress = local;
          this.persist();
        } else {
          this.progress = {
            solved: remoteSolved,
            attempts:
              remote && remote.attempts && typeof remote.attempts === "object"
                ? remote.attempts
                : {},
            captured:
              remote && remote.captured && typeof remote.captured === "object"
                ? remote.captured
                : {},
          };
          this.saveState = "saved";
        }
        this.writeLocal();
      } catch {
        this.progress = local || emptyProgress();
        this.saveState = "local";
      }
    },
    async persist() {
      this.writeLocal();
      this.saveState = "saving";
      try {
        await this.fetch("api/ctf/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            solved: this.progress.solved,
            attempts: this.progress.attempts,
            captured: this.progress.captured,
          }),
        });
        this.saveState = "saved";
      } catch {
        this.saveState = "local";
      }
    },
    armReset() {
      if (this.resetArmed) {
        this.progress = emptyProgress();
        this.resetArmed = false;
        this.clearTimers();
        this.persist();
        this.showToast("Progress database reset");
        return;
      }
      this.resetArmed = true;
      this.showToast("Click reset again to erase all solved labs");
      this.resetTimer = setTimeout(() => {
        this.resetArmed = false;
      }, 4000);
    },
    armLabReset() {
      if (this.labResetArmed) {
        this.labResetArmed = false;
        clearTimeout(this.labResetTimer);
        this.resetLabs();
        return;
      }
      this.labResetArmed = true;
      this.showToast("Click again to clear lab uploads and sessions");
      this.labResetTimer = setTimeout(() => {
        this.labResetArmed = false;
      }, 4000);
    },
    async resetLabs() {
      try {
        const result = await this.fetch("api/ctf/labs/reset", { method: "POST" });
        const uploads = Number(result?.uploads) || 0;
        const sessions = Number(result?.sessions) || 0;
        this.showToast(
          `Labs reset — ${uploads} upload${uploads === 1 ? "" : "s"}, ` +
            `${sessions} session${sessions === 1 ? "" : "s"} cleared`,
        );
      } catch {
        this.showToast("Lab reset needs the server — this client may be off the LAN");
      }
    },
    clearFilters() {
      this.activeCategory = "all";
      this.difficulty = "all";
      this.status = "all";
      this.search = "";
    },
    jumpToCatalog() {
      this.$refs.catalog?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    showToast(message) {
      this.toast = message;
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toast = "";
      }, 2600);
    },
    clearTimers() {
      clearTimeout(this.toastTimer);
      clearTimeout(this.resetTimer);
      clearTimeout(this.labResetTimer);
      clearTimeout(this.captureTimer);
    },
    async copy(text) {
      const done = () => this.showToast("Copied to clipboard");
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          done();
          return;
        }
      } catch {
        // Fall through to the legacy copy path.
      }
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        done();
      } catch {
        this.showToast("Copy failed — select the command manually");
      }
      document.body.removeChild(area);
    },
  },
};
</script>

<style scoped lang="scss">
.ctf {
  height: auto;
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--card-background);
  color: var(--text);
}

.ctf *,
.ctf *::before,
.ctf *::after {
  box-sizing: border-box;
}

.ctf-hero {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 22px;
  padding: 28px 28px 34px;
  color: var(--text-header);
  background:
    radial-gradient(120% 150% at 100% 0%, rgba(0, 0, 0, 0.22), transparent 55%),
    linear-gradient(135deg, var(--highlight-primary), var(--highlight-secondary));
}

.ctf-hero::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.07) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.07) 1px, transparent 1px);
  background-size: 30px 30px;
  mask-image: linear-gradient(to bottom, #000, transparent 85%);
}

.ctf-hero-copy,
.ctf-stats {
  position: relative;
  z-index: 1;
}

.ctf-hero-copy {
  flex: 1 1 360px;
  min-width: 0;
}

.ctf-hero h2 {
  margin: 4px 0 8px;
  font-size: clamp(1.7rem, 3.4vw, 2.3rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-header);
}

.ctf-kicker {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--text-header);
  opacity: 0.82;
}

.ctf-kicker-dark {
  color: var(--text-subtitle);
  opacity: 1;
}

.ctf-hero-lede {
  margin: 0;
  max-width: 58ch;
  font-size: 0.92rem;
  line-height: 1.55;
  color: var(--text-header);
  opacity: 0.9;
}

.ctf-hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
}

.ctf-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(104px, 1fr));
  gap: 9px;
  min-width: 230px;
}

.ctf-stat {
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(0, 0, 0, 0.24);
}

.ctf-stat b {
  display: block;
  font-size: 1.3rem;
  line-height: 1.15;
  color: var(--text-header);
  font-variant-numeric: tabular-nums;
}

.ctf-stat b small {
  font-size: 0.62rem;
  font-weight: 500;
  opacity: 0.65;
}

.ctf-stat span {
  display: block;
  margin-top: 3px;
  font-size: 0.55rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--text-header);
  opacity: 0.7;
}

.ctf-hero-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 4px;
  background: rgba(0, 0, 0, 0.24);
}

.ctf-hero-progress i {
  display: block;
  height: 100%;
  background: #9ef7c9;
  box-shadow: 0 0 12px #9ef7c9;
  transition: width 0.5s ease;
}

.ctf-sync {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-header);
  opacity: 0.8;
}

.ctf-sync.saved i {
  color: #9ef7c9;
}

.ctf-sync.local {
  color: #ffd28a;
}

.ctf-body {
  padding: 22px 24px 24px;
}

.ctf-section {
  margin-top: 28px;
}

.ctf-section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 14px;
}

.ctf-section-head h3 {
  margin: 2px 0 0;
  font-size: 1.28rem;
  font-weight: 700;
  color: var(--text-title);
  letter-spacing: -0.01em;
}

.ctf-featured {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(250px, 0.8fr);
  gap: 20px;
  margin-top: 24px;
  padding: 20px;
  border-radius: 14px;
  border: 1px solid rgba(127, 127, 127, 0.2);
  background: rgba(127, 127, 127, 0.06);
}

.ctf-featured-copy h3 {
  margin: 5px 0 8px;
  font-size: 1.35rem;
  color: var(--text-title);
}

.ctf-featured-copy > p {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.55;
  color: var(--text-subtitle);
}

.ctf-objectives {
  margin: 12px 0 0;
  padding-left: 18px;
  display: grid;
  gap: 5px;
  font-size: 0.8rem;
  color: var(--text);
}

.ctf-objectives li::marker {
  color: var(--highlight-secondary);
  font-weight: 700;
}

.ctf-target {
  margin-top: 12px !important;
  font-size: 0.74rem !important;
  color: var(--text-subtitle);
}

.ctf-target code,
.ctf-final-flag code {
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(127, 127, 127, 0.14);
  color: var(--text-title);
  font-family: "JetBrains Mono", "Fira Code", ui-monospace, monospace;
  word-break: break-all;
}

.ctf-featured-side {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.ctf-mini-term {
  border-radius: 10px;
  overflow: hidden;
  background: #071014;
  border: 1px solid rgba(90, 220, 170, 0.24);
  box-shadow: 0 16px 40px -28px #000;
}

.ctf-mini-bar {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 10px;
  background: #0c181d;
  border-bottom: 1px solid rgba(90, 220, 170, 0.16);
}

.ctf-mini-bar span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #2c4650;
}

.ctf-mini-bar span:first-child {
  background: #ff6b6b;
}

.ctf-mini-bar span:nth-child(2) {
  background: #ffcf6b;
}

.ctf-mini-bar span:nth-child(3) {
  background: #5ae0a8;
}

.ctf-mini-bar em {
  margin-left: auto;
  font-style: normal;
  font-family: ui-monospace, monospace;
  font-size: 0.58rem;
  letter-spacing: 0.08em;
  color: #67858e;
}

.ctf-mini-term pre {
  margin: 0;
  padding: 12px;
  font-family: "JetBrains Mono", "Fira Code", ui-monospace, monospace;
  font-size: 0.66rem;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
  color: #b8f5dc;
}

.ctf-featured-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ctf-lab-cleared {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #1f9d68;
}

.ctf-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid transparent;
  cursor: pointer;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    transform 0.15s ease;
}

.ctf-btn:hover {
  transform: translateY(-1px);
}

.ctf-btn-solid {
  background: var(--highlight-secondary);
  color: var(--text-header);
}

.ctf-btn-solid:hover {
  background: var(--highlight-hover);
  color: var(--text-header);
}

.ctf-btn-light {
  background: #f2fff9;
  color: #17352a;
}

.ctf-btn-light:hover {
  background: #ffffff;
  color: #17352a;
}

.ctf-btn-ghost {
  background: transparent;
  border-color: rgba(127, 127, 127, 0.38);
  color: var(--text);
}

.ctf-hero .ctf-btn-ghost {
  border-color: rgba(255, 255, 255, 0.45);
  color: var(--text-header);
}

.ctf-hero .ctf-btn-ghost:hover {
  background: rgba(255, 255, 255, 0.12);
}

.ctf-reset.armed {
  border-color: #e05d6f;
  color: #e05d6f;
}

.ctf-head-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.ctf-chart-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.ctf-cats {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 12px;
}

.ctf-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid rgba(127, 127, 127, 0.24);
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;
}

.ctf-chip span {
  font-size: 0.6rem;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 999px;
  background: rgba(127, 127, 127, 0.16);
  color: var(--text-subtitle);
}

.ctf-chip:hover {
  border-color: var(--highlight-secondary);
}

.ctf-chip.active {
  background: var(--highlight-secondary);
  border-color: var(--highlight-secondary);
  color: var(--text-header);
}

.ctf-chip.active span {
  background: rgba(0, 0, 0, 0.22);
  color: var(--text-header);
}

.ctf-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
}

.ctf-search {
  flex: 1 1 260px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid rgba(127, 127, 127, 0.26);
  background: rgba(127, 127, 127, 0.06);
  color: var(--text-subtitle);
}

.ctf-search input {
  flex: 1;
  min-width: 0;
  padding: 8px 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 0.8rem;
}

.ctf-search input::placeholder {
  color: var(--text-subtitle);
  opacity: 0.8;
}

.ctf-search:focus-within {
  border-color: var(--highlight-secondary);
  box-shadow: 0 0 0 3px rgba(127, 127, 127, 0.12);
}

.ctf-select {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.68rem;
  color: var(--text-subtitle);
}

.ctf-select select {
  padding: 7px 9px;
  border-radius: 8px;
  border: 1px solid rgba(127, 127, 127, 0.26);
  background: var(--card-background);
  color: var(--text);
  font: inherit;
  font-size: 0.76rem;
}

.ctf-result-count {
  margin: 12px 0 10px;
  font-size: 0.68rem;
  letter-spacing: 0.04em;
  color: var(--text-subtitle);
}

.ctf-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(255px, 1fr));
  gap: 12px;
}

.ctf-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
  padding: 14px;
  border-radius: 11px;
  border: 1px solid rgba(127, 127, 127, 0.2);
  background: rgba(127, 127, 127, 0.05);
  cursor: pointer;
  outline: none;
  transition:
    border-color 0.15s ease,
    transform 0.15s ease,
    background 0.15s ease;
}

.ctf-card:hover,
.ctf-card:focus-visible {
  transform: translateY(-2px);
  border-color: var(--highlight-secondary);
  background: rgba(127, 127, 127, 0.1);
}

.ctf-card.solved {
  border-color: rgba(47, 179, 122, 0.5);
}

.ctf-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ctf-cat {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-subtitle);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ctf-diff {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: #10171d;
  font-size: 0.56rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  white-space: nowrap;
}

.ctf-diff.easy {
  color: #8fe9b7;
  border-color: rgba(143, 233, 183, 0.35);
}

.ctf-diff.medium {
  color: #ffd479;
  border-color: rgba(255, 212, 121, 0.35);
}

.ctf-diff.hard {
  color: #ff9a8b;
  border-color: rgba(255, 154, 139, 0.35);
}

.ctf-diff.insane {
  color: #d3a4ff;
  border-color: rgba(211, 164, 255, 0.35);
}

.ctf-card h4 {
  margin: 0;
  font-size: 0.96rem;
  font-weight: 700;
  line-height: 1.3;
  color: var(--text-title);
}

.ctf-summary {
  margin: 0;
  font-size: 0.77rem;
  line-height: 1.5;
  color: var(--text-subtitle);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ctf-skills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.ctf-skill-tag {
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(127, 127, 127, 0.12);
  font-size: 0.58rem;
  font-weight: 600;
  color: var(--text-subtitle);
}

.ctf-card-foot {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: auto;
  padding-top: 3px;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.ctf-points {
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(127, 127, 127, 0.14);
  color: var(--text-title);
  white-space: nowrap;
}

.ctf-solved {
  color: #1f9d68;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ctf-live {
  color: var(--highlight-secondary);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ctf-live-ext {
  color: var(--text-subtitle);
}

.ctf-open {
  margin-left: auto;
  color: var(--text-subtitle);
}

.ctf-card.solved .ctf-open {
  margin-left: 0;
}

.ctf-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 36px 20px;
  border: 1px dashed rgba(127, 127, 127, 0.32);
  border-radius: 12px;
  color: var(--text-subtitle);
  text-align: center;
}

.ctf-empty i {
  font-size: 1.6rem;
}

.ctf-empty p {
  margin: 0;
}

.ctf-chart {
  display: grid;
  grid-template-columns: 170px minmax(0, 1fr);
  gap: 24px;
  align-items: center;
  padding: 18px;
  border-radius: 14px;
  border: 1px solid rgba(127, 127, 127, 0.2);
  background: rgba(127, 127, 127, 0.05);
}

.ctf-chart-aside {
  font-size: 0.68rem;
  color: var(--text-subtitle);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ctf-chart-donut {
  position: relative;
  width: 170px;
  height: 170px;
  justify-self: center;
}

.ctf-chart-donut svg {
  width: 100%;
  height: 100%;
}

.ctf-ring-track,
.ctf-ring-value {
  fill: none;
  stroke-width: 11;
}

.ctf-ring-track {
  stroke: rgba(127, 127, 127, 0.22);
}

.ctf-ring-value {
  stroke: var(--highlight-secondary);
  stroke-linecap: round;
  transition: stroke-dasharray 0.6s ease;
}

.ctf-chart-donut-label {
  position: absolute;
  inset: 0;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 3px;
  text-align: center;
}

.ctf-chart-donut-label b {
  font-size: 1.5rem;
  color: var(--text-title);
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.ctf-chart-donut-label span {
  font-size: 0.62rem;
  color: var(--text-subtitle);
  font-variant-numeric: tabular-nums;
}

.ctf-chart-bars {
  display: grid;
  gap: 8px;
}

.ctf-chart-row {
  display: grid;
  grid-template-columns: minmax(96px, 150px) minmax(0, 1fr) 46px;
  align-items: center;
  gap: 10px;
  font-size: 0.72rem;
}

.ctf-chart-name {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--text-subtitle);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ctf-chart-name i {
  font-size: 0.66rem;
  opacity: 0.75;
}

.ctf-chart-track {
  height: 9px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(127, 127, 127, 0.2);
}

.ctf-chart-track i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--highlight-secondary), #3ecf8e);
  transition: width 0.5s ease;
}

.ctf-chart-value {
  text-align: right;
  font-size: 0.66rem;
  color: var(--text-subtitle);
  font-variant-numeric: tabular-nums;
}

.ctf-chart-note {
  margin-top: 10px;
}

.ctf-radar {
  justify-self: center;
  width: 100%;
  max-width: 340px;
}

.ctf-radar svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.ctf-radar-ring {
  fill: none;
  stroke: rgba(127, 127, 127, 0.24);
  stroke-width: 1;
}

.ctf-radar-axis {
  stroke: rgba(127, 127, 127, 0.2);
  stroke-width: 1;
}

.ctf-radar-area {
  fill: rgba(62, 207, 142, 0.18);
  fill: color-mix(in srgb, var(--highlight-secondary) 24%, transparent);
  stroke: var(--highlight-secondary);
  stroke-width: 2;
  stroke-linejoin: round;
  transition: all 0.5s ease;
}

.ctf-radar-dot {
  fill: var(--highlight-secondary);
}

.ctf-radar-label {
  fill: var(--text-subtitle);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.ctf-skills-section {
  padding-top: 4px;
}

.ctf-note {
  margin: -4px 0 14px;
  max-width: 78ch;
  font-size: 0.76rem;
  line-height: 1.5;
  color: var(--text-subtitle);
}

.ctf-seg {
  display: inline-flex;
  padding: 3px;
  border-radius: 8px;
  border: 1px solid rgba(127, 127, 127, 0.24);
  background: rgba(127, 127, 127, 0.06);
}

.ctf-seg button {
  padding: 5px 9px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-subtitle);
  font: inherit;
  font-size: 0.68rem;
  font-weight: 600;
  cursor: pointer;
}

.ctf-seg button.active {
  background: var(--highlight-secondary);
  color: var(--text-header);
}

.ctf-skill-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(205px, 1fr));
  gap: 9px;
}

.ctf-skill-row {
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px solid rgba(127, 127, 127, 0.18);
  background: rgba(127, 127, 127, 0.05);
}

.ctf-skill-row.dormant {
  opacity: 0.62;
}

.ctf-skill-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--text-title);
}

.ctf-level {
  font-size: 0.56rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--text-subtitle);
  white-space: nowrap;
}

.ctf-bar {
  height: 5px;
  margin: 7px 0 6px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(127, 127, 127, 0.22);
}

.ctf-bar i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--highlight-secondary), #3ecf8e);
  transition: width 0.5s ease;
}

.ctf-skill-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.6rem;
  color: var(--text-subtitle);
  font-variant-numeric: tabular-nums;
}

.ctf-empty-inline {
  margin: 0;
  font-size: 0.79rem;
  color: var(--text-subtitle);
}

.ctf-recent {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid rgba(127, 127, 127, 0.2);
}

.ctf-recent h4 {
  margin: 0 0 8px;
  font-size: 0.82rem;
  color: var(--text-title);
}

.ctf-recent ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}

.ctf-recent li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.74rem;
  color: var(--text);
}

.ctf-recent-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #3ecf8e;
  box-shadow: 0 0 6px rgba(62, 207, 142, 0.7);
  flex: 0 0 6px;
}

.ctf-recent-title {
  font-weight: 600;
  color: var(--text-title);
}

.ctf-recent-meta {
  margin-left: auto;
  color: var(--text-subtitle);
  font-size: 0.66rem;
  white-space: nowrap;
}

.ctf-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  margin-top: 26px;
  padding-top: 14px;
  border-top: 1px solid rgba(127, 127, 127, 0.18);
  font-size: 0.64rem;
  color: var(--text-subtitle);
}

.ctf-modal {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.72);
}

.ctf-dialog {
  display: flex;
  flex-direction: column;
  width: min(900px, 100%);
  max-height: min(88vh, 900px);
  border-radius: 14px;
  overflow: hidden;
  background: var(--card-background);
  color: var(--text);
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.55);
  outline: none;
}

.ctf-dialog-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 18px 20px;
  border-bottom: 1px solid rgba(127, 127, 127, 0.18);
  background: rgba(127, 127, 127, 0.06);
}

.ctf-dialog-head h3 {
  margin: 5px 0 0;
  font-size: 1.2rem;
  line-height: 1.3;
  color: var(--text-title);
}

.ctf-dialog-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}

.ctf-icon-btn {
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  border: 1px solid rgba(127, 127, 127, 0.3);
  background: transparent;
  color: var(--text);
  font-size: 1.2rem;
  line-height: 1;
  cursor: pointer;
}

.ctf-icon-btn:hover {
  border-color: var(--highlight-secondary);
}

.ctf-dialog-body {
  overflow-y: auto;
  padding: 18px 20px 22px;
}

.ctf-dialog-summary {
  margin: 0 0 14px;
  font-size: 0.86rem;
  line-height: 1.6;
  color: var(--text);
}

.ctf-brief h4,
.ctf-labbox h4,
.ctf-writeup h4 {
  margin: 0 0 7px;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-title);
}

.ctf-brief ol {
  margin: 0 0 14px;
  padding-left: 18px;
  display: grid;
  gap: 4px;
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--text);
}

.ctf-labbox {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  justify-content: space-between;
  align-items: center;
  padding: 14px;
  margin-bottom: 12px;
  border-radius: 10px;
  border: 1px solid rgba(127, 127, 127, 0.2);
  background: rgba(127, 127, 127, 0.06);
}

.ctf-labbox-copy {
  flex: 1 1 300px;
  min-width: 0;
}

.ctf-labbox-copy h4 i {
  margin-right: 5px;
  color: var(--highlight-secondary);
}

.ctf-labbox-copy p {
  margin: 0;
  font-size: 0.74rem;
  line-height: 1.5;
  color: var(--text-subtitle);
}

.ctf-labbox-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.ctf-capture {
  width: 100%;
  min-width: 260px;
  margin-top: 10px;
  padding: 10px 12px 12px;
  border-radius: 9px;
  border: 1px solid rgba(127, 127, 127, 0.24);
  background: rgba(127, 127, 127, 0.05);
}

.ctf-capture-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 7px;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-title);
}

.ctf-capture-label i {
  color: var(--highlight-secondary);
}

.ctf-capture-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  width: 100%;
}

.ctf-capture-row input {
  flex: 1 1 170px;
  min-width: 0;
  padding: 8px 10px;
  border-radius: 7px;
  border: 1px solid rgba(127, 127, 127, 0.34);
  background: var(--card-background);
  color: var(--text);
  font-family: "JetBrains Mono", "Fira Code", ui-monospace, monospace;
  font-size: 0.74rem;
  outline: none;
}

.ctf-capture-row input:focus {
  border-color: var(--highlight-secondary);
}

.ctf-capture-help {
  margin: 6px 0 0;
  font-size: 0.66rem;
  line-height: 1.5;
  color: var(--text-subtitle);
}

.ctf-capture-ok {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: 6px;
  color: #1f9d68;
  font-weight: 700;
}

.ctf-flag-error {
  margin: 0;
  font-size: 0.7rem;
  color: #e05d6f;
}

.ctf-flag-ok {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin: 0;
  font-size: 0.72rem;
  font-weight: 600;
  color: #1f9d68;
}

.ctf-linkbtn {
  margin-left: 6px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--text-subtitle);
  font: inherit;
  font-size: 0.68rem;
  text-decoration: underline;
  cursor: pointer;
}

.ctf-attempts {
  margin: 0;
  font-size: 0.66rem;
  color: var(--text-subtitle);
}

.ctf-hint {
  margin: 10px 0;
  border-radius: 8px;
  border: 1px dashed rgba(127, 127, 127, 0.28);
  padding: 8px 11px;
  font-size: 0.74rem;
  color: var(--text-subtitle);
}

.ctf-hint summary {
  cursor: pointer;
  font-weight: 600;
  color: var(--text);
}

.ctf-hint p {
  margin: 6px 0 0;
  line-height: 1.5;
}

.ctf-writeup-toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 8px 0 0;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid rgba(127, 127, 127, 0.3);
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
}

.ctf-writeup-toggle:hover {
  border-color: var(--highlight-secondary);
}

.ctf-writeup {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid rgba(127, 127, 127, 0.2);
  display: grid;
  gap: 18px;
}

.ctf-path {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 5px;
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--text);
}

.ctf-path li::marker {
  color: var(--highlight-secondary);
  font-weight: 700;
}

.ctf-step {
  margin-bottom: 12px;
}

.ctf-step h5 {
  margin: 0 0 5px;
  font-size: 0.79rem;
  color: var(--text-title);
}

.ctf-step p,
.ctf-tool p {
  margin: 6px 0 0;
  font-size: 0.74rem;
  line-height: 1.5;
  color: var(--text-subtitle);
}

.ctf-cmd {
  position: relative;
}

.ctf-cmd pre,
.ctf-tool pre {
  margin: 0;
  padding: 10px 54px 10px 12px;
  border-radius: 8px;
  overflow-x: auto;
  background: #071014;
  border: 1px solid rgba(90, 220, 170, 0.18);
  color: #b8f5dc;
  font-family: "JetBrains Mono", "Fira Code", ui-monospace, monospace;
  font-size: 0.7rem;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.ctf-tool {
  margin-bottom: 12px;
}

.ctf-tool-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 5px;
  font-size: 0.76rem;
  color: var(--text-title);
}

.ctf-copy {
  padding: 3px 8px;
  border-radius: 5px;
  border: 1px solid rgba(127, 127, 127, 0.3);
  background: transparent;
  color: var(--text-subtitle);
  font: inherit;
  font-size: 0.6rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  cursor: pointer;
}

.ctf-cmd .ctf-copy {
  position: absolute;
  top: 7px;
  right: 7px;
  background: #0c181d;
}

.ctf-copy:hover {
  border-color: var(--highlight-secondary);
  color: var(--text);
}

.ctf-flaglist,
.ctf-lessons {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 4px;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--text);
}

.ctf-flaglist li::marker {
  color: #e0a63e;
}

.ctf-lessons li::marker {
  color: #3ecf8e;
}

.ctf-final-flag {
  margin: 0;
  font-size: 0.74rem;
  color: var(--text-subtitle);
}

.ctf-toast {
  position: fixed;
  left: 50%;
  bottom: 26px;
  transform: translateX(-50%);
  z-index: 1300;
  padding: 9px 16px;
  border-radius: 999px;
  border: 1px solid rgba(90, 220, 170, 0.4);
  background: #071014;
  color: #b8f5dc;
  font-size: 0.74rem;
  font-weight: 600;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.4);
}

.ctf-toast-enter-active,
.ctf-toast-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.ctf-toast-enter-from,
.ctf-toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}

@media (max-width: 820px) {
  .ctf-hero {
    padding: 22px 20px 30px;
  }

  .ctf-stats {
    width: 100%;
    grid-template-columns: repeat(2, 1fr);
    min-width: 0;
  }

  .ctf-body {
    padding: 18px 16px 20px;
  }

  .ctf-featured {
    grid-template-columns: 1fr;
  }

  .ctf-section-head {
    align-items: flex-start;
    flex-direction: column;
  }

  .ctf-chart {
    grid-template-columns: 1fr;
    justify-items: stretch;
  }

  .ctf-chart-donut {
    justify-self: center;
  }

  .ctf-radar {
    max-width: 300px;
  }

  .ctf-dialog {
    width: 100%;
    max-height: 94vh;
  }

  .ctf-dialog-head {
    flex-wrap: wrap;
  }

  .ctf-dialog-actions {
    margin-left: auto;
  }
}

@media (max-width: 520px) {
  .ctf-hero-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .ctf-hero-actions .ctf-btn {
    width: 100%;
  }

  .ctf-sync {
    justify-content: center;
  }

  .ctf-grid {
    grid-template-columns: 1fr;
  }

  .ctf-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .ctf-select {
    justify-content: space-between;
  }

  .ctf-modal {
    padding: 0;
  }

  .ctf-dialog {
    max-height: 100vh;
    border-radius: 0;
  }

  .ctf-labbox-actions,
  .ctf-capture,
  .ctf-capture-row {
    width: 100%;
  }

  .ctf-chart-row {
    grid-template-columns: minmax(82px, 1fr) minmax(0, 1.4fr) 40px;
    gap: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ctf-btn,
  .ctf-card,
  .ctf-bar i,
  .ctf-hero-progress i,
  .ctf-toast {
    transition: none;
  }

  .ctf-btn:hover,
  .ctf-card:hover {
    transform: none;
  }
}
</style>
