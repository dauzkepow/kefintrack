#!/usr/bin/env bash
# Pemeriksaan kualitas sebelum commit: lint, test, build, dan pemindai rahasia.
# Pemakaian : bash scripts/cek.sh
# Hasil     : kode keluar 0 = aman, 1 = ada yang gagal (jangan commit).
#
# Mendeteksi otomatis: Laravel / CodeIgniter 3 (PHP), Node / React, Flutter, Go.
# Folder yang dipindai: root, backend, frontend, mobile, api, web, server, client.
# Pemeriksaan tambahan proyek ini: buat scripts/cek-khusus.sh (opsional).

set -uo pipefail
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

GAGAL=0        # menjadi 1 jika ada pemeriksaan yang gagal
JALAN=0        # jumlah pemeriksaan yang dijalankan
PERINGATAN=0   # jumlah peringatan (tidak menggagalkan)

# Menjalankan satu pemeriksaan dan mencatat hasilnya.
# Argumen: judul, lalu perintah beserta argumennya.
jalankan() {
  local judul="$1"; shift
  JALAN=$((JALAN + 1))
  echo "▶ $judul"
  if "$@"; then
    echo "✔ $judul"
  else
    echo "✘ GAGAL: $judul"
    GAGAL=1
  fi
  echo
}

# Mencatat peringatan yang tidak menggagalkan pemeriksaan.
peringatan() {
  echo "⚠ $1"
  PERINGATAN=$((PERINGATAN + 1))
}

# Memastikan perintah tersedia. Jika tidak, dianggap GAGAL supaya tidak lolos diam-diam.
perlu() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "✘ GAGAL: perintah '$1' tidak ditemukan (dibutuhkan untuk $2)"
    GAGAL=1
    return 1
  fi
}

# Memeriksa apakah package.json di folder $1 punya script bernama $2.
punya_script() {
  ( cd "$1" && node -e "process.exit(((require('./package.json').scripts)||{})[process.argv[1]] ? 0 : 1)" "$2" )
}

# Memeriksa sintaks semua file PHP di folder kode umum pada folder proyek $1.
sintaks_php() {
  local d="$1" sub hasil=""
  for sub in app application src routes config; do
    [ -d "$d/$sub" ] || continue
    hasil+=$(find "$d/$sub" -name '*.php' -not -path '*/vendor/*' -exec php -l {} \; 2>&1 | grep -v '^No syntax errors' || true)
  done
  if [ -n "$hasil" ]; then
    echo "$hasil"
    return 1
  fi
}

# Memindai rahasia: file .env yang ikut dilacak git dan pola kunci rahasia umum.
pindai_rahasia() {
  local temuan
  temuan=$(git ls-files 2>/dev/null | grep -E '(^|/)\.env($|\.)' | grep -vE '\.example$' || true)
  if [ -n "$temuan" ]; then
    echo "File rahasia ikut dilacak git:"
    echo "$temuan"
    return 1
  fi
  temuan=$(git grep -nIE --untracked '(-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}|sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{35}|A[QT]\.[A-Za-z0-9_-]{30,})' -- . ':!scripts/cek.sh' 2>/dev/null || true)
  if [ -n "$temuan" ]; then
    echo "Ada pola kunci/rahasia di kode:"
    echo "$temuan"
    return 1
  fi
}

# Memberi peringatan jika ada sisa kode debug pada perubahan (tidak menggagalkan).
peringatkan_debug() {
  local pola='var_dump\(|[^a-zA-Z_>:]dd\(|print_r\(|debugger;|console\.log\(' temuan="" baru f
  if git rev-parse --verify -q main >/dev/null 2>&1; then
    temuan=$(git diff -U0 main -- . ':!scripts' ':!docs' ':!*.md' 2>/dev/null | grep -E '^\+[^+]' | grep -E "$pola" || true)
  fi
  while IFS= read -r f; do
    [ -f "$f" ] || continue
    case "$f" in scripts/*|docs/*|*.md) continue;; esac
    baru=$(grep -nE "$pola" "$f" 2>/dev/null | sed "s|^|$f:|" || true)
    [ -n "$baru" ] && temuan+=$'\n'"$baru"
  done < <(git ls-files --others --exclude-standard 2>/dev/null)
  if [ -n "$temuan" ]; then
    peringatan "Kemungkinan kode debug tertinggal (hapus jika memang sisa debug):"
    echo "$temuan" | head -20
  fi
}

# Memeriksa satu folder proyek: $1 = path folder.
cek_folder() {
  local d="$1" label="$1" sub
  [ "$d" = "." ] && label="root"

  # --- PHP: Laravel / CodeIgniter 3 ---
  if [ -f "$d/artisan" ]; then
    perlu php "Laravel" && jalankan "[$label] Laravel: php artisan test" bash -c "cd '$d' && php artisan test"
  elif [ -x "$d/vendor/bin/phpunit" ]; then
    perlu php "PHPUnit" && jalankan "[$label] PHPUnit" bash -c "cd '$d' && vendor/bin/phpunit"
  fi
  if [ -x "$d/vendor/bin/pint" ]; then
    jalankan "[$label] Laravel Pint (gaya kode)" bash -c "cd '$d' && vendor/bin/pint --test"
  fi
  # PHP_CodeSniffer dipakai bila proyek punya aturan phpcs (umumnya CodeIgniter 3, lihat docs/CODING-STANDARD.md).
  if [ -x "$d/vendor/bin/phpcs" ] && { [ -f "$d/phpcs.xml" ] || [ -f "$d/phpcs.xml.dist" ]; }; then
    jalankan "[$label] PHP_CodeSniffer (standar koding)" bash -c "cd '$d' && vendor/bin/phpcs"
  fi
  if [ -f "$d/composer.json" ] || [ -d "$d/application" ]; then
    perlu php "pemeriksaan sintaks PHP" && jalankan "[$label] Sintaks PHP" sintaks_php "$d"
    if [ ! -f "$d/artisan" ] && [ ! -x "$d/vendor/bin/phpunit" ]; then
      peringatan "[$label] belum ada PHPUnit; test PHP belum berjalan"
    fi
  fi

  # --- Node / React ---
  if [ -f "$d/package.json" ]; then
    if perlu npm "Node/React" && perlu node "Node/React"; then
      if [ ! -d "$d/node_modules" ]; then
        jalankan "[$label] Instal dependensi npm" bash -c "cd '$d' && if [ -f package-lock.json ]; then npm ci; else npm install; fi"
      fi
      for sub in lint test build; do
        if punya_script "$d" "$sub"; then
          jalankan "[$label] npm run $sub" bash -c "cd '$d' && CI=true npm run $sub"
        else
          peringatan "[$label] script '$sub' tidak ada di package.json"
        fi
      done
    fi
  fi

  # --- Flutter ---
  if [ -f "$d/pubspec.yaml" ]; then
    if perlu flutter "Flutter"; then
      jalankan "[$label] flutter analyze" bash -c "cd '$d' && flutter analyze"
      jalankan "[$label] flutter test" bash -c "cd '$d' && flutter test"
    fi
  fi

  # --- Go ---
  if [ -f "$d/go.mod" ]; then
    if perlu go "Go"; then
      jalankan "[$label] go vet" bash -c "cd '$d' && go vet ./..."
      jalankan "[$label] go test" bash -c "cd '$d' && go test ./..."
    fi
  fi
}

# ---------- Mulai ----------
for folder in . backend frontend mobile api web server client; do
  [ -d "$folder" ] && cek_folder "$folder"
done

JALAN_STACK=$JALAN
if [ -f scripts/cek-khusus.sh ]; then
  jalankan "Pemeriksaan khusus proyek" bash scripts/cek-khusus.sh
  JALAN_STACK=$JALAN
fi

jalankan "Pemindai rahasia" pindai_rahasia
peringatkan_debug

echo "════════════════════════════════════════"
if [ "$JALAN_STACK" -eq 0 ]; then
  peringatan "Tidak ada pemeriksaan otomatis yang cocok (belum ada kode, atau stack belum terdeteksi). Beri tahu Bos dan usulkan cara menguji."
fi
if [ "$GAGAL" -eq 0 ]; then
  echo "HASIL: SEMUA AMAN ($JALAN pemeriksaan, $PERINGATAN peringatan)"
  exit 0
else
  echo "HASIL: ADA YANG GAGAL. Perbaiki dulu, jangan commit."
  exit 1
fi
