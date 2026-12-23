#!/usr/bin/env bash
# Membuat repo GitHub baru (private) dari folder proyek ini dan mengaktifkan pengaman lokal.
# Pemakaian: bash scripts/mulai-repo.sh <nama-repo>
# Contoh   : bash scripts/mulai-repo.sh toko-online
# Prasyarat: git dan GitHub CLI (gh) terpasang, sudah login (gh auth login),
#            dan git user sudah diatur (git config --global user.name / user.email).

set -euo pipefail

NAMA="${1:-}"
if [ -z "$NAMA" ]; then
  echo "Pemakaian: bash scripts/mulai-repo.sh <nama-repo>"
  exit 1
fi

command -v git >/dev/null 2>&1 || { echo "git belum terpasang."; exit 1; }
command -v gh >/dev/null 2>&1 || { echo "GitHub CLI (gh) belum terpasang. Lihat docs/panduan/01-persiapan.md"; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "Belum login GitHub. Jalankan: gh auth login"; exit 1; }
if [ -z "$(git config user.name || true)" ] || [ -z "$(git config user.email || true)" ]; then
  echo "Atur identitas git dulu:"
  echo "  git config --global user.name  \"Nama Anda\""
  echo "  git config --global user.email \"email@anda.com\""
  exit 1
fi
if [ -d .git ]; then
  echo "Folder ini sudah menjadi repo git. Dihentikan agar tidak menimpa riwayat."
  exit 1
fi

# 1) Repo lokal dengan branch utama bernama main.
git init -b main
git add .
git commit -m "chore: setup awal dari template kantor-ai"

# 2) Buat repo private di GitHub lalu unggah.
gh repo create "$NAMA" --private --source=. --remote=origin --push

# 3) Aktifkan pengaman lokal: blokir commit dan push langsung ke main.
chmod +x .githooks/* scripts/*.sh 2>/dev/null || true
git config core.hooksPath .githooks

# 4) Coba aktifkan proteksi branch main di GitHub (butuh paket yang mendukung untuk repo private).
if gh api --method PUT "repos/:owner/:repo/branches/main/protection" --input - >/dev/null 2>&1 <<'JSON'
{
  "required_status_checks": null,
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null
}
JSON
then
  echo "Proteksi branch main aktif: perubahan ke main hanya lewat Pull Request."
else
  echo "Catatan: proteksi branch main TIDAK bisa diaktifkan otomatis."
  echo "Repo private pada akun gratis biasanya tidak mendukungnya."
  echo "Pengaman lain tetap berjalan: hook lokal dan aturan di .claude/settings.json."
fi

echo
echo "Selesai. Repo: $(gh repo view --json url -q .url)"
echo "Langkah berikutnya: buka folder ini di VS Code, jalankan Claude Code, lalu ketik:"
echo "  mulai: <ide aplikasi Anda>"
