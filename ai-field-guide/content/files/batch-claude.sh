while read -r file; do
  claude -p "Move $file to the new logger. Run its tests. Answer OK or FAIL." \
    --allowedTools "Read,Edit,Bash(npx vitest run *)" \
    --permission-mode dontAsk \
    --max-turns 20 < /dev/null
done < files.txt
