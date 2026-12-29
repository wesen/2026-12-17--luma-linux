#!/bin/bash
# Artists who build this world: language models (pi), each with a profession, a brief, and a copy of the project of their own. See ../docs/art-director-playbook.md. From worlds/:
#   studio/crew.sh start <name> <brief.md>     makes a copy of the last commit and lets somebody work on the brief, until there is a report. Takes a while, so run it in the background.
#                                              '<!-- frame: artist -->' in a brief adds ../docs/briefs/frame-artist.md. Pictures of the brief lie in a folder with its name, each with a .txt that says what it shows, and arrive as tmp/brief/
#                                              '<!-- poses: 3512 3576 3622:-12:-12 -->' is the walk that studio/round.sh takes by itself, so that nobody has to think about cameras
#                                              '<!-- ink: nine/scenes/mine.js -->' is for artists of Ninety-Nine: the file into which they write, and from which studio/round.sh takes its drawings
#                                              '<!-- task: 12 -->' and '<!-- persona: lighting-artist -->' link the work to a task and a persona on the desk (desk.mjs)
#   studio/crew.sh notes <name> <notes.md>     the same one goes on with their own work, with notes of the art director. Pictures lie in a folder with the name of the notes
#   studio/crew.sh resume <name> ["..."]       somebody was interrupted before their report, for example because the computer was switched off. They go on in a new session, and hear this first. Give the same MODEL as before
#   studio/crew.sh tell <name> "..." [picture]  says something to somebody who is at work. They read it with their next round
#   studio/crew.sh mend <name> [file ...]      gives somebody who is at work the newest version of all files that they have not changed, or only of these, and tries out their camera
#   studio/crew.sh state                       who has done how much, and what it has cost
#   studio/crew.sh sheet <name> [round]        the pictures of the last round, or of another one, on one sheet: <copy>/sheet.jpg
#   studio/crew.sh diff <name>                 what they have changed
#   studio/crew.sh take <name>                 brings their changes into this project, where they fit. Nothing is committed
# MODEL is the language model, and THINKING how hard it thinks: off, minimal, low, medium, high, xhigh or max. MODEL=lunaroute/deepseek-4.1-flash:high says both. Without it, pi decides, and the desk shows what it was.
# Everybody can only write into their own copy, and sees neither this project nor the copies of the others.
W=$(cd "$(dirname "$0")/.." && pwd); ROOT=$(dirname "$W"); CREW=$ROOT/.studio/crew; MODEL=${MODEL:-lunaroute/deepseek-4.1-flash}; VAULT=${VAULT:-$HOME/code/wesen/go-go-golems/go-go-parc}
[[ -z $THINKING || $THINKING =~ ^(off|minimal|low|medium|high|xhigh|max)$ ]] || { echo "THINKING cannot be '$THINKING'. It can be: off, minimal, low, medium, high, xhigh, max"; exit 1; }
act=$1; n=$2; C=$CREW/$n
box() {
  bwrap --ro-bind / / --dev-bind /dev /dev --proc /proc --tmpfs "$ROOT" --ro-bind "$W/node_modules" "$W/node_modules" --bind "$C" "$C" --bind "$C/tmp" /tmp $([ -d "$VAULT" ] && echo --tmpfs "$VAULT") \
    --bind "$HOME/.pi/agent" "$HOME/.pi/agent" --tmpfs "$HOME/.cache" --tmpfs "$HOME/.config/google-chrome" --tmpfs "$HOME/.ssh" --chdir "$C" --die-with-parent $([ -f "$C/worlds/studio/door.mjs" ] && echo --setenv DOOR "$C/tmp/door" --setenv NODE_OPTIONS "--import=$C/worlds/studio/door.mjs") "$@"
}
# What they have said and done so far, for the next session: one session of the provider holds at most 16 pictures.
memory() {
  python3 - "$C" <<'PY' > "$C/tmp/so-far.md"
import glob,json,sys
print('# What you have said and done so far\n')
for f in sorted(glob.glob(sys.argv[1]+'/sessions/**/*.jsonl',recursive=True)):
    print('\n## A session\n')
    last=''
    for l in open(f):
        try: r=json.loads(l)
        except ValueError: continue          # the computer was switched off while this line was written
        m=r.get('message',{}); c=m.get('content')
        if m.get('role')!='assistant' or not isinstance(c,list): continue
        last=''.join(x.get('thinking','') for x in c if x.get('type')=='thinking') if m.get('stopReason')=='error' else ''
        for x in c:
            if x.get('type')=='text' and x['text'].strip(): print('- said:',x['text'].strip()[:700].replace('\n',' '))
            elif x.get('type') in('toolCall','tool_use'):
                a=x.get('arguments',x.get('input')) or {}; print('- did:',str(a.get('command',a.get('path',a)))[:220].replace('\n',' '))
    if last: print('\n### Here the connection broke, in the middle of a thought. This is how it ended:\n\n'+last[-7000:]+'\n')
PY
}
# onwards <name of the report> <why>: what somebody is told who goes on in a new session
onwards() { echo "You are continuing a task, because $2. Read tmp/task.md$([ -f "$C/tmp/notes.md" ] && echo ' and tmp/notes.md, the notes of the art director'). Everything that you have built is still there: see 'git diff HEAD -- worlds'. What you have said and done so far is in tmp/so-far.md. Put several pictures on one sheet before you look at them. Go on where you stopped, and write persona/$1 at the end."; }
# work <name of the report>: sessions, until the report is there
work() {
  local report=$C/persona/$1 ask=$2 porter; "$W/studio/door.sh" "$n" > "$C/tmp/door.txt" 2>&1 & porter=$!; trap 'kill $porter 2>/dev/null' EXIT          # pictures are taken on another computer (door.sh)
  [ $(($(cat "$C/tmp/times" 2>/dev/null | wc -l) % 2)) = 1 ] && date +%s -r "$(ls -t "$C"/sessions/*.jsonl "$C"/sessions/*/*.jsonl 2>/dev/null | head -1)" >> "$C/tmp/times"      # somebody has stopped them before, so nobody has written down the end
  for k in 1 2 3 4 5; do
    [ "$(cat "$report" 2>/dev/null | wc -w)" -gt 120 ] && break
    [ $k = 1 ] || { memory; ask=$(onwards "$1" "one session can hold only 16 pictures and the last one was full"); }
    date +%s >> "$C/tmp/times"; timeout 2400 "$0" inside "$n" pi -p --model "$MODEL" ${THINKING:+--thinking "$THINKING"} --no-context-files --no-skills --no-mcp --session-dir "$C/sessions" --name "$n" "$ask" < /dev/null > "$C/tmp/answer.txt" 2> "$C/tmp/errors.txt"; date +%s >> "$C/tmp/times"
    echo "$n, session $k: exit $?, $(ls "$C/persona/pictures" | wc -l) pictures. $(tail -c 160 "$C/tmp/errors.txt" | tr '\n' ' ')"
  done
  echo "$n: $1 has $(cat "$report" 2>/dev/null | wc -w) words"
}
case $act in
  start)
    [ -f "$3" ] || { echo "there is no brief '$3'"; exit 1; }; [ -e "$C" ] && { echo "$n is already there: $C"; exit 1; }
    for f in "${3%.md}"/*.{jpg,png}; do [ -e "$f" ] && [ ! -s "${f%.*}.txt" ] && { echo "Nobody knows what $(basename "$f") shows. Say it in one or two sentences in $(basename "${f%.*}").txt beside it: it stands below the picture on the desk, and the artist reads it too."; exit 1; }; done
    mkdir -p "$CREW" && git clone -q --no-hardlinks "$ROOT" "$C" && rm -rf "$C/ttmp" "$C/docs/art-director-playbook.md" "$C/docs/briefs" "$C/docs/handoff-ninety-nine.md" && ln -s "$W/node_modules" "$C/worlds/node_modules" && printf 'tmp/\nsessions/\npersona/\nsheet.jpg\nnode_modules\n' >> "$C/.git/info/exclude"
    mkdir -p "$C/persona/pictures" "$C/tmp" "$C/sessions"; f=$(grep -o "frame: [a-z]*" "$3" | head -1 | cut -d" " -f2); sed -n "s/^<!-- \(who\|why\|chapter\|task\|persona\): \(.*\) -->$/\1: \2/p" "$3" > "$C/tmp/about"; sed -n "s/^<!-- poses: \(.*\) -->$/\1/p" "$3" > "$C/tmp/poses"; sed -n "s/^<!-- ink: \(.*\) -->$/\1/p" "$3" > "$C/tmp/ink"; echo "model: ${MODEL##*/}" | sed -E 's/:(off|minimal|low|medium|high|xhigh|max)$//' >> "$C/tmp/about"; { grep -v "^<!-- \(frame\|who\|why\|chapter\|task\|persona\|poses\|ink\): " "$3"; [ -n "$f" ] && sed "s#{{ink}}#$(cat "$C/tmp/ink")#g" "$ROOT/docs/briefs/frame-$f.md"; } > "$C/tmp/task.md"; [ -d "${3%.md}" ] && cp -r "${3%.md}" "$C/tmp/brief"; git -C "$C" -c user.name=crew -c user.email=crew@localhost add -A && git -C "$C" -c user.name=crew -c user.email=crew@localhost commit -q -m 'A copy for somebody who works on it'
    work report.md "$(cat "$C/tmp/task.md")";;
  notes)
    [ -f "$3" ] || { echo "there are no notes '$3'"; exit 1; }; k=2; while [ -e "$C/persona/report-$k.md" ]; do k=$((k + 1)); done; cp "$3" "$C/tmp/notes.md"; cp "$3" "$C/persona/notes-$k.md"; [ -d "${3%.md}" ] && mkdir -p "$C/tmp/brief" && cp -r "${3%.md}/." "$C/tmp/brief/"; memory
    work "report-$k.md" "You go on with your own work. The art director has looked at your pictures and has written notes. First read tmp/notes.md (the notes), then tmp/task.md (your brief, which still holds) and tmp/so-far.md (what you have said and done). Your changes are still there: see 'git diff HEAD -- worlds'. Work through the notes from top to bottom, in rounds, with pictures. Put several pictures on one sheet before you look at them, since a session can hold only 16. At the end write persona/report-$k.md: for each note what you did, and what is still weak. At most 400 words.";;
  resume)
    [ -d "$C/persona" ] || { echo "there is nobody with the name '$n'"; exit 1; }; pgrep -f "crew.sh inside $n " > /dev/null && { echo "$n is at work"; exit 1; }
    r=report.md; for f in $(ls "$C/persona" | grep -E '^notes-[0-9]+\.md$' | sort -V); do r=report-${f#notes-}; done; [ "$(cat "$C/persona/$r" 2>/dev/null | wc -w)" -gt 120 ] && { echo "$n has handed in $r already"; exit 0; }
    if [ -n "$3" ]; then at=$(date +%H%M%S); echo "$3" > "$C/persona/message-$at.md"; (cd "$W" && node --no-warnings studio/desk.mjs paper "$n" notes "$C/persona/message-$at.md" "A message at $(date +%H:%M), in the middle of the work" > /dev/null 2>&1); fi
    memory; why="the computer was switched off in the middle of the last session. Nothing is wrong with your work, but look at your last change once, because it may be half done"; [ -z "$3" ] || why="the art director has interrupted you to tell you something"
    work "$r" "$(onwards "$r" "$why")${3:+

The art director says: $3}";;
  tell)
    [ -d "$C/persona" ] && [ -n "$3" ] || { echo "usage: studio/crew.sh tell <name> \"...\" [picture]"; exit 1; }; [ -z "$4" ] || [ -f "$4" ] || { echo "there is no picture '$4'"; exit 1; }
    at=$(date +%H%M%S); mkdir -p "$C/persona/messages"; { echo "$3"; [ -n "$4" ] && echo && echo "See tmp/brief/$(basename "$4")."; } > "$C/tmp/message"; [ -n "$4" ] && mkdir -p "$C/tmp/brief" && cp "$4" "$C/tmp/brief/"
    cp "$C/tmp/message" "$C/persona/message-$at.md"; mv "$C/tmp/message" "$C/persona/messages/$at.txt"; (cd "$W" && node --no-warnings studio/desk.mjs paper "$n" notes "$C/persona/message-$at.md" "A message at $(date +%H:%M), while they were at work" > /dev/null 2>&1); echo "$n cannot take another round before they have answered. The answer stands below your message: persona/message-$at.md";;
  mend)
    shift 2
    # Without names: everything that is newer here, except for what they have changed themselves. Single files often need others that are missing in the copy, and then their tools fail.
    if [ $# -eq 0 ]; then while read -r f; do git -C "$C" diff --quiet HEAD -- "$f" 2>/dev/null && set -- "$@" "$f"; done < <(cd "$ROOT" && git ls-files worlds docs | while read -r f; do cmp -s "$ROOT/$f" "$C/$f" || echo "$f"; done); fi
    [ $# -gt 0 ] || { echo "$n has the newest of everything"; exit 0; }
    for f in "$@"; do git -C "$C" diff --quiet HEAD -- "$f" || { echo "$n has changed $f, so it stays as it is"; exit 1; }; mkdir -p "$(dirname "$C/$f")"; done
    for f in "$@"; do cp -p "$ROOT/$f" "$C/$f.new" && mv "$C/$f.new" "$C/$f"; done; git -C "$C" add -- "$@"; git -C "$C" -c user.name=workshop -c user.email=workshop@localhost commit -q -m 'From the workshop' -- "$@" && echo "$n has the newest version of $# files"
    mkdir -p "$C/tmp/mend"; (cd "$C/worlds" && if [ -s "$C/tmp/ink" ]; then node studio/ink.mjs "$C/tmp/mend" --thing "chest()" 2>&1 | grep -v '^thing-1 .* quiet'; else node studio/look.mjs "$C/tmp/mend" --friend 600 2>&1 | grep FAILED; fi) && echo "The camera of $n fails now. Look at it at once, or they will search for the mistake in their own work.";;
  inside) shift 2; box "$@";;
  state)
    for c in "$CREW"/*/; do n=$(basename "$c"); python3 - "$c" "$n" <<'PY'
import glob,json,os,sys,subprocess
c,n=sys.argv[1:]; calls=pics=0; money=0.; tokens=0
for f in glob.glob(c+'sessions/**/*.jsonl',recursive=True):
    for l in open(f):
        try: m=json.loads(l).get('message',{})
        except ValueError: continue          # the computer was switched off while this line was written
        u=m.get('usage') or {}; tokens+=u.get('totalTokens',0) or 0; money+=((u.get('cost') or {}).get('total') or 0)
        if m.get('role')=='assistant' and isinstance(m.get('content'),list): calls+=sum(x.get('type') in('toolCall','tool_use') for x in m['content'])
t=[int(x) for x in open(c+'tmp/times').read().split()] if os.path.exists(c+'tmp/times') else []; busy=not subprocess.run(['pgrep','-f',f'crew.sh inside {n} '],capture_output=True).returncode; import time
if len(t)%2 and not busy: t.append(int(max([os.path.getmtime(f) for f in glob.glob(c+'sessions/**/*.jsonl',recursive=True)] or [t[-1]])))      # somebody has stopped it, so nobody has written down the end
spent=sum(b-a for a,b in zip(t[::2],t[1::2]))+(time.time()-t[-1] if busy else 0)
subprocess.run(['git','-C',c,'add','-AN','--','worlds']); d=subprocess.run(['git','-C',c,'diff','HEAD','--shortstat','--','worlds'],capture_output=True,text=True).stdout.strip(); r=sorted(glob.glob(c+'persona/report*.md'))
print(f"{n:24} {'works' if busy else 'is done'}, {spent/60:.0f} min, {calls} steps, {len(os.listdir(c+'persona/pictures'))} pictures, {len(glob.glob(c+'sessions/**/*.jsonl',recursive=True))} sessions, {tokens/1e6:.1f} M tokens, ${money:.2f} | {d or 'nothing changed'} | {', '.join(os.path.basename(x) for x in r) or 'no report'}")
PY
    done;;
  sheet)
    r=${3:-$(ls "$C/persona/pictures" | grep -o '^r[0-9]*' | tr -d r | sort -n | tail -1)}; montage "$C"/persona/pictures/r"$r"-*.jpg -tile 3x -geometry 640x400+4+4 -background '#222' "$C/sheet.jpg" && echo "$C/sheet.jpg: round $r, from left to right: $(cd "$C/persona/pictures" && ls r"$r"-*.jpg | tr '\n' ' ')";;
  diff) git -C "$C" add -AN -- worlds docs; git -C "$C" diff HEAD -- worlds docs;;          # new files count as well
  take) git -C "$C" add -AN -- worlds docs; git -C "$C" diff HEAD --binary -- worlds docs > "$C/tmp/work.patch" && git -C "$ROOT" apply --3way "$C/tmp/work.patch" && git -C "$ROOT" diff --stat HEAD | tail -8;;
  *) sed -n '2,/^W=/p' "$0" | grep '^#';;
esac
