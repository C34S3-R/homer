<template>
  <div class="nx-card-root">
    <div class="card nx-service-card" :style="`background-color:${item.background};`">
      <!-- A card without a url must not render <a href="">: that anchor is
           inert (see a[href=""] below) and would swallow every click inside
           the card, so custom components' own actions could never fire. -->
      <component
        :is="item.url ? 'a' : 'div'"
        :href="item.url || null"
        :target="item.url ? item.target : null"
        :rel="item.url ? 'noreferrer' : null"
        :class="{ 'card-static': !item.url }"
      >
        <div class="card-content">
          <div :class="mediaClass">
            <slot name="icon">
              <div v-if="item.logo" class="media-left">
                <figure class="image is-48x48">
                  <img :src="item.logo" :alt="`${item.name} logo`" />
                </figure>
              </div>
              <div v-if="item.icon" class="media-left">
                <figure class="image is-48x48">
                  <i :class="['fa-fw', item.icon]"></i>
                </figure>
              </div>
            </slot>
            <div class="media-content">
              <slot name="content">
                <p class="title">{{ item.name }}</p>
                <p v-if="item.quick" class="quicklinks">
                  <a
                    v-for="(link, linkIndex) in item.quick"
                    :key="linkIndex"
                    :style="`background-color:${link.color};`"
                    :href="link.url"
                    :target="link.target"
                    rel="noreferrer"
                  >
                    <span v-if="link.icon"
                      ><i
                        style="font-size: 12px"
                        :class="['fa-fw', link.icon]"
                      ></i
                    ></span>
                    {{ link.name }}
                  </a>
                </p>
                <p v-if="item.subtitle" class="subtitle">
                  {{ item.subtitle }}
                </p>
                <p
                  v-if="serviceState"
                  class="nx-service-state"
                  :class="serviceState"
                >
                  <span class="nx-service-dot" aria-hidden="true"></span>
                  <span>{{ serviceStateLabel }}</span>
                </p>
              </slot>
            </div>
            <slot name="indicator" class="indicator"></slot>
          </div>
          <div v-if="item.tag" class="tag" :class="item.tagstyle">
            <strong class="tag-text">#{{ item.tag }}</strong>
          </div>
        </div>
      </component>
      <button
        v-if="toggleFavorite"
        type="button"
        class="nx-fav"
        :class="{ active: isFavorite }"
        :aria-pressed="isFavorite"
        :title="isFavorite ? 'Remove from favorites' : 'Add to favorites'"
        :aria-label="isFavorite ? `Remove ${item.name} from favorites` : `Add ${item.name} to favorites`"
        @click.stop.prevent="toggleFav"
      >
        <i :class="isFavorite ? 'fas fa-star' : 'far fa-star'" aria-hidden="true"></i>
      </button>
      <button
        v-if="serviceState === 'offline' && item.url"
        type="button"
        class="nx-diagnose"
        title="Diagnose this offline service"
        :aria-label="`Diagnose ${item.name}`"
        @click.stop.prevent="openDiagnosis"
      >
        <i class="fas fa-stethoscope" aria-hidden="true"></i>
        <span>Diagnose</span>
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: "Generic",
  props: {
    item: Object,
  },
  inject: {
    serviceStatus: { default: () => () => ({}) },
    favorites: { default: () => () => [] },
    toggleFavorite: { default: null },
    diagnoseService: { default: null },
  },
  computed: {
    mediaClass: function () {
      return { media: true, "no-subtitle": !this.item.subtitle };
    },
    serviceState: function () {
      if (!this.item.url || !/^https?:\/\//i.test(this.item.url)) return null;
      const map = this.serviceStatus() || {};
      const entry = map[this.item.url];
      if (!entry) return "checking";
      return entry.online ? "online" : "offline";
    },
    serviceStateLabel: function () {
      if (this.serviceState === "online") return "Online";
      if (this.serviceState === "offline") return "Offline";
      return "Checking";
    },
    isFavorite: function () {
      const list = this.favorites() || [];
      return list.includes(this.item.name);
    },
  },
  methods: {
    toggleFav: function () {
      if (typeof this.toggleFavorite === "function") {
        this.toggleFavorite(this.item.name);
      }
    },
    openDiagnosis: function () {
      if (typeof this.diagnoseService === "function") {
        this.diagnoseService(this.item);
      }
    },
  },
};
</script>

<style scoped lang="scss">
.media-left {
  .image {
    display: flex;
    align-items: center;
  }

  img {
    max-height: 100%;
    object-fit: contain;
  }
}

a[href=""] {
  pointer-events: none;
  cursor: default;
}

// Stand-in for the anchor so url-less cards keep the anchor's text color.
.card-static {
  display: block;
  color: var(--link);
}

.quicklinks {
  float: right;
  a {
    font-size: 0.75rem;
    padding: 3px 6px;
    margin-left: 6px;
    border-radius: 100px;
    background-color: var(--background);
    z-index: 9999;
    pointer-events: all;
  }
}
</style>
