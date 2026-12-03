import React, { useId } from "react";
import { ShieldCheck } from "lucide-react";
export function ProductArt({
  kind = 0,
  color = "#d7f4a0",
  large = false,
}: any) {
  const uid = useId().replace(/:/g, "");
  return (
    <div
      className={"product-art art-" + kind + (large ? " large" : "")}
      style={{ "--art": color } as React.CSSProperties}
    >
      <svg
        viewBox="0 0 340 240"
        role="img"
        aria-label={
          [
            "Custom printed product labels",
            "Personalised race bib",
            "Mountain bike number board",
            "Custom rubber stamp",
            "Personalised trophy",
            "Precision cut signage",
          ][kind % 6]
        }
      >
        <defs>
          <filter id={"shadow" + uid}>
            <feDropShadow dx="1" dy="8" stdDeviation="7" floodOpacity=".13" />
          </filter>
          <pattern
            id={"dots" + uid}
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r=".6" fill="#152b49" opacity=".1" />
          </pattern>
        </defs>
        <rect width="340" height="240" fill={color} />
        <rect width="340" height="240" fill={"url(#dots" + uid + ")"} />
        <g filter={"url(#shadow" + uid + ")"}>
          {kind % 6 === 0 ? (
            <g transform="rotate(-12 170 120)">
              <rect
                x="52"
                y="38"
                width="236"
                height="165"
                rx="8"
                fill="#f9fbf2"
              />
              {[0, 1, 2].map((i) => (
                <g key={i} transform={"translate(" + (75 + i * 68) + " 63)"}>
                  <rect
                    width="56"
                    height="112"
                    rx="27"
                    fill={i === 1 ? "#152b49" : "#dbe5ef"}
                  />
                  <text
                    x="28"
                    y="47"
                    textAnchor="middle"
                    fill={i === 1 ? "#d7f4a0" : "#152b49"}
                    fontSize="10"
                    fontFamily="DM Sans Variable, sans-serif"
                    fontWeight="700"
                  >
                    FIELD
                  </text>
                  <text
                    x="28"
                    y="60"
                    textAnchor="middle"
                    fill={i === 1 ? "#d7f4a0" : "#152b49"}
                    fontSize="10"
                    fontFamily="DM Sans Variable, sans-serif"
                    fontWeight="700"
                  >
                    NOTES
                  </text>
                  <path
                    d="M20 76h16M23 81h10"
                    stroke={i === 1 ? "#d7f4a0" : "#152b49"}
                    strokeWidth="1.5"
                  />
                </g>
              ))}
            </g>
          ) : kind % 6 === 1 ? (
            <g transform="rotate(8 170 120)">
              <rect
                x="73"
                y="27"
                width="194"
                height="184"
                rx="4"
                fill="#ffffff"
              />
              <rect x="73" y="27" width="194" height="40" fill="#152b49" />
              <text
                x="170"
                y="53"
                textAnchor="middle"
                fill="#ffffff"
                fontFamily="DM Sans Variable, sans-serif"
                fontSize="12"
                fontWeight="700"
              >
                THE SUNDAY RUN
              </text>
              <text
                x="170"
                y="137"
                textAnchor="middle"
                fill="#152b49"
                fontFamily="DM Sans Variable, sans-serif"
                fontSize="65"
                fontWeight="800"
              >
                0248
              </text>
              <text
                x="170"
                y="169"
                textAnchor="middle"
                fill="#152b49"
                fontFamily="DM Sans Variable, sans-serif"
                fontSize="12"
              >
                ALEX MORGAN
              </text>
              <path d="M100 188h140" stroke="#f8ad91" strokeWidth="6" />
              {[
                [85, 38],
                [255, 38],
                [85, 199],
                [255, 199],
              ].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="3" fill={color} />
              ))}
            </g>
          ) : kind % 6 === 2 ? (
            <g transform="rotate(-7 170 120)">
              <path d="M64 53Q170 25 276 53L251 194H89Z" fill="#152b49" />
              <path d="M78 63Q170 40 262 63L241 180H99Z" fill="#f6fafc" />
              <path d="M98 72h145l-4 20H102Z" fill="#b9d9f6" />
              <text
                x="170"
                y="86"
                textAnchor="middle"
                fontFamily="DM Sans Variable, sans-serif"
                fontSize="11"
                fontWeight="700"
                fill="#152b49"
              >
                PEAK SERIES
              </text>
              <text
                x="170"
                y="153"
                textAnchor="middle"
                fontFamily="DM Sans Variable, sans-serif"
                fontSize="57"
                fontWeight="800"
                fill="#152b49"
              >
                82
              </text>
              <circle cx="92" cy="64" r="4" fill={color} />
              <circle cx="248" cy="64" r="4" fill={color} />
            </g>
          ) : kind % 6 === 3 ? (
            <g transform="rotate(-12 170 120)">
              <rect
                x="76"
                y="145"
                width="188"
                height="36"
                rx="7"
                fill="#683a48"
              />
              <rect
                x="76"
                y="126"
                width="188"
                height="35"
                rx="7"
                fill="#b06f60"
              />
              <path d="M141 129V86Q141 61 170 61T199 86v43" fill="#b06f60" />
              <rect x="89" y="177" width="162" height="8" fill="#152b49" />
              <ellipse cx="169" cy="70" rx="26" ry="10" fill="#c28b75" />
              <text
                x="170"
                y="150"
                textAnchor="middle"
                fontFamily="DM Sans Variable, sans-serif"
                fontSize="12"
                fill="#fff5ea"
                letterSpacing="2"
              >
                YOUR BRAND
              </text>
            </g>
          ) : kind % 6 === 4 ? (
            <g>
              <path
                d="M111 38h118v116l-59 35-59-35Z"
                fill="#fefefe"
                stroke="#b6a16e"
                strokeWidth="2"
              />
              <path
                d="M170 59l8 16 18 2-13 13 3 18-16-8-16 8 3-18-13-13 18-2Z"
                fill="#152b49"
              />
              <text
                x="170"
                y="131"
                textAnchor="middle"
                fontFamily="DM Sans Variable, sans-serif"
                fontSize="14"
                fontWeight="700"
                fill="#152b49"
              >
                GOOD COMPANY
              </text>
              <text
                x="170"
                y="149"
                textAnchor="middle"
                fontFamily="DM Sans Variable, sans-serif"
                fontSize="9"
                fill="#152b49"
              >
                MADE TO MATTER
              </text>
              <path d="M143 179h54l16 20h-86Z" fill="#152b49" />
              <rect
                x="115"
                y="199"
                width="110"
                height="13"
                rx="3"
                fill="#1e584b"
              />
            </g>
          ) : (
            <g transform="rotate(-8 170 120)">
              <rect
                x="65"
                y="57"
                width="210"
                height="137"
                rx="8"
                fill="#b18a62"
              />
              <rect
                x="70"
                y="51"
                width="200"
                height="136"
                rx="8"
                fill="#e7caa2"
              />
              <text
                x="170"
                y="108"
                textAnchor="middle"
                fontFamily="DM Sans Variable, sans-serif"
                fontSize="27"
                fontWeight="800"
                letterSpacing="2"
                fill="#152b49"
              >
                FORM &
              </text>
              <text
                x="170"
                y="139"
                textAnchor="middle"
                fontFamily="DM Sans Variable, sans-serif"
                fontSize="27"
                fontWeight="800"
                fill="#152b49"
              >
                FUNCTION
              </text>
              <path d="M100 156h140" stroke="#152b49" />
              <circle cx="83" cy="64" r="3" fill="#92704e" />
              <circle cx="257" cy="64" r="3" fill="#92704e" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}

export function HeroArt() {
  return (
    <div
      className="hero-art"
      aria-label="Illustrative samples of custom race bibs, brand cards and stickers"
    >
      <div className="hero-orbit" />
      <span className="hero-art-note">SMALL DETAILS. BIG IMPRESSIONS.</span>
      <span className="hero-art-spark" aria-hidden="true">
        ✳
      </span>
      <div className="hero-product-bib">
        <svg
          viewBox="0 0 310 350"
          role="img"
          aria-label="Sample personalised race bib number 0248"
        >
          <rect x="0" y="5" width="310" height="340" rx="8" fill="#fff" />
          <path d="M8 5h294q8 0 8 8v73H0V13q0-8 8-8Z" fill="#152b49" />
          <text
            x="155"
            y="38"
            fill="#c6f45d"
            fontSize="11"
            fontFamily="DM Sans Variable, sans-serif"
            fontWeight="600"
            textAnchor="middle"
            letterSpacing="2"
          >
            EVERY STEP COUNTS
          </text>
          <text
            x="155"
            y="66"
            fill="white"
            fontSize="20"
            fontFamily="DM Sans Variable, sans-serif"
            fontWeight="800"
            textAnchor="middle"
            letterSpacing="1"
          >
            THE SUNDAY RUN
          </text>
          <text
            x="155"
            y="200"
            fill="#152b49"
            fontSize="105"
            fontFamily="DM Sans Variable, sans-serif"
            fontWeight="800"
            textAnchor="middle"
            letterSpacing="-7"
          >
            0248
          </text>
          <line x1="30" x2="280" y1="225" y2="225" stroke="#dce3ed" />
          <text
            x="155"
            y="252"
            fill="#334969"
            fontSize="16"
            fontFamily="DM Sans Variable, sans-serif"
            fontWeight="600"
            textAnchor="middle"
            letterSpacing="3"
          >
            ALEX MORGAN
          </text>
          <path d="M0 280h310v57q0 8-8 8H8q-8 0-8-8Z" fill="#c6f45d" />
          <text
            x="29"
            y="310"
            fill="#152b49"
            fontSize="15"
            fontFamily="DM Sans Variable, sans-serif"
            fontWeight="800"
          >
            10K
          </text>
          <text
            x="281"
            y="310"
            fill="#152b49"
            fontSize="10"
            fontFamily="DM Sans Variable, sans-serif"
            fontWeight="600"
            textAnchor="end"
            letterSpacing="1"
          >
            YOUR RACE. YOUR PACE.
          </text>
          <path d="M28 325h254" stroke="#9fcb45" />
          {[
            [14, 18],
            [296, 18],
            [14, 332],
            [296, 332],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4" fill="#d5dfea" />
          ))}
        </svg>
      </div>
      <div className="hero-round-label">
        <strong>
          GOOD
          <br />
          THINGS
          <br />
          STICK.
        </strong>
        <span>MADE TO STAND OUT</span>
      </div>
      <div className="hero-brand-card">
        <small>YOUR BRAND, OUT THERE.</small>
        <strong>
          Make your
          <br />
          mark.
        </strong>
        <span>DIGITAL HEROES / CUSTOM PRINT</span>
      </div>
      <div className="hero-proof-tag">
        <ShieldCheck size={26} />
        <span>
          Every detail, considered.<strong>Proof-approved by you.</strong>
        </span>
      </div>
    </div>
  );
}
