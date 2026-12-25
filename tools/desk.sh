# desk.sh FOLDER NAME APP [WORD ...]: opens an app on this Mac's desktop, uses it as a hand would, and takes pictures of the screen
to=$1; name=$2; shift 2
press() { osascript -e "tell application \"System Events\" to $1" || echo "no keys: $1"; }
"$@" & app=$!
sleep 6; screencapture -x "$to/desk-$name-1-open.png" || echo "no picture"
press "set frontmost of (first process whose unix id is $app) to true"; sleep 1
press 'keystroke "k" using command down'; sleep 2; screencapture -x "$to/desk-$name-2-search.png"
press 'keystroke "do"'; sleep 2; screencapture -x "$to/desk-$name-3-typed.png"
press 'key code 36'; sleep 3; screencapture -x "$to/desk-$name-4-page.png"
kill -0 $app && echo "still open"; kill $app
