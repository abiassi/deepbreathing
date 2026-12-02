#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
skill="$PWD/.claude/skills/verify-deepbreathing"
node "$skill/bin/server.mjs" health >/dev/null
mkdir -p "$skill/run" "$skill/evidence"
if [[ ! -f "$skill/run/browser-session" ]]; then
  agent-browser session id --scope worktree --prefix dbe-verify > "$skill/run/browser-session"
fi
export AGENT_BROWSER_SESSION="$(cat "$skill/run/browser-session")"
export AGENT_BROWSER_ARGS=--autoplay-policy=no-user-gesture-required

assert_no_overflow() {
  local label="$1"
  local overflow
  overflow="$(agent-browser eval 'document.documentElement.scrollWidth - window.innerWidth')"
  if [[ "$overflow" -gt 0 ]]; then
    echo "$label: horizontal overflow of ${overflow}px detected" >&2
    exit 1
  fi
}

case "${1:-}" in
  home)
    agent-browser open http://127.0.0.1:4317/ >/dev/null
    agent-browser set viewport 1280 800 >/dev/null
    agent-browser wait '[aria-label="Start Session"]' >/dev/null
    assert_no_overflow "home"
    agent-browser screenshot "$skill/evidence/home.png" >/dev/null
    [[ -s "$skill/evidence/home.png" ]]
    echo "home: Start Session visible; 0px overflow; screenshot $skill/evidence/home.png"
    ;;
  session)
    before_y="$(agent-browser eval 'Math.round(document.querySelector("[aria-label=\"Start Session\"]")?.getBoundingClientRect().top ?? -1)')"
    agent-browser click '[aria-label="Start Session"]' >/dev/null
    agent-browser wait '[aria-label="Pause Session"]' >/dev/null
    after_y="$(agent-browser eval 'Math.round(document.querySelector("[aria-label=\"Pause Session\"]")?.getBoundingClientRect().top ?? -1)')"
    if [[ "$before_y" -ge 0 && "$after_y" -ge 0 ]]; then
      shift_y=$(( after_y > before_y ? after_y - before_y : before_y - after_y ))
      if [[ "$shift_y" -gt 2 ]]; then
        echo "session: orb shifted vertically by ${shift_y}px on start ($before_y -> $after_y)" >&2
        exit 1
      fi
    fi
    before="$(agent-browser eval 'document.querySelector("h2")?.innerText')"
    changed=''
    for i in {1..15}; do
      agent-browser wait 1000 >/dev/null
      current="$(agent-browser eval 'document.querySelector("h2")?.innerText')"
      if [[ "$current" != "$before" && "$current" != 'null' ]]; then changed="$current"; break; fi
    done
    [[ -n "$changed" ]] || { echo 'Breathing phase did not change' >&2; exit 1; }
    agent-browser is visible '[aria-label="Pause Session"]' | grep -q true
    agent-browser screenshot "$skill/evidence/session-running.png" >/dev/null
    [[ -s "$skill/evidence/session-running.png" ]]
    echo "session: Pause Session visible; orb shift <=2px; phase $before -> $changed"
    echo "screenshot $skill/evidence/session-running.png"
    ;;
  modes)
    agent-browser open http://127.0.0.1:4317/ >/dev/null
    agent-browser set viewport 1280 800 >/dev/null
    agent-browser wait '[aria-label="Next breathing mode"]' >/dev/null
    base_rect="$(agent-browser eval 'JSON.stringify({p: Math.round(document.querySelector("[aria-label=\"Previous breathing mode\"]").getBoundingClientRect().left), n: Math.round(document.querySelector("[aria-label=\"Next breathing mode\"]").getBoundingClientRect().left)})')"
    for step in 1 2 3 4 5 6; do
      agent-browser click '[aria-label="Next breathing mode"]' >/dev/null
      agent-browser wait 200 >/dev/null
      cur_rect="$(agent-browser eval 'JSON.stringify({p: Math.round(document.querySelector("[aria-label=\"Previous breathing mode\"]").getBoundingClientRect().left), n: Math.round(document.querySelector("[aria-label=\"Next breathing mode\"]").getBoundingClientRect().left)})')"
      if [[ "$cur_rect" != "$base_rect" ]]; then
        echo "modes: stepper chevrons shifted at step $step ($base_rect -> $cur_rect)" >&2
        exit 1
      fi
    done
    agent-browser open http://127.0.0.1:4317/breathe/box >/dev/null
    agent-browser wait '[aria-label="Start Session"]' >/dev/null
    assert_no_overflow "breathe-box"
    agent-browser screenshot "$skill/evidence/breathe-box.png" >/dev/null
    [[ -s "$skill/evidence/breathe-box.png" ]]
    echo "modes: stepper chevrons stationary across 6 steps; /breathe/box rendered; screenshot $skill/evidence/breathe-box.png"
    ;;
  mobile)
    agent-browser set viewport 375 812 >/dev/null
    agent-browser open http://127.0.0.1:4317/ >/dev/null
    agent-browser wait '[aria-label="Start Session"]' >/dev/null
    assert_no_overflow "home-mobile"
    agent-browser screenshot "$skill/evidence/home-mobile.png" >/dev/null
    [[ -s "$skill/evidence/home-mobile.png" ]]
    agent-browser open http://127.0.0.1:4317/es >/dev/null
    agent-browser wait '[aria-label="Modo de respiración anterior"]' >/dev/null
    assert_no_overflow "es-mobile"
    agent-browser screenshot "$skill/evidence/es-mobile.png" >/dev/null
    [[ -s "$skill/evidence/es-mobile.png" ]]
    echo "mobile: 375x812 0px overflow on / and /es; screenshots $skill/evidence/home-mobile.png and $skill/evidence/es-mobile.png"
    ;;
  *) echo 'Use home, session, modes, or mobile' >&2; exit 1 ;;
esac
