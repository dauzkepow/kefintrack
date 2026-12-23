# 7. Contekan satu halaman

## Sekali di awal proyek
```
cp -r ~/template/kantor-ai ~/proyek/<nama>
cd ~/proyek/<nama>
bash scripts/mulai-repo.sh <nama>
```
Buka di VS Code, lalu ketik ke Claude: `mulai: <ide>`

## Perintah ke Claude
| Ketik | Fungsi |
|---|---|
| `mulai: <ide>` | mulai dari PRD |
| `sudah merge` | lanjut satu langkah berikutnya |
| `revisi: <catatan>` | perbaiki di PR yang sama |
| `batal` | tutup PR dan hapus branch |
| `status` | ringkasan progres |
| `cek standar` | minta Miku meninjau branch saat ini terhadap docs/CODING-STANDARD.md |
| `deploy production` | izin deploy (hanya bila Anda siap) |

## Memeriksa PR
```
gh pr checkout <nomor>      # pindah ke branch PR
bash scripts/cek.sh         # uji otomatis
gh pr view <nomor> --web    # buka di browser
```

## Merge: GitHub → Squash and merge → Delete branch, lalu
```
git switch main && git pull
git branch -d task/<nomor>-<nama>
```

## Rilis
```
git tag -a v0.1.0 -m "catatan rilis"
git push origin v0.1.0
```

## Revert cepat
GitHub → PR yang sudah di-merge → **Revert** → merge PR baru → `git switch main && git pull`.
Sudah deploy: deploy ulang tag lama dulu, rapikan `main` kemudian.

## Task baru manual (tanpa Claude)
```
bash scripts/branch-baru.sh <nomor> <nama>
# ... kerjakan ...
bash scripts/cek.sh
git add <file>
git commit -m "fitur: ringkasan singkat"
git push -u origin task/<nomor>-<nama>
gh pr create --fill
```

## Jenis commit
`fitur`, `perbaikan`, `dokumen`, `refaktor`, `tes`, `chore`

## Jika bingung
- `git status` : posisi sekarang dan file yang berubah
- `git branch --show-current` : nama branch aktif
- `git log --oneline -10` : 10 commit terakhir
- Jangan panik dan jangan `--force`. Tanyakan ke Claude: `jelaskan kondisi git saat ini`, lalu putuskan.
