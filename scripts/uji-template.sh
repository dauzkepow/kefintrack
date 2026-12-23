#!/usr/bin/env bash
# Uji menyeluruh template kantor-ai: struktur agent, rujukan file, skrip, hook, dan cek.sh.
# Pemakaian: bash scripts/uji-template.sh   (jalankan dari folder template, bukan dari proyek)
# Aman: bekerja di folder sementara dengan remote git lokal dan gh tiruan; tidak menyentuh GitHub
#       maupun pengaturan git global Anda.
set -u
T="$(cd "${1:-$(dirname "$0")/..}" && pwd)"; LULUS=0; GAGAL=0
ok(){ echo "  ✔ $1"; LULUS=$((LULUS+1)); }
no(){ echo "  ✘ $1"; GAGAL=$((GAGAL+1)); }
harap(){ # memakai $W/out.txt untuk output
 # harap <kode yang diharapkan> <judul> <perintah...>
  local e="$1" j="$2"; shift 2; "$@" >$W/out.txt 2>&1; local r=$?
  if [ "$r" = "$e" ]; then ok "$j (kode $r)"; else no "$j (kode $r, harap $e)"; tail -5 $W/out.txt; fi; }

echo "== Statis"
for f in "$T"/scripts/*.sh "$T"/.githooks/*; do bash -n "$f" && ok "sintaks $(basename "$f")" || no "sintaks $f"; done
python3 -I -c "import json,sys;json.load(open(sys.argv[1]))" "$T/.claude/settings.json" && ok "settings.json valid" || no "settings.json"
[ -z "$(grep -rlI $'\r' "$T")" ] && ok "tanpa CRLF" || no "ada CRLF"
for a in "$T"/.claude/agents/*.md; do
  n=$(basename "$a" .md)
  head -1 "$a" | grep -qx -- '---' && sed -n '2,5p' "$a" | grep -qx "name: $n" && grep -q '^description: ' "$a" && ok "frontmatter $n" || no "frontmatter $n"
done
[ "$(ls "$T"/.claude/agents/*.md | wc -l)" = 10 ] && ok "10 agent" || no "jumlah agent"
for n in prd desain arsitek coding-standard backend frontend qa security devops dokumentasi; do
  grep -q "| $n |" "$T/CLAUDE.md" && ok "CLAUDE.md memuat $n" || no "CLAUDE.md tanpa $n"; done
for a in "$T"/.claude/agents/*.md; do  # nama karakter di agent harus sama dengan tabel tim di CLAUDE.md
  n=$(basename "$a" .md); nama=$(sed -n 's/^description: \([^,]*\),.*/\1/p' "$a")
  grep -q "| $n | $nama |" "$T/CLAUDE.md" && ok "nama $nama cocok ($n)" || no "nama $n tidak cocok dengan CLAUDE.md"
done
# rujukan file: semua docs/*.md yang disebut harus ada atau dibuat agent
for r in $(grep -rhoE '(docs|scripts|\.github|\.githooks)/[A-Za-z0-9_./-]+\.(md|sh)' "$T" | sort -u); do
  [ -e "$T/$r" ] && continue
  case "$r" in docs/PRD.md|docs/DESIGN.md|docs/ARCHITECTURE.md|docs/API.md|docs/QA.md|docs/SECURITY.md|docs/DEPLOY.md|docs/CODING-STANDARD.md|scripts/cek-khusus.sh) ;; *) no "rujukan hilang: $r";; esac
done; ok "rujukan file diperiksa"

echo "== Skenario: mulai-repo.sh dengan gh tiruan dan remote lokal"
W=$(mktemp -d); mkdir -p "$W/bin"; git init -q --bare -b main "$W/remote.git"
cat > "$W/bin/gh" <<GH
#!/usr/bin/env bash
case "\$1 \$2" in
  "auth status") exit 0;;
  "repo create") git remote add origin "$W/remote.git" && git push -q -u origin main;;
  "repo view") echo "file://$W/remote.git";;
  "api "*) exit 1;;
  "pr create") echo "https://github.com/tiruan/pr/1";;
esac
GH
chmod +x "$W/bin/gh"; export PATH="$W/bin:$PATH"
cp -r "$T" "$W/proyek"; cd "$W/proyek"
export GIT_AUTHOR_NAME=uji GIT_AUTHOR_EMAIL=uji@contoh GIT_COMMITTER_NAME=uji GIT_COMMITTER_EMAIL=uji@contoh
export GIT_CONFIG_GLOBAL="$W/gitconfig"; git config --global user.name uji; git config --global user.email uji@contoh
harap 0 "mulai-repo.sh membuat repo dan push awal" bash scripts/mulai-repo.sh proyek-uji
harap 1 "mulai-repo.sh menolak dijalankan dua kali" bash scripts/mulai-repo.sh proyek-uji
[ "$(git config core.hooksPath)" = .githooks ] && ok "hook aktif" || no "hook tidak aktif"
echo x > a.txt; git add a.txt; harap 1 "commit langsung ke main diblokir" git commit -m "x"; git reset -q a.txt
harap 1 "branch-baru menolak saat ada perubahan" bash scripts/branch-baru.sh 1 coba; rm a.txt
harap 0 "branch-baru membuat dokumen/prd" bash scripts/branch-baru.sh dokumen prd
[ "$(git branch --show-current)" = dokumen/prd ] && ok "nama branch dokumen/prd" || no "nama branch"
harap 0 "cek.sh hijau untuk tahap dokumen" bash scripts/cek.sh
echo "# PRD" > docs/PRD.md; git add docs/PRD.md; harap 0 "commit di branch dokumen" git commit -m "dokumen: prd"
harap 0 "push branch dokumen" git push -q -u origin dokumen/prd
harap 1 "push langsung ke main diblokir hook" git push origin HEAD:main
git switch -q main; git -C "$W/remote.git" update-ref refs/heads/main "$(git rev-parse dokumen/prd)"  # Bos merge di GitHub (tiruan)
git pull -q --ff-only origin main
harap 0 "branch-baru tarik main terbaru (task/0-setup-linter)" bash scripts/branch-baru.sh 0 "Setup Linter"
[ -f docs/PRD.md ] && ok "main terbaru ikut terbawa" || no "main tidak terbaru"
mkdir -p frontend/node_modules
printf '{"name":"f","scripts":{"lint":"echo lint ok","test":"echo test ok","build":"echo build ok"}}' > frontend/package.json; echo '{}' > frontend/package-lock.json
harap 0 "cek.sh hijau: Node lint/test/build lulus" bash scripts/cek.sh
grep -q "npm run lint" $W/out.txt && ok "lint ikut dijalankan" || no "lint tidak jalan"
printf '{"name":"f","scripts":{"lint":"echo ok","test":"exit 1","build":"echo ok"}}' > frontend/package.json
harap 1 "cek.sh merah saat test gagal" bash scripts/cek.sh
printf '{"name":"f","scripts":{"lint":"echo ok","test":"echo ok","build":"echo ok"}}' > frontend/package.json
KUNCI="s""k-abcdefghijklmnopqrstuvwxyz123"; echo "const k = \"$KUNCI\";" > frontend/k.js; harap 1 "cek.sh menangkap pola kunci rahasia" bash scripts/cek.sh; rm frontend/k.js
echo 'console.log(1)' > frontend/d.js; harap 0 "kode debug hanya peringatan" bash scripts/cek.sh; grep -q "kode debug" $W/out.txt && ok "peringatan debug muncul" || no "peringatan debug"; rm frontend/d.js
echo "RAHASIA=1" > .env; git add -f .env; harap 1 "pre-commit menolak .env" git commit -m "x"; harap 1 "cek.sh menolak .env terlacak" bash scripts/cek.sh; git rm -q --cached .env; rm .env
git add frontend; harap 0 "commit task di branch" git commit -m "chore: setup linter"
harap 0 "push branch task" git push -q -u origin task/0-setup-linter
rm -rf "$W"
echo "== HASIL: $LULUS lulus, $GAGAL gagal"; [ $GAGAL = 0 ]
