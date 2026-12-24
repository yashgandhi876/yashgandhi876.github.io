while read -r file; do
  codex exec --sandbox workspace-write \
    "Move $file to the new logger. Run its tests. Answer OK or FAIL." < /dev/null
done < files.txt
