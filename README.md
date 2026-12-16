# Vídeo original da Jornada ASPIE

A branch principal contém o site pronto para servir, com uma versão mais leve do MP4 e o WebM original. Esta branch preserva o MP4 original em duas partes devido ao limite de transferência.

Para restaurar o original na cópia local da branch main, use o Git Bash ou o terminal do macOS ou Linux na raiz do repositório.

```sh
git fetch origin video-original
git show origin/video-original:jornada.mp4.part-00 > jornada.mp4
git show origin/video-original:jornada.mp4.part-01 >> jornada.mp4
git hash-object jornada.mp4
```

Confira se o resultado é `bcd5112e37c9c9e0acd410196e1e69551c531546`. Depois substitua `assets/eventos/jornada.mp4` pelo arquivo reconstruído.
