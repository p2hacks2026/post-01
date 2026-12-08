#!/usr/bin/env bash
# PR で追加した ADR の番号が main と被っていたら、空いている番号に直して PR のブランチに push する
set -eu

adrs() { git ls-tree --name-only "$1" docs/adr/ | grep -oE '[0-9]{3}-[^/]+$'; }

git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'

# PR ではそのブランチを、main への push では開いている PR のブランチすべてを見る
branches=${HEAD_REF:-$(gh pr list --base main --json headRefName,isCrossRepository \
  --jq '.[] | select(.isCrossRepository | not) | .headRefName')}

failed=0
for branch in $branches; do
  git checkout --quiet --detach "origin/$branch"
  last=$({ adrs origin/main; adrs HEAD; } | cut -c1-3 | sort | tail -1)

  # main から分かれたあとに追加した ADR のうち、main に同じ番号があるものを直す
  for old in $(git diff --diff-filter=A --name-only origin/main...HEAD -- docs/adr/ | grep -oE '[0-9]{3}-[^/]+$'); do
    num=${old:0:3}
    adrs origin/main | grep -q "^$num-" || continue
    last=$(printf '%03d' $((10#$last + 1)))
    new=$last${old:3}
    echo "$branch: $old -> $new"
    git mv "docs/adr/$old" "docs/adr/$new"

    # ファイル名を書いている箇所を置き換える。そのファイルへのリンクは、ラベルの中の番号も直す
    git grep -lzIF "$old" | OLD=$old NEW=$new NUM=$num LAST=$last xargs -0 perl -pi -e '
      s/\[([^\]]*)\b$ENV{NUM}\b([^\]]*)\](?=\([^)]*\Q$ENV{OLD}\E)/[$1$ENV{LAST}$2]/g;
      s/\Q$ENV{OLD}\E/$ENV{NEW}/g'
  done

  if ! git diff --quiet HEAD; then
    git commit --quiet -am 'docs: ADR の番号を main と被らない番号に振り直す'
    git push origin "HEAD:refs/heads/$branch" || failed=1
  fi
done

if [ -z "${HEAD_REF:-}" ]; then
  dup=$(adrs origin/main | cut -c1-3 | sort | uniq -d | tr '\n' ' ')
  [ -z "$dup" ] || { echo "::error::main の ADR で番号が重複している: $dup"; failed=1; }
fi

exit $failed
