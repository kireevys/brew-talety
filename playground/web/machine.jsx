export function Machine({ label }) {
  return (
    <svg class="machine" viewBox="0 0 580 510" role="img" aria-labelledby="machine-title">
      <title id="machine-title">Кофемашина: {label}</title>
      <defs>
        <linearGradient id="body" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#e9baff" />
          <stop offset=".17" stop-color="#b257f2" />
          <stop offset=".5" stop-color="#832bd4" />
          <stop offset="1" stop-color="#421477" />
        </linearGradient>
        <linearGradient id="metal">
          <stop stop-color="#edcfff" />
          <stop offset=".16" stop-color="#bc81ed" />
          <stop offset=".4" stop-color="#e0b9ff" />
          <stop offset=".72" stop-color="#be8be9" />
          <stop offset="1" stop-color="#8451bd" />
        </linearGradient>
        <linearGradient id="inside" x1="0" y1="0" x2=".5" y2="1">
          <stop stop-color="#3f176a" />
          <stop offset=".5" stop-color="#8a50b6" />
          <stop offset="1" stop-color="#cf9aef" />
        </linearGradient>
        <linearGradient id="tray" x2="0" y2="1">
          <stop stop-color="#d9b0ff" />
          <stop offset=".25" stop-color="#9a52d9" />
          <stop offset="1" stop-color="#6225a0" />
        </linearGradient>
        <linearGradient id="lcd-glass" x2=".6" y2="1">
          <stop stop-color="#382b49" />
          <stop offset="1" stop-color="#201b29" />
        </linearGradient>
        <linearGradient id="handle" x2=".1" y2="1">
          <stop stop-color="#63506c" />
          <stop offset=".45" stop-color="#291c35" />
          <stop offset="1" stop-color="#130e1b" />
        </linearGradient>
        <linearGradient id="porcelain" x2=".8" y2="1">
          <stop stop-color="#fffdf5" />
          <stop offset=".55" stop-color="#eee0f0" />
          <stop offset="1" stop-color="#bda7d0" />
        </linearGradient>
        <linearGradient id="coffee" x2="0" y2="1">
          <stop stop-color="#ffc36b" />
          <stop offset=".3" stop-color="#c66a18" />
          <stop offset="1" stop-color="#783714" />
        </linearGradient>
        <radialGradient id="dial">
          <stop stop-color="#fff6ff" />
          <stop offset=".75" stop-color="#e8d4f9" />
          <stop offset="1" stop-color="#bb8de5" />
        </radialGradient>
        <radialGradient id="lamp">
          <stop stop-color="#fffde0" />
          <stop offset=".45" stop-color="#fff5a3" />
          <stop offset="1" stop-color="#f3a044" />
        </radialGradient>
        <filter id="shadow" x="-30%" y="-30%" width="160%" height="180%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id="soft-glow">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <pattern
          id="grill"
          width="16"
          height="14"
          patternUnits="userSpaceOnUse"
          patternTransform="skewX(-25)"
        >
          <rect width="16" height="14" fill="#c798e9" />
          <rect x="3" width="8" height="11" rx="2" fill="#40215c" />
          <path d="M13 0v14" stroke="#edcfff" stroke-width="2" />
        </pattern>
      </defs>
      <ellipse
        cx="292"
        cy="475"
        rx="237"
        ry="15"
        fill="#7838b8"
        opacity=".25"
        filter="url(#shadow)"
      />
      <g class="machine-body">
        <rect x="100" y="452" width="36" height="25" rx="10" fill="url(#handle)" />
        <rect x="446" y="452" width="36" height="25" rx="10" fill="url(#handle)" />
        <path d="M104 209H477L489 433H85Z" fill="url(#body)" stroke="#9d5bd2" stroke-width="2" />
        <path d="M130 233H452L470 421H110Z" fill="url(#inside)" />
        <path
          d="M127 235L108 420"
          fill="none"
          stroke="#ecc5ff"
          stroke-opacity=".4"
          stroke-width="5"
        />
        <path d="M151 52Q151 44 164 44H423Q438 44 438 56V78H151Z" fill="url(#body)" />
        <path
          d="M132 63Q140 54 162 54H433Q453 54 455 63V101H132Z"
          fill="url(#metal)"
          stroke="#e2bbff"
          stroke-width="2"
        />
        <path
          d="M111 98Q78 104 72 151L61 260Q61 279 84 282H185Q213 281 225 267H477Q516 267 516 248L508 153Q502 100 464 99Z"
          fill="url(#body)"
          stroke="#b16aeb"
          stroke-width="2"
        />
        <path
          d="M78 246L87 154Q90 120 116 115H458"
          fill="none"
          stroke="#e9baff"
          stroke-opacity=".37"
          stroke-width="6"
          stroke-linecap="round"
        />
        <rect
          x="100"
          y="137"
          width="214"
          height="92"
          rx="23"
          fill="url(#lcd-glass)"
          stroke="#66308c"
          stroke-width="4"
        />
        <rect
          x="103"
          y="139"
          width="209"
          height="88"
          rx="21"
          fill="none"
          stroke="#d19cef"
          stroke-opacity=".35"
        />
        <foreignObject x="115" y="148" width="184" height="70">
          <div id="lcd">{label}</div>
        </foreignObject>
        <circle cx="380" cy="182" r="43" fill="#4b1b78" opacity=".35" transform="translate(2 5)" />
        <circle cx="380" cy="182" r="42" fill="url(#metal)" stroke="#edcdff" stroke-width="2" />
        <circle cx="380" cy="182" r="34" fill="url(#dial)" stroke="#a677cf" stroke-width="2" />
        <path d="M354 194a29 29 0 0 1 48-33" fill="none" stroke="#caa4e8" stroke-width="2" />
        <path d="M359 162l3 4M380 151v5M401 162l-3 4" stroke="#b58ad6" stroke-width="2" />
        <path
          id="needle"
          d="M380 182l-14-13"
          stroke="#802cbb"
          stroke-width="3"
          stroke-linecap="round"
        />
        <circle cx="380" cy="182" r="5" fill="#7427ab" />
        <circle cx="464" cy="168" r="15" fill="#bc82cb" />
        <circle cx="464" cy="168" r="11" fill="#e7b35f" />
        <circle id="status-lamp" cx="464" cy="168" r="8" fill="url(#lamp)" />
        <path d="M450 203h28" stroke="#d5acef" stroke-width="5" stroke-linecap="round" />
        <text
          class="machine-brand"
          x="104"
          y="263"
          font-size="25"
          font-weight="700"
          fill="#fff"
          font-family="Arial,sans-serif"
        >
          Точка
        </text>
        <path d="M232 266H341V286Q337 300 287 300T232 286Z" fill="url(#metal)" />
        <path d="M254 295H318V310Q316 317 286 317T254 310Z" fill="url(#metal)" />
        <path d="M339 282l112 8" stroke="#281930" stroke-width="26" stroke-linecap="round" />
        <path d="M340 279l108 8" stroke="url(#handle)" stroke-width="23" stroke-linecap="round" />
        <g id="streams">
          <path
            d="M280 315Q287 325 286 334L286 372"
            fill="none"
            stroke="url(#coffee)"
            stroke-width="6"
          />
          <path d="M286 330v41" stroke="#f8a32e" stroke-width="2" />
        </g>
        <path
          d="M75 423Q290 411 497 423L500 450Q500 461 485 462H66Q48 460 48 451V434Q48 425 75 423Z"
          fill="url(#tray)"
          stroke="#c791f0"
          stroke-width="2"
        />
        <path
          d="M76 421H480Q490 421 490 430V435H59V430Q59 423 76 421Z"
          fill="url(#grill)"
          stroke="#e7c5ff"
          stroke-width="3"
        />
        <g class="cup">
          <path
            d="M340 367Q373 357 374 382T340 410"
            fill="none"
            stroke="#ae90c1"
            stroke-width="11"
          />
          <path
            d="M340 365Q371 358 371 382T341 407"
            fill="none"
            stroke="url(#porcelain)"
            stroke-width="9"
          />
          <path
            d="M222 365Q225 429 244 430Q286 439 326 430Q344 414 348 365Z"
            fill="url(#porcelain)"
            stroke="#e3cfeb"
            stroke-width="1"
          />
          <ellipse cx="285" cy="365" rx="63" ry="8" fill="#fff5e6" />
          <ellipse cx="285" cy="365" rx="56" ry="5" fill="#d9bdcc" />
          <ellipse id="cup-coffee" cx="285" cy="365" rx="56" ry="5" fill="url(#coffee)" />
          <path d="M291 389l-11 29" stroke="#8134c4" stroke-width="5" />
          <g
            id="steam"
            fill="none"
            stroke="#fff4ff"
            stroke-width="5"
            opacity=".6"
            filter="url(#soft-glow)"
          >
            <path d="M266 356q-15-14 0-26t0-24" />
            <path d="M302 356q15-13 0-24t0-23" />
          </g>
        </g>
      </g>
    </svg>
  );
}
