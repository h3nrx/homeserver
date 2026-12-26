#!/bin/bash
# Runs the BeamMP server with a named pipe as its console, so the admin panel
# can send commands (panel -> agent -> docker exec -> this pipe).
set -u
CONSOLE=${CONSOLE:-/tmp/console}
SERVER=${SERVER:-/usr/local/bin/BeamMP-Server}

rm -f "$CONSOLE"
mkfifo -m 600 "$CONSOLE" || exit 1
exec 3<>"$CONSOLE"      # held open here, so the server never sees an end of input

"$SERVER" <&3 &
pid=$!
stopping=0
trap 'stopping=1; kill -TERM "$pid" 2>/dev/null' TERM INT

code=0
while kill -0 "$pid" 2>/dev/null; do
  if [ "$stopping" = 1 ]; then
    # The server waits for one more line on its console before it ends.
    echo >&3
    sleep 0.3
  else
    wait "$pid"; code=$?
  fi
done
[ "$stopping" = 1 ] && exit 0
exit "$code"
