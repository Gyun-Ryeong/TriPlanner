#!/usr/bin/env bash
# 서버에서 최신 main 을 받아 바뀐 서비스만 다시 빌드하고 띄운다.
#   ./update.sh               바뀐 폴더를 보고 알아서 고른다 (frontend→web, backend→backend, rag_project→rag)
#   ./update.sh backend       지정한 서비스만 (web, backend, rag 중 여러 개 가능)
#   ./update.sh all           세 개 모두
# 메모리 2GB 서버라 빌드는 rag → backend → web 순서로 하나씩 한다.
set -euo pipefail

cd "$(dirname "$0")"            # deploy 폴더
ORDER=(rag backend web)

before=$(git rev-parse HEAD)
echo "== 최신 코드 받기"
git pull --ff-only
after=$(git rev-parse HEAD)

targets=()
if [ $# -gt 0 ]; then
    for arg in "$@"; do
        case "$arg" in
            all) targets=("${ORDER[@]}") ;;
            web|backend|rag) targets+=("$arg") ;;
            *) echo "알 수 없는 서비스: $arg (web, backend, rag, all 중에서)"; exit 1 ;;
        esac
    done
elif [ "$before" = "$after" ]; then
    echo "바뀐 코드가 없습니다. 다시 빌드하려면 ./update.sh backend 처럼 서비스를 지정하세요."
    exit 0
else
    changed=$(git diff --name-only "$before" "$after")
    echo "$changed" | grep -q '^rag_project/' && targets+=(rag)
    echo "$changed" | grep -q '^backend/'     && targets+=(backend)
    echo "$changed" | grep -q '^frontend/'    && targets+=(web)
fi

for service in "${ORDER[@]}"; do
    if [[ " ${targets[*]-} " == *" $service "* ]]; then
        echo "== $service 빌드"
        docker compose build "$service"
    fi
done

# 빌드한 서비스와 docker-compose.yml·.env 가 바뀐 서비스를 새로 띄운다
echo "== 컨테이너 띄우기"
docker compose up -d
# nginx.conf 는 파일로 연결돼 있어 바뀌면 web 을 다시 시작해야 반영된다
if git diff --name-only "$before" "$after" | grep -q '^deploy/nginx.conf$'; then
    docker compose restart web
fi

# 빌드하고 남은 이름 없는 옛 이미지를 지워 디스크를 아낀다
docker image prune -f > /dev/null

docker compose ps
echo "== 끝. 백엔드는 뜨는 데 1~2분 걸립니다 (확인: docker compose logs -f backend)"
