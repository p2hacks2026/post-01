#!/usr/bin/env bash
# PR で追加した ADR の番号が main と被っていたら、追加した ADR を順番のまま main の続きの番号に直して PR のブランチに push する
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
  last=$(adrs origin/main | cut -c1-3 | sort | tail -1)

  # main から分かれたあとに追加した ADR
  added=$(git diff --diff-filter=A --name-only origin/main...HEAD -- docs/adr/ | grep -oE '[0-9]{3}-[^/]+$' | sort)
  taken=$(comm -12 <(adrs origin/main | cut -c1-3 | sort -u) <(echo "$added" | cut -c1-3 | sort -u))
  [ -n "$taken" ] || continue

  # 被ったものだけ直すと PR の中の順番が入れ替わるので、追加した ADR をすべて振り直す
  for old in $added; do
    num=${old:0:3}
    last=$(printf '%03d' $((10#$last + 1)))
    [ "$num" != "$last" ] || continue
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
