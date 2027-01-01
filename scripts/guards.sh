#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")/.." || exit 2
FAIL=0
guard () {
  local hits ex=()
  [ -n "${5:-}" ] && ex=(--exclude="$5")
  hits=$(grep -rnE --exclude-dir=node_modules "${ex[@]}" -- "$2" "$3" 2>/dev/null)
  if [ -n "$hits" ]; then echo "GUARD FAIL [$1]: $4"; echo "$hits"; FAIL=1; fi
}
need () {
  if [ ! -e "$2" ]; then echo "GUARD FAIL [$1]: $3"; FAIL=1; fi
}
 
guard "no-hack-markers" 'TODO|FIXME|HACK|XXX' \
  src "Fix it now or log it in agent-team/BACKLOG.md"
guard "no-debug-prints" 'console\.(log|warn|error|info|debug)\(|debugger' \
  src "Use the project logger in src/log.js" "log.js"
guard "no-silent-catch" 'catch[[:space:]]*(\([^)]*\))?[[:space:]]*\{[[:space:]]*\}' \
  src "Handle the error or log it with src/log.js"
pc_fn='(async[[:space:]]*)?(\([^)]*\)|[[:alnum:]_$]+)[[:space:]]*=>|function[[:space:]]*[[:alnum:]_$]*[[:space:]]*\([^)]*\)'
pc_hits=$(grep -rnE --exclude-dir=node_modules --include='*.js' --include='*.mjs' -- "\.[[:space:]]*catch[[:space:]]*\([[:space:]]*($pc_fn)[[:space:]]*\{[[:space:]]*\}" src scripts tests sim 2>/dev/null)
if [ -n "$pc_hits" ]; then
  echo "GUARD FAIL [no-silent-catch]: A promise catch must not be empty; handle the error, log it with src/log.js in src/, or write it to stderr elsewhere"
  echo "$pc_hits"; FAIL=1
fi
guard "no-frameworks" "from ['\"](react|vue|phaser|pixi|three|lodash|babylon|kaboom)" \
  src "Plain JavaScript only, no frameworks or game engines"
guard "no-cdn-engines" "<script[^>]*src=['\"][^'\"]*(react|vue|phaser|pixi|three|lodash|babylon|kaboom)" \
  index.html "Plain JavaScript only, no frameworks or game engines"
 
need "rules-exists" src/rules.js "src/rules.js must exist and hold all game rules"
guard "rules-no-dom" '(^|[^[:alnum:]_$])(document|window|canvas|getContext|addEventListener)([^[:alnum:]_$]|$)' \
  src/rules.js "rules.js stays pure; move DOM and canvas code to render.js or input.js"
guard "rules-no-timing" '(^|[^[:alnum:]_$])(requestAnimationFrame|performance|Date|setTimeout|setInterval)([^[:alnum:]_$]|$)' \
  src/rules.js "rules.js stays pure; pass time in as an argument from game.js"
guard "rules-no-random" 'Math\.random' \
  src/rules.js "rules.js must be deterministic; pass any randomness in as an argument"
guard "rules-imports-config-only" "from ['\"](\./(input|render|game|log)\.js|[^.'\"])|import\(|require\(" \
  src/rules.js "rules.js may only import ./config.js"
guard "render-no-state-change" '(^|[^[:alnum:]_$])state\.[A-Za-z_.]+[[:space:]]*(=[^=]|\+=|-=|\+\+|--)' \
  src/render.js "render.js reads state only; change state in rules.js or game.js"
guard "no-magic-numbers" '(^|[^[:alnum:]_$])(1280|960|150|900)([^[:alnum:]_$]|$)' \
  src "Read tunable values from src/config.js" "config.js"
node scripts/no-comments.mjs || FAIL=1
fmt_sq="'([^'\\\\]|\\\\.)*'"
fmt_dq='"([^"\\]|\\.)*"'
fmt_tq='`([^`\\]|\\.)*'
fmt_call='(^|[^[:alnum:]_$])(console\.(log|error|warn|info)|util\.format)[[:space:]]*\([[:space:]]*'
fmt_bad="$fmt_call(\$|[^'\"\`)[:space:]]|($fmt_sq|$fmt_dq|$fmt_tq\`)[[:space:]]*([^,)[:space:]]|\$)|$fmt_tq(\\\$\\{|\$))"
fmt_hits=$(grep -rnE --exclude-dir=node_modules --include='*.js' --include='*.mjs' -- "$fmt_bad" scripts tests sim src agent-team/evidence 2>/dev/null)
if [ -n "$fmt_hits" ]; then
  echo "GUARD FAIL [format-string-literal]: First argument of console.* and util.format must be a fixed string; use '%s' and pass the value after it"
  echo "$fmt_hits"; FAIL=1
fi
node scripts/conflict-markers.mjs || FAIL=1
node scripts/home-paths.mjs || FAIL=1
node scripts/child-process.mjs || FAIL=1
node scripts/evidence-deletes.mjs || FAIL=1
if tp_list=$(git -c core.fsmonitor=false ls-files -z 2>/dev/null | tr '\n\000' '\001\n'); then
  tp_hits=$(printf '%s\n' "$tp_list" | grep -iE '\.(exe|com|bat|cmd)$' | tr -d '\001-\011\013-\037\177')
  if [ -n "$tp_hits" ]; then
    echo "GUARD FAIL [no-tracked-programs]: Remove the tracked program file; never commit .exe, .com, .bat or .cmd files"
    echo "$tp_hits"; FAIL=1
  fi
else
  echo "GUARD FAIL [no-tracked-programs]: cannot list tracked files (git ls-files failed)"; FAIL=1
fi
sm=scripts/smoke.mjs
smoke_fail () { echo "GUARD FAIL [smoke-shape]: $1"; FAIL=1; }
[ "$(grep -o 'p\.screenshot()' "$sm" | wc -l)" = 1 ] || smoke_fail "scripts/smoke.mjs must call p.screenshot() exactly once"
[ "$(grep -c 'nosemgrep' "$sm")" = 1 ] || smoke_fail "scripts/smoke.mjs must hold exactly one nosemgrep line"
[ "$(grep -E '^import ' "$sm" | tr -d '\r' | sha256sum | cut -c1-64)" = "df989a638c055a6a8bbd922ea1c0e95ff7a8d607b49fa84169a56c322cef3e23" ] || smoke_fail "scripts/smoke.mjs top-level imports changed"
grep -E 'import\(' "$sm" | grep -vqE "import\('/src/[a-z]+\.js'\)" && smoke_fail "every in-page import() in scripts/smoke.mjs must use a fixed '/src/...' path"
sed '2d' "$sm" | grep -qE 'child_process|exec|taskkill|tasklist|/IM' && smoke_fail "scripts/smoke.mjs may name child_process only in its line-2 import; no exec, taskkill, tasklist or /IM"
[ "$(grep -c 'page close failed after an earlier error' "$sm")" = 1 ] || smoke_fail "scripts/smoke.mjs must hold exactly one 'page close failed after an earlier error'"
[ "$(grep -oF '.close().catch(' "$sm" | wc -l)" = 1 ] || smoke_fail "scripts/smoke.mjs must hold exactly one .close().catch("
sm_wp=$(sed -n '/^async function withPage(/,/^}/p' "$sm")
grep -qF 'finally {' <<< "$sm_wp" && grep -qF '.close().catch(' <<< "$sm_wp" && grep -qF 'page close failed after an earlier error' <<< "$sm_wp" || smoke_fail "withPage in scripts/smoke.mjs must close its page in a finally block"
for sm_fn in scoreShot stateShot phaseShot; do
  sm_body=$(sed -n "/^async function $sm_fn(/,/^}/p" "$sm")
  grep -qF 'withPage(browser,' <<< "$sm_body" && ! grep -q 'open' <<< "$sm_body" || smoke_fail "$sm_fn in scripts/smoke.mjs must open its page through withPage only"
done
sm_fl=$(grep -niE 'no-sandbox|disable-web-security|remote-allow-origins|allow-file-access-from-files' "$sm" 2>/dev/null | tr -d '\r')
if [ -n "$sm_fl" ]; then smoke_fail "scripts/smoke.mjs must not name a sandbox- or security-weakening browser flag (no-sandbox, disable-web-security, remote-allow-origins, allow-file-access-from-files)"; echo "$sm_fl"; fi
sm_dp=$(grep -oiE "remote-debugging-port[^'\"\`,[:blank:]]*" "$sm" 2>/dev/null | tr -d '\r')
sm_lb=$(sed -n '/^async function launchBrowser(/,/^}/p' "$sm" 2>/dev/null | grep -oF "'--remote-debugging-port=0'" | wc -l)
if [ "$sm_dp" != 'remote-debugging-port=0' ] || [ "$sm_lb" != 1 ]; then smoke_fail "scripts/smoke.mjs must pass '--remote-debugging-port=0' exactly once, inside launchBrowser, and no other remote-debugging port"; grep -niE 'remote-debugging-port' "$sm" 2>/dev/null | tr -d '\r'; fi
node scripts/semgrepignore-check.mjs || FAIL=1
node scripts/hidden-code.mjs || FAIL=1
sa=scripts/serve.mjs
sa_want=$'server.listen(port, host, () => {\nown = server.address().port;'
sa_got=$(grep -w -A1 'listen' "$sa" 2>/dev/null | tr -d '\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
if [ "$(grep -cw 'address' "$sa" 2>/dev/null)" != 1 ] || [ "$(grep -cw 'listen' "$sa" 2>/dev/null)" != 1 ] || [ "$sa_got" != "$sa_want" ]; then
  echo "GUARD FAIL [serve-address]: scripts/serve.mjs must read server.address() once, as the first line of the server.listen callback (own = server.address().port;), so the Host check uses the port read after listen (BACKLOG 42c)"
  grep -nwE 'address|listen' "$sa" 2>/dev/null | tr -d '\r'
  FAIL=1
fi
exit $FAIL