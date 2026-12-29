<!-- Original artwork: a sunset over a skyline, drawn in SVG. -->
<svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
	<defs>
		<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#1b0d3a" />
			<stop offset="0.5" stop-color="#7a2a75" />
			<stop offset="0.75" stop-color="#ff5f8f" />
			<stop offset="1" stop-color="#ffb067" />
		</linearGradient>
	</defs>
	<rect width="1200" height="800" fill="url(#sky)" />
	<circle cx="780" cy="560" r="150" fill="#ffd98a" opacity="0.9" />
	<path
		fill="#2a1248"
		d="M0 800V600h70v-60h50v90h60V500h80v110h40v-50h90v80h70V470h30v-30h20v30h30v160h90v-90h70v60h60V520h90v100h60v-60h80v90h70V540h60v60h40V800Z"
	/>
	<path fill="#140b26" d="M0 800V690l160-20 190 30 250-35 230 40 200-30 170 20V800Z" />
	<g stroke="#140b26" stroke-width="14" fill="none" stroke-linecap="round">
		<path d="M110 800Q135 600 105 430" />
		<path
			d="M105 430q-60-35-100 10M105 430q-20-70-90-60M105 430q35-70 100-45M105 430q65-15 90 45"
		/>
		<path d="M1100 800Q1075 640 1110 500" />
		<path
			d="M1110 500q-55-30-90 10M1110 500q-20-60-75-55M1110 500q30-60 85-40M1110 500q55-10 75 40"
		/>
	</g>
</svg>

<style>
	svg {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		z-index: -1;
		filter: brightness(0.8);
	}
</style>
