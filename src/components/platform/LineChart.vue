<template>
  <div class="nx-chart" ref="root">
    <svg
      :viewBox="`0 0 ${width} ${height}`"
      preserveAspectRatio="none"
      role="img"
      :aria-label="label || 'Time series chart'"
      @mousemove="onMove"
      @mouseleave="hover = null"
    >
      <defs>
        <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" :stop-color="color" stop-opacity="0.32" />
          <stop offset="100%" :stop-color="color" stop-opacity="0" />
        </linearGradient>
      </defs>
      <g class="nx-chart-grid">
        <line v-for="row in gridRows" :key="`g-${row}`" :x1="padL" :x2="width - padR" :y1="yFor(row)" :y2="yFor(row)" />
        <text v-for="row in gridRows" :key="`t-${row}`" :x="padL - 6" :y="yFor(row) + 3" text-anchor="end">
          {{ row }}{{ suffix }}
        </text>
      </g>
      <template v-if="series.length">
        <path v-if="areaPath" :d="areaPath" :fill="`url(#${gradId})`" />
        <polyline
          v-for="(ser, index) in series"
          :key="index"
          :points="pointsFor(ser.points)"
          fill="none"
          :stroke="ser.color || color"
          :stroke-width="index === 0 ? 2 : 1.4"
          stroke-linejoin="round"
          stroke-linecap="round"
          vector-effect="non-scaling-stroke"
        />
      </template>
      <line
        v-if="hover"
        class="nx-chart-cursor"
        :x1="hover.x"
        :x2="hover.x"
        :y1="padT"
        :y2="height - padB"
      />
      <circle
        v-if="hover"
        :cx="hover.x"
        :cy="hover.y"
        r="4"
        :fill="color"
        stroke="#0b1020"
        stroke-width="2"
      />
      <text v-if="!series.length" class="nx-chart-empty" :x="width / 2" :y="height / 2" text-anchor="middle">
        No samples yet
      </text>
    </svg>
    <div v-if="hover" class="nx-chart-tip" :style="{ left: `${(hover.x / width) * 100}%` }">
      <strong>{{ hover.label }}</strong>
      <span v-for="(ser, index) in series" :key="`tip-${index}`">
        {{ ser.name }}: {{ hover.values[index] }}{{ suffix }}
      </span>
    </div>
    <div v-if="legend" class="nx-chart-legend">
      <span v-for="(ser, index) in series" :key="`leg-${index}`">
        <i :style="{ background: ser.color || color }"></i>{{ ser.name }}
      </span>
    </div>
  </div>
</template>

<script>
export default {
  name: "LineChart",
  props: {
    series: { type: Array, default: () => [] },
    color: { type: String, default: "#22d3ee" },
    yMax: { type: Number, default: 100 },
    suffix: { type: String, default: "%" },
    label: { type: String, default: "" },
    legend: { type: Boolean, default: false },
    timeLabel: { type: Function, default: null },
  },
  data() {
    return {
      width: 640,
      height: 190,
      padL: 38,
      padR: 10,
      padT: 12,
      padB: 20,
      hover: null,
      gradId: `nxgrad-${Math.random().toString(36).slice(2, 9)}`,
    };
  },
  computed: {
    gridRows() {
      return [0, 25, 50, 75, 100].map((p) => Math.round((p / 100) * this.yMax));
    },
    first() {
      return (this.series[0] && this.series[0].points) || [];
    },
    areaPath() {
      if (!this.first.length) return "";
      const step = this.step();
      const pts = this.first.map((p, i) => {
        const x = this.padL + i * step;
        const y = this.yValue(p.v);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      });
      const lastX = this.padL + (this.first.length - 1) * step;
      const baseY = this.height - this.padB;
      return `${pts.join(" ")} L${lastX.toFixed(1)},${baseY} L${this.padL},${baseY} Z`;
    },
  },
  methods: {
    step() {
      const count = Math.max(1, this.first.length - 1);
      return (this.width - this.padL - this.padR) / count;
    },
    yValue(v) {
      const max = this.yMax || 100;
      const clamped = Math.max(0, Math.min(max, Number(v) || 0));
      return this.padT + (1 - clamped / max) * (this.height - this.padT - this.padB);
    },
    yFor(value) {
      return this.yValue(value);
    },
    xValue(i) {
      return this.padL + i * this.step();
    },
    pointsFor(points) {
      if (!points || !points.length) return "";
      return points
        .map((p, i) => `${this.xValue(i).toFixed(1)},${this.yValue(p.v).toFixed(1)}`)
        .join(" ");
    },
    labelFor(point) {
      if (this.timeLabel) return this.timeLabel(point.t);
      return new Date(point.t * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    },
    onMove(event) {
      if (!this.first.length) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const relative = (event.clientX - rect.left) / rect.width;
      const svgX = relative * this.width;
      const rawIndex = Math.round((svgX - this.padL) / this.step());
      const index = Math.max(0, Math.min(this.first.length - 1, rawIndex));
      const point = this.first[index];
      const values = this.series.map((ser) => {
        const p = (ser.points || [])[index];
        return p ? p.v : "—";
      });
      this.hover = {
        x: this.xValue(index),
        y: this.yValue(point.v),
        label: this.labelFor(point),
        values,
      };
    },
  },
};
</script>
