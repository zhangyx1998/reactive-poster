import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type CSSProperties,
} from "vue";

export interface PosterFrameProps {
  pageWidthMm?: number;
  pageHeightMm?: number;
}

const MM_TO_PX = 96 / 25.4;
const ZOOM_STEP = 0.4;

export function usePosterFrame(props: PosterFrameProps) {
  const stageRef = ref<HTMLElement | null>(null);
  const scalerRef = ref<HTMLElement | null>(null);

  const fitScale = ref(1);
  const pageWpx = computed(() => (props.pageWidthMm ?? 0) * MM_TO_PX);
  const pageHpx = computed(() => (props.pageHeightMm ?? 0) * MM_TO_PX);

  const zoomExp = ref(0);
  const clampZoom = (exp: number) =>
    Math.min(Math.max(exp, Math.log(0.3)), -Math.log(fitScale.value));
  const zoom = computed(() => Math.exp(zoomExp.value));
  const scale = computed(() => fitScale.value * zoom.value);

  function computeFit() {
    if (typeof window === "undefined") return;
    const pad = 40;
    fitScale.value = Math.min(
      (window.innerWidth - pad) / pageWpx.value,
      (window.innerHeight - pad) / pageHpx.value,
    );
  }

  const scalerStyle = computed<CSSProperties>(() => ({
    width: `${pageWpx.value * scale.value}px`,
    height: `${pageHpx.value * scale.value}px`,
  }));
  const posterStyle = computed<CSSProperties>(() => ({
    "--fs-base": "16mm",
    "--page-w": `${props.pageWidthMm ?? 0}`,
    "--page-h": `${props.pageHeightMm ?? 0}`,
    fontSize: "var(--fs-base)",
    transform: `scale(${scale.value})`,
  }));

  const zoomPct = computed(() => Math.round(scale.value * 100));
  const zoomIn = () => (zoomExp.value = clampZoom(zoomExp.value + ZOOM_STEP));
  const zoomOut = () => (zoomExp.value = clampZoom(zoomExp.value - ZOOM_STEP));
  const fit = () => (zoomExp.value = 0);
  const actual = () => (zoomExp.value = clampZoom(-Math.log(fitScale.value)));
  const print = () => {
    if (typeof window === "undefined") return;
    window.print();
  };

  function onWheelZoom(e: WheelEvent) {
    if (!e.ctrlKey) return;
    e.preventDefault();

    const stage = stageRef.value;
    const scaler = scalerRef.value;
    const before = scaler?.getBoundingClientRect();
    const fx = before ? (e.clientX - before.left) / before.width : 0.5;
    const fy = before ? (e.clientY - before.top) / before.height : 0.5;

    zoomExp.value = clampZoom(zoomExp.value - e.deltaY * 0.005);

    if (stage && scaler) {
      nextTick(() => {
        const after = scaler.getBoundingClientRect();
        stage.scrollLeft += after.left + fx * after.width - e.clientX;
        stage.scrollTop += after.top + fy * after.height - e.clientY;
      });
    }
  }

  onMounted(() => {
    computeFit();
    if (typeof window === "undefined") return;
    window.addEventListener("resize", computeFit);
    window.addEventListener("wheel", onWheelZoom, { passive: false });
  });
  onBeforeUnmount(() => {
    if (typeof window === "undefined") return;
    window.removeEventListener("resize", computeFit);
    window.removeEventListener("wheel", onWheelZoom);
  });

  watch(() => [props.pageWidthMm, props.pageHeightMm], computeFit);

  return {
    stageRef,
    scalerRef,
    scalerStyle,
    posterStyle,
    zoomPct,
    zoomIn,
    zoomOut,
    fit,
    actual,
    print,
  };
}
