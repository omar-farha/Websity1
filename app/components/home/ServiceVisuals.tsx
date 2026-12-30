import Image from "next/image";

// One small CSS-3D set piece per service. The screens are real client sites;
// the only drawn interface is the dashboard, which deliberately shows no data.

const SHOTS = "/projects/shots";

function Screen({ src, className = "", sizes }: { src: string; className?: string; sizes: string }) {
  return (
    <span className={`absolute block overflow-hidden shadow-[0_30px_80px_rgb(7_60_66/0.28)] ${className}`}>
      <Image src={src} alt="" fill sizes={sizes} className="object-cover object-top" />
    </span>
  );
}

function Set({ children, glow = "50% 60%", depth = "1400px" }: { children: React.ReactNode; glow?: string; depth?: string }) {
  return (
    <div
      aria-hidden
      className="absolute inset-0"
      style={{ perspective: depth, background: `radial-gradient(60% 55% at ${glow}, var(--stage-near), var(--stage-mid) 60%, var(--stage-far))` }}
    >
      <div className="absolute inset-0 [transform-style:preserve-3d]">{children}</div>
    </div>
  );
}

/** The layout grid lifted off the finished page. */
function Design() {
  return (
    <Set>
      <div className="absolute left-[8%] top-[20%] aspect-[16/10] w-[78%] [transform-style:preserve-3d] [transform:rotateX(18deg)_rotateY(-24deg)_rotateZ(5deg)]">
        <Screen src={`${SHOTS}/toma-restaurant-restaurant-website-inside.webp`} sizes="40vw" className="inset-0" />
        <span className="absolute inset-0 grid grid-cols-6 gap-[2%] px-[4%] [transform:translateZ(70px)]">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="border-x border-teal/80 bg-teal/15" />
          ))}
        </span>
        <span className="absolute left-[31%] top-[30%] h-[33%] w-[42%] border-2 border-deep [transform:translateZ(110px)]">
          {["-left-1.5 -top-1.5", "-right-1.5 -top-1.5", "-bottom-1.5 -left-1.5", "-bottom-1.5 -right-1.5"].map((at) => (
            <span key={at} className={`absolute h-3 w-3 bg-ink ${at}`} />
          ))}
        </span>
      </div>
    </Set>
  );
}

/** The same site at two sizes. */
function Development() {
  return (
    <Set glow="60% 50%">
      <Screen
        src={`${SHOTS}/fashion-store-e-commerce-website-inside.webp`}
        sizes="40vw"
        className="left-[7%] top-[16%] aspect-[16/10] w-[76%] [transform:rotateY(16deg)_rotateX(4deg)]"
      />
      <Screen
        src={`${SHOTS}/fashion-store-e-commerce-website-mobile.webp`}
        sizes="16vw"
        className="bottom-[8%] right-[9%] aspect-[39/80] h-[66%] rounded-[clamp(12px,1.6vw,22px)] border-[5px] border-[#16252b] [transform:translateZ(120px)_rotateY(-14deg)]"
      />
    </Set>
  );
}

/** Three stores side by side, like windows on a street. */
function Commerce() {
  const stores = [
    { src: "luxury-perfume-e-commerce-website", at: "left-[5%] [transform:rotateY(26deg)_translateZ(-40px)]" },
    { src: "dried-fruits-e-commerce-website", at: "right-[5%] [transform:rotateY(-26deg)_translateZ(-40px)]" },
    { src: "skincare-e-commerce-website", at: "left-[33%] [transform:translateZ(60px)]" },
  ];
  return (
    <Set glow="50% 85%">
      {stores.map((s) => (
        <Screen
          key={s.src}
          src={`${SHOTS}/${s.src}-mobile.webp`}
          sizes="20vw"
          className={`top-[14%] aspect-[39/78] w-[34%] rounded-[clamp(12px,1.6vw,22px)] border-[5px] border-[#16252b] ${s.at}`}
        />
      ))}
    </Set>
  );
}

/** A platform is layers: what people see, and what sits behind it. */
function Platforms() {
  return (
    <Set glow="40% 40%">
      <div className="absolute left-[22%] top-[18%] aspect-[16/10] w-[70%] [transform-style:preserve-3d] [transform:rotateX(52deg)_rotateZ(-36deg)]">
        {[-150, -75].map((z) => (
          <span
            key={z}
            className="absolute inset-0 border border-teal/60 bg-paper/70"
            style={{ transform: `translateZ(${z}px)` }}
          />
        ))}
        <Screen
          src={`${SHOTS}/safe-sahel-luxury-property-rental-platform-inside.webp`}
          sizes="36vw"
          className="inset-0 [transform:translateZ(20px)]"
        />
      </div>
    </Set>
  );
}

function Dashboards() {
  const bars = [38, 62, 48, 80, 57, 92, 70];
  return (
    <Set glow="60% 70%">
      <div className="cut absolute left-[9%] top-[17%] grid aspect-[16/11] w-[84%] grid-cols-[14%_1fr] bg-paper shadow-[0_30px_80px_rgb(7_60_66/0.28)] [transform:rotateX(10deg)_rotateY(-18deg)_rotateZ(2deg)]">
        <span className="flex flex-col items-center gap-[7%] bg-[#0f2930] py-[22%]">
          {[1, 0, 0, 0, 0].map((on, i) => (
            <span key={i} className={`aspect-square w-[42%] ${on ? "bg-teal" : "bg-white/25"}`} />
          ))}
        </span>
        <span className="grid grid-cols-3 grid-rows-[1fr_2.6fr] gap-[4%] p-[5%]">
          {["w-1/2", "w-2/3", "w-2/5"].map((w) => (
            <span key={w} className="flex flex-col justify-center gap-2 bg-mist px-[12%]">
              <span className="h-1.5 w-1/3 bg-ink/30" />
              <span className={`h-3 bg-ink/85 ${w}`} />
            </span>
          ))}
          <span className="col-span-2 flex items-end gap-[4%] bg-mist p-[6%]">
            {bars.map((h, i) => (
              <span key={i} className={i === 5 ? "flex-1 bg-deep" : "flex-1 bg-teal/45"} style={{ height: `${h}%` }} />
            ))}
          </span>
          <span className="flex flex-col justify-evenly bg-mist px-[12%]">
            {[70, 90, 55, 80].map((w) => (
              <span key={w} className="h-1.5 bg-ink/30" style={{ width: `${w}%` }} />
            ))}
          </span>
        </span>
      </div>
    </Set>
  );
}

/** The hall you just walked through, unfolded into planes. Depths follow the
 * stage's width, or the far end would slide out of view on a phone. */
function Experiences({ black = false }: { black?: boolean }) {
  return (
    <Set glow="50% 50%" depth="220cqw">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="absolute inset-[10%] border-[clamp(8px,1.4vw,20px)] border-(--stage-frame) outline outline-1 -outline-offset-[clamp(8px,1.4vw,20px)] outline-teal"
          style={{ transform: `rotateY(-22deg) translateZ(${19 - i * 30}cqw)` }}
        />
      ))}
      <Screen
        src={`/scene/${black ? "black" : "white"}-door-wide.webp`}
        sizes="30vw"
        className="inset-[10%] [transform:rotateY(-22deg)_translateZ(-132cqw)]"
      />
    </Set>
  );
}

const BlackHall = () => <Experiences black />;

/** A piece of the model city, held up like a board. */
function CityBoard() {
  return (
    <Set>
      <Screen
        src="/scene/white-city-wide.webp"
        sizes="40vw"
        className="left-[10%] top-[18%] aspect-[16/10] w-[82%] [transform:rotateX(24deg)_rotateZ(-7deg)]"
      />
    </Set>
  );
}

export const CITY_VISUALS = [Design, Development, Commerce, Platforms, Dashboards, CityBoard];
export const BLACK_VISUALS = [Design, Development, Commerce, Platforms, Dashboards, BlackHall];
export const VISUALS = [Design, Development, Commerce, Platforms, Dashboards, Experiences];
