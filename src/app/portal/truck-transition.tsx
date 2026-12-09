import type { AnimationEvent } from "react";

/**
 * The delivery-truck transition after a real sign-in (MR2-08, DESIGN.md §7).
 * The new page is already rendered underneath; a curtain with the sign-in
 * backdrop stands for the old screen and is clipped away behind the truck,
 * with a flickering seam at its edge. Decorative only: hidden from assistive
 * technology and from the pointer.
 */
export function TruckTransition({ onEnd }: { onEnd: () => void }) {
  // The drive is the rig's own, finite animation; the wheels, bob and seam
  // inside it loop forever, so only the drive ends here.
  function handleDriveEnd(event: AnimationEvent) {
    if (event.target === event.currentTarget) onEnd();
  }

  return (
    <div
      aria-hidden="true"
      data-truck-transition=""
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <div className="animate-truck-reveal bg-canvas absolute inset-0 bg-(image:--gradient-aurora)" />
      <div
        onAnimationEnd={handleDriveEnd}
        className="animate-truck-drive absolute inset-y-0 right-full w-screen"
      >
        <SpeedLines />
        <div className="animate-seam-flicker bg-spark absolute inset-y-0 right-0 w-[3px] shadow-[0_0_14px_3px_rgba(255,216,0,.55),0_0_32px_8px_rgba(146,90,255,.45)]" />
        <div className="absolute bottom-[14vh] left-full w-[min(420px,60vw)]">
          <div className="animate-truck-bob">
            <Truck />
          </div>
        </div>
      </div>
    </div>
  );
}

function SpeedLines() {
  return (
    <div className="absolute right-3 bottom-[16vh] grid w-[min(260px,40vw)] justify-items-end gap-3">
      {[100, 70, 85].map((width) => (
        <span
          key={width}
          className="to-spark/70 block h-0.5 rounded-full bg-linear-to-r from-transparent"
          style={{ width: `${width}%` }}
        />
      ))}
    </div>
  );
}

/** The DistriLux truck: the brand mark and "MATERIAIS ELÉTRICOS" on the box. */
function Truck() {
  return (
    <svg viewBox="0 0 420 170" className="block h-auto w-full overflow-visible">
      <rect x="6" y="14" width="270" height="112" rx="14" fill="#2B1260" />
      <rect
        x="6"
        y="14"
        width="270"
        height="112"
        rx="14"
        fill="none"
        stroke="#BDA4F5"
        strokeOpacity=".35"
      />
      <rect x="26" y="40" width="44" height="44" rx="12" fill="#FFD800" />
      <path d="M51 46 38 66h11l-4 14 14-21H48l3-13Z" fill="#15072B" />
      <text
        x="84"
        y="66"
        fill="#FFFFFF"
        fontFamily="Bricolage Grotesque Variable, Manrope Variable, sans-serif"
        fontSize="28"
        fontWeight="800"
      >
        DistriLux
      </text>
      <text
        x="85"
        y="88"
        fill="#FFD800"
        fontFamily="Manrope Variable, sans-serif"
        fontSize="11.5"
        fontWeight="700"
        letterSpacing="2"
      >
        MATERIAIS ELÉTRICOS
      </text>
      <path
        d="M284 46h58c8 0 14 4 18 10l30 40c3 4 4 8 4 12v18H284Z"
        fill="#FFD800"
      />
      <path d="M298 58h40l24 32h-64Z" fill="#15072B" opacity=".85" />
      <rect x="388" y="104" width="12" height="9" rx="3" fill="#FFF6C2" />
      <rect x="0" y="122" width="404" height="10" rx="5" fill="#1D0B3B" />
      <Wheel cx={78} />
      <Wheel cx={208} />
      <Wheel cx={344} />
    </svg>
  );
}

function Wheel({ cx }: { cx: number }) {
  return (
    <g
      className="animate-wheel-spin"
      style={{ transformBox: "fill-box", transformOrigin: "center" }}
    >
      <circle cx={cx} cy="138" r="22" fill="#0D041B" />
      <circle cx={cx} cy="138" r="10" fill="#BDA4F5" />
      <rect x={cx - 2} y="118" width="4" height="40" fill="#0D041B" />
    </g>
  );
}
