#!/usr/bin/env bash
# GitHub Actions 에서 전체 시험을 돌리고, 실패한 시험의 이름과 까닭을 알림(annotation)으로 남긴다 — 로그인하지 않아도 왜 막혔는지 읽을 수 있다
set -o pipefail
node --experimental-vm-modules --test --test-reporter=spec tests/*.test.mjs 2>&1 | tee /tmp/test.log; r=$?
grep -aE '^감사 [0-9]+초|^ℹ (tests|pass|fail|duration_ms)' /tmp/test.log | paste -sd' ' | sed 's/^/::notice title=시험 요약::/'
if [ $r -ne 0 ]; then sed -n '/failing tests:/,$p' /tmp/test.log | grep -aE '^✖|Error|못|곳|expected|actual|^test at|^  \[' | cut -c1-260 | head -n 40 | sed 's/%/%25/g' | awk '{printf "%s%%0A", $0}' | sed 's/^/::error title=실패한 시험::/'; echo; fi
exit $r
