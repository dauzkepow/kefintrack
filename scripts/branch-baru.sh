#!/usr/bin/env bash
# Membuat branch kerja baru untuk satu task, selalu dari main yang terbaru.
# Pemakaian: bash scripts/branch-baru.sh <nomor-task> <nama-singkat>
#            bash scripts/branch-baru.sh dokumen <nama-dokumen>
# Contoh   : bash scripts/branch-baru.sh 3 api login   ->  task/3-api-login
#            bash scripts/branch-baru.sh dokumen prd   ->  dokumen/prd

set -euo pipefail

NOMOR="${1:-}"
NAMA="${2:-}"
if [ -z "$NOMOR" ] || [ -z "$NAMA" ]; then
  echo "Pemakaian: bash scripts/branch-baru.sh <nomor-task> <nama-singkat>"
  echo "           bash scripts/branch-baru.sh dokumen <nama-dokumen>"
  exit 1
fi

# Rapikan nama: huruf kecil, selain huruf/angka jadi strip.
SLUG=$(printf '%s' "$NAMA" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//')
if [ "$NOMOR" = "dokumen" ]; then
  CABANG="dokumen/${SLUG}"
else
  CABANG="task/${NOMOR}-${SLUG}"
fi

# Jangan lanjut jika ada perubahan yang belum disimpan, supaya tidak tercampur.
if [ -n "$(git status --porcelain)" ]; then
  echo "Ada perubahan yang belum di-commit. Selesaikan atau simpan dulu."
  git status --short
  exit 1
fi

if git show-ref --verify --quiet "refs/heads/$CABANG"; then
  echo "Branch $CABANG sudah ada. Pilih nama lain atau hapus branch lama."
  exit 1
fi

git checkout main
# Ambil main terbaru jika repo sudah punya remote.
if git remote get-url origin >/dev/null 2>&1; then
  git pull --ff-only origin main
fi
git checkout -b "$CABANG"
echo "Siap bekerja di branch: $CABANG"
