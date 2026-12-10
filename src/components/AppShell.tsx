import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useCatalog } from '../state/useCatalog';
import { useTheme } from '../theme/useTheme';
import { THEMES, THEME_LABELS } from '../theme/theme';
import { SessionBox } from './SessionBox';
import { TmdbCredit } from './TmdbCredit';
import { SumiEStage } from "./SumiEStage";

interface ChannelConfig {
  id: string;
  code: string;
  freq: string;
  accentHex: string;
  washFilter: string;
}

const MENU = [
  { to: "/", label: "Painel", channelId: "dashboard", end: true },
  { to: "/explore", label: "Explorar", channelId: "explore" },
  { to: "/my-list", label: "Minha Dimensão", channelId: "mylist" },
];

const CHANNELS: Record<string, ChannelConfig> = {
  dashboard: {
    id: "dashboard",
    code: "CH-137",
    freq: "140.15",
    accentHex: "#dc3b54",
    washFilter: "hue-rotate(-36deg) saturate(1.05) contrast(1.06)",
  },
  explore: {
    id: "explore",
    code: "CH-204",
    freq: "140.48",
    accentHex: "#58b5c2",
    washFilter: "hue-rotate(148deg) saturate(0.85) contrast(1.08)",
  },
  work: {
    id: "work",
    code: "CH-074",
    freq: "140.96",
    accentHex: "#ddb042",
    washFilter: "saturate(0.92) contrast(1.06)",
  },
  mylist: {
    id: "mylist",
    code: "CH-064",
    freq: "140.85",
    accentHex: "#8ba64e",
    washFilter: "hue-rotate(38deg) saturate(0.88) contrast(1.06)",
  },
  profile: {
    id: "profile",
    code: "CH-001",
    freq: "141.80",
    accentHex: "#c9a96e",
    washFilter: "saturate(0.65) contrast(1.05)",
  },
};

function resolveChannel(pathname: string): ChannelConfig {
  if (pathname === "/") return CHANNELS.dashboard;
  if (pathname.startsWith("/explore")) return CHANNELS.explore;
  if (pathname.startsWith("/my-list")) return CHANNELS.mylist;
  if (pathname.startsWith("/works/")) return CHANNELS.work;
  if (pathname.startsWith("/profile")) return CHANNELS.profile;
  return CHANNELS.work;
}

/** Artistic operator/account icon (geometric MGS codec silhouette + reticle frame) */
function IconOperator() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.5 6V2.5H6M14 2.5H17.5V6M17.5 14V17.5H14M6 17.5H2.5V14"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="square"
      />
      <circle cx="10" cy="8" r="2.6" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M5.75 15.25C6.45 12.95 8 11.75 10 11.75C12 11.75 13.55 12.95 14.25 15.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const { storageError } = useCatalog();
  const [theme, setTheme] = useTheme();
  const channel = resolveChannel(pathname);

  return (
    <div className="app-shell codec-shell" data-channel={channel.id}>
      <SumiEStage
        accentHex={channel.accentHex}
        washFilter={channel.washFilter}
      />

      <main className="content">
        {storageError && <p className="msg msg--error" role="alert">{storageError}</p>}
        <Outlet />
        <TmdbCredit />
      </main>

      <div className="dock-stage">
        <header className="codec-deck" aria-label="Deck de navegação RickFlix">
          <div className="codec-deck__bezel">
            <Link to="/" className="deck-brand" aria-label="RickFlix">
              <span className="deck-brand__led" aria-hidden="true" />
              <span className="deck-brand__name">RickFlix</span>
            </Link>

            <nav className="codec-deck__nav" aria-label="Menu principal">
              <ul className="codec-deck__keys">
                {MENU.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        isActive ? "deck-key deck-key--active" : "deck-key"
                      }
                    >
                      <span className="deck-key__cap">{item.label}</span>
                    </NavLink>
                  </li>
                ))}
                <li>
                  <NavLink
                    to="/profile"
                    aria-label="Perfil"
                    title="Minha conta e perfil"
                    className={({ isActive }) =>
                      isActive
                        ? "deck-key deck-key--icon deck-key--active"
                        : "deck-key deck-key--icon"
                    }
                  >
                    <span className="deck-key__cap deck-key__cap--icon">
                      <IconOperator />
                    </span>
                  </NavLink>
                </li>
                <li>
                  <details className="codec-account">
                    <summary className="deck-key"><span className="deck-key__cap">Conta</span></summary>
                    <div className="codec-account__panel">
                      <div className="theme-switch" role="group" aria-label="Modo de cor">
                        {THEMES.map((mode) => (
                          <button key={mode} type="button" className="theme-switch__option"
                            aria-pressed={theme === mode} onClick={() => setTheme(mode)}>{THEME_LABELS[mode]}</button>
                        ))}
                      </div>
                      <SessionBox />
                    </div>
                  </details>
                </li>
              </ul>
            </nav>

            <div
              className="codec-deck__tuner"
              aria-label="Canal e frequência atual"
            >
              <span className="deck-tuner__channel">{channel.code}</span>
              <span className="deck-tuner__bars" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              <span className="deck-tuner__freq">{channel.freq}</span>
            </div>
          </div>
        </header>
      </div>
    </div>
  );
}
